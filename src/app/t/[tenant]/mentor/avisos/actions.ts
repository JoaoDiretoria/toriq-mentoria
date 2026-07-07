"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/**
 * Dispara um aviso para TODOS os alunos ativos do tenant — uma linha em
 * `notifications` por aluno (policy notifications_mentor_insert).
 */
export async function enviarAviso(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { erro: "Sessão expirada. Entre novamente." };

  const { data: profile } = await supabase
    .from("users")
    .select("tenant_id, papel")
    .eq("id", user.id)
    .single();
  if (!profile?.tenant_id || profile.papel !== "mentor")
    return { erro: "Apenas o mentor pode enviar avisos." };

  const titulo = String(formData.get("titulo") ?? "").trim();
  const mensagem = String(formData.get("mensagem") ?? "").trim();
  if (!titulo) return { erro: "Informe o título do aviso." };
  if (!mensagem) return { erro: "Escreva a mensagem do aviso." };

  const { data: alunos } = await supabase
    .from("users")
    .select("id")
    .eq("tenant_id", profile.tenant_id)
    .eq("papel", "aluno")
    .eq("status_assinatura", "ativa");

  if (!alunos || alunos.length === 0)
    return { erro: "Nenhum aluno ativo para receber o aviso." };

  const { error } = await supabase.from("notifications").insert(
    alunos.map((a) => ({
      tenant_id: profile.tenant_id,
      user_id: a.id,
      titulo,
      mensagem,
    }))
  );
  if (error) return { erro: "Não foi possível enviar o aviso." };

  revalidatePath("/", "layout");
  return { ok: true };
}
