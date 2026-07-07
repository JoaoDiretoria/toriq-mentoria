import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";

/**
 * Client com SERVICE ROLE — ignora RLS. Uso restrito a server actions
 * administrativas (criar tenant + mentor, convidar aluno com senha, etc.).
 * O import de "server-only" garante em build-time que nunca vaza pro browser.
 */
export function createAdminClient() {
  return createSupabaseClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { autoRefreshToken: false, persistSession: false } }
  );
}
