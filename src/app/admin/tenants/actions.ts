"use server";

import { revalidatePath } from "next/cache";
import { requireSuperAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { PLANS } from "@/lib/plans";
import type { Plano } from "@/lib/types";

const SUBDOMINIO_REGEX = /^[a-z0-9-]{3,63}$/;
const PLANOS_VALIDOS: Plano[] = ["starter", "profissional", "aceleradora"];

/**
 * ─── CRIAR TENANT (onboarding completo em uma action) ───────────────────────
 * 1) tenant → 2) usuário no Supabase Auth → 3) perfil mentor → 4) assinatura.
 * Usa o service role porque nada disso existe ainda para a RLS autorizar.
 * Se um passo falhar, desfazemos os anteriores (o delete do tenant cascateia
 * para users/subscriptions; o usuário de auth é removido explicitamente).
 */
export async function criarTenant(
  formData: FormData
): Promise<{ erro?: string; ok?: boolean }> {
  await requireSuperAdmin();
  const admin = createAdminClient();

  const nome = String(formData.get("nome") ?? "").trim();
  const subdominio = String(formData.get("subdominio") ?? "")
    .trim()
    .toLowerCase();
  const plano = String(formData.get("plano") ?? "") as Plano;
  const corPrimaria = String(formData.get("cor_primaria") ?? "#f59e0b").trim();
  const mentorNome = String(formData.get("mentor_nome") ?? "").trim();
  const mentorEmail = String(formData.get("mentor_email") ?? "")
    .trim()
    .toLowerCase();
  const senha = String(formData.get("senha") ?? "");

  // ── Validações ──
  if (!nome) return { erro: "Informe o nome da mentoria." };
  if (!SUBDOMINIO_REGEX.test(subdominio))
    return {
      erro: "Subdomínio inválido: use 3 a 63 caracteres, apenas letras minúsculas, números e hífens.",
    };
  if (!PLANOS_VALIDOS.includes(plano)) return { erro: "Selecione um plano válido." };
  if (!mentorNome) return { erro: "Informe o nome do mentor." };
  if (!mentorEmail.includes("@")) return { erro: "E-mail do mentor inválido." };
  if (senha.length < 8)
    return { erro: "A senha inicial deve ter pelo menos 8 caracteres." };

  // ── 1) Tenant ──
  const { data: tenant, error: tenantError } = await admin
    .from("tenants")
    .insert({
      nome,
      subdominio,
      cor_primaria: corPrimaria,
      plano,
      status: "ativo",
    })
    .select()
    .single();

  if (tenantError || !tenant) {
    if (tenantError?.code === "23505")
      return { erro: `O subdomínio "${subdominio}" já está em uso.` };
    return { erro: "Não foi possível criar o tenant. Tente novamente." };
  }

  // ── 2) Usuário no Supabase Auth ──
  const { data: created, error: authError } = await admin.auth.admin.createUser({
    email: mentorEmail,
    password: senha,
    email_confirm: true,
  });

  if (authError || !created?.user) {
    await admin.from("tenants").delete().eq("id", tenant.id);
    if (authError?.message?.toLowerCase().includes("already"))
      return { erro: `Já existe um usuário com o e-mail ${mentorEmail}.` };
    return { erro: "Não foi possível criar o usuário do mentor." };
  }

  // ── 3) Perfil mentor ──
  const { error: profileError } = await admin.from("users").insert({
    id: created.user.id,
    tenant_id: tenant.id,
    nome: mentorNome,
    email: mentorEmail,
    papel: "mentor",
    status_assinatura: "ativa",
  });

  if (profileError) {
    await admin.auth.admin.deleteUser(created.user.id);
    await admin.from("tenants").delete().eq("id", tenant.id);
    return { erro: "Não foi possível criar o perfil do mentor." };
  }

  // ── 4) Assinatura (mensal, ativa, próxima cobrança em 30 dias) ──
  const proximaCobranca = new Date();
  proximaCobranca.setDate(proximaCobranca.getDate() + 30);

  const { error: subError } = await admin.from("subscriptions").insert({
    tenant_id: tenant.id,
    plano,
    valor: PLANS[plano].precoMensal,
    ciclo: "mensal",
    status: "ativa",
    proxima_cobranca: proximaCobranca.toISOString().slice(0, 10),
  });

  if (subError) {
    await admin.auth.admin.deleteUser(created.user.id);
    await admin.from("tenants").delete().eq("id", tenant.id);
    return { erro: "Não foi possível criar a assinatura do tenant." };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}

/** Suspende um tenant — a leitura pública do branding some e o acesso trava. */
export async function suspenderTenant(formData: FormData): Promise<void> {
  await requireSuperAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const admin = createAdminClient();
  await admin.from("tenants").update({ status: "suspenso" }).eq("id", id);
  revalidatePath("/", "layout");
}

/** Reativa um tenant suspenso. */
export async function reativarTenant(formData: FormData): Promise<void> {
  await requireSuperAdmin();
  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const admin = createAdminClient();
  await admin.from("tenants").update({ status: "ativo" }).eq("id", id);
  revalidatePath("/", "layout");
}
