"use client";

import * as React from "react";
import { Pencil, Plus } from "lucide-react";
import type { Material } from "@/lib/types";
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

const TIPOS: { value: Material["tipo"]; label: string }[] = [
  { value: "pdf", label: "PDF" },
  { value: "planilha", label: "Planilha" },
  { value: "video", label: "Vídeo" },
  { value: "link", label: "Link" },
  { value: "imagem", label: "Imagem" },
  { value: "outro", label: "Outro" },
];

/** Dialog de criação/edição de material de apoio. */
export function MaterialFormDialog({
  action,
  material,
}: {
  action: (formData: FormData) => Promise<{ erro?: string; ok?: boolean }>;
  /** Presente = edição; ausente = criação */
  material?: Material;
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
        {material ? (
          <Button variant="ghost" size="icon" title="Editar material">
            <Pencil className="size-4" />
          </Button>
        ) : (
          <Button>
            <Plus className="size-4" /> Novo material
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{material ? "Editar material" : "Novo material"}</DialogTitle>
          <DialogDescription>
            Planilhas, PDFs, links e ferramentas que apoiam a execução dos alunos.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="grid gap-4">
          {material && <input type="hidden" name="id" value={material.id} />}
          <div className="grid gap-2">
            <Label htmlFor="material_titulo">Título</Label>
            <Input
              id="material_titulo"
              name="titulo"
              required
              defaultValue={material?.titulo}
              placeholder="Ex.: Planilha de precificação"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="material_tipo">Tipo</Label>
              <Select name="tipo" defaultValue={material?.tipo ?? "pdf"}>
                <SelectTrigger id="material_tipo">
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
              <Label htmlFor="material_tema">Tema</Label>
              <Input
                id="material_tema"
                name="tema"
                defaultValue={material?.tema ?? ""}
                placeholder="Ex.: Precificação"
              />
            </div>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="material_url">URL do arquivo ou link</Label>
            <Input
              id="material_url"
              name="arquivo_url"
              type="url"
              required
              defaultValue={material?.arquivo_url}
              placeholder="https://..."
            />
          </div>
          {erro && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {erro}
            </p>
          )}
          <SubmitButton>
            {material ? "Salvar alterações" : "Adicionar material"}
          </SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
