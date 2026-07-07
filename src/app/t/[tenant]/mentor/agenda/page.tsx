import { CalendarDays, ExternalLink, PlayCircle, XCircle } from "lucide-react";
import { getTenantBySubdomain } from "@/lib/tenant";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";
import type { EventItem } from "@/lib/types";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import { ConcludeEventDialog, EventCreateDialog } from "@/components/mentor/event-form";
import { cancelarEvento, concluirEvento, criarEvento } from "./actions";

export const metadata = { title: "Agenda" };

const STATUS_BADGE: Record<
  EventItem["status"],
  { label: string; variant: "success" | "warning" | "destructive" | "secondary" }
> = {
  agendado: { label: "Agendado", variant: "warning" },
  ao_vivo: { label: "Ao vivo", variant: "success" },
  concluido: { label: "Concluído", variant: "secondary" },
  cancelado: { label: "Cancelado", variant: "destructive" },
};

export default async function AgendaPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  const tenant = await getTenantBySubdomain(sub);
  const supabase = await createClient();

  const { data } = await supabase
    .from("events")
    .select("*")
    .eq("tenant_id", tenant.id)
    .order("data_hora", { ascending: false });

  const eventos = (data ?? []) as EventItem[];
  const agora = Date.now();
  const proximos = eventos
    .filter(
      (ev) =>
        ["agendado", "ao_vivo"].includes(ev.status) &&
        new Date(ev.data_hora).getTime() >= agora - 60 * 60 * 1000
    )
    .sort(
      (a, b) => new Date(a.data_hora).getTime() - new Date(b.data_hora).getTime()
    );
  const passados = eventos.filter((ev) => !proximos.includes(ev));

  const renderCard = (ev: EventItem, proximo: boolean) => {
    const status = STATUS_BADGE[ev.status];
    return (
      <Card key={ev.id} className={proximo ? "border-primary/30" : undefined}>
        <CardHeader>
          <div className="flex items-start justify-between gap-3">
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="size-4 shrink-0 text-primary" />
              {ev.titulo}
            </CardTitle>
            <Badge variant={status.variant}>{status.label}</Badge>
          </div>
          <CardDescription>{formatDateTime(ev.data_hora)}</CardDescription>
        </CardHeader>
        <CardContent>
          {ev.descricao && (
            <p className="mb-4 text-sm text-muted-foreground">{ev.descricao}</p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {ev.link_reuniao && ev.status !== "cancelado" && (
              <Button variant="outline" size="sm" asChild>
                <a href={ev.link_reuniao} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="size-4" /> Abrir reunião
                </a>
              </Button>
            )}
            {ev.gravacao_url && (
              <Button variant="outline" size="sm" asChild>
                <a href={ev.gravacao_url} target="_blank" rel="noopener noreferrer">
                  <PlayCircle className="size-4" /> Ver gravação
                </a>
              </Button>
            )}
            {["agendado", "ao_vivo"].includes(ev.status) && (
              <>
                <ConcludeEventDialog eventId={ev.id} action={concluirEvento} />
                <form action={cancelarEvento}>
                  <input type="hidden" name="id" value={ev.id} />
                  <Button
                    variant="ghost"
                    size="sm"
                    type="submit"
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <XCircle className="size-4" /> Cancelar
                  </Button>
                </form>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div>
      <PageHeader
        title="Agenda"
        description="Encontros da mentoria — ao marcar, cada aluno ativo recebe um aviso automático."
      >
        <EventCreateDialog action={criarEvento} />
      </PageHeader>

      <section>
        <h2 className="mb-4 font-display text-lg font-bold tracking-tight">
          Próximos encontros
        </h2>
        {proximos.length === 0 ? (
          <EmptyState
            title="Nenhum encontro agendado"
            description="Marque o próximo encontro — a turma inteira é avisada na hora."
          >
            <EventCreateDialog action={criarEvento} />
          </EmptyState>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {proximos.map((ev) => renderCard(ev, true))}
          </div>
        )}
      </section>

      {passados.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 font-display text-lg font-bold tracking-tight">
            Encontros passados
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {passados.map((ev) => renderCard(ev, false))}
          </div>
        </section>
      )}
    </div>
  );
}
