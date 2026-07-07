import { CheckCircle2 } from "lucide-react";
import { getTenantBySubdomain } from "@/lib/tenant";
import { getSessionProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { brl, formatDate } from "@/lib/utils";
import type { Diagnostic } from "@/lib/types";
import { PageHeader } from "@/components/shared/page-header";
import { SubmitButton } from "@/components/shared/submit-button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { salvarDiagnostico } from "./actions";

export const metadata = { title: "Diagnóstico inicial" };

/**
 * ─── DIAGNÓSTICO INICIAL ────────────────────────────────────────────────────
 * A linha de base do aluno: os números de HOJE viram a régua contra a qual o
 * Painel de Operações mede a evolução de amanhã.
 */
export default async function DiagnosticoPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  await getTenantBySubdomain(sub);
  const profile = (await getSessionProfile())!;
  const supabase = await createClient();

  const { data } = await supabase
    .from("diagnostics")
    .select("*")
    .eq("user_id", profile.id)
    .maybeSingle();
  const diagnostico = (data as Diagnostic | null) ?? null;
  const r = diagnostico?.respostas_json ?? {};

  const respostaNum = (campo: string) => {
    const v = Number(r[campo] ?? NaN);
    return Number.isNaN(v) ? undefined : v;
  };
  const respostaTexto = (campo: string) =>
    r[campo] !== undefined ? String(r[campo]) : undefined;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Diagnóstico inicial"
        description="Seu diagnóstico vira sua linha de base para medir evolução — responda com os números reais de hoje."
      />

      {/* Linha de base já registrada */}
      {diagnostico && (
        <Card className="mb-6 border-primary/40 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <CheckCircle2 className="size-5 text-primary" />
              Linha de base registrada em {formatDate(diagnostico.criado_em)}
            </CardTitle>
            <CardDescription>
              Estas são as respostas que servem de régua para sua evolução.
              Você pode atualizá-las no formulário abaixo — a linha de base
              anterior será substituída.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-3 sm:grid-cols-3">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Faturamento mensal
                </dt>
                <dd className="mt-1 font-display text-lg font-bold">
                  {brl(respostaNum("faturamento_mensal") ?? 0)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Operações por mês
                </dt>
                <dd className="mt-1 font-display text-lg font-bold">
                  {respostaNum("operacoes_por_mes") ?? 0}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Capital disponível
                </dt>
                <dd className="mt-1 font-display text-lg font-bold">
                  {brl(respostaNum("capital_disponivel") ?? 0)}
                </dd>
              </div>
              <div className="sm:col-span-3">
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Principal dificuldade
                </dt>
                <dd className="mt-1 text-sm">
                  {respostaTexto("principal_dificuldade") || "—"}
                </dd>
              </div>
              <div className="sm:col-span-3">
                <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Meta para 6 meses
                </dt>
                <dd className="mt-1 text-sm">
                  {respostaTexto("meta_6_meses") || "—"}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>
            {diagnostico ? "Atualizar diagnóstico" : "Como você está hoje?"}
          </CardTitle>
          <CardDescription>
            Sem julgamento e sem número bonito: quanto mais real, mais precisa
            fica a medição da sua evolução.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form action={salvarDiagnostico} className="grid gap-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="faturamento_mensal">
                  Faturamento mensal atual (R$)
                </Label>
                <Input
                  id="faturamento_mensal"
                  name="faturamento_mensal"
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  defaultValue={respostaNum("faturamento_mensal")}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="operacoes_por_mes">Operações por mês</Label>
                <Input
                  id="operacoes_por_mes"
                  name="operacoes_por_mes"
                  type="number"
                  step="1"
                  min="0"
                  required
                  defaultValue={respostaNum("operacoes_por_mes")}
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="capital_disponivel">
                Capital disponível para operar (R$)
              </Label>
              <Input
                id="capital_disponivel"
                name="capital_disponivel"
                type="number"
                step="0.01"
                min="0"
                required
                defaultValue={respostaNum("capital_disponivel")}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="principal_dificuldade">
                Qual sua principal dificuldade hoje?
              </Label>
              <Textarea
                id="principal_dificuldade"
                name="principal_dificuldade"
                rows={4}
                required
                placeholder="Ex.: não sei precificar, falta de constância, medo de investir..."
                defaultValue={respostaTexto("principal_dificuldade")}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="meta_6_meses">Sua meta para os próximos 6 meses</Label>
              <Input
                id="meta_6_meses"
                name="meta_6_meses"
                type="text"
                required
                placeholder="Ex.: faturar R$ 30 mil/mês com 10 operações"
                defaultValue={respostaTexto("meta_6_meses")}
              />
            </div>
            <SubmitButton>
              {diagnostico ? "Atualizar linha de base" : "Registrar linha de base"}
            </SubmitButton>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
