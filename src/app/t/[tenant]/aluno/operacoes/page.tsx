import { Trash2 } from "lucide-react";
import { getTenantBySubdomain } from "@/lib/tenant";
import { getSessionProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { consolidar, serieMensal } from "@/lib/operations";
import { brl } from "@/lib/utils";
import type { Operation, OperationField } from "@/lib/types";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { OperationForm, CloseOperationForm } from "@/components/operations/operation-form";
import { OperationsChart } from "@/components/operations/operations-chart";
import { OperationsTable } from "@/components/operations/operations-table";
import { criarOperacao, fecharOperacao, excluirOperacao } from "./actions";

export const metadata = { title: "Painel de Operações" };

/**
 * ─── PAINEL DE OPERAÇÕES (visão do aluno) ───────────────────────────────────
 * O diferencial da plataforma: resultado em NÚMERO, não em sensação.
 * Campos do formulário/tabela vêm de `operation_fields` (config do mentor);
 * o consolidado e a evolução vêm das colunas fixas de investido/retorno.
 */
export default async function OperacoesPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  const tenant = await getTenantBySubdomain(sub);
  const profile = (await getSessionProfile())!;
  const supabase = await createClient();

  const [{ data: fieldsData }, { data: opsData }, { data: diag }] =
    await Promise.all([
      supabase
        .from("operation_fields")
        .select("*")
        .eq("tenant_id", tenant.id)
        .order("ordem"),
      supabase
        .from("operations")
        .select("*")
        .eq("user_id", profile.id)
        .order("criado_em", { ascending: false }),
      supabase
        .from("diagnostics")
        .select("respostas_json")
        .eq("user_id", profile.id)
        .maybeSingle(),
    ]);

  const fields = (fieldsData ?? []) as OperationField[];
  const ops = (opsData ?? []) as Operation[];
  const c = consolidar(ops);

  // Linha de base do diagnóstico inicial → régua da evolução
  const baseline = Number(
    (diag?.respostas_json as Record<string, unknown> | undefined)?.[
      "faturamento_mensal"
    ] ?? 0
  );
  const mediaLucroMensal =
    c.fechadas > 0 ? c.lucro / Math.max(1, new Set(ops.map((o) => new Date(o.criado_em).getMonth())).size) : 0;
  const evolucao =
    baseline > 0 ? ((mediaLucroMensal - baseline) / baseline) * 100 : null;

  return (
    <div>
      <PageHeader
        title="Painel de Operações"
        description="Registre cada operação e acompanhe seu resultado consolidado — em número, não em sensação."
      >
        <OperationForm fields={fields} action={criarOperacao} />
      </PageHeader>

      {/* Consolidado */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total investido" value={brl(c.investido)} hint={`${c.totalOperacoes} operações registradas`} />
        <StatCard label="Retorno acumulado" value={brl(c.retorno)} hint={`${c.fechadas} fechadas · ${c.emAndamento} em andamento`} />
        <StatCard label="Lucro realizado" value={brl(c.lucro)} hint={`média de ${brl(c.lucroMedioPorOperacao)} por operação`} accent />
        <StatCard
          label="Margem média"
          value={`${c.margemMedia.toFixed(1)}%`}
          hint={
            evolucao === null
              ? "Preencha o diagnóstico para medir evolução"
              : `${evolucao >= 0 ? "+" : ""}${evolucao.toFixed(0)}% vs. linha de base (${brl(baseline)}/mês)`
          }
        />
      </div>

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

      {/* Histórico */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Minhas operações</CardTitle>
        </CardHeader>
        <CardContent>
          {ops.length === 0 ? (
            <EmptyState
              title="Nenhuma operação registrada ainda"
              description="Sua primeira operação registrada é o primeiro número da sua evolução."
            >
              <OperationForm fields={fields} action={criarOperacao} />
            </EmptyState>
          ) : (
            <OperationsTable
              operations={ops}
              fields={fields}
              actions={(op) => (
                <div className="flex items-center justify-end gap-2">
                  {Number(op.valor_retorno) === 0 && (
                    <CloseOperationForm operationId={op.id} action={fecharOperacao} />
                  )}
                  <form action={excluirOperacao}>
                    <input type="hidden" name="id" value={op.id} />
                    <Button
                      variant="ghost"
                      size="icon"
                      type="submit"
                      title="Excluir operação"
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </form>
                </div>
              )}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
