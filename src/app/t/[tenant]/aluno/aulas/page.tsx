import Link from "next/link";
import { CheckCircle2, Clock, Play } from "lucide-react";
import { getTenantBySubdomain } from "@/lib/tenant";
import { getSessionProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDuration } from "@/lib/utils";
import type { Lesson, LessonProgress, Module } from "@/lib/types";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export const metadata = { title: "Aulas" };

/**
 * ─── TRILHA DE AULAS ────────────────────────────────────────────────────────
 * Módulos em ordem, cada um com sua barra de progresso e a lista de aulas.
 * O check verde diz "feito"; o badge "Em andamento" convida a retomar.
 */
export default async function AulasPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  const tenant = await getTenantBySubdomain(sub);
  const profile = (await getSessionProfile())!;
  const supabase = await createClient();

  const [{ data: modulesData }, { data: lessonsData }, { data: progressData }] =
    await Promise.all([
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
      supabase.from("lesson_progress").select("*").eq("user_id", profile.id),
    ]);

  const modules = (modulesData ?? []) as Module[];
  const lessons = (lessonsData ?? []) as Lesson[];
  const progress = (progressData ?? []) as LessonProgress[];
  const progressoPorAula = new Map(progress.map((p) => [p.lesson_id, p]));

  return (
    <div>
      <PageHeader
        title="Aulas"
        description="Sua trilha de conteúdo, módulo a módulo. Assista, aplique e registre o resultado no Painel de Operações."
      />

      {modules.length === 0 ? (
        <EmptyState
          title="Nenhum módulo publicado ainda"
          description="Seu mentor está preparando o conteúdo. Volte em breve."
        />
      ) : (
        <div className="grid gap-6">
          {modules.map((mod, i) => {
            const aulasDoModulo = lessons.filter(
              (l) => l.module_id === mod.id
            );
            const concluidas = aulasDoModulo.filter(
              (l) => progressoPorAula.get(l.id)?.concluida
            ).length;
            const pct =
              aulasDoModulo.length > 0
                ? Math.round((concluidas / aulasDoModulo.length) * 100)
                : 0;

            return (
              <Card key={mod.id}>
                <CardHeader>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                        Módulo {i + 1}
                      </p>
                      <CardTitle className="mt-1">{mod.titulo}</CardTitle>
                      {mod.descricao && (
                        <CardDescription className="mt-1">
                          {mod.descricao}
                        </CardDescription>
                      )}
                    </div>
                    <span className="text-sm text-muted-foreground">
                      {concluidas}/{aulasDoModulo.length} aulas · {pct}%
                    </span>
                  </div>
                  <Progress value={pct} className="mt-3" />
                </CardHeader>
                <CardContent>
                  {aulasDoModulo.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      Nenhuma aula neste módulo ainda.
                    </p>
                  ) : (
                    <ul className="grid gap-1">
                      {aulasDoModulo.map((aula) => {
                        const p = progressoPorAula.get(aula.id);
                        const concluida = p?.concluida ?? false;
                        const emAndamento =
                          !concluida && (p?.segundo_onde_parou ?? 0) > 0;
                        return (
                          <li key={aula.id}>
                            <Link
                              href={`/aluno/aulas/${aula.id}`}
                              className="flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors hover:bg-accent"
                            >
                              {concluida ? (
                                <CheckCircle2 className="size-5 shrink-0 text-primary" />
                              ) : (
                                <Play className="size-5 shrink-0 text-muted-foreground" />
                              )}
                              <span
                                className={cn(
                                  "min-w-0 flex-1 truncate text-sm font-medium",
                                  concluida && "text-muted-foreground"
                                )}
                              >
                                {aula.titulo}
                              </span>
                              {aula.e_gravacao_ao_vivo && (
                                <Badge variant="outline">Gravação ao vivo</Badge>
                              )}
                              {emAndamento && (
                                <Badge variant="warning">Em andamento</Badge>
                              )}
                              {aula.duracao > 0 && (
                                <span className="flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                                  <Clock className="size-3.5" />
                                  {formatDuration(aula.duracao)}
                                </span>
                              )}
                            </Link>
                          </li>
                        );
                      })}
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
