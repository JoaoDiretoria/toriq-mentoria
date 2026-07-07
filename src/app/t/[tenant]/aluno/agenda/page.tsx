import { BellRing, PlayCircle, Radio, Video, VideoOff } from "lucide-react";
import { getTenantBySubdomain } from "@/lib/tenant";
import { getSessionProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/utils";
import type { EventItem } from "@/lib/types";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const metadata = { title: "Agenda" };

/** Bloco de data em destaque (dia grande + mês) para o card do evento. */
function DataDestaque({ dataHora }: { dataHora: string }) {
  const d = new Date(dataHora);
  const dia = new Intl.DateTimeFormat("pt-BR", { day: "2-digit" }).format(d);
  const mes = new Intl.DateTimeFormat("pt-BR", { month: "short" })
    .format(d)
    .replace(".", "");
  return (
    <div className="flex size-16 shrink-0 flex-col items-center justify-center rounded-xl border bg-primary/8">
      <span className="font-display text-2xl font-bold leading-none text-primary">
        {dia}
      </span>
      <span className="mt-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
        {mes}
      </span>
    </div>
  );
}

/**
 * ─── AGENDA DE ENCONTROS ────────────────────────────────────────────────────
 * Próximos encontros com link direto para a sala; encontros passados viram
 * cards de gravação quando o mentor publica a `gravacao_url`.
 */
export default async function AgendaPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  const tenant = await getTenantBySubdomain(sub);
  await getSessionProfile(); // layout já garante papel aluno; mantém o request deduplicado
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
        ev.status === "ao_vivo" ||
        (ev.status === "agendado" && new Date(ev.data_hora).getTime() >= agora)
    )
    .sort(
      (a, b) =>
        new Date(a.data_hora).getTime() - new Date(b.data_hora).getTime()
    );
  const anteriores = eventos.filter((ev) => ev.status === "concluido");

  return (
    <div>
      <PageHeader
        title="Agenda"
        description="Encontros ao vivo da mentoria — e as gravações de quem não pôde estar lá."
      />

      {/* Próximos */}
      <section>
        <h2 className="mb-4 font-display text-lg font-bold tracking-tight">
          Próximos
        </h2>
        {proximos.length === 0 ? (
          <EmptyState
            title="Nenhum encontro agendado"
            description="Assim que o mentor marcar o próximo encontro, ele aparece aqui."
          />
        ) : (
          <div className="grid gap-4">
            {proximos.map((ev) => (
              <Card key={ev.id}>
                <CardContent className="flex flex-wrap items-center gap-4 p-5">
                  <DataDestaque dataHora={ev.data_hora} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium">{ev.titulo}</p>
                      {ev.status === "ao_vivo" && (
                        <Badge variant="destructive">
                          <Radio className="mr-1 size-3" /> Ao vivo agora
                        </Badge>
                      )}
                    </div>
                    {ev.descricao && (
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {ev.descricao}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDateTime(ev.data_hora)}
                    </p>
                  </div>
                  <div className="flex flex-col items-start gap-1.5 sm:items-end">
                    {ev.link_reuniao && (
                      <Button asChild>
                        <a
                          href={ev.link_reuniao}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Video className="size-4" /> Entrar na reunião
                        </a>
                      </Button>
                    )}
                    <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <BellRing className="size-3" />
                      Você recebe aviso 24h e 1h antes
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Anteriores */}
      <section className="mt-10">
        <h2 className="mb-4 font-display text-lg font-bold tracking-tight">
          Anteriores
        </h2>
        {anteriores.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Nenhum encontro realizado ainda.
          </p>
        ) : (
          <div className="grid gap-4">
            {anteriores.map((ev) => (
              <Card key={ev.id} className={ev.gravacao_url ? "" : "opacity-80"}>
                <CardContent className="flex flex-wrap items-center gap-4 p-5">
                  <DataDestaque dataHora={ev.data_hora} />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{ev.titulo}</p>
                    {ev.descricao && (
                      <p className="mt-0.5 text-sm text-muted-foreground">
                        {ev.descricao}
                      </p>
                    )}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDateTime(ev.data_hora)}
                    </p>
                  </div>
                  {ev.gravacao_url ? (
                    <Button asChild variant="secondary">
                      <a
                        href={ev.gravacao_url}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <PlayCircle className="size-4" /> Assistir gravação
                      </a>
                    </Button>
                  ) : (
                    <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
                      <VideoOff className="size-4" /> Sem gravação
                    </span>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
