"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { PLANS } from "@/lib/plans";
import type { Plano } from "@/lib/types";

/**
 * ─── GESTÃO DE ALUNOS (mentor) ──────────────────────────────────────────────
 * Segurança: o tenant_id vem SEMPRE do perfil da sessão (query em `users`
 * pelo auth.uid), nunca do form. O admin client (service role) é usado
 * apenas para criar a conta no Supabase Auth — todo o resto passa pela RLS.
 */
async function getMentorSessao() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from("users")
    .select("id, tenant_id, papel")
    .eq("id", user.id)
    .single();
  if (!profile?.tenant_id || profile.papel !== "mentor") return null;
  return { supabase, mentorId: profile.id, tenantId: profile.tenant_id as string };
}

/** Cadastra um aluno respeitando o LIMITE DO PLANO do tenant. */
export async function criarAluno(formData: FormData) {
  const sessao = await getMentorSessao();
  if (!sessao) return { erro: "Sessão expirada. Entre novamente." };
  const { supabase, tenantId } = sessao;

  const nome = String(formData.get("nome") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const senha = String(formData.get("senha") ?? "");
  const fase = String(formData.get("fase") ?? "onboarding").trim() || "onboarding";

  if (!nome) return { erro: "Informe o nome do aluno." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    return { erro: "Informe um e-mail válido." };
  if (senha.length < 6)
    return { erro: "A senha inicial precisa ter pelo menos 6 caracteres." };

  // ── Enforcement do limite do plano ──
  const { data: tenant } = await supabase
    .from("tenants")
    .select("plano")
    .eq("id", tenantId)
    .single();
  const plano = (tenant?.plano ?? "starter") as Plano;
  const limite = PLANS[plano].limiteAlunos;

  if (limite !== null) {
    const { count } = await supabase
      .from("users")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", tenantId)
      .eq("papel", "aluno")
      .eq("status_assinatura", "ativa");
    if ((count ?? 0) >= limite) {
      return {
        erro: `Seu plano ${PLANS[plano].nome} permite até ${limite} alunos ativos e você já atingiu esse limite. Faça upgrade de plano ou revogue o acesso de alunos inativos para liberar vagas.`,
      };
    }
  }

  // ── Criação da conta (service role, só aqui) ──
  const admin = createAdminClient();
  const { data: created, error: authError } = await admin.auth.admin.createUser({
    email,
    password: senha,
    email_confirm: true,
  });
  if (authError || !created.user) {
    if (authError?.message?.toLowerCase().includes("already")) {
      return { erro: "Já existe uma conta com este e-mail." };
    }
    return { erro: "Não foi possível criar a conta. Tente novamente." };
  }

  const { error: profileError } = await admin.from("users").insert({
    id: created.user.id,
    tenant_id: tenantId,
    nome,
    email,
    papel: "aluno",
    status_assinatura: "ativa",
    fase_mentoria: fase,
  });
  if (profileError) {
    // rollback: não deixa conta órfã no Auth
    await admin.auth.admin.deleteUser(created.user.id);
    return { erro: "Não foi possível salvar o perfil do aluno. Tente novamente." };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

/** Revoga ('revogada') ou reativa ('ativa') o acesso de um aluno. */
export async function alterarStatusAluno(formData: FormData) {
  const sessao = await getMentorSessao();
  if (!sessao) return { erro: "Sessão expirada. Entre novamente." };
  const { supabase, tenantId } = sessao;

  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!id || !["ativa", "revogada"].includes(status))
    return { erro: "Requisição inválida." };

  // Reativar também conta contra o limite do plano
  if (status === "ativa") {
    const { data: tenant } = await supabase
      .from("tenants")
      .select("plano")
      .eq("id", tenantId)
      .single();
    const plano = (tenant?.plano ?? "starter") as Plano;
    const limite = PLANS[plano].limiteAlunos;
    if (limite !== null) {
      const { count } = await supabase
        .from("users")
        .select("id", { count: "exact", head: true })
        .eq("tenant_id", tenantId)
        .eq("papel", "aluno")
        .eq("status_assinatura", "ativa");
      if ((count ?? 0) >= limite) {
        return {
          erro: `Limite de ${limite} alunos ativos do plano ${PLANS[plano].nome} atingido. Faça upgrade para reativar este aluno.`,
        };
      }
    }
  }

  const { error } = await supabase
    .from("users")
    .update({ status_assinatura: status })
    .eq("id", id)
    .eq("tenant_id", tenantId)
    .eq("papel", "aluno");
  if (error) return { erro: "Não foi possível atualizar o status." };

  revalidatePath("/", "layout");
  return { ok: true };
}

/** Move o aluno de fase da mentoria. */
export async function alterarFaseAluno(formData: FormData) {
  const sessao = await getMentorSessao();
  if (!sessao) return { erro: "Sessão expirada. Entre novamente." };
  const { supabase, tenantId } = sessao;

  const id = String(formData.get("id") ?? "");
  const fase = String(formData.get("fase") ?? "").trim();
  if (!id || !fase) return { erro: "Informe a fase." };

  const { error } = await supabase
    .from("users")
    .update({ fase_mentoria: fase })
    .eq("id", id)
    .eq("tenant_id", tenantId)
    .eq("papel", "aluno");
  if (error) return { erro: "Não foi possível alterar a fase." };

  revalidatePath("/", "layout");
  return { ok: true };
}
