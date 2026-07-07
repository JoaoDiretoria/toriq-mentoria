import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Papel, UserProfile } from "@/lib/types";

/** Sessão + perfil do usuário logado (deduplicado por request via cache()). */
export const getSessionProfile = cache(
  async (): Promise<UserProfile | null> => {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data } = await supabase
      .from("users")
      .select("*")
      .eq("id", user.id)
      .maybeSingle();
    return (data as UserProfile) ?? null;
  }
);

/**
 * Guard de layout: exige papel específico E vínculo com o tenant resolvido.
 * Um mentor do tenant A que tentar abrir o tenant B cai no login do B —
 * mesmo que a RLS já bloqueasse os dados, a UX nunca mostra área alheia.
 */
export async function requireTenantRole(
  tenantId: string,
  papeis: Papel[],
  loginPath = "/login"
): Promise<UserProfile> {
  const profile = await getSessionProfile();
  if (!profile) redirect(loginPath);
  const pertenceAoTenant =
    profile.tenant_id === tenantId || profile.papel === "super_admin";
  if (!pertenceAoTenant || !papeis.includes(profile.papel)) {
    if (profile.papel === "super_admin") return profile; // super admin transita
    redirect(loginPath);
  }
  return profile;
}

/** Guard do painel Super Admin (domínio raiz). */
export async function requireSuperAdmin(): Promise<UserProfile> {
  const profile = await getSessionProfile();
  if (!profile || profile.papel !== "super_admin") redirect("/login");
  return profile;
}
