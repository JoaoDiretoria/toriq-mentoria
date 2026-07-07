"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import type { OperationField } from "@/lib/types";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/shared/submit-button";

/**
 * ─── FORMULÁRIO DINÂMICO DO PAINEL DE OPERAÇÕES ─────────────────────────────
 * Renderiza um input por campo definido pelo mentor em `operation_fields`,
 * respeitando o tipo (numero/texto/data). O mesmo componente serve o mentor
 * automotivo ("Modelo do carro"), a consultora ("Cliente fechado") e o
 * treinador ("Peso atual") — zero código específico de segmento.
 */
export function OperationForm({
  fields,
  action,
  investidoLabel = "Valor investido (R$)",
  retornoLabel = "Valor de retorno (R$)",
}: {
  fields: OperationField[];
  action: (formData: FormData) => Promise<{ erro?: string; ok?: boolean }>;
  investidoLabel?: string;
  retornoLabel?: string;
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
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" /> Registrar operação
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nova operação</DialogTitle>
          <DialogDescription>
            Registre o resultado real — é isso que mede sua evolução.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="grid gap-4">
          {fields.map((field) => (
            <div key={field.id} className="grid gap-2">
              <Label htmlFor={`campo_${field.nome_campo}`}>{field.rotulo}</Label>
              <Input
                id={`campo_${field.nome_campo}`}
                name={`campo_${field.nome_campo}`}
                type={
                  field.tipo === "numero"
                    ? "number"
                    : field.tipo === "data"
                      ? "date"
                      : "text"
                }
                step={field.tipo === "numero" ? "any" : undefined}
              />
            </div>
          ))}
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="valor_investido">{investidoLabel}</Label>
              <Input id="valor_investido" name="valor_investido" type="number" step="0.01" min="0" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="valor_retorno">{retornoLabel}</Label>
              <Input id="valor_retorno" name="valor_retorno" type="number" step="0.01" min="0" defaultValue="0" />
              <p className="text-[11px] text-muted-foreground">
                Deixe 0 se ainda está em andamento.
              </p>
            </div>
          </div>
          {erro && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {erro}
            </p>
          )}
          <SubmitButton>Salvar operação</SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Fecha uma operação em andamento informando o retorno. */
export function CloseOperationForm({
  operationId,
  action,
}: {
  operationId: string;
  action: (formData: FormData) => Promise<{ erro?: string; ok?: boolean }>;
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
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">Fechar operação</Button>
      </DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>Fechar operação</DialogTitle>
          <DialogDescription>Informe quanto a operação retornou.</DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="grid gap-4">
          <input type="hidden" name="id" value={operationId} />
          <div className="grid gap-2">
            <Label htmlFor="valor_retorno_fechar">Valor de retorno (R$)</Label>
            <Input id="valor_retorno_fechar" name="valor_retorno" type="number" step="0.01" min="0.01" required />
          </div>
          {erro && <p className="text-sm text-destructive">{erro}</p>}
          <SubmitButton>Confirmar</SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
