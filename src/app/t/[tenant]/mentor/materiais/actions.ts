"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const TIPOS_VALIDOS = ["pdf", "planilha", "video", "link", "imagem", "outro"];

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

/** Cria (sem id) ou atualiza (com id) um material de apoio. */
export async function salvarMaterial(formData: FormData) {
  const sessao = await getMentorSessao();
  if (!sessao) return { erro: "Sessão expirada. Entre novamente." };
  const { supabase, tenantId } = sessao;

  const id = String(formData.get("id") ?? "");
  const titulo = String(formData.get("titulo") ?? "").trim();
  const tipo = String(formData.get("tipo") ?? "pdf");
  const arquivoUrl = String(formData.get("arquivo_url") ?? "").trim();
  const tema = String(formData.get("tema") ?? "").trim() || "Geral";

  if (!titulo) return { erro: "Informe o título do material." };
  if (!TIPOS_VALIDOS.includes(tipo)) return { erro: "Tipo inválido." };
  if (!arquivoUrl) return { erro: "Informe a URL do arquivo ou link." };

  const payload = { titulo, tipo, arquivo_url: arquivoUrl, tema };
  const { error } = id
    ? await supabase
        .from("materials")
        .update(payload)
        .eq("id", id)
        .eq("tenant_id", tenantId)
    : await supabase.from("materials").insert({ ...payload, tenant_id: tenantId });
  if (error) return { erro: "Não foi possível salvar o material." };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function excluirMaterial(formData: FormData) {
  const sessao = await getMentorSessao();
  if (!sessao) return;
  const { supabase, tenantId } = sessao;

  const id = String(formData.get("id") ?? "");
  if (id) {
    await supabase.from("materials").delete().eq("id", id).eq("tenant_id", tenantId);
  }
  revalidatePath("/", "layout");
}
