import { cache } from "react";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { Tenant } from "@/lib/types";

/**
 * ─── RESOLUÇÃO DE TENANT ────────────────────────────────────────────────────
 * O middleware traduz `mentor.plataforma.com` (ou domínio custom) para a rota
 * interna `/t/[tenant]/...`. Aqui, o layout do tenant carrega o registro pelo
 * subdomínio. `cache()` deduplica a query dentro do mesmo request (layout +
 * páginas + componentes podem chamar sem custo extra).
 */
export const getTenantBySubdomain = cache(
  async (subdominio: string): Promise<Tenant> => {
    const supabase = await createClient();
    const { data } = await supabase
      .from("tenants")
      .select("*")
      .eq("subdominio", subdominio.toLowerCase())
      .maybeSingle();

    // Tenant inexistente ou suspenso → 404 (não vaza a existência do tenant)
    if (!data || data.status === "suspenso") notFound();
    return data as Tenant;
  }
);

// ─── THEMING DINÂMICO ────────────────────────────────────────────────────────

const FONT_VAR: Record<string, string> = {
  inter: "var(--font-inter)",
  sora: "var(--font-sora)",
  "space-grotesk": "var(--font-space-grotesk)",
  manrope: "var(--font-manrope)",
};

export const FONTES_DISPONIVEIS = [
  { value: "inter", label: "Inter (limpa e neutra)" },
  { value: "sora", label: "Sora (geométrica e moderna)" },
  { value: "space-grotesk", label: "Space Grotesk (tech e impactante)" },
  { value: "manrope", label: "Manrope (suave e premium)" },
];

function hexToRgb(hex: string): [number, number, number] | null {
  const m = /^#?([a-f\d]{6})$/i.exec(hex.trim());
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Luminância relativa (WCAG) — decide se o texto sobre a cor é preto ou branco. */
function isLight(hex: string): boolean {
  const rgb = hexToRgb(hex);
  if (!rgb) return false;
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45;
}

/**
 * Gera o bloco de CSS variables do tenant. Injetado como <style> no layout
 * `/t/[tenant]` — TODO componente shadcn/Tailwind da área do aluno/mentor
 * passa a renderizar com a paleta e a fonte da marca, em tempo real
 * (mudou a cor no painel → próximo render já reflete).
 */
export function tenantThemeCss(tenant: Tenant): string {
  const primary = hexToRgb(tenant.cor_primaria) ? tenant.cor_primaria : "#f59e0b";
  const primaryFg = isLight(primary) ? "#0a0a0a" : "#fafafa";
  const font = FONT_VAR[tenant.fonte] ?? FONT_VAR.inter;

  return `
    :root {
      --primary: ${primary};
      --primary-foreground: ${primaryFg};
      --ring: ${primary};
      --chart-1: ${primary};
      --sidebar-primary: ${primary};
      --sidebar-ring: ${primary};
      --font-sans-active: ${font};
      --font-display-active: ${font};
    }
  `;
}
