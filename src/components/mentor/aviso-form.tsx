"use client";

import * as React from "react";
import { CheckCircle2, Send } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/shared/submit-button";

/** Form de disparo de aviso para a turma, com feedback de envio. */
export function AvisoForm({
  action,
}: {
  action: (formData: FormData) => Promise<{ erro?: string; ok?: boolean }>;
}) {
  const [erro, setErro] = React.useState<string | null>(null);
  const [enviado, setEnviado] = React.useState(false);
  const formRef = React.useRef<HTMLFormElement>(null);

  async function handleSubmit(formData: FormData) {
    setErro(null);
    setEnviado(false);
    const result = await action(formData);
    if (result?.erro) setErro(result.erro);
    else {
      setEnviado(true);
      formRef.current?.reset();
    }
  }

  return (
    <form ref={formRef} action={handleSubmit} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="aviso_titulo">Título</Label>
        <Input
          id="aviso_titulo"
          name="titulo"
          required
          placeholder="Ex.: Material novo disponível"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="aviso_mensagem">Mensagem</Label>
        <Textarea
          id="aviso_mensagem"
          name="mensagem"
          required
          rows={4}
          placeholder="O que a turma precisa saber?"
        />
      </div>
      {erro && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {erro}
        </p>
      )}
      {enviado && (
        <p className="flex items-center gap-2 rounded-md bg-success/10 px-3 py-2 text-sm text-success">
          <CheckCircle2 className="size-4" /> Aviso enviado para todos os alunos
          ativos.
        </p>
      )}
      <div>
        <SubmitButton>
          <Send className="size-4" /> Enviar para a turma
        </SubmitButton>
      </div>
    </form>
  );
}
