import { getTenantBySubdomain } from "@/lib/tenant";
import { requireTenantRole } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { AppShell, type NavItem } from "@/components/shell/app-shell";

const NAV: NavItem[] = [
  { href: "/mentor", label: "Visão geral", icon: "dashboard" },
  { href: "/mentor/alunos", label: "Alunos", icon: "alunos" },
  { href: "/mentor/conteudo", label: "Conteúdo", icon: "conteudo" },
  { href: "/mentor/materiais", label: "Materiais", icon: "materiais" },
  { href: "/mentor/agenda", label: "Agenda", icon: "agenda" },
  { href: "/mentor/operacoes", label: "Operações", icon: "operacoes" },
  { href: "/mentor/marca", label: "Marca", icon: "marca" },
  { href: "/mentor/avisos", label: "Avisos", icon: "avisos" },
];

export default async function MentorLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  const tenant = await getTenantBySubdomain(sub);
  const profile = await requireTenantRole(tenant.id, ["mentor"]);

  return (
    <AppShell
      brand={{
        nome: tenant.nome,
        logoUrl: tenant.logo_url,
        areaLabel: "Painel do mentor",
      }}
      items={NAV}
      user={{
        nome: profile.nome,
        fotoUrl: profile.foto_url,
        detalhe: "Mentor",
      }}
      logoutAction={logout}
    >
      {children}
    </AppShell>
  );
}
