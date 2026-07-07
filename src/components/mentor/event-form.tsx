"use client";

import * as React from "react";
import { CalendarPlus, CheckCircle2 } from "lucide-react";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/shared/submit-button";

type Action = (formData: FormData) => Promise<{ erro?: string; ok?: boolean }>;

/** Dialog de criação de encontro (a action avisa todos os alunos ativos). */
export function EventCreateDialog({ action }: { action: Action }) {
  const [open, setOpen] = React.useState(false);
  const [erro, setErro] = React.useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    setErro(null);
    const result = await action(formData);
    if (result?.erro) setErro(result.erro);
    else setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); setErro(null); }}>
      <DialogTrigger asChild>
        <Button>
          <CalendarPlus className="size-4" /> Marcar encontro
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo encontro</DialogTitle>
          <DialogDescription>
            Ao salvar, cada aluno ativo recebe um aviso automático na plataforma.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="evento_titulo">Título</Label>
            <Input
              id="evento_titulo"
              name="titulo"
              required
              placeholder="Ex.: Mentoria ao vivo — análise de casos"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="evento_descricao">Descrição</Label>
            <Textarea
              id="evento_descricao"
              name="descricao"
              rows={3}
              placeholder="Pauta do encontro (opcional)"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="evento_data">Data e hora</Label>
              <Input id="evento_data" name="data_hora" type="datetime-local" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="evento_link">Link da reunião</Label>
              <Input
                id="evento_link"
                name="link_reuniao"
                type="url"
                placeholder="Zoom, Meet..."
              />
            </div>
          </div>
          {erro && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {erro}
            </p>
          )}
          <SubmitButton>Marcar e avisar a turma</SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Conclui um encontro anexando (opcionalmente) o link da gravação. */
export function ConcludeEventDialog({
  eventId,
  action,
}: {
  eventId: string;
  action: Action;
}) {
  const [open, setOpen] = React.useState(false);
  const [erro, setErro] = React.useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    setErro(null);
    const result = await action(formData);
    if (result?.erro) setErro(result.erro);
    else setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); setErro(null); }}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <CheckCircle2 className="size-4" /> Concluir
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Concluir encontro</DialogTitle>
          <DialogDescription>
            Anexe a gravação para o card virar replay na área do aluno.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="grid gap-4">
          <input type="hidden" name="id" value={eventId} />
          <div className="grid gap-2">
            <Label htmlFor={`gravacao_${eventId}`}>URL da gravação (opcional)</Label>
            <Input
              id={`gravacao_${eventId}`}
              name="gravacao_url"
              type="url"
              placeholder="https://..."
            />
          </div>
          {erro && <p className="text-sm text-destructive">{erro}</p>}
          <SubmitButton>Concluir encontro</SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
