import {
  ExternalLink,
  File,
  FileText,
  Image as ImageIcon,
  Link2,
  PlayCircle,
  Search,
  Table2,
  type LucideIcon,
} from "lucide-react";
import { getTenantBySubdomain } from "@/lib/tenant";
import { getSessionProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import type { Material } from "@/lib/types";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export const metadata = { title: "Materiais" };

const ICONE_POR_TIPO: Record<Material["tipo"], LucideIcon> = {
  pdf: FileText,
  planilha: Table2,
  video: PlayCircle,
  link: Link2,
  imagem: ImageIcon,
  outro: File,
};

const ROTULO_POR_TIPO: Record<Material["tipo"], string> = {
  pdf: "PDF",
  planilha: "Planilha",
  video: "Vídeo",
  link: "Link",
  imagem: "Imagem",
  outro: "Arquivo",
};

/**
 * ─── CENTRAL DE MATERIAIS ───────────────────────────────────────────────────
 * Busca por título/tema (form GET → searchParam `q`) e agrupamento por tema —
 * a biblioteca de apoio da mentoria sem virar uma pasta bagunçada.
 */
export default async function MateriaisPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { tenant: sub } = await params;
  const { q } = await searchParams;
  const tenant = await getTenantBySubdomain(sub);
  await getSessionProfile(); // layout já garante papel aluno; mantém o request deduplicado
  const supabase = await createClient();

  const busca = (q ?? "").trim();
  let query = supabase
    .from("materials")
    .select("*")
    .eq("tenant_id", tenant.id)
    .order("tema")
    .order("titulo");
  if (busca) {
    // vírgulas/parênteses quebrariam a sintaxe do .or() do PostgREST
    const termo = busca.replace(/[,()]/g, " ").trim();
    query = query.or(`titulo.ilike.%${termo}%,tema.ilike.%${termo}%`);
  }
  const { data } = await query;
  const materiais = (data ?? []) as Material[];

  // Agrupa por tema preservando a ordem alfabética vinda do banco
  const porTema = new Map<string, Material[]>();
  for (const m of materiais) {
    const lista = porTema.get(m.tema) ?? [];
    lista.push(m);
    porTema.set(m.tema, lista);
  }

  return (
    <div>
      <PageHeader
        title="Materiais"
        description="Planilhas, PDFs e links de apoio organizados por tema."
      />

      {/* Busca (GET → recarrega a página com ?q=) */}
      <form method="get" className="mb-8 flex max-w-md items-center gap-2">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            name="q"
            defaultValue={busca}
            placeholder="Buscar por título ou tema..."
            className="pl-9"
          />
        </div>
        <Button type="submit" variant="secondary">
          Buscar
        </Button>
      </form>

      {materiais.length === 0 ? (
        <EmptyState
          title={
            busca
              ? `Nada encontrado para "${busca}"`
              : "Nenhum material publicado ainda"
          }
          description={
            busca
              ? "Tente outro termo ou limpe a busca."
              : "Seu mentor ainda não publicou materiais de apoio."
          }
        />
      ) : (
        <div className="grid gap-10">
          {[...porTema.entries()].map(([tema, itens]) => (
            <section key={tema}>
              <h2 className="mb-4 font-display text-lg font-bold tracking-tight">
                {tema}
              </h2>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {itens.map((material) => {
                  const Icone = ICONE_POR_TIPO[material.tipo] ?? File;
                  return (
                    <Card key={material.id}>
                      <CardContent className="flex h-full flex-col gap-3 p-5">
                        <div className="flex items-start gap-3">
                          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/12">
                            <Icone className="size-5 text-primary" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-medium leading-snug">
                              {material.titulo}
                            </p>
                            <p className="mt-0.5 text-xs text-muted-foreground">
                              {ROTULO_POR_TIPO[material.tipo]} ·{" "}
                              {formatDate(material.criado_em)}
                            </p>
                          </div>
                        </div>
                        <Button
                          asChild
                          variant="outline"
                          size="sm"
                          className="mt-auto w-fit"
                        >
                          <a
                            href={material.arquivo_url}
                            target="_blank"
                            rel="noopener noreferrer"
                          >
                            Abrir <ExternalLink className="size-3.5" />
                          </a>
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
