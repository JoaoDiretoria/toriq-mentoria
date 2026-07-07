import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getTenantBySubdomain } from "@/lib/tenant";
import { createClient } from "@/lib/supabase/server";
import { consolidar, serieMensal } from "@/lib/operations";
import { brl, formatDate, getInitials } from "@/lib/utils";
import type { Operation, OperationField, UserProfile } from "@/lib/types";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { OperationsChart } from "@/components/operations/operations-chart";
import { OperationsTable } from "@/components/operations/operations-table";

export const metadata = { title: "Detalhe do aluno" };

const STATUS_BADGE: Record<
  UserProfile["status_assinatura"],
  { label: string; variant: "success" | "warning" | "destructive" | "secondary" }
> = {
  ativa: { label: "Assinatura ativa", variant: "success" },
  inadimplente: { label: "Inadimplente", variant: "warning" },
  cancelada: { label: "Cancelada", variant: "secondary" },
  revogada: { label: "Acesso revogado", variant: "destructive" },
};

/**
 * ─── RAIO-X DO ALUNO ────────────────────────────────────────────────────────
 * A mesma régua do painel do aluno (consolidar/serieMensal), agora na visão
 * do mentor: execução real, evolução e linha de base do diagnóstico.
 */
export default async function AlunoDetalhePage({
  params,
}: {
  params: Promise<{ tenant: string; id: string }>;
}) {
  const { tenant: sub, id } = await params;
  const tenant = await getTenantBySubdomain(sub);
  const supabase = await createClient();

  const [
    { data: alunoData },
    { data: opsData },
    { data: fieldsData },
    { count: totalAulas },
    { count: aulasConcluidas },
    { data: diag },
  ] = await Promise.all([
    supabase
      .from("users")
      .select("*")
      .eq("id", id)
      .eq("tenant_id", tenant.id)
      .eq("papel", "aluno")
      .maybeSingle(),
    supabase
      .from("operations")
      .select("*")
      .eq("tenant_id", tenant.id)
      .eq("user_id", id)
      .order("criado_em", { ascending: false }),
    supabase
      .from("operation_fields")
      .select("*")
      .eq("tenant_id", tenant.id)
      .order("ordem"),
    supabase
      .from("lessons")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", tenant.id),
    supabase
      .from("lesson_progress")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", tenant.id)
      .eq("user_id", id)
      .eq("concluida", true),
    supabase
      .from("diagnostics")
      .select("respostas_json, criado_em")
      .eq("user_id", id)
      .maybeSingle(),
  ]);

  const aluno = alunoData as UserProfile | null;
  if (!aluno) notFound();

  const ops = (opsData ?? []) as Operation[];
  const fields = (fieldsData ?? []) as OperationField[];
  const c = consolidar(ops);
  const status = STATUS_BADGE[aluno.status_assinatura];

  const pctTrilha =
    (totalAulas ?? 0) > 0
      ? Math.round(((aulasConcluidas ?? 0) / (totalAulas ?? 1)) * 100)
      : 0;

  const respostas = (diag?.respostas_json ?? null) as Record<
    string,
    string | number
  > | null;

  return (
    <div>
      {/* Cabeçalho */}
      <div className="mb-8">
        <Button variant="ghost" size="sm" asChild className="-ml-2 mb-4">
          <Link href="/mentor/alunos">
            <ArrowLeft className="size-4" /> Voltar para alunos
          </Link>
        </Button>
        <div className="flex flex-wrap items-center gap-4">
          <Avatar className="size-16">
            {aluno.foto_url && <AvatarImage src={aluno.foto_url} alt={aluno.nome} />}
            <AvatarFallback className="text-lg">
              {getInitials(aluno.nome)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <h1 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">
              {aluno.nome}
            </h1>
            <p className="text-sm text-muted-foreground">{aluno.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">Fase: {aluno.fase_mentoria}</Badge>
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>
        </div>
      </div>

      {/* Consolidado do aluno */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total investido"
          value={brl(c.investido)}
          hint={`${c.totalOperacoes} operações registradas`}
        />
        <StatCard
          label="Retorno acumulado"
          value={brl(c.retorno)}
          hint={`${c.fechadas} fechadas · ${c.emAndamento} em andamento`}
        />
        <StatCard
          label="Lucro realizado"
          value={brl(c.lucro)}
          hint={`média de ${brl(c.lucroMedioPorOperacao)} por operação`}
          accent
        />
        <StatCard
          label="Margem média"
          value={`${c.margemMedia.toFixed(1)}%`}
          hint="sobre o capital das operações fechadas"
        />
      </div>

      {/* Progresso da trilha */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Progresso da trilha</CardTitle>
          <CardDescription>
            {aulasConcluidas ?? 0} de {totalAulas ?? 0} aulas concluídas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <Progress value={pctTrilha} className="flex-1" />
            <span className="font-display text-sm font-bold tabular-nums">
              {pctTrilha}%
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Evolução */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Evolução dos últimos 6 meses</CardTitle>
          <CardDescription>
            Lucro realizado (linha cheia) × capital investido (tracejada)
          </CardDescription>
        </CardHeader>
        <CardContent>
          <OperationsChart data={serieMensal(ops)} />
        </CardContent>
      </Card>

      {/* Operações */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Operações registradas</CardTitle>
        </CardHeader>
        <CardContent>
          {ops.length === 0 ? (
            <EmptyState
              title="Nenhuma operação registrada"
              description="Este aluno ainda não registrou nenhuma operação no painel."
            />
          ) : (
            <OperationsTable operations={ops} fields={fields} />
          )}
        </CardContent>
      </Card>

      {/* Diagnóstico inicial */}
      {respostas && Object.keys(respostas).length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Diagnóstico inicial</CardTitle>
            <CardDescription>
              Linha de base respondida em {diag?.criado_em ? formatDate(diag.criado_em) : "—"}
              {" "}— é contra ela que a evolução é medida.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {Object.entries(respostas).map(([chave, valor]) => (
                <div key={chave} className="border-b pb-2">
                  <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    {chave.replaceAll("_", " ")}
                  </dt>
                  <dd className="mt-0.5 text-sm">{String(valor)}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
