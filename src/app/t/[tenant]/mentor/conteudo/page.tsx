import { Radio, Trash2, Video } from "lucide-react";
import { getTenantBySubdomain } from "@/lib/tenant";
import { createClient } from "@/lib/supabase/server";
import { formatDuration } from "@/lib/utils";
import type { Lesson, Module } from "@/lib/types";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { LessonFormDialog, ModuleFormDialog } from "@/components/mentor/content-forms";
import { excluirAula, excluirModulo, salvarAula, salvarModulo } from "./actions";

export const metadata = { title: "Conteúdo" };

export default async function ConteudoPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  const tenant = await getTenantBySubdomain(sub);
  const supabase = await createClient();

  const [{ data: modulesData }, { data: lessonsData }] = await Promise.all([
    supabase
      .from("modules")
      .select("*")
      .eq("tenant_id", tenant.id)
      .order("ordem"),
    supabase
      .from("lessons")
      .select("*")
      .eq("tenant_id", tenant.id)
      .order("ordem"),
  ]);

  const modules = (modulesData ?? []) as Module[];
  const lessons = (lessonsData ?? []) as Lesson[];
  const aulasPorModulo = new Map<string, Lesson[]>();
  for (const aula of lessons) {
    const lista = aulasPorModulo.get(aula.module_id) ?? [];
    lista.push(aula);
    aulasPorModulo.set(aula.module_id, lista);
  }
  const proximaOrdemModulo =
    modules.length > 0 ? Math.max(...modules.map((m) => m.ordem)) + 1 : 0;

  return (
    <div>
      <PageHeader
        title="Conteúdo"
        description="Monte a trilha da sua mentoria: módulos ordenados, cada um com suas aulas."
      >
        <ModuleFormDialog action={salvarModulo} proximaOrdem={proximaOrdemModulo} />
      </PageHeader>

      {modules.length === 0 ? (
        <EmptyState
          title="Nenhum módulo criado"
          description="Comece criando o primeiro módulo da trilha — depois adicione as aulas dentro dele."
        >
          <ModuleFormDialog action={salvarModulo} proximaOrdem={0} />
        </EmptyState>
      ) : (
        <div className="grid gap-6">
          {modules.map((modulo) => {
            const aulas = aulasPorModulo.get(modulo.id) ?? [];
            const proximaOrdemAula =
              aulas.length > 0 ? Math.max(...aulas.map((a) => a.ordem)) + 1 : 0;
            return (
              <Card key={modulo.id}>
                <CardHeader className="flex-row items-start justify-between space-y-0">
                  <div className="flex min-w-0 flex-col gap-1.5">
                    <CardTitle className="flex items-center gap-2">
                      <span className="text-muted-foreground">
                        {String(modulo.ordem + 1).padStart(2, "0")}.
                      </span>
                      {modulo.titulo}
                      <Badge variant="secondary">
                        {aulas.length} {aulas.length === 1 ? "aula" : "aulas"}
                      </Badge>
                    </CardTitle>
                    {modulo.descricao && (
                      <CardDescription>{modulo.descricao}</CardDescription>
                    )}
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <LessonFormDialog
                      action={salvarAula}
                      moduleId={modulo.id}
                      proximaOrdem={proximaOrdemAula}
                    />
                    <ModuleFormDialog action={salvarModulo} modulo={modulo} />
                    <form action={excluirModulo}>
                      <input type="hidden" name="id" value={modulo.id} />
                      <Button
                        variant="ghost"
                        size="icon"
                        type="submit"
                        title="Excluir módulo (e todas as aulas dele)"
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </form>
                  </div>
                </CardHeader>
                <CardContent>
                  {aulas.length === 0 ? (
                    <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                      Nenhuma aula neste módulo ainda.
                    </p>
                  ) : (
                    <ul>
                      {aulas.map((aula, i) => (
                        <li key={aula.id}>
                          {i > 0 && <Separator />}
                          <div className="flex items-center gap-3 py-3">
                            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-secondary">
                              {aula.e_gravacao_ao_vivo ? (
                                <Radio className="size-4 text-primary" />
                              ) : (
                                <Video className="size-4 text-muted-foreground" />
                              )}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
                                {aula.titulo}
                                {aula.e_gravacao_ao_vivo && (
                                  <Badge variant="warning">Gravação ao vivo</Badge>
                                )}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {aula.duracao > 0
                                  ? formatDuration(aula.duracao)
                                  : "duração não informada"}
                                {aula.video_url ? " · vídeo anexado" : " · sem vídeo"}
                              </p>
                            </div>
                            <div className="flex shrink-0 items-center gap-1">
                              <LessonFormDialog
                                action={salvarAula}
                                moduleId={modulo.id}
                                aula={aula}
                              />
                              <form action={excluirAula}>
                                <input type="hidden" name="id" value={aula.id} />
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  type="submit"
                                  title="Excluir aula"
                                  className="text-muted-foreground hover:text-destructive"
                                >
                                  <Trash2 className="size-4" />
                                </Button>
                              </form>
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
