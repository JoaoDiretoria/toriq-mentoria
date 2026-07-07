import type { Metadata } from "next";
import { getTenantBySubdomain, tenantThemeCss } from "@/lib/tenant";

/**
 * ─── LAYOUT DO TENANT: THEMING DINÂMICO ─────────────────────────────────────
 * Tudo que vive sob um host de tenant passa por aqui. O <style> injetado
 * sobrescreve --primary / --ring / --font-sans-active com a identidade do
 * mentor — logo, TODOS os componentes (botões, progress bars, gráficos,
 * links ativos) renderizam com a marca dele. Mudou a cor no painel do
 * mentor → o próximo request já vem com o novo tema.
 */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tenant: string }>;
}): Promise<Metadata> {
  const { tenant: sub } = await params;
  const tenant = await getTenantBySubdomain(sub);
  return {
    title: { default: tenant.nome, template: `%s · ${tenant.nome}` },
    icons: tenant.favicon_url ? { icon: tenant.favicon_url } : undefined,
  };
}

export default async function TenantLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  const tenant = await getTenantBySubdomain(sub);

  return (
    <>
      {/* Ponto crítico do white-label: as CSS vars da marca do tenant */}
      <style dangerouslySetInnerHTML={{ __html: tenantThemeCss(tenant) }} />
      {children}
    </>
  );
}
