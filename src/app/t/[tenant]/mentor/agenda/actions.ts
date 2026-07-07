"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

async function getMentorSessao() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("users")
    .select("tenant_id, papel")
    .eq("id", user.id)
    .single();
  if (!profile?.tenant_id || profile.papel !== "mentor") return null;
  return { supabase, tenantId: profile.tenant_id as string };
}

/**
 * Cria um encontro E notifica cada aluno ativo do tenant — o aviso chega
 * na área do aluno sem depender de grupo de WhatsApp.
 */
export async function criarEvento(formData: FormData) {
  const sessao = await getMentorSessao();
  if (!sessao) return { erro: "Sessão expirada. Entre novamente." };
  const { supabase, tenantId } = sessao;

  const titulo = String(formData.get("titulo") ?? "").trim();
  const descricao = String(formData.get("descricao") ?? "").trim() || null;
  const dataHoraLocal = String(formData.get("data_hora") ?? ""); // datetime-local
  const linkReuniao = String(formData.get("link_reuniao") ?? "").trim() || null;

  if (!titulo) return { erro: "Informe o título do encontro." };
  const dataHora = new Date(dataHoraLocal);
  if (!dataHoraLocal || isNaN(dataHora.getTime()))
    return { erro: "Informe uma data e hora válidas." };

  const { error } = await supabase.from("events").insert({
    tenant_id: tenantId,
    titulo,
    descricao,
    data_hora: dataHora.toISOString(),
    link_reuniao: linkReuniao,
    status: "agendado",
  });
  if (error) return { erro: "Não foi possível criar o encontro." };

  // Notifica todos os alunos ativos (policy notifications_mentor_insert)
  const { data: alunos } = await supabase
    .from("users")
    .select("id")
    .eq("tenant_id", tenantId)
    .eq("papel", "aluno")
    .eq("status_assinatura", "ativa");

  if (alunos && alunos.length > 0) {
    await supabase.from("notifications").insert(
      alunos.map((a) => ({
        tenant_id: tenantId,
        user_id: a.id,
        titulo: "Novo encontro marcado",
        mensagem: `Novo encontro marcado: ${titulo} — ${dataHora.toLocaleString(
          "pt-BR",
          { dateStyle: "medium", timeStyle: "short", timeZone: "America/Sao_Paulo" }
        )}.`,
      }))
    );
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

/** Conclui o encontro e anexa a gravação (o card vira gravação na área do aluno). */
export async function concluirEvento(formData: FormData) {
  const sessao = await getMentorSessao();
  if (!sessao) return { erro: "Sessão expirada. Entre novamente." };
  const { supabase, tenantId } = sessao;

  const id = String(formData.get("id") ?? "");
  const gravacaoUrl = String(formData.get("gravacao_url") ?? "").trim() || null;
  if (!id) return { erro: "Encontro inválido." };

  const { error } = await supabase
    .from("events")
    .update({ status: "concluido", gravacao_url: gravacaoUrl })
    .eq("id", id)
    .eq("tenant_id", tenantId);
  if (error) return { erro: "Não foi possível concluir o encontro." };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function cancelarEvento(formData: FormData) {
  const sessao = await getMentorSessao();
  if (!sessao) return;
  const { supabase, tenantId } = sessao;

  const id = String(formData.get("id") ?? "");
  if (id) {
    await supabase
      .from("events")
      .update({ status: "cancelado" })
      .eq("id", id)
      .eq("tenant_id", tenantId);
  }
  revalidatePath("/", "layout");
}
