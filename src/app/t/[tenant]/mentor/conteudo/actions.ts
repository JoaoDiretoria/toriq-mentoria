"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/**
 * ─── GESTÃO DE CONTEÚDO (módulos e aulas) ───────────────────────────────────
 * tenant_id sempre derivado do perfil da sessão; a RLS (modules/lessons
 * mentor_write) garante o isolamento mesmo que algo escape aqui.
 */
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

/** Cria (sem id) ou atualiza (com id) um módulo. */
export async function salvarModulo(formData: FormData) {
  const sessao = await getMentorSessao();
  if (!sessao) return { erro: "Sessão expirada. Entre novamente." };
  const { supabase, tenantId } = sessao;

  const id = String(formData.get("id") ?? "");
  const titulo = String(formData.get("titulo") ?? "").trim();
  const descricao = String(formData.get("descricao") ?? "").trim() || null;
  const ordem = Number(formData.get("ordem") ?? 0);

  if (!titulo) return { erro: "Informe o título do módulo." };
  if (Number.isNaN(ordem)) return { erro: "Ordem inválida." };

  const payload = { titulo, descricao, ordem };
  const { error } = id
    ? await supabase
        .from("modules")
        .update(payload)
        .eq("id", id)
        .eq("tenant_id", tenantId)
    : await supabase.from("modules").insert({ ...payload, tenant_id: tenantId });
  if (error) return { erro: "Não foi possível salvar o módulo." };

  revalidatePath("/", "layout");
  return { ok: true };
}

/** Exclui um módulo (as aulas caem junto via ON DELETE CASCADE). */
export async function excluirModulo(formData: FormData) {
  const sessao = await getMentorSessao();
  if (!sessao) return;
  const { supabase, tenantId } = sessao;

  const id = String(formData.get("id") ?? "");
  if (id) {
    await supabase.from("modules").delete().eq("id", id).eq("tenant_id", tenantId);
  }
  revalidatePath("/", "layout");
}

/** Cria (sem id) ou atualiza (com id) uma aula. Duração chega em MINUTOS. */
export async function salvarAula(formData: FormData) {
  const sessao = await getMentorSessao();
  if (!sessao) return { erro: "Sessão expirada. Entre novamente." };
  const { supabase, tenantId } = sessao;

  const id = String(formData.get("id") ?? "");
  const moduleId = String(formData.get("module_id") ?? "");
  const titulo = String(formData.get("titulo") ?? "").trim();
  const descricao = String(formData.get("descricao") ?? "").trim() || null;
  const videoUrl = String(formData.get("video_url") ?? "").trim() || null;
  const duracaoMin = Number(String(formData.get("duracao_min") ?? "0").replace(",", "."));
  const ordem = Number(formData.get("ordem") ?? 0);
  const eGravacao = formData.get("e_gravacao_ao_vivo") === "on";

  if (!titulo) return { erro: "Informe o título da aula." };
  if (!moduleId) return { erro: "Módulo inválido." };
  if (Number.isNaN(duracaoMin) || duracaoMin < 0)
    return { erro: "Duração inválida." };
  if (Number.isNaN(ordem)) return { erro: "Ordem inválida." };

  // Garante que o módulo pertence ao tenant do mentor
  const { data: modulo } = await supabase
    .from("modules")
    .select("id")
    .eq("id", moduleId)
    .eq("tenant_id", tenantId)
    .maybeSingle();
  if (!modulo) return { erro: "Módulo não encontrado." };

  const payload = {
    module_id: moduleId,
    titulo,
    descricao,
    video_url: videoUrl,
    duracao: Math.round(duracaoMin * 60), // minutos → segundos
    ordem,
    e_gravacao_ao_vivo: eGravacao,
  };
  const { error } = id
    ? await supabase
        .from("lessons")
        .update(payload)
        .eq("id", id)
        .eq("tenant_id", tenantId)
    : await supabase.from("lessons").insert({ ...payload, tenant_id: tenantId });
  if (error) return { erro: "Não foi possível salvar a aula." };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function excluirAula(formData: FormData) {
  const sessao = await getMentorSessao();
  if (!sessao) return;
  const { supabase, tenantId } = sessao;

  const id = String(formData.get("id") ?? "");
  if (id) {
    await supabase.from("lessons").delete().eq("id", id).eq("tenant_id", tenantId);
  }
  revalidatePath("/", "layout");
}
