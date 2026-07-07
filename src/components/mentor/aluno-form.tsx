"use client";

import * as React from "react";
import { MoreHorizontal, ShieldOff, ShieldCheck, UserPlus } from "lucide-react";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/shared/submit-button";

type ActionResult = { erro?: string; ok?: boolean };
type Action = (formData: FormData) => Promise<ActionResult>;

/** Fases sugeridas — o campo é texto livre no banco, isto é só atalho de UX. */
export const FASES_SUGERIDAS = [
  "onboarding",
  "fundamentos",
  "execução",
  "escala",
  "concluída",
];

/** Dialog de cadastro de aluno (a action valida o limite do plano). */
export function AlunoCreateDialog({ action }: { action: Action }) {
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
          <UserPlus className="size-4" /> Cadastrar aluno
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo aluno</DialogTitle>
          <DialogDescription>
            O aluno entra com o e-mail e a senha inicial que você definir aqui.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="aluno_nome">Nome completo</Label>
            <Input id="aluno_nome" name="nome" required placeholder="Ex.: Maria Souza" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="aluno_email">E-mail</Label>
            <Input id="aluno_email" name="email" type="email" required placeholder="aluno@exemplo.com" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-2">
              <Label htmlFor="aluno_senha">Senha inicial</Label>
              <Input
                id="aluno_senha"
                name="senha"
                type="text"
                required
                minLength={6}
                placeholder="mín. 6 caracteres"
                autoComplete="off"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="aluno_fase">Fase da mentoria</Label>
              <Select name="fase" defaultValue="onboarding">
                <SelectTrigger id="aluno_fase">
                  <SelectValue placeholder="Selecione a fase" />
                </SelectTrigger>
                <SelectContent>
                  {FASES_SUGERIDAS.map((f) => (
                    <SelectItem key={f} value={f}>
                      {f}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          {erro && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {erro}
            </p>
          )}
          <SubmitButton>Criar acesso do aluno</SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/**
 * Ações por linha da tabela de alunos: revogar/reativar acesso e mover de
 * fase. Feedback de erro (ex.: limite do plano ao reativar) vem por alert
 * discreto abaixo do menu.
 */
export function AlunoRowActions({
  aluno,
  alterarStatus,
  alterarFase,
}: {
  aluno: { id: string; status_assinatura: string; fase_mentoria: string };
  alterarStatus: Action;
  alterarFase: Action;
}) {
  const [erro, setErro] = React.useState<string | null>(null);
  const [pending, startTransition] = React.useTransition();
  const revogado = aluno.status_assinatura === "revogada";

  function submitStatus(status: "ativa" | "revogada") {
    setErro(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.set("id", aluno.id);
      fd.set("status", status);
      const result = await alterarStatus(fd);
      if (result?.erro) setErro(result.erro);
    });
  }

  function submitFase(fase: string) {
    if (fase === aluno.fase_mentoria) return;
    setErro(null);
    startTransition(async () => {
      const fd = new FormData();
      fd.set("id", aluno.id);
      fd.set("fase", fase);
      const result = await alterarFase(fd);
      if (result?.erro) setErro(result.erro);
    });
  }

  const fases = FASES_SUGERIDAS.includes(aluno.fase_mentoria)
    ? FASES_SUGERIDAS
    : [aluno.fase_mentoria, ...FASES_SUGERIDAS];

  return (
    <div className="flex items-center justify-end gap-2">
      {erro && (
        <span className="max-w-[220px] truncate text-xs text-destructive" title={erro}>
          {erro}
        </span>
      )}
      <Select value={aluno.fase_mentoria} onValueChange={submitFase} disabled={pending}>
        <SelectTrigger className="h-8 w-[130px] text-xs" aria-label="Alterar fase">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {fases.map((f) => (
            <SelectItem key={f} value={f}>
              {f}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" disabled={pending} aria-label="Mais ações">
            <MoreHorizontal className="size-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>Acesso</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {revogado ? (
            <DropdownMenuItem onSelect={() => submitStatus("ativa")}>
              <ShieldCheck /> Reativar acesso
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onSelect={() => submitStatus("revogada")}
            >
              <ShieldOff /> Revogar acesso
            </DropdownMenuItem>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
