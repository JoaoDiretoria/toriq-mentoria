import { getTenantBySubdomain } from "@/lib/tenant";
import { LoginForm } from "@/components/auth/login-form";

export const metadata = { title: "Entrar" };

/**
 * Login white-label: renderiza com o logo, a cor e a fonte do tenant
 * (herdadas do layout /t/[tenant]) — o aluno nunca vê a marca do SaaS.
 */
export default async function TenantLoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ erro?: string }>;
}) {
  const [{ tenant: sub }, { erro }] = await Promise.all([params, searchParams]);
  const tenant = await getTenantBySubdomain(sub);

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden px-4">
      <div className="pointer-events-none absolute inset-0 grid-fade" />
      <div
        className="pointer-events-none absolute -top-40 left-1/2 h-80 w-[42rem] -translate-x-1/2 rounded-full opacity-25 blur-3xl"
        style={{ background: "var(--primary)" }}
      />
      <div className="relative w-full max-w-sm animate-fade-up">
        <div className="mb-8 flex justify-center">
          {tenant.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={tenant.logo_url}
              alt={tenant.nome}
              className="h-12 w-auto max-w-[220px] object-contain"
            />
          ) : (
            <span className="font-display text-3xl font-bold tracking-tight">
              {tenant.nome}
            </span>
          )}
        </div>
        <div className="rounded-2xl border bg-card p-8 shadow-xl glow-primary">
          <h1 className="font-display text-2xl font-bold">Bem-vindo de volta</h1>
          <p className="mb-6 mt-1 text-sm text-muted-foreground">
            Entre para acessar sua área de membros.
          </p>
          <LoginForm tenantId={tenant.id} loginPath="/login" erro={erro} />
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          Comprou e ainda não tem acesso? Seu login é liberado automaticamente —
          verifique seu e-mail.
        </p>
      </div>
    </div>
  );
}
