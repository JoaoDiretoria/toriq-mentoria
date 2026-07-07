"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { OperationField } from "@/lib/types";

/**
 * ─── REGISTRO DE OPERAÇÃO (campos dinâmicos) ────────────────────────────────
 * O formulário envia `campo_<nome_campo>` para cada campo definido pelo
 * mentor. A action relê `operation_fields` do banco (fonte da verdade — nunca
 * confiamos na lista vinda do client), coage cada valor para o tipo declarado
 * e monta o `dados_json`. Investido/retorno são colunas fixas → agregáveis.
 *
 * Segurança: user_id/tenant_id vêm da SESSÃO; a RLS (`operations_own_all`)
 * rejeita qualquer tentativa de gravar em nome de outro usuário/tenant.
 */
export async function criarOperacao(formData: FormData) {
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

  const { data: fields } = await supabase
    .from("operation_fields")
    .select("*")
    .eq("tenant_id", profile.tenant_id)
    .order("ordem");

  const dados: Record<string, string | number | null> = {};
  for (const field of (fields ?? []) as OperationField[]) {
    const raw = formData.get(`campo_${field.nome_campo}`);
    const value = raw === null ? "" : String(raw).trim();
    if (value === "") {
      dados[field.nome_campo] = null;
    } else if (field.tipo === "numero") {
      const n = Number(value.replace(",", "."));
      if (Number.isNaN(n)) return { erro: `"${field.rotulo}" deve ser um número.` };
      dados[field.nome_campo] = n;
    } else {
      dados[field.nome_campo] = value; // texto e data (ISO yyyy-mm-dd do <input type=date>)
    }
  }

  const investido = Number(String(formData.get("valor_investido") ?? "0").replace(",", "."));
  const retorno = Number(String(formData.get("valor_retorno") ?? "0").replace(",", "."));
  if (Number.isNaN(investido) || investido < 0)
    return { erro: "Valor investido inválido." };
  if (Number.isNaN(retorno) || retorno < 0)
    return { erro: "Valor de retorno inválido." };

  const { error } = await supabase.from("operations").insert({
    tenant_id: profile.tenant_id,
    user_id: user.id,
    dados_json: dados,
    valor_investido: investido,
    valor_retorno: retorno,
  });
  if (error) return { erro: "Não foi possível salvar. Tente novamente." };

  revalidatePath("/", "layout");
  return { ok: true };
}

/** Atualiza o retorno de uma operação em andamento (fechamento). */
export async function fecharOperacao(formData: FormData) {
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  const retorno = Number(String(formData.get("valor_retorno") ?? "0").replace(",", "."));
  if (!id || Number.isNaN(retorno) || retorno <= 0)
    return { erro: "Informe o valor de retorno." };

  // RLS garante que só a própria linha do aluno é atualizável
  const { error } = await supabase
    .from("operations")
    .update({ valor_retorno: retorno })
    .eq("id", id);
  if (error) return { erro: "Não foi possível atualizar." };

  revalidatePath("/", "layout");
  return { ok: true };
}

export async function excluirOperacao(formData: FormData) {
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  if (id) await supabase.from("operations").delete().eq("id", id);
  revalidatePath("/", "layout");
}
