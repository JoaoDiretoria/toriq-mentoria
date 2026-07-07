"use client";

import * as React from "react";
import { Send } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { SubmitButton } from "@/components/shared/submit-button";

/**
 * Formulário de publicação (comunidade e canal de dúvidas).
 * Client component só para limpar o textarea após o envio e exibir erro
 * da action sem sair da página.
 */
export function PostForm({
  action,
  placeholder,
  buttonLabel = "Publicar",
}: {
  action: (formData: FormData) => Promise<{ erro?: string; ok?: boolean }>;
  placeholder: string;
  buttonLabel?: string;
}) {
  const formRef = React.useRef<HTMLFormElement>(null);
  const [erro, setErro] = React.useState<string | null>(null);

  async function handleSubmit(formData: FormData) {
    setErro(null);
    const result = await action(formData);
    if (result?.erro) setErro(result.erro);
    else formRef.current?.reset();
  }

  return (
    <form ref={formRef} action={handleSubmit} className="grid gap-3">
      <Textarea
        name="conteudo"
        required
        rows={3}
        maxLength={4000}
        placeholder={placeholder}
      />
      {erro && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {erro}
        </p>
      )}
      <SubmitButton className="w-fit">
        <Send className="size-4" /> {buttonLabel}
      </SubmitButton>
    </form>
  );
}
