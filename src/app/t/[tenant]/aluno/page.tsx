import Link from "next/link";
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  Check,
  ClipboardList,
  PlayCircle,
} from "lucide-react";
import { getTenantBySubdomain } from "@/lib/tenant";
import { getSessionProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime, formatDuration } from "@/lib/utils";
import type { AppNotification, EventItem, LessonProgress } from "@/lib/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { marcarNotificacaoLida } from "./actions";

export const metadata = { title: "Início" };

/** Converte URLs do YouTube/Vimeo para o formato de embed (iframe). */
function embedBoasVindas(url: string): string {
  if (url.includes("youtube") || url.includes("youtu.be")) {
    const id =
      url.match(/[?&]v=([\w-]{6,})/)?.[1] ??
      url.match(/youtu\.be\/([\w-]{6,})/)?.[1] ??
      url.match(/embed\/([\w-]{6,})/)?.[1];
    if (id) return `https://www.youtube.com/embed/${id}`;
  }
  if (url.includes("vimeo")) {
    const id = url.match(/vimeo\.com\/(?:video\/)?(\d+)/)?.[1];
    if (id) return `https://player.vimeo.com/video/${id}`;
  }
  return url;
}

/**
 * ─── INÍCIO (visão do aluno) ────────────────────────────────────────────────
 * Porta de entrada da mentoria: boas-vindas do mentor, chamada para o
 * diagnóstico (linha de base), retomada da última aula e o que vem pela
 * frente (eventos + avisos). Tudo em uma tela, zero fricção.
 */
export default async function AlunoInicioPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  const tenant = await getTenantBySubdomain(sub);
  const profile = (await getSessionProfile())!;
  const supabase = await createClient();

  const agora = new Date().toISOString();
  const [
    { data: diag },
    { data: lessonsData },
    { data: progressData },
    { data: eventsData },
    { data: notifsData },
  ] = await Promise.all([
    supabase
      .from("diagnostics")
      .select("id")
      .eq("user_id", profile.id)
      .maybeSingle(),
    supabase
      .from("lessons")
      .select("id, titulo, duracao")
      .eq("tenant_id", tenant.id),
    supabase.from("lesson_progress").select("*").eq("user_id", profile.id),
    supabase
      .from("events")
      .select("*")
      .eq("tenant_id", tenant.id)
      .in("status", ["agendado", "ao_vivo"])
      .gte("data_hora", agora)
      .order("data_hora")
      .limit(2),
    supabase
      .from("notifications")
      .select("*")
      .eq("user_id", profile.id)
      .eq("lida", false)
      .order("criado_em", { ascending: false })
      .limit(3),
  ]);

  const lessons = (lessonsData ?? []) as {
    id: string;
    titulo: string;
    duracao: number;
  }[];
  const progress = (progressData ?? []) as LessonProgress[];
  const eventos = (eventsData ?? []) as EventItem[];
  const notificacoes = (notifsData ?? []) as AppNotification[];

  // Progresso geral da trilha
  const totalAulas = lessons.length;
  const concluidas = progress.filter((p) => p.concluida).length;
  const pct = totalAulas > 0 ? Math.round((concluidas / totalAulas) * 100) : 0;

  // "Continue de onde parou": última aula em andamento (join manual com lessons)
  const lessonMap = new Map(lessons.map((l) => [l.id, l]));
  const emAndamento = progress
    .filter(
      (p) =>
        !p.concluida && p.segundo_onde_parou > 0 && lessonMap.has(p.lesson_id)
    )
    .sort(
      (a, b) =>
        new Date(b.atualizado_em).getTime() -
        new Date(a.atualizado_em).getTime()
    )[0];
  const aulaEmAndamento = emAndamento
    ? lessonMap.get(emAndamento.lesson_id)
    : undefined;

  const primeiroNome = profile.nome.split(" ")[0];

  return (
    <div>
      {/* Saudação */}
      <div className="mb-8 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
          Olá, {primeiroNome}!
        </h1>
        <Badge variant="secondary">Fase: {profile.fase_mentoria}</Badge>
      </div>

      {/* Vídeo de boas-vindas do mentor */}
      {tenant.video_boas_vindas_url && (
        <Card className="mb-6 overflow-hidden">
          <CardHeader>
            <CardTitle>Boas-vindas de {tenant.nome}</CardTitle>
            <CardDescription>
              Comece por aqui: seu mentor explica como aproveitar a mentoria.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="aspect-video w-full overflow-hidden rounded-lg border bg-black">
              <iframe
                src={embedBoasVindas(tenant.video_boas_vindas_url)}
                title="Vídeo de boas-vindas"
                className="size-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Chamada para o diagnóstico inicial (linha de base) */}
      {!diag && (
        <Card className="mb-6 border-primary bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ClipboardList className="size-5 text-primary" />
              Comece pelo seu diagnóstico inicial
            </CardTitle>
            <CardDescription>
              Seu diagnóstico vira sua linha de base para medir evolução — em
              número, não em sensação. Leva menos de 2 minutos.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/aluno/diagnostico">
                Fazer diagnóstico agora <ArrowRight className="size-4" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Continue de onde parou */}
        <Card>
          <CardHeader>
            <CardTitle>Continue de onde parou</CardTitle>
            <CardDescription>
              Constância vence intensidade — retome sua última aula.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {emAndamento && aulaEmAndamento ? (
              <Link
                href={`/aluno/aulas/${aulaEmAndamento.id}`}
                className="flex items-center gap-4 rounded-lg border p-4 transition-colors hover:border-primary/50 hover:bg-accent"
              >
                <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/12">
                  <PlayCircle className="size-5 text-primary" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">
                    {aulaEmAndamento.titulo}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Parou em {formatDuration(emAndamento.segundo_onde_parou)}
                    {aulaEmAndamento.duracao > 0 &&
                      ` de ${formatDuration(aulaEmAndamento.duracao)}`}
                  </p>
                </div>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground" />
              </Link>
            ) : (
              <div className="rounded-lg border border-dashed p-6 text-center">
                <p className="text-sm text-muted-foreground">
                  Nenhuma aula em andamento.{" "}
                  <Link
                    href="/aluno/aulas"
                    className="font-medium text-primary hover:underline"
                  >
                    Comece a trilha
                  </Link>
                  .
                </p>
              </div>
            )}

            {/* Progresso geral da trilha */}
            <div className="mt-6">
              <div className="mb-2 flex items-center justify-between text-sm">
                <span className="font-medium">Progresso da trilha</span>
                <span className="text-muted-foreground">
                  {concluidas} de {totalAulas} aulas · {pct}%
                </span>
              </div>
              <Progress value={pct} />
            </div>
          </CardContent>
        </Card>

        {/* Próximos eventos */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="size-4 text-primary" />
              Próximos encontros
            </CardTitle>
          </CardHeader>
          <CardContent className="grid gap-3">
            {eventos.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Nenhum encontro agendado por enquanto.
              </p>
            ) : (
              eventos.map((ev) => (
                <div
                  key={ev.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{ev.titulo}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(ev.data_hora)}
                    </p>
                  </div>
                  {ev.link_reuniao && (
                    <Button asChild size="sm" variant="outline">
                      <a
                        href={ev.link_reuniao}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Entrar
                      </a>
                    </Button>
                  )}
                </div>
              ))
            )}
            <Link
              href="/aluno/agenda"
              className="text-sm font-medium text-primary hover:underline"
            >
              Ver agenda completa →
            </Link>
          </CardContent>
        </Card>
      </div>

      {/* Notificações não lidas */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BellRing className="size-4 text-primary" />
            Avisos recentes
          </CardTitle>
          <CardDescription>Últimas notificações não lidas.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          {notificacoes.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Tudo em dia — nenhum aviso pendente.
            </p>
          ) : (
            notificacoes.map((n) => (
              <div
                key={n.id}
                className="flex items-start justify-between gap-3 rounded-lg border p-4"
              >
                <div className="min-w-0">
                  <p className="font-medium">{n.titulo}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {n.mensagem}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {formatDateTime(n.criado_em)}
                  </p>
                </div>
                <form action={marcarNotificacaoLida}>
                  <input type="hidden" name="id" value={n.id} />
                  <Button
                    type="submit"
                    variant="ghost"
                    size="sm"
                    title="Marcar como lida"
                  >
                    <Check className="size-4" /> Lida
                  </Button>
                </form>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
