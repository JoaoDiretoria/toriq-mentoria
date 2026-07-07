import { ExternalLink, Trash2 } from "lucide-react";
import { getTenantBySubdomain } from "@/lib/tenant";
import { createClient } from "@/lib/supabase/server";
import { formatDate } from "@/lib/utils";
import type { Material } from "@/lib/types";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { MaterialFormDialog } from "@/components/mentor/material-form";
import { excluirMaterial, salvarMaterial } from "./actions";

export const metadata = { title: "Materiais" };

const TIPO_LABEL: Record<Material["tipo"], string> = {
  pdf: "PDF",
  planilha: "Planilha",
  video: "Vídeo",
  link: "Link",
  imagem: "Imagem",
  outro: "Outro",
};

export default async function MateriaisPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  const tenant = await getTenantBySubdomain(sub);
  const supabase = await createClient();

  const { data } = await supabase
    .from("materials")
    .select("*")
    .eq("tenant_id", tenant.id)
    .order("tema")
    .order("criado_em", { ascending: false });

  const materiais = (data ?? []) as Material[];

  return (
    <div>
      <PageHeader
        title="Materiais"
        description="Biblioteca de apoio dos seus alunos — organizada por tema."
      >
        <MaterialFormDialog action={salvarMaterial} />
      </PageHeader>

      <Card>
        <CardContent className="p-0">
          {materiais.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="Nenhum material publicado"
                description="Adicione planilhas, PDFs e links que seus alunos usam no dia a dia."
              >
                <MaterialFormDialog action={salvarMaterial} />
              </EmptyState>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Título</TableHead>
                  <TableHead>Tipo</TableHead>
                  <TableHead>Tema</TableHead>
                  <TableHead>Publicado em</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {materiais.map((material) => (
                  <TableRow key={material.id}>
                    <TableCell className="font-medium">
                      <a
                        href={material.arquivo_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 hover:underline"
                      >
                        {material.titulo}
                        <ExternalLink className="size-3.5 text-muted-foreground" />
                      </a>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{TIPO_LABEL[material.tipo]}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {material.tema}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">
                      {formatDate(material.criado_em)}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-1">
                        <MaterialFormDialog
                          action={salvarMaterial}
                          material={material}
                        />
                        <form action={excluirMaterial}>
                          <input type="hidden" name="id" value={material.id} />
                          <Button
                            variant="ghost"
                            size="icon"
                            type="submit"
                            title="Excluir material"
                            className="text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </form>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
