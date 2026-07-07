"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const TIPOS_VALIDOS = ["numero", "texto", "data"];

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
 * Gera o slug de `nome_campo` a partir do rótulo:
 * "Modelo do carro" → "modelo_do_carro" (lowercase, sem acentos, só [a-z0-9_]).
 */
function slugify(rotulo: string): string {
  return rotulo
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "") // remove acentos (combining marks)
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_]/g, "")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "");
}

/**
 * Cria (sem id) ou atualiza (com id) um campo do Painel de Operações.
 * O `nome_campo` é SEMPRE derivado do rótulo aqui no servidor — o client
 * nunca escolhe a chave usada em `operations.dados_json`.
 */
export async function salvarCampo(formData: FormData) {
  const sessao = await getMentorSessao();
  if (!sessao) return { erro: "Sessão expirada. Entre novamente." };
  const { supabase, tenantId } = sessao;

  const id = String(formData.get("id") ?? "");
  const rotulo = String(formData.get("rotulo") ?? "").trim();
  const tipo = String(formData.get("tipo") ?? "texto");
  const ordem = Number(formData.get("ordem") ?? 0);

  if (!rotulo) return { erro: "Informe o rótulo do campo." };
  if (!TIPOS_VALIDOS.includes(tipo)) return { erro: "Tipo inválido." };
  if (Number.isNaN(ordem)) return { erro: "Ordem inválida." };

  const nomeCampo = slugify(rotulo);
  if (!nomeCampo)
    return { erro: "O rótulo precisa conter ao menos uma letra ou número." };

  const payload = { rotulo, nome_campo: nomeCampo, tipo, ordem };
  const { error } = id
    ? await supabase
        .from("operation_fields")
        .update(payload)
        .eq("id", id)
        .eq("tenant_id", tenantId)
    : await supabase
        .from("operation_fields")
        .insert({ ...payload, tenant_id: tenantId });

  if (error) {
    if (error.code === "23505") {
      return {
        erro: `Já existe um campo com a chave "${nomeCampo}". Use um rótulo diferente.`,
      };
    }
    return { erro: "Não foi possível salvar o campo." };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

/**
 * Exclui um campo. As operações já registradas mantêm o valor no
 * `dados_json` — apenas deixa de aparecer no formulário e na tabela.
 */
export async function excluirCampo(formData: FormData) {
  const sessao = await getMentorSessao();
  if (!sessao) return;
  const { supabase, tenantId } = sessao;

  const id = String(formData.get("id") ?? "");
  if (id) {
    await supabase
      .from("operation_fields")
      .delete()
      .eq("id", id)
      .eq("tenant_id", tenantId);
  }
  revalidatePath("/", "layout");
}
