"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Login único para os três papéis. O redirect é decidido pelo papel do
 * perfil; em hosts de tenant validamos também o vínculo com o tenant —
 * credencial válida de OUTRO tenant não entra aqui.
 */
export async function login(formData: FormData) {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const tenantId = String(formData.get("tenant_id") ?? ""); // vazio no domínio raiz
  const loginPath = String(formData.get("login_path") ?? "/login");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (error || !data.user) redirect(`${loginPath}?erro=credenciais`);

  const { data: profile } = await supabase
    .from("users")
    .select("papel, tenant_id, status_assinatura")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile) {
    await supabase.auth.signOut();
    redirect(`${loginPath}?erro=sem-perfil`);
  }

  // Aluno com acesso revogado/cancelado não entra (liberação/revogação do mentor)
  if (["revogada", "cancelada"].includes(profile.status_assinatura)) {
    await supabase.auth.signOut();
    redirect(`${loginPath}?erro=acesso-revogado`);
  }

  // Host de tenant: exige vínculo (super_admin transita livremente)
  if (tenantId && profile.tenant_id !== tenantId && profile.papel !== "super_admin") {
    await supabase.auth.signOut();
    redirect(`${loginPath}?erro=outro-tenant`);
  }

  if (profile.papel === "super_admin" && !tenantId) redirect("/admin");
  if (profile.papel === "mentor") redirect("/mentor");
  redirect("/aluno");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
