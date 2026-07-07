import Link from "next/link";
import { getTenantBySubdomain } from "@/lib/tenant";
import { createClient } from "@/lib/supabase/server";
import { PLANS } from "@/lib/plans";
import { formatDate, getInitials } from "@/lib/utils";
import type { UserProfile } from "@/lib/types";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { AlunoCreateDialog, AlunoRowActions } from "@/components/mentor/aluno-form";
import { alterarFaseAluno, alterarStatusAluno, criarAluno } from "./actions";

export const metadata = { title: "Alunos" };

const STATUS_BADGE: Record<
  UserProfile["status_assinatura"],
  { label: string; variant: "success" | "warning" | "destructive" | "secondary" }
> = {
  ativa: { label: "Ativa", variant: "success" },
  inadimplente: { label: "Inadimplente", variant: "warning" },
  cancelada: { label: "Cancelada", variant: "secondary" },
  revogada: { label: "Revogada", variant: "destructive" },
};

export default async function AlunosPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  const tenant = await getTenantBySubdomain(sub);
  const supabase = await createClient();

  const [
    { data: alunosData },
    { count: totalAulas },
    { data: progressData },
    { data: opsData },
  ] = await Promise.all([
    supabase
      .from("users")
      .select("*")
      .eq("tenant_id", tenant.id)
      .eq("papel", "aluno")
      .order("nome"),
    supabase
      .from("lessons")
      .select("id", { count: "exact", head: true })
      .eq("tenant_id", tenant.id),
    supabase
      .from("lesson_progress")
      .select("user_id, concluida, atualizado_em")
      .eq("tenant_id", tenant.id),
    supabase
      .from("operations")
      .select("user_id, criado_em")
      .eq("tenant_id", tenant.id),
  ]);

  const alunos = (alunosData ?? []) as UserProfile[];
  const progresso = (progressData ?? []) as {
    user_id: string;
    concluida: boolean;
    atualizado_em: string;
  }[];
  const ops = (opsData ?? []) as { user_id: string; criado_em: string }[];

  // Agregados por aluno: aulas concluídas, nº de operações, última atividade
  const concluidasPorAluno = new Map<string, number>();
  const ultimaAtividade = new Map<string, number>();
  for (const p of progresso) {
    if (p.concluida) {
      concluidasPorAluno.set(p.user_id, (concluidasPorAluno.get(p.user_id) ?? 0) + 1);
    }
    const t = new Date(p.atualizado_em).getTime();
    if (t > (ultimaAtividade.get(p.user_id) ?? 0)) ultimaAtividade.set(p.user_id, t);
  }
  const opsPorAluno = new Map<string, number>();
  for (const op of ops) {
    opsPorAluno.set(op.user_id, (opsPorAluno.get(op.user_id) ?? 0) + 1);
    const t = new Date(op.criado_em).getTime();
    if (t > (ultimaAtividade.get(op.user_id) ?? 0)) ultimaAtividade.set(op.user_id, t);
  }

  const ativos = alunos.filter((a) => a.status_assinatura === "ativa").length;
  const limite = PLANS[tenant.plano].limiteAlunos;

  return (
    <div>
      <PageHeader
        title="Alunos"
        description={
          limite === null
            ? `${ativos} alunos ativos · plano ${PLANS[tenant.plano].nome} (ilimitado)`
            : `${ativos} de ${limite} alunos ativos no plano ${PLANS[tenant.plano].nome}`
        }
      >
        <AlunoCreateDialog action={criarAluno} />
      </PageHeader>

      <Card>
        <CardContent className="p-0">
          {alunos.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="Nenhum aluno cadastrado"
                description="Cadastre o primeiro aluno para liberar o acesso à sua mentoria."
              >
                <AlunoCreateDialog action={criarAluno} />
              </EmptyState>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Aluno</TableHead>
                  <TableHead>Fase</TableHead>
                  <TableHead>Assinatura</TableHead>
                  <TableHead className="min-w-[160px]">Progresso da trilha</TableHead>
                  <TableHead className="text-right">Operações</TableHead>
                  <TableHead>Última atividade</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {alunos.map((aluno) => {
                  const concluidas = concluidasPorAluno.get(aluno.id) ?? 0;
                  const pct =
                    (totalAulas ?? 0) > 0
                      ? Math.round((concluidas / (totalAulas ?? 1)) * 100)
                      : 0;
                  const ultimo = ultimaAtividade.get(aluno.id);
                  const status = STATUS_BADGE[aluno.status_assinatura];
                  return (
                    <TableRow key={aluno.id}>
                      <TableCell>
                        <Link
                          href={`/mentor/alunos/${aluno.id}`}
                          className="flex items-center gap-3 hover:underline"
                        >
                          <Avatar className="size-9">
                            {aluno.foto_url && (
                              <AvatarImage src={aluno.foto_url} alt={aluno.nome} />
                            )}
                            <AvatarFallback>{getInitials(aluno.nome)}</AvatarFallback>
                          </Avatar>
                          <span className="min-w-0">
                            <span className="block truncate font-medium">
                              {aluno.nome}
                            </span>
                            <span className="block truncate text-xs text-muted-foreground">
                              {aluno.email}
                            </span>
                          </span>
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{aluno.fase_mentoria}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress value={pct} className="w-24" />
                          <span className="text-xs tabular-nums text-muted-foreground">
                            {pct}%
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {opsPorAluno.get(aluno.id) ?? 0}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-muted-foreground">
                        {ultimo ? formatDate(new Date(ultimo)) : "—"}
                      </TableCell>
                      <TableCell>
                        <AlunoRowActions
                          aluno={{
                            id: aluno.id,
                            status_assinatura: aluno.status_assinatura,
                            fase_mentoria: aluno.fase_mentoria,
                          }}
                          alterarStatus={alterarStatusAluno}
                          alterarFase={alterarFaseAluno}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
