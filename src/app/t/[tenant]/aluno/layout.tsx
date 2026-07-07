import { getTenantBySubdomain } from "@/lib/tenant";
import { requireTenantRole } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { AppShell, type NavItem } from "@/components/shell/app-shell";

const NAV: NavItem[] = [
  { href: "/aluno", label: "Início", icon: "dashboard" },
  { href: "/aluno/aulas", label: "Aulas", icon: "aulas" },
  { href: "/aluno/operacoes", label: "Painel de Operações", icon: "operacoes" },
  { href: "/aluno/materiais", label: "Materiais", icon: "materiais" },
  { href: "/aluno/agenda", label: "Agenda", icon: "agenda" },
  { href: "/aluno/comunidade", label: "Comunidade", icon: "comunidade" },
  { href: "/aluno/duvidas", label: "Dúvidas & FAQ", icon: "duvidas" },
  { href: "/aluno/perfil", label: "Meu perfil", icon: "perfil" },
];

export default async function AlunoLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  const tenant = await getTenantBySubdomain(sub);
  const profile = await requireTenantRole(tenant.id, ["aluno"]);

  return (
    <AppShell
      brand={{
        nome: tenant.nome,
        logoUrl: tenant.logo_url,
        areaLabel: "Área do aluno",
      }}
      items={NAV}
      user={{
        nome: profile.nome,
        fotoUrl: profile.foto_url,
        detalhe: `Fase: ${profile.fase_mentoria}`,
      }}
      logoutAction={logout}
    >
      {children}
    </AppShell>
  );
}
