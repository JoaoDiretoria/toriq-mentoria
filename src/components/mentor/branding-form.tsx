"use client";

import * as React from "react";
import { CheckCircle2, Lock, UploadCloud } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { planoPermiteDominioCustom, PLANS } from "@/lib/plans";
import type { Tenant } from "@/lib/types";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { SubmitButton } from "@/components/shared/submit-button";
import { getInitials } from "@/lib/utils";

/**
 * ─── FORM WHITE-LABEL COM PREVIEW AO VIVO ───────────────────────────────────
 * O upload do logo vai direto do browser para o Storage (bucket "branding");
 * a URL pública resultante segue no submit num input hidden — a server
 * action só persiste texto.
 *
 * `fontes` chega por prop porque "@/lib/tenant" é server-only (next/headers).
 */
export function BrandingForm({
  tenant,
  fontes,
  action,
}: {
  tenant: Tenant;
  fontes: { value: string; label: string }[];
  action: (formData: FormData) => Promise<{ erro?: string; ok?: boolean }>;
}) {
  const [nome, setNome] = React.useState(tenant.nome);
  const [cor, setCor] = React.useState(tenant.cor_primaria);
  const [fonte, setFonte] = React.useState(tenant.fonte);
  const [logoUrl, setLogoUrl] = React.useState<string | null>(tenant.logo_url);
  const [logoFile, setLogoFile] = React.useState<File | null>(null);
  const [logoPreview, setLogoPreview] = React.useState<string | null>(
    tenant.logo_url
  );
  const [erro, setErro] = React.useState<string | null>(null);
  const [salvo, setSalvo] = React.useState(false);

  const podeDominio = planoPermiteDominioCustom(tenant.plano);
  const corValida = /^#[0-9a-f]{6}$/i.test(cor);
  const fonteLabel = fontes.find((f) => f.value === fonte)?.label ?? fonte;

  function handleLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setLogoFile(file);
    if (file) setLogoPreview(URL.createObjectURL(file));
  }

  async function handleSubmit(formData: FormData) {
    setErro(null);
    setSalvo(false);

    let finalLogoUrl = logoUrl;
    if (logoFile) {
      const supabase = createClient();
      const path = `${tenant.id}/logo-${Date.now()}.png`;
      const { error: uploadError } = await supabase.storage
        .from("branding")
        .upload(path, logoFile, { upsert: true });
      if (uploadError) {
        setErro("Não foi possível enviar o logo. Tente novamente.");
        return;
      }
      const { data } = supabase.storage.from("branding").getPublicUrl(path);
      finalLogoUrl = data.publicUrl;
      setLogoUrl(finalLogoUrl);
      setLogoFile(null);
    }

    if (finalLogoUrl) formData.set("logo_url", finalLogoUrl);
    const result = await action(formData);
    if (result?.erro) setErro(result.erro);
    else setSalvo(true);
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <form action={handleSubmit} className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Identidade</CardTitle>
            <CardDescription>
              Nome, cor e tipografia que seus alunos veem em toda a plataforma.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="marca_nome">Nome da mentoria</Label>
              <Input
                id="marca_nome"
                name="nome"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-2 sm:gap-3">
              <div className="grid gap-2">
                <Label htmlFor="marca_cor">Cor primária</Label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    aria-label="Selecionar cor primária"
                    value={corValida ? cor : "#f59e0b"}
                    onChange={(e) => setCor(e.target.value)}
                    className="size-9 shrink-0 cursor-pointer rounded-md border bg-transparent p-1"
                  />
                  <Input
                    id="marca_cor"
                    name="cor_primaria"
                    value={cor}
                    onChange={(e) => setCor(e.target.value)}
                    placeholder="#f59e0b"
                    pattern="^#[0-9a-fA-F]{6}$"
                    required
                    className="font-mono"
                  />
                </div>
              </div>
              <div className="grid gap-2">
                <Label htmlFor="marca_fonte">Fonte</Label>
                <Select name="fonte" value={fonte} onValueChange={setFonte}>
                  <SelectTrigger id="marca_fonte">
                    <SelectValue placeholder="Selecione a fonte" />
                  </SelectTrigger>
                  <SelectContent>
                    {fontes.map((f) => (
                      <SelectItem key={f.value} value={f.value}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="marca_logo">Logo</Label>
              <label
                htmlFor="marca_logo"
                className="flex cursor-pointer items-center gap-3 rounded-lg border border-dashed px-4 py-3 transition-colors hover:bg-accent/50"
              >
                <UploadCloud className="size-5 text-muted-foreground" />
                <span className="text-sm text-muted-foreground">
                  {logoFile
                    ? logoFile.name
                    : logoUrl
                      ? "Trocar logo atual"
                      : "Enviar logo (PNG com fundo transparente)"}
                </span>
              </label>
              <input
                id="marca_logo"
                type="file"
                accept="image/png,image/jpeg,image/svg+xml,image/webp"
                onChange={handleLogoChange}
                className="sr-only"
              />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Experiência do aluno</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="marca_video">Vídeo de boas-vindas (URL)</Label>
              <Input
                id="marca_video"
                name="video_boas_vindas_url"
                type="url"
                defaultValue={tenant.video_boas_vindas_url ?? ""}
                placeholder="https://..."
              />
              <p className="text-[11px] text-muted-foreground">
                Aparece para o aluno no primeiro acesso.
              </p>
            </div>
            <Separator />
            <div className="grid gap-2">
              <Label htmlFor="marca_dominio" className="flex items-center gap-2">
                Domínio próprio
                {!podeDominio && <Lock className="size-3.5 text-muted-foreground" />}
              </Label>
              <Input
                id="marca_dominio"
                name="dominio_custom"
                defaultValue={tenant.dominio_custom ?? ""}
                placeholder="mentoria.seudominio.com"
                disabled={!podeDominio}
              />
              {podeDominio ? (
                <p className="text-[11px] text-muted-foreground">
                  Aponte um CNAME do seu domínio para a plataforma.
                </p>
              ) : (
                <p className="rounded-md bg-primary/10 px-3 py-2 text-xs text-primary">
                  Domínio próprio está disponível a partir do plano{" "}
                  {PLANS.profissional.nome}. Faça upgrade para usar seu endereço.
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {erro && (
          <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {erro}
          </p>
        )}
        {salvo && (
          <p className="flex items-center gap-2 rounded-md bg-success/10 px-3 py-2 text-sm text-success">
            <CheckCircle2 className="size-4" /> Marca atualizada com sucesso.
          </p>
        )}
        <div>
          <SubmitButton>Salvar marca</SubmitButton>
          <p className="mt-2 text-xs text-muted-foreground">
            As mudanças valem para toda a área do aluno imediatamente.
          </p>
        </div>
      </form>

      {/* Preview ao vivo */}
      <div className="lg:sticky lg:top-8 lg:self-start">
        <Card>
          <CardHeader>
            <CardTitle>Pré-visualização</CardTitle>
            <CardDescription>Como sua marca aparece para o aluno.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-hidden rounded-xl border bg-background shadow-sm">
              <div className="flex h-12 items-center gap-2 border-b px-4">
                {logoPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={logoPreview}
                    alt="Logo"
                    className="h-6 w-auto max-w-[110px] object-contain"
                  />
                ) : (
                  <span className="font-display text-sm font-bold">
                    {nome || "Sua mentoria"}
                  </span>
                )}
              </div>
              <div className="grid gap-3 p-4">
                <div className="flex items-center gap-2">
                  <span
                    className="flex size-8 items-center justify-center rounded-full text-xs font-bold"
                    style={{
                      backgroundColor: corValida ? cor : "#f59e0b",
                      color: "#0a0a0a",
                    }}
                  >
                    {getInitials(nome || "Sua Mentoria")}
                  </span>
                  <div>
                    <p className="text-sm font-medium">{nome || "Sua mentoria"}</p>
                    <p className="text-[11px] text-muted-foreground">{fonteLabel}</p>
                  </div>
                </div>
                <div
                  className="h-2 w-full rounded-full"
                  style={{ backgroundColor: corValida ? cor : "#f59e0b" }}
                />
                <button
                  type="button"
                  className="pointer-events-none w-full rounded-md px-3 py-2 text-sm font-semibold"
                  style={{
                    backgroundColor: corValida ? cor : "#f59e0b",
                    color: "#0a0a0a",
                  }}
                >
                  Botão primário
                </button>
                <Badge variant="secondary" className="justify-self-start">
                  Área do aluno
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
