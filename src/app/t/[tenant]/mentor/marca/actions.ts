"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { planoPermiteDominioCustom } from "@/lib/plans";
import { FONTES_DISPONIVEIS } from "@/lib/tenant";
import type { Plano } from "@/lib/types";

/**
 * ─── CONFIGURAÇÃO WHITE-LABEL ───────────────────────────────────────────────
 * Atualiza a marca do tenant do MENTOR da sessão (a RLS tenants_mentor_update
 * só deixa o mentor alterar o próprio tenant). O upload do logo acontece no
 * client (Storage) — aqui só chega a URL pública resultante.
 */
export async function salvarMarca(formData: FormData) {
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
    return { erro: "Apenas o mentor pode alterar a marca." };

  const nome = String(formData.get("nome") ?? "").trim();
  const corPrimaria = String(formData.get("cor_primaria") ?? "").trim();
  const fonte = String(formData.get("fonte") ?? "inter");
  const videoBoasVindas =
    String(formData.get("video_boas_vindas_url") ?? "").trim() || null;
  const dominioCustom =
    String(formData.get("dominio_custom") ?? "").trim().toLowerCase() || null;
  const logoUrl = String(formData.get("logo_url") ?? "").trim() || null;

  if (!nome) return { erro: "Informe o nome da mentoria." };
  if (!/^#[0-9a-f]{6}$/i.test(corPrimaria))
    return { erro: "Cor primária inválida — use o formato #rrggbb." };
  if (!FONTES_DISPONIVEIS.some((f) => f.value === fonte))
    return { erro: "Fonte inválida." };
  if (
    dominioCustom &&
    !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(
      dominioCustom
    )
  )
    return { erro: "Domínio inválido — use o formato mentoria.seudominio.com." };

  // Domínio custom é recurso de plano — valida contra o plano REAL do tenant
  const { data: tenant } = await supabase
    .from("tenants")
    .select("plano, dominio_custom, logo_url")
    .eq("id", profile.tenant_id)
    .single();
  if (!tenant) return { erro: "Tenant não encontrado." };

  const podeDominio = planoPermiteDominioCustom(tenant.plano as Plano);
  const payload: Record<string, string | null> = {
    nome,
    cor_primaria: corPrimaria.toLowerCase(),
    fonte,
    video_boas_vindas_url: videoBoasVindas,
    logo_url: logoUrl ?? tenant.logo_url,
    dominio_custom: podeDominio ? dominioCustom : tenant.dominio_custom,
  };

  const { error } = await supabase
    .from("tenants")
    .update(payload)
    .eq("id", profile.tenant_id);
  if (error) {
    if (error.code === "23505")
      return { erro: "Este domínio já está em uso por outra mentoria." };
    return { erro: "Não foi possível salvar. Tente novamente." };
  }

  revalidatePath("/", "layout");
  return { ok: true };
}
