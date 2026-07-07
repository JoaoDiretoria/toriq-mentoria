"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/**
 * ─── COMUNIDADE ─────────────────────────────────────────────────────────────
 * user_id/tenant_id vêm da SESSÃO; a RLS (`community_member_insert` /
 * `community_own_delete`) fecha o cerco no banco.
 */
export async function criarPost(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { erro: "Sessão expirada. Entre novamente." };

  const { data: profile } = await supabase
    .from("users")
    .select("tenant_id")
    .eq("id", user.id)
    .single();
  if (!profile?.tenant_id) return { erro: "Perfil sem tenant." };

  const conteudo = String(formData.get("conteudo") ?? "").trim();
  if (!conteudo) return { erro: "Escreva algo antes de publicar." };
  if (conteudo.length > 4000)
    return { erro: "A publicação pode ter no máximo 4.000 caracteres." };

  const { error } = await supabase.from("community_posts").insert({
    tenant_id: profile.tenant_id,
    user_id: user.id,
    conteudo,
    canal: "comunidade",
  });
  if (error) return { erro: "Não foi possível publicar. Tente novamente." };

  revalidatePath("/", "layout");
  return { ok: true };
}

/** Exclui o próprio post (a RLS bloqueia posts de terceiros). */
export async function excluirPost(formData: FormData) {
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  if (id) await supabase.from("community_posts").delete().eq("id", id);
  revalidatePath("/", "layout");
}
