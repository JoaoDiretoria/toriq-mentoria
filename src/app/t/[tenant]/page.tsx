import { redirect } from "next/navigation";
import { getTenantBySubdomain } from "@/lib/tenant";
import { getSessionProfile } from "@/lib/auth";

/** Raiz do host do tenant: manda cada papel para a sua área. */
export default async function TenantHome({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  const tenant = await getTenantBySubdomain(sub);
  const profile = await getSessionProfile();

  if (!profile) redirect("/login");
  if (profile.papel === "mentor" || profile.papel === "super_admin") {
    if (profile.tenant_id === tenant.id || profile.papel === "super_admin") {
      redirect("/mentor");
    }
  }
  if (profile.papel === "aluno" && profile.tenant_id === tenant.id) {
    redirect("/aluno");
  }
  redirect("/login");
}
