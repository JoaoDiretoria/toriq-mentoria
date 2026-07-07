import { getTenantBySubdomain } from "@/lib/tenant";
import { getSessionProfile } from "@/lib/auth";
import { formatDate, getInitials } from "@/lib/utils";
import { PageHeader } from "@/components/shared/page-header";
import { SubmitButton } from "@/components/shared/submit-button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { atualizarPerfil } from "./actions";

export const metadata = { title: "Meu perfil" };

const STATUS_ASSINATURA: Record<
  string,
  { rotulo: string; variant: "success" | "warning" | "destructive" | "secondary" }
> = {
  ativa: { rotulo: "Ativa", variant: "success" },
  inadimplente: { rotulo: "Inadimplente", variant: "warning" },
  cancelada: { rotulo: "Cancelada", variant: "destructive" },
  revogada: { rotulo: "Revogada", variant: "destructive" },
};

/**
 * ─── PERFIL E CONTA ─────────────────────────────────────────────────────────
 * Dados pessoais editáveis (nome e foto) + situação da assinatura e fase da
 * mentoria — o aluno sabe exatamente onde está.
 */
export default async function PerfilPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  await getTenantBySubdomain(sub);
  const profile = (await getSessionProfile())!;

  const status =
    STATUS_ASSINATURA[profile.status_assinatura] ?? {
      rotulo: profile.status_assinatura,
      variant: "secondary" as const,
    };

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Meu perfil"
        description="Seus dados na mentoria e a situação da sua conta."
      />

      {/* Identidade + edição */}
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center gap-5">
            <Avatar className="size-20">
              {profile.foto_url && (
                <AvatarImage src={profile.foto_url} alt={profile.nome} />
              )}
              <AvatarFallback className="text-xl">
                {getInitials(profile.nome)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="truncate font-display text-xl font-bold tracking-tight">
                {profile.nome}
              </p>
              <p className="truncate text-sm text-muted-foreground">
                {profile.email}
              </p>
            </div>
          </div>

          <Separator className="my-6" />

          <form action={atualizarPerfil} className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="nome">Nome</Label>
              <Input
                id="nome"
                name="nome"
                type="text"
                required
                maxLength={120}
                defaultValue={profile.nome}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="foto_url">URL da foto</Label>
              <Input
                id="foto_url"
                name="foto_url"
                type="url"
                placeholder="https://..."
                defaultValue={profile.foto_url ?? ""}
              />
              <p className="text-[11px] text-muted-foreground">
                Cole o link de uma imagem pública (deixe em branco para usar
                suas iniciais).
              </p>
            </div>
            <SubmitButton className="w-fit">Salvar alterações</SubmitButton>
          </form>
        </CardContent>
      </Card>

      {/* Assinatura */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Minha assinatura</CardTitle>
          <CardDescription>
            Situação da sua conta nesta mentoria.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-4 sm:grid-cols-3">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Status
              </dt>
              <dd className="mt-2">
                <Badge variant={status.variant}>{status.rotulo}</Badge>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Fase da mentoria
              </dt>
              <dd className="mt-2">
                <Badge variant="secondary">{profile.fase_mentoria}</Badge>
              </dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Membro desde
              </dt>
              <dd className="mt-2 text-sm font-medium">
                {formatDate(profile.criado_em)}
              </dd>
            </div>
          </dl>
        </CardContent>
      </Card>
    </div>
  );
}
