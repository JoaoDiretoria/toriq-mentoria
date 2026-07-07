import { createAdminClient } from "@/lib/supabase/admin";
import { PLANS } from "@/lib/plans";
import { brl, formatDate } from "@/lib/utils";
import type { Subscription, Tenant } from "@/lib/types";
import { PageHeader } from "@/components/shared/page-header";
import { StatCard } from "@/components/shared/stat-card";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

export const metadata = { title: "Assinaturas" };

const SUB_STATUS_BADGE: Record<
  Subscription["status"],
  { label: string; variant: "success" | "warning" | "destructive" | "secondary" }
> = {
  ativa: { label: "Ativa", variant: "success" },
  atrasada: { label: "Atrasada", variant: "warning" },
  cancelada: { label: "Cancelada", variant: "destructive" },
  trial: { label: "Trial", variant: "secondary" },
};

/**
 * ─── BILLING DO SAAS ────────────────────────────────────────────────────────
 * Receita recorrente dos tenants: MRR normalizado (anual → /12), projeção
 * anual e ticket médio, com a lista completa de assinaturas por tenant.
 */
export default async function AssinaturasPage() {
  const admin = createAdminClient();

  const [{ data: subsData }, { data: tenantsData }] = await Promise.all([
    admin
      .from("subscriptions")
      .select("*")
      .order("inicio", { ascending: false }),
    admin.from("tenants").select("id, nome, subdominio"),
  ]);

  const subs = (subsData ?? []) as Subscription[];
  const tenants = (tenantsData ?? []) as Pick<
    Tenant,
    "id" | "nome" | "subdominio"
  >[];
  const tenantPorId = new Map(tenants.map((t) => [t.id, t]));

  const ativas = subs.filter((s) => s.status === "ativa");
  const mrr = ativas.reduce(
    (acc, s) => acc + (s.ciclo === "anual" ? Number(s.valor) / 12 : Number(s.valor)),
    0
  );
  const arr = mrr * 12;
  const ticketMedio = ativas.length > 0 ? mrr / ativas.length : 0;

  return (
    <div>
      <PageHeader
        title="Assinaturas"
        description="O billing do SaaS: receita recorrente e todas as assinaturas dos tenants."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="MRR"
          value={brl(mrr)}
          hint="Receita recorrente mensal normalizada"
          accent
        />
        <StatCard
          label="ARR projetado"
          value={brl(arr)}
          hint="Projeção anual sobre o MRR atual"
        />
        <StatCard
          label="Assinaturas ativas"
          value={String(ativas.length)}
          hint={`${subs.length} assinaturas no total`}
        />
        <StatCard
          label="Ticket médio"
          value={brl(ticketMedio)}
          hint="MRR médio por assinatura ativa"
        />
      </div>

      <Card className="mt-6">
        <CardContent className="pt-6">
          {subs.length === 0 ? (
            <EmptyState
              title="Nenhuma assinatura registrada"
              description="As assinaturas são criadas junto com cada tenant."
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tenant</TableHead>
                  <TableHead>Plano</TableHead>
                  <TableHead className="text-right">Valor</TableHead>
                  <TableHead>Ciclo</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Início</TableHead>
                  <TableHead className="text-right">Próxima cobrança</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subs.map((sub) => {
                  const tenant = tenantPorId.get(sub.tenant_id);
                  const status = SUB_STATUS_BADGE[sub.status];
                  return (
                    <TableRow key={sub.id}>
                      <TableCell>
                        <span className="font-medium">
                          {tenant?.nome ?? "Tenant removido"}
                        </span>
                        {tenant && (
                          <span className="block text-xs text-muted-foreground">
                            {tenant.subdominio}
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{PLANS[sub.plano].nome}</Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {brl(Number(sub.valor))}
                      </TableCell>
                      <TableCell className="capitalize text-muted-foreground">
                        {sub.ciclo}
                      </TableCell>
                      <TableCell>
                        <Badge variant={status.variant}>{status.label}</Badge>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {formatDate(sub.inicio)}
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {sub.proxima_cobranca
                          ? formatDate(sub.proxima_cobranca)
                          : "—"}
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
