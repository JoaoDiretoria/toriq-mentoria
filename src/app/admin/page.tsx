import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { PLANS } from "@/lib/plans";
import { brl, formatDate } from "@/lib/utils";
import type { Subscription, Tenant } from "@/lib/types";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

export const metadata = { title: "Visão geral" };

const TENANT_STATUS_BADGE: Record<
  Tenant["status"],
  { label: string; variant: "success" | "destructive" | "warning" }
> = {
  ativo: { label: "Ativo", variant: "success" },
  suspenso: { label: "Suspenso", variant: "destructive" },
  trial: { label: "Trial", variant: "warning" },
};

/**
 * ─── VISÃO GERAL DO SAAS ────────────────────────────────────────────────────
 * Métricas globais de todos os tenants. Usa o client service-role (sem RLS):
 * o layout já garantiu que só o super_admin chega aqui, e as agregações
 * cruzam todos os tenants — exatamente o caso de uso do admin client.
 */
export default async function AdminDashboardPage() {
  const admin = createAdminClient();

  const [{ data: tenantsData }, { data: subsData }, { data: alunosData }] =
    await Promise.all([
      admin
        .from("tenants")
        .select("*")
        .order("criado_em", { ascending: false }),
      admin.from("subscriptions").select("*"),
      admin
        .from("users")
        .select("tenant_id")
        .eq("papel", "aluno")
        .eq("status_assinatura", "ativa"),
    ]);

  const tenants = (tenantsData ?? []) as Tenant[];
  const subs = (subsData ?? []) as Subscription[];
  const alunos = (alunosData ?? []) as { tenant_id: string | null }[];

  // MRR: assinaturas ativas normalizadas para o mês (anual → valor/12)
  const mrr = subs
    .filter((s) => s.status === "ativa")
    .reduce(
      (acc, s) => acc + (s.ciclo === "anual" ? Number(s.valor) / 12 : Number(s.valor)),
      0
    );

  const tenantsAtivos = tenants.filter((t) => t.status === "ativo").length;
  const totalAlunos = alunos.length;
  const canceladas = subs.filter((s) => s.status === "cancelada").length;
  const churn = subs.length > 0 ? (canceladas / subs.length) * 100 : 0;

  // Alunos ativos por tenant (para a tabela de recentes)
  const alunosPorTenant = new Map<string, number>();
  for (const a of alunos) {
    if (!a.tenant_id) continue;
    alunosPorTenant.set(a.tenant_id, (alunosPorTenant.get(a.tenant_id) ?? 0) + 1);
  }

  const recentes = tenants.slice(0, 5);

  return (
    <div>
      <PageHeader
        title="Visão geral"
        description="O pulso do negócio: receita recorrente, base de tenants e alunos ativos em toda a plataforma."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="MRR"
          value={brl(mrr)}
          hint="Receita recorrente mensal (assinaturas ativas)"
          accent
        />
        <StatCard
          label="Tenants ativos"
          value={`${tenantsAtivos} / ${tenants.length}`}
          hint="Mentorias ativas vs. total cadastrado"
        />
        <StatCard
          label="Alunos ativos"
          value={String(totalAlunos)}
          hint="Alunos com assinatura ativa em todos os tenants"
        />
        <StatCard
          label="Churn"
          value={`${churn.toFixed(1)}%`}
          hint={`${canceladas} de ${subs.length} assinaturas canceladas`}
        />
      </div>

      <Card className="mt-6">
        <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle>Tenants recentes</CardTitle>
            <CardDescription>
              Últimas mentorias cadastradas na plataforma
            </CardDescription>
          </div>
          <Button variant="outline" size="sm" asChild>
            <Link href="/admin/tenants">Ver todos</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {recentes.length === 0 ? (
            <EmptyState
              title="Nenhum tenant cadastrado ainda"
              description="Crie o primeiro tenant para colocar uma mentoria no ar."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Subdomínio</TableHead>
                  <TableHead>Plano</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Alunos</TableHead>
                  <TableHead className="text-right">Criado em</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recentes.map((tenant) => {
                  const status = TENANT_STATUS_BADGE[tenant.status];
                  return (
                    <TableRow key={tenant.id}>
                      <TableCell className="font-medium">{tenant.nome}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {tenant.subdominio}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {PLANS[tenant.plano].nome}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        {alunosPorTenant.get(tenant.id) ?? 0}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {formatDate(tenant.criado_em)}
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
