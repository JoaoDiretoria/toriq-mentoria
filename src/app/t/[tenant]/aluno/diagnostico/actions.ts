"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * ─── DIAGNÓSTICO INICIAL (linha de base) ────────────────────────────────────
 * Upsert em `diagnostics` (unique por user_id): a primeira resposta cria a
 * linha de base; respostas seguintes atualizam. user_id/tenant_id vêm da
 * SESSÃO — a RLS (`diagnostics_own_all`) rejeita escrita em nome de terceiros.
 *
 * Usada em <form> de server component → retorna void; a validação de campos
 * obrigatórios/numéricos acontece no próprio form (required + type=number).
 */
export async function salvarDiagnostico(formData: FormData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const { data: profile } = await supabase
    .from("users")
    .select("tenant_id")
    .eq("id", user.id)
    .single();
  if (!profile?.tenant_id) return;

  const num = (campo: string) =>
    Number(String(formData.get(campo) ?? "").trim().replace(",", "."));

  const faturamento = num("faturamento_mensal");
  const operacoesPorMes = num("operacoes_por_mes");
  const capital = num("capital_disponivel");
  if ([faturamento, operacoesPorMes, capital].some((n) => Number.isNaN(n) || n < 0)) {
    return;
  }

  const respostas: Record<string, string | number> = {
    faturamento_mensal: faturamento,
    operacoes_por_mes: operacoesPorMes,
    capital_disponivel: capital,
    principal_dificuldade: String(formData.get("principal_dificuldade") ?? "").trim(),
    meta_6_meses: String(formData.get("meta_6_meses") ?? "").trim(),
  };

  const { error } = await supabase.from("diagnostics").upsert(
    {
      tenant_id: profile.tenant_id,
      user_id: user.id,
      respostas_json: respostas,
    },
    { onConflict: "user_id" }
  );
  if (error) return;

  revalidatePath("/", "layout");
  redirect("/aluno/operacoes");
}
