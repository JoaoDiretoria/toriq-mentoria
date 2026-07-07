import Link from "next/link";
import { ArrowRight, CalendarDays } from "lucide-react";
import { getTenantBySubdomain } from "@/lib/tenant";
import { createClient } from "@/lib/supabase/server";
import { consolidar } from "@/lib/operations";
import { brl, formatDateTime, getInitials } from "@/lib/utils";
import type { EventItem, Operation, UserProfile } from "@/lib/types";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";

export const metadata = { title: "Visão geral" };

const DIAS_INATIVIDADE = 14;

/**
 * ─── VISÃO GERAL DO MENTOR ──────────────────────────────────────────────────
 * O mentor enxerga a turma em número: quem executa, quem sumiu e quanto a
 * turma está lucrando — sem depender de relato de aluno.
 */
export default async function MentorDashboardPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  const tenant = await getTenantBySubdomain(sub);
  const supabase = await createClient();

  const [
    { data: alunosData },
    { data: opsData },
    { data: progressData },
    { count: totalAulas },
    { data: eventosData },
  ] = await Promise.all([
    supabase
      .from("users")
      .select("*")
      .eq("tenant_id", tenant.id)
      .eq("papel", "aluno")
      .order("nome"),
    supabase
      .from("operations")
      .select("*")
      .eq("tenant_id", tenant.id)
      .order("criado_em", { ascending: false }),
    supabase
      .from("lesson_progress")
      .select("user_id, atualizado_em")
      .eq("tenant_id", tenant.id),
    supabase
      .from("lessons")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", tenant.id),
    supabase
      .from("events")
      .select("*")
      .eq("tenant_id", tenant.id)
      .eq("status", "agendado")
      .gte("data_hora", new Date().toISOString())
      .order("data_hora")
      .limit(5),
  ]);

  const alunos = (alunosData ?? []) as UserProfile[];
  const ops = (opsData ?? []) as Operation[];
  const progresso = (progressData ?? []) as {
    user_id: string;
    atualizado_em: string;
  }[];
  const eventos = (eventosData ?? []) as EventItem[];

  // Última atividade por aluno = max(lesson_progress.atualizado_em, operations.criado_em)
  const ultimaAtividade = new Map<string, number>();
  for (const p of progresso) {
    const t = new Date(p.atualizado_em).getTime();
    if (t > (ultimaAtividade.get(p.user_id) ?? 0)) ultimaAtividade.set(p.user_id, t);
  }
  for (const op of ops) {
    const t = new Date(op.criado_em).getTime();
    if (t > (ultimaAtividade.get(op.user_id) ?? 0)) ultimaAtividade.set(op.user_id, t);
  }

  const agora = Date.now();
  const limiteInatividade = agora - DIAS_INATIVIDADE * 24 * 60 * 60 * 1000;

  const alunosAtivos = alunos.filter((a) => a.status_assinatura === "ativa");
  const sumidos = alunosAtivos
    .filter((a) => (ultimaAtividade.get(a.id) ?? 0) < limiteInatividade)
    .map((a) => {
      const ultimo = ultimaAtividade.get(a.id);
      const dias = ultimo
        ? Math.floor((agora - ultimo) / (24 * 60 * 60 * 1000))
        : null; // null = nunca teve atividade
      return { aluno: a, dias };
    })
    .sort(
      (x, y) =>
        (y.dias ?? Number.MAX_SAFE_INTEGER) - (x.dias ?? Number.MAX_SAFE_INTEGER)
    );

  const cTurma = consolidar(ops);

  // Top 5 executando: consolidado individual ordenado por lucro
  const opsPorAluno = new Map<string, Operation[]>();
  for (const op of ops) {
    const lista = opsPorAluno.get(op.user_id) ?? [];
    lista.push(op);
    opsPorAluno.set(op.user_id, lista);
  }
  const executando = alunos
    .map((a) => ({ aluno: a, c: consolidar(opsPorAluno.get(a.id) ?? []) }))
    .filter((e) => e.c.totalOperacoes > 0)
    .sort((x, y) => y.c.lucro - x.c.lucro)
    .slice(0, 5);

  return (
    <div>
      <PageHeader
        title="Visão geral"
        description="Sua mentoria em número: quem executa, quem sumiu e quanto a turma está gerando."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Alunos ativos"
          value={String(alunosAtivos.length)}
          hint={`${alunos.length} cadastrados no total`}
        />
        <StatCard
          label="Alunos sumidos"
          value={String(sumidos.length)}
          hint={`sem atividade há ${DIAS_INATIVIDADE}+ dias`}
          className={sumidos.length > 0 ? "border-destructive/40" : undefined}
        />
        <StatCard
          label="Aulas publicadas"
          value={String(totalAulas ?? 0)}
          hint="disponíveis na trilha"
        />
        <StatCard
          label="Lucro total da turma"
          value={brl(cTurma.lucro)}
          hint={`${cTurma.totalOperacoes} operações · ${cTurma.fechadas} fechadas`}
          accent
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Quem está executando */}
        <Card>
          <CardHeader>
            <CardTitle>Quem está executando</CardTitle>
            <CardDescription>
              Top 5 por lucro realizado — resultado registrado, não relato.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {executando.length === 0 ? (
              <EmptyState
                title="Nenhuma operação registrada ainda"
                description="Quando seus alunos registrarem operações, os melhores aparecem aqui."
              />
            ) : (
              <ul className="divide-y">
                {executando.map(({ aluno, c }, i) => (
                  <li key={aluno.id}>
                    <Link
                      href={`/mentor/alunos/${aluno.id}`}
                      className="flex items-center gap-3 py-3 transition-colors hover:bg-accent/50"
                    >
                      <span className="w-5 text-center font-display text-sm font-bold text-muted-foreground">
                        {i + 1}
                      </span>
                      <Avatar className="size-9">
                        {aluno.foto_url && (
                          <AvatarImage src={aluno.foto_url} alt={aluno.nome} />
                        )}
                        <AvatarFallback>{getInitials(aluno.nome)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{aluno.nome}</p>
                        <p className="text-xs text-muted-foreground">
                          {c.totalOperacoes} operações · {c.fechadas} fechadas
                        </p>
                      </div>
                      <p className="font-display text-sm font-bold tabular-nums text-success">
                        {brl(c.lucro)}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Quem sumiu */}
        <Card className={sumidos.length > 0 ? "border-destructive/40" : undefined}>
          <CardHeader>
            <CardTitle>Quem sumiu</CardTitle>
            <CardDescription>
              Alunos ativos sem aula assistida nem operação registrada há{" "}
              {DIAS_INATIVIDADE}+ dias.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {sumidos.length === 0 ? (
              <EmptyState
                title="Ninguém sumiu"
                description="Toda a turma teve atividade nos últimos 14 dias. Turma quente."
              />
            ) : (
              <ul className="divide-y">
                {sumidos.slice(0, 8).map(({ aluno, dias }) => (
                  <li key={aluno.id}>
                    <Link
                      href={`/mentor/alunos/${aluno.id}`}
                      className="flex items-center gap-3 py-3 transition-colors hover:bg-accent/50"
                    >
                      <Avatar className="size-9">
                        {aluno.foto_url && (
                          <AvatarImage src={aluno.foto_url} alt={aluno.nome} />
                        )}
                        <AvatarFallback>{getInitials(aluno.nome)}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">{aluno.nome}</p>
                        <p className="text-xs text-muted-foreground">
                          Fase: {aluno.fase_mentoria}
                        </p>
                      </div>
                      <Badge variant="destructive">
                        {dias === null ? "nunca ativo" : `${dias} dias sem atividade`}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Próximos eventos */}
      <Card className="mt-6">
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div className="flex flex-col gap-1.5">
            <CardTitle>Próximos encontros</CardTitle>
            <CardDescription>O que está marcado na agenda da turma.</CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/mentor/agenda">
              Ver agenda <ArrowRight className="size-4" />
            </Link>
          </Button>
        </CardHeader>
        <CardContent>
          {eventos.length === 0 ? (
            <EmptyState
              title="Nenhum encontro agendado"
              description="Marque o próximo encontro na Agenda — cada aluno recebe um aviso automático."
            />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {eventos.map((ev) => (
                <li
                  key={ev.id}
                  className="rounded-lg border p-4"
                >
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
                    <CalendarDays className="size-3.5" />
                    {formatDateTime(ev.data_hora)}
                  </div>
                  <p className="mt-2 font-medium">{ev.titulo}</p>
                  {ev.descricao && (
                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                      {ev.descricao}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
