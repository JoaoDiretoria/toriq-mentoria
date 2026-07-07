"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/** user_id/tenant_id sempre da SESSÃO — nunca do client. */
async function contextoSessao() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, tenantId: null } as const;

  const { data: profile } = await supabase
    .from("users")
    .select("tenant_id")
    .eq("id", user.id)
    .single();
  return { supabase, user, tenantId: profile?.tenant_id ?? null } as const;
}

/**
 * Heartbeat do player: grava o segundo onde o aluno parou (upsert único por
 * user_id+lesson_id). Chamada a cada ~15s pelo client — de propósito NÃO
 * revalida o cache: um heartbeat não muda a UI atual e revalidar o layout a
 * cada batida geraria refresh de RSC durante a reprodução.
 */
export async function salvarPosicao(lessonId: string, segundo: number) {
  const { supabase, user, tenantId } = await contextoSessao();
  if (!user) return { erro: "Sessão expirada. Entre novamente." };
  if (!tenantId) return { erro: "Perfil sem tenant." };
  if (!lessonId || !Number.isFinite(segundo) || segundo < 0)
    return { erro: "Posição inválida." };

  const { error } = await supabase.from("lesson_progress").upsert(
    {
      tenant_id: tenantId,
      user_id: user.id,
      lesson_id: lessonId,
      segundo_onde_parou: Math.floor(segundo),
      atualizado_em: new Date().toISOString(),
    },
    { onConflict: "user_id,lesson_id" }
  );
  if (error) return { erro: "Não foi possível salvar a posição." };
  return { ok: true };
}

/**
 * Marca/desmarca a aula como concluída (form de server component → void).
 */
export async function alternarConclusao(formData: FormData) {
  const { supabase, user, tenantId } = await contextoSessao();
  if (!user || !tenantId) return;

  const lessonId = String(formData.get("lesson_id") ?? "");
  const concluida = String(formData.get("concluida") ?? "") === "true";
  if (!lessonId) return;

  await supabase.from("lesson_progress").upsert(
    {
      tenant_id: tenantId,
      user_id: user.id,
      lesson_id: lessonId,
      concluida,
      atualizado_em: new Date().toISOString(),
    },
    { onConflict: "user_id,lesson_id" }
  );

  revalidatePath("/", "layout");
}
