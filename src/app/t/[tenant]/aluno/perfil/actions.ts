"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/**
 * ─── PERFIL DO ALUNO ────────────────────────────────────────────────────────
 * Atualiza apenas nome e foto da PRÓPRIA linha em `users` — a RLS
 * (`users_self_update`) impede alcançar o perfil de outra pessoa, e campos
 * sensíveis (papel, status_assinatura, fase) nem entram no update.
 *
 * Usada em <form> de server component → retorna void; o form usa
 * required/maxLength/type=url para a validação de entrada.
 */
export async function atualizarPerfil(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const nome = String(formData.get("nome") ?? "").trim();
  if (!nome || nome.length > 120) return;

  const fotoUrl = String(formData.get("foto_url") ?? "").trim();
  if (fotoUrl && !/^https?:\/\//i.test(fotoUrl)) return;

  await supabase
    .from("users")
    .update({ nome, foto_url: fotoUrl || null })
    .eq("id", user.id);

  revalidatePath("/", "layout");
}
