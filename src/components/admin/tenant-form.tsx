"use client";

import * as React from "react";
import { Plus } from "lucide-react";
import { PLANS } from "@/lib/plans";
import type { Plano } from "@/lib/types";
import { brl } from "@/lib/utils";
import {
  Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { SubmitButton } from "@/components/shared/submit-button";

/**
 * ─── FORMULÁRIO DE NOVO TENANT ──────────────────────────────────────────────
 * Dialog que cria a mentoria completa em um passo: tenant + mentor (usuário
 * de auth + perfil) + assinatura. A action valida tudo de novo no servidor;
 * aqui só damos feedback imediato (regex do subdomínio, campos obrigatórios).
 */
export function TenantForm({
  action,
}: {
  action: (formData: FormData) => Promise<{ erro?: string; ok?: boolean }>;
}) {
  const [open, setOpen] = React.useState(false);
  const [erro, setErro] = React.useState<string | null>(null);
  const [plano, setPlano] = React.useState<Plano>("starter");

  async function handleSubmit(formData: FormData) {
    setErro(null);
    const result = await action(formData);
    if (result?.erro) setErro(result.erro);
    else {
      setOpen(false);
      setPlano("starter");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setErro(null);
      }}
    >
      <DialogTrigger asChild>
        <Button>
          <Plus className="size-4" /> Novo tenant
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Novo tenant</DialogTitle>
          <DialogDescription>
            Cria a mentoria, o acesso do mentor e a assinatura em um passo.
          </DialogDescription>
        </DialogHeader>
        <form action={handleSubmit} className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="nome">Nome da mentoria</Label>
            <Input id="nome" name="nome" placeholder="Ex.: Mentoria Lucro no Automóvel" required />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="subdominio">Subdomínio</Label>
              <Input
                id="subdominio"
                name="subdominio"
                placeholder="minha-mentoria"
                pattern="[a-z0-9-]{3,63}"
                title="3 a 63 caracteres: letras minúsculas, números e hífens"
                autoCapitalize="none"
                required
              />
              <p className="text-[11px] text-muted-foreground">
                Letras minúsculas, números e hífens (3–63).
              </p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="cor_primaria">Cor primária</Label>
              <Input
                id="cor_primaria"
                name="cor_primaria"
                type="color"
                defaultValue="#f59e0b"
                className="h-9 cursor-pointer p-1"
              />
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="plano">Plano</Label>
            <Select value={plano} onValueChange={(v) => setPlano(v as Plano)}>
              <SelectTrigger id="plano">
                <SelectValue placeholder="Selecione o plano" />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(PLANS) as Plano[]).map((key) => (
                  <SelectItem key={key} value={key}>
                    {PLANS[key].nome} — {brl(PLANS[key].precoMensal)}/mês
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <input type="hidden" name="plano" value={plano} />
            <p className="text-[11px] text-muted-foreground">
              {PLANS[plano].limiteAlunos === null
                ? "Alunos ilimitados"
                : `Até ${PLANS[plano].limiteAlunos} alunos ativos`}
            </p>
          </div>

          <Separator />
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Acesso do mentor
          </p>

          <div className="grid gap-2">
            <Label htmlFor="mentor_nome">Nome do mentor</Label>
            <Input id="mentor_nome" name="mentor_nome" placeholder="Ex.: Ana Souza" required />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-2">
              <Label htmlFor="mentor_email">E-mail do mentor</Label>
              <Input id="mentor_email" name="mentor_email" type="email" placeholder="mentor@exemplo.com" required />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="senha">Senha inicial</Label>
              <Input id="senha" name="senha" type="password" minLength={8} placeholder="Mínimo 8 caracteres" required />
            </div>
          </div>

          {erro && (
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {erro}
            </p>
          )}
          <SubmitButton>Criar tenant</SubmitButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
