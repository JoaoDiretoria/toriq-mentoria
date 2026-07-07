"use client";

import * as React from "react";
import { Pencil, Plus } from "lucide-react";
import type { Lesson, Module } from "@/lib/types";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/shared/submit-button";

type Action = (formData: FormData) => Promise<{ erro?: string; ok?: boolean }>;

/** Dialog de criação/edição de módulo. */
export function ModuleFormDialog({
  action,
  modulo,
  proximaOrdem = 0,
}: {
  action: Action;
  /** Presente = edição; ausente = criação */
  modulo?: Module;
  proximaOrdem?: number;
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
        {modulo ? (
          <Button variant="ghost" size="icon" title="Editar módulo">
            <Pencil className="size-4" />
          </Button>
        ) : (
          <Button>
            <Plus className="size-4" /> Novo módulo
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{modulo ? "Editar módulo" : "Novo módulo"}</DialogTitle>
          <DialogDescription>
            Módulos organizam a trilha de aulas dos seus alunos.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="grid gap-4">
          {modulo && <input type="hidden" name="id" value={modulo.id} />}
          <div className="grid gap-2">
            <Label htmlFor="modulo_titulo">Título</Label>
            <Input
              id="modulo_titulo"
              name="titulo"
              required
              defaultValue={modulo?.titulo}
              placeholder="Ex.: Fundamentos"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="modulo_descricao">Descrição</Label>
            <Textarea
              id="modulo_descricao"
              name="descricao"
              rows={3}
              defaultValue={modulo?.descricao ?? ""}
              placeholder="O que o aluno domina ao concluir este módulo?"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="modulo_ordem">Ordem</Label>
            <Input
              id="modulo_ordem"
              name="ordem"
              type="number"
              min={0}
              defaultValue={modulo?.ordem ?? proximaOrdem}
            />
          </div>
          {erro && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {erro}
            </p>
          )}
          <SubmitButton>{modulo ? "Salvar alterações" : "Criar módulo"}</SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Dialog de criação/edição de aula (duração em minutos; a action salva segundos). */
export function LessonFormDialog({
  action,
  moduleId,
  aula,
  proximaOrdem = 0,
}: {
  action: Action;
  moduleId: string;
  /** Presente = edição; ausente = criação */
  aula?: Lesson;
  proximaOrdem?: number;
}) {
  const [open, setOpen] = React.useState(false);
  const [erro, setErro] = React.useState<string | null>(null);
  const [gravacao, setGravacao] = React.useState(aula?.e_gravacao_ao_vivo ?? false);

  async function handleSubmit(formData: FormData) {
    setErro(null);
    const result = await action(formData);
    if (result?.erro) setErro(result.erro);
    else setOpen(false);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); setErro(null); }}>
      <DialogTrigger asChild>
        {aula ? (
          <Button variant="ghost" size="icon" title="Editar aula">
            <Pencil className="size-4" />
          </Button>
        ) : (
          <Button variant="outline" size="sm">
            <Plus className="size-4" /> Nova aula
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{aula ? "Editar aula" : "Nova aula"}</DialogTitle>
          <DialogDescription>
            Cole o link do vídeo (YouTube, Vimeo, PandaVideo...) e pronto.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="grid gap-4">
          {aula && <input type="hidden" name="id" value={aula.id} />}
          <input type="hidden" name="module_id" value={moduleId} />
          <div className="grid gap-2">
            <Label htmlFor="aula_titulo">Título</Label>
            <Input
              id="aula_titulo"
              name="titulo"
              required
              defaultValue={aula?.titulo}
              placeholder="Ex.: Como analisar sua primeira oportunidade"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="aula_descricao">Descrição</Label>
            <Textarea
              id="aula_descricao"
              name="descricao"
              rows={3}
              defaultValue={aula?.descricao ?? ""}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="aula_video">URL do vídeo</Label>
            <Input
              id="aula_video"
              name="video_url"
              type="url"
              defaultValue={aula?.video_url ?? ""}
              placeholder="https://..."
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="aula_duracao">Duração (minutos)</Label>
              <Input
                id="aula_duracao"
                name="duracao_min"
                type="number"
                min={0}
                step="any"
                defaultValue={aula ? Math.round(aula.duracao / 60) : ""}
                placeholder="Ex.: 25"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="aula_ordem">Ordem</Label>
              <Input
                id="aula_ordem"
                name="ordem"
                type="number"
                min={0}
                defaultValue={aula?.ordem ?? proximaOrdem}
              />
            </div>
          </div>
          <div className="flex items-center justify-between rounded-lg border px-4 py-3">
            <div>
              <Label htmlFor="aula_gravacao">Gravação de encontro ao vivo</Label>
              <p className="text-xs text-muted-foreground">
                Marca a aula com o selo &quot;Gravação ao vivo&quot;.
              </p>
            </div>
            <Switch
              id="aula_gravacao"
              checked={gravacao}
              onCheckedChange={setGravacao}
            />
          </div>
          {gravacao && <input type="hidden" name="e_gravacao_ao_vivo" value="on" />}
          {erro && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {erro}
            </p>
          )}
          <SubmitButton>{aula ? "Salvar alterações" : "Criar aula"}</SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
