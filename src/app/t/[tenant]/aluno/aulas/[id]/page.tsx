import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Play,
  Undo2,
} from "lucide-react";
import { getTenantBySubdomain } from "@/lib/tenant";
import { getSessionProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { cn, formatDuration } from "@/lib/utils";
import type { Lesson, LessonProgress, Module } from "@/lib/types";
import { SubmitButton } from "@/components/shared/submit-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { LessonPlayer } from "@/components/aluno/lesson-player";
import { alternarConclusao, salvarPosicao } from "./actions";

export const metadata = { title: "Aula" };

/**
 * ─── PÁGINA DA AULA ─────────────────────────────────────────────────────────
 * Player com retomada de posição + navegação pelo módulo. O objetivo é o
 * aluno nunca "se perder" na trilha: sempre há um próximo passo visível.
 */
export default async function AulaPage({
  params,
}: {
  params: Promise<{ tenant: string; id: string }>;
}) {
  const { tenant: sub, id } = await params;
  const tenant = await getTenantBySubdomain(sub);
  const profile = (await getSessionProfile())!;
  const supabase = await createClient();

  const { data: lessonData } = await supabase
    .from("lessons")
    .select("*")
    .eq("id", id)
    .eq("tenant_id", tenant.id)
    .maybeSingle();
  if (!lessonData) notFound();
  const aula = lessonData as Lesson;

  const [{ data: moduleData }, { data: irmasData }, { data: progressData }] =
    await Promise.all([
      supabase
        .from("modules")
        .select("*")
        .eq("id", aula.module_id)
        .maybeSingle(),
      supabase
        .from("lessons")
        .select("*")
        .eq("module_id", aula.module_id)
        .order("ordem"),
      supabase
        .from("lesson_progress")
        .select("*")
        .eq("user_id", profile.id),
    ]);

  const modulo = (moduleData as Module | null) ?? null;
  const aulasDoModulo = (irmasData ?? []) as Lesson[];
  const progress = (progressData ?? []) as LessonProgress[];
  const progressoPorAula = new Map(progress.map((p) => [p.lesson_id, p]));

  const meuProgresso = progressoPorAula.get(aula.id);
  const concluida = meuProgresso?.concluida ?? false;
  const startAt = meuProgresso?.segundo_onde_parou ?? 0;

  const indiceAtual = aulasDoModulo.findIndex((l) => l.id === aula.id);
  const proximaAula =
    indiceAtual >= 0 ? aulasDoModulo[indiceAtual + 1] : undefined;

  return (
    <div>
      <Link
        href="/aluno/aulas"
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Voltar para a trilha
      </Link>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        {/* Coluna principal: player + info */}
        <div className="min-w-0">
          <LessonPlayer
            lessonId={aula.id}
            videoUrl={aula.video_url}
            startAt={concluida ? 0 : startAt}
            salvarPosicaoAction={salvarPosicao}
          />

          <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              {modulo && (
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  {modulo.titulo}
                </p>
              )}
              <h1 className="mt-1 font-display text-xl font-bold tracking-tight sm:text-2xl">
                {aula.titulo}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                {aula.e_gravacao_ao_vivo && (
                  <Badge variant="outline">Gravação ao vivo</Badge>
                )}
                {concluida && <Badge variant="success">Concluída</Badge>}
                {aula.duracao > 0 && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Clock className="size-3.5" />
                    {formatDuration(aula.duracao)}
                  </span>
                )}
              </div>
            </div>

            <form action={alternarConclusao}>
              <input type="hidden" name="lesson_id" value={aula.id} />
              <input
                type="hidden"
                name="concluida"
                value={concluida ? "false" : "true"}
              />
              <SubmitButton variant={concluida ? "outline" : "default"}>
                {concluida ? (
                  <>
                    <Undo2 className="size-4" /> Desmarcar conclusão
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="size-4" /> Marcar aula como
                    concluída
                  </>
                )}
              </SubmitButton>
            </form>
          </div>

          {aula.descricao && (
            <>
              <Separator className="my-5" />
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">
                {aula.descricao}
              </p>
            </>
          )}

          {proximaAula && (
            <div className="mt-6 flex justify-end">
              <Button asChild variant="secondary">
                <Link href={`/aluno/aulas/${proximaAula.id}`}>
                  Próxima aula: {proximaAula.titulo}
                  <ArrowRight className="size-4" />
                </Link>
              </Button>
            </div>
          )}
        </div>

        {/* Sidebar: demais aulas do módulo */}
        <Card className="h-fit lg:sticky lg:top-6">
          <CardHeader>
            <CardTitle className="text-base">
              {modulo ? `Aulas de "${modulo.titulo}"` : "Aulas do módulo"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="grid gap-1">
              {aulasDoModulo.map((l, i) => {
                const p = progressoPorAula.get(l.id);
                const atual = l.id === aula.id;
                return (
                  <li key={l.id}>
                    <Link
                      href={`/aluno/aulas/${l.id}`}
                      className={cn(
                        "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-colors",
                        atual
                          ? "bg-primary/12 font-medium text-primary"
                          : "text-muted-foreground hover:bg-accent hover:text-foreground"
                      )}
                    >
                      {p?.concluida ? (
                        <CheckCircle2
                          className={cn(
                            "size-4 shrink-0",
                            atual ? "text-primary" : "text-success"
                          )}
                        />
                      ) : (
                        <Play className="size-4 shrink-0" />
                      )}
                      <span className="min-w-0 flex-1 truncate">
                        {i + 1}. {l.titulo}
                      </span>
                      {l.duracao > 0 && (
                        <span className="shrink-0 text-[11px]">
                          {formatDuration(l.duracao)}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
