"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

/**
 * Marca uma notificação como lida. A RLS (`notifications_own_update`)
 * garante que só a notificação do próprio usuário é atualizável — o `id`
 * vindo do form nunca alcança a linha de outro aluno.
 */
export async function marcarNotificacaoLida(formData: FormData) {
  const supabase = await createClient();
  const id = String(formData.get("id") ?? "");
  if (id) {
    await supabase.from("notifications").update({ lida: true }).eq("id", id);
  }
  revalidatePath("/", "layout");
}
