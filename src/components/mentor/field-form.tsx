"use client";

import * as React from "react";
import { Pencil, Plus } from "lucide-react";
import type { OperationField } from "@/lib/types";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/shared/submit-button";

const TIPOS: { value: OperationField["tipo"]; label: string }[] = [
  { value: "numero", label: "Número" },
  { value: "texto", label: "Texto" },
  { value: "data", label: "Data" },
];

/**
 * Dialog de criação/edição de campo do Painel de Operações — o coração do
 * white-label por segmento. O `nome_campo` (chave técnica) é gerado no
 * servidor a partir do rótulo; o mentor só pensa no nome de exibição.
 */
export function FieldFormDialog({
  action,
  field,
  proximaOrdem = 0,
}: {
  action: (formData: FormData) => Promise<{ erro?: string; ok?: boolean }>;
  /** Presente = edição; ausente = criação */
  field?: OperationField;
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
        {field ? (
          <Button variant="ghost" size="icon" title="Editar campo">
            <Pencil className="size-4" />
          </Button>
        ) : (
          <Button>
            <Plus className="size-4" /> Novo campo
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{field ? "Editar campo" : "Novo campo"}</DialogTitle>
          <DialogDescription>
            É isto que seus alunos preenchem ao registrar uma operação.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="grid gap-4">
          {field && <input type="hidden" name="id" value={field.id} />}
          <div className="grid gap-2">
            <Label htmlFor="campo_rotulo">Rótulo</Label>
            <Input
              id="campo_rotulo"
              name="rotulo"
              required
              defaultValue={field?.rotulo}
              placeholder='Ex.: "Modelo do carro", "Cliente", "Peso atual"'
            />
            <p className="text-[11px] text-muted-foreground">
              A chave técnica é gerada automaticamente a partir do rótulo.
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="campo_tipo">Tipo</Label>
              <Select name="tipo" defaultValue={field?.tipo ?? "texto"}>
                <SelectTrigger id="campo_tipo">
                  <SelectValue placeholder="Selecione o tipo" />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="campo_ordem">Ordem</Label>
              <Input
                id="campo_ordem"
                name="ordem"
                type="number"
                min={0}
                defaultValue={field?.ordem ?? proximaOrdem}
              />
            </div>
          </div>
          {erro && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {erro}
            </p>
          )}
          <SubmitButton>{field ? "Salvar alterações" : "Criar campo"}</SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
