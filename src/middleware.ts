import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";

/**
 * ─── MIDDLEWARE: RESOLUÇÃO DE TENANT + REFRESH DE SESSÃO ────────────────────
 *
 * 1. Multi-tenancy por host:
 *    plataforma.com               → landing + /admin (Super Admin)
 *    mentor.plataforma.com        → rewrite para /t/mentor/*   (subdomínio)
 *    minhamentoria.com.br         → lookup em tenants.dominio_custom
 *                                   → rewrite para /t/<subdominio>/*
 *
 *    O rewrite é INVISÍVEL para o usuário: a barra de endereço mostra
 *    `mentor.plataforma.com/aluno`, o App Router serve `/t/mentor/aluno`.
 *    Todos os <Link> internos usam caminhos "limpos" (/aluno, /mentor/...).
 *
 * 2. Sessão Supabase: renova o token expirado e propaga os cookies
 *    tanto no request (para os Server Components) quanto no response.
 */

const ROOT_DOMAIN = process.env.NEXT_PUBLIC_ROOT_DOMAIN ?? "localhost:3000";

// Cache em memória (por instância) de domínio custom → subdomínio.
// TTL curto: trocar de domínio no painel propaga em ~1 min sem redeploy.
const domainCache = new Map<string, { sub: string | null; exp: number }>();
const DOMAIN_TTL_MS = 60_000;

async function resolveCustomDomain(host: string): Promise<string | null> {
  const cached = domainCache.get(host);
  if (cached && cached.exp > Date.now()) return cached.sub;

  // Lookup direto na REST API (edge-safe). A tabela tenants tem policy de
  // leitura pública do branding, então a anon key basta.
  const res = await fetch(
    `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/tenants?dominio_custom=eq.${encodeURIComponent(
      host
    )}&select=subdominio&limit=1`,
    {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY! },
    }
  ).catch(() => null);

  const rows = res?.ok ? ((await res.json()) as { subdominio: string }[]) : [];
  const sub = rows[0]?.subdominio ?? null;
  domainCache.set(host, { sub, exp: Date.now() + DOMAIN_TTL_MS });
  return sub;
}

function tenantSubdomainFromHost(host: string): string | "ROOT" | "CUSTOM" {
  if (host === ROOT_DOMAIN || host === `www.${ROOT_DOMAIN}`) return "ROOT";
  if (host.endsWith(`.${ROOT_DOMAIN}`)) {
    const sub = host.slice(0, -(ROOT_DOMAIN.length + 1));
    return sub === "www" ? "ROOT" : sub;
  }
  return "CUSTOM";
}

export async function middleware(request: NextRequest) {
  const host = request.headers.get("host") ?? ROOT_DOMAIN;
  const { pathname } = request.nextUrl;

  // 1) Descobre o tenant a partir do host
  let rewrittenUrl: URL | null = null;
  const resolved = tenantSubdomainFromHost(host);

  if (resolved !== "ROOT") {
    const sub =
      resolved === "CUSTOM" ? await resolveCustomDomain(host) : resolved;
    if (!sub) {
      return new NextResponse("Tenant não encontrado para este domínio.", {
        status: 404,
      });
    }
    // Evita rewrite duplo caso alguém acesse /t/... diretamente
    if (!pathname.startsWith("/t/")) {
      rewrittenUrl = request.nextUrl.clone();
      rewrittenUrl.pathname = `/t/${sub}${pathname === "/" ? "" : pathname}`;
    }
  }

  // 2) Refresh de sessão Supabase (padrão @supabase/ssr), preservando o rewrite
  let response = rewrittenUrl
    ? NextResponse.rewrite(rewrittenUrl, { request })
    : NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(
          cookiesToSet: { name: string; value: string; options: CookieOptions }[]
        ) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = rewrittenUrl
            ? NextResponse.rewrite(rewrittenUrl, { request })
            : NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // getUser() valida/renova o token — necessário para SSR não servir sessão morta
  await supabase.auth.getUser();

  return response;
}

export const config = {
  // Roda em tudo exceto assets estáticos e arquivos com extensão
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
