import { FONTES_DISPONIVEIS, getTenantBySubdomain } from "@/lib/tenant";
import { PageHeader } from "@/components/shared/page-header";
import { BrandingForm } from "@/components/mentor/branding-form";
import { salvarMarca } from "./actions";

export const metadata = { title: "Marca" };

/**
 * ─── MARCA (white-label) ────────────────────────────────────────────────────
 * O aluno nunca vê a plataforma — vê a mentoria do mentor. Tudo que é
 * ajustado aqui reflete na área do aluno no próximo render (CSS vars).
 */
export default async function MarcaPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  const tenant = await getTenantBySubdomain(sub);

  return (
    <div>
      <PageHeader
        title="Marca"
        description="Sua mentoria com a sua cara: logo, cores, fonte e domínio. As mudanças valem para toda a área do aluno imediatamente."
      />
      <BrandingForm
        tenant={tenant}
        fontes={FONTES_DISPONIVEIS}
        action={salvarMarca}
      />
    </div>
  );
}
