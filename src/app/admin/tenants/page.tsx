import { Pause, Play } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { PLANS } from "@/lib/plans";
import { formatDate } from "@/lib/utils";
import type { Tenant } from "@/lib/types";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { TenantForm } from "@/components/admin/tenant-form";
import { criarTenant, reativarTenant, suspenderTenant } from "./actions";

export const metadata = { title: "Tenants" };

const STATUS_BADGE: Record<
  Tenant["status"],
  { label: string; variant: "success" | "destructive" | "warning" }
> = {
  ativo: { label: "Ativo", variant: "success" },
  suspenso: { label: "Suspenso", variant: "destructive" },
  trial: { label: "Trial", variant: "warning" },
};

/**
 * ─── GESTÃO DE TENANTS ──────────────────────────────────────────────────────
 * Lista todas as mentorias da plataforma com ocupação do plano (alunos ativos
 * vs. limite) e ações de suspensão/reativação. A criação abre um dialog que
 * provisiona tenant + mentor + assinatura em uma única action.
 */
export default async function TenantsPage() {
  const admin = createAdminClient();

  const [{ data: tenantsData }, { data: alunosData }] = await Promise.all([
    admin.from("tenants").select("*").order("criado_em", { ascending: false }),
    admin
      .from("users")
      .select("tenant_id")
      .eq("papel", "aluno")
      .eq("status_assinatura", "ativa"),
  ]);

  const tenants = (tenantsData ?? []) as Tenant[];
  const alunosPorTenant = new Map<string, number>();
  for (const a of (alunosData ?? []) as { tenant_id: string | null }[]) {
    if (!a.tenant_id) continue;
    alunosPorTenant.set(a.tenant_id, (alunosPorTenant.get(a.tenant_id) ?? 0) + 1);
  }

  return (
    <div>
      <PageHeader
        title="Tenants"
        description="Todas as mentorias da plataforma — plano, ocupação e status de cada uma."
      >
        <TenantForm action={criarTenant} />
      </PageHeader>

      <Card>
        <CardContent className="pt-6">
          {tenants.length === 0 ? (
            <EmptyState
              title="Nenhum tenant cadastrado"
              description="Crie o primeiro tenant para colocar uma mentoria no ar."
            >
              <TenantForm action={criarTenant} />
            </EmptyState>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome</TableHead>
                  <TableHead>Subdomínio</TableHead>
                  <TableHead>Domínio próprio</TableHead>
                  <TableHead>Plano</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Alunos</TableHead>
                  <TableHead className="text-right">Criado em</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tenants.map((tenant) => {
                  const status = STATUS_BADGE[tenant.status];
                  const alunosAtivos = alunosPorTenant.get(tenant.id) ?? 0;
                  const limite = PLANS[tenant.plano].limiteAlunos;
                  const lotado = limite !== null && alunosAtivos >= limite;
                  return (
                    <TableRow key={tenant.id}>
                      <TableCell className="font-medium">{tenant.nome}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {tenant.subdominio}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {tenant.dominio_custom ?? "—"}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">
                          {PLANS[tenant.plano].nome}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </TableCell>
                      <TableCell
                        className={
                          lotado ? "text-right text-destructive" : "text-right"
                        }
                      >
                        {alunosAtivos} / {limite ?? "∞"}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {formatDate(tenant.criado_em)}
                      </TableCell>
                      <TableCell className="text-right">
                        {tenant.status === "suspenso" ? (
                          <form action={reativarTenant} className="inline-flex">
                            <input type="hidden" name="id" value={tenant.id} />
                            <Button
                              variant="outline"
                              size="sm"
                              type="submit"
                              title="Reativar tenant"
                            >
                              <Play className="size-4" /> Reativar
                            </Button>
                          </form>
                        ) : (
                          <form action={suspenderTenant} className="inline-flex">
                            <input type="hidden" name="id" value={tenant.id} />
                            <Button
                              variant="ghost"
                              size="sm"
                              type="submit"
                              title="Suspender tenant"
                              className="text-muted-foreground hover:text-destructive"
                            >
                              <Pause className="size-4" /> Suspender
                            </Button>
                          </form>
                        )}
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
