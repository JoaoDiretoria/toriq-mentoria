import { Megaphone } from "lucide-react";
import { getTenantBySubdomain } from "@/lib/tenant";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";
import type { AppNotification } from "@/lib/types";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import { AvisoForm } from "@/components/mentor/aviso-form";
import { enviarAviso } from "./actions";

export const metadata = { title: "Avisos" };

interface AvisoAgrupado {
  titulo: string;
  mensagem: string;
  criadoEm: string;
  alcancados: number;
}

/**
 * Agrupa as notifications (uma por aluno) em "disparos": mesmo título +
 * mensagem enviados no mesmo minuto = um aviso, com o total de alcançados.
 */
function agruparAvisos(notifs: AppNotification[]): AvisoAgrupado[] {
  const grupos = new Map<string, AvisoAgrupado>();
  for (const n of notifs) {
    const minuto = n.criado_em.slice(0, 16); // aproxima pelo minuto
    const chave = `${n.titulo}|${n.mensagem}|${minuto}`;
    const grupo = grupos.get(chave);
    if (grupo) {
      grupo.alcancados += 1;
      if (n.criado_em > grupo.criadoEm) grupo.criadoEm = n.criado_em;
    } else {
      grupos.set(chave, {
        titulo: n.titulo,
        mensagem: n.mensagem,
        criadoEm: n.criado_em,
        alcancados: 1,
      });
    }
  }
  return [...grupos.values()].sort((a, b) => (a.criadoEm < b.criadoEm ? 1 : -1));
}

export default async function AvisosPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  const tenant = await getTenantBySubdomain(sub);
  const supabase = await createClient();

  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("tenant_id", tenant.id)
    .order("criado_em", { ascending: false })
    .limit(500);

  const avisos = agruparAvisos((data ?? []) as AppNotification[]).slice(0, 20);

  return (
    <div>
      <PageHeader
        title="Avisos"
        description="Fale com a turma inteira de uma vez — o aviso aparece na área de cada aluno ativo."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Novo aviso</CardTitle>
            <CardDescription>
              Enviado imediatamente para todos os alunos com assinatura ativa.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AvisoForm action={enviarAviso} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Últimos avisos enviados</CardTitle>
            <CardDescription>
              Histórico dos disparos e quantos alunos foram alcançados.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {avisos.length === 0 ? (
              <EmptyState
                title="Nenhum aviso enviado ainda"
                description="Avisos de encontros marcados também aparecem aqui."
              />
            ) : (
              <ul className="divide-y">
                {avisos.map((aviso, i) => (
                  <li key={i} className="py-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="flex items-center gap-2 text-sm font-medium">
                        <Megaphone className="size-4 shrink-0 text-primary" />
                        {aviso.titulo}
                      </p>
                      <Badge variant="secondary" className="shrink-0">
                        {aviso.alcancados}{" "}
                        {aviso.alcancados === 1 ? "aluno" : "alunos"}
                      </Badge>
                    </div>
                    <p className="mt-1 line-clamp-2 pl-6 text-sm text-muted-foreground">
                      {aviso.mensagem}
                    </p>
                    <p className="mt-1 pl-6 text-xs text-muted-foreground">
                      {formatDateTime(aviso.criadoEm)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
