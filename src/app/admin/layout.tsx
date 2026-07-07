import { requireSuperAdmin } from "@/lib/auth";
import { logout } from "@/app/actions/auth";
import { AppShell, type NavItem } from "@/components/shell/app-shell";

const NAV: NavItem[] = [
  { href: "/admin", label: "Visão geral", icon: "dashboard" },
  { href: "/admin/tenants", label: "Tenants", icon: "tenants" },
  { href: "/admin/assinaturas", label: "Assinaturas", icon: "assinaturas" },
];

/**
 * ─── ÁREA SUPER ADMIN (domínio raiz) ────────────────────────────────────────
 * Painel do dono do SaaS: métricas globais, gestão de tenants e billing.
 * O guard redireciona qualquer papel que não seja super_admin.
 */
export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await requireSuperAdmin();

  return (
    <AppShell
      brand={{ nome: "Mentora", logoUrl: null, areaLabel: "Super Admin" }}
      items={NAV}
      user={{
        nome: profile.nome,
        fotoUrl: profile.foto_url,
        detalhe: profile.email,
      }}
      logoutAction={logout}
    >
      {children}
    </AppShell>
  );
}
