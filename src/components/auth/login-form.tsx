import { login } from "@/app/actions/auth";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/shared/submit-button";

const ERROS: Record<string, string> = {
  credenciais: "E-mail ou senha inválidos.",
  "sem-perfil": "Conta sem perfil configurado. Fale com o suporte.",
  "acesso-revogado": "Seu acesso está suspenso. Fale com seu mentor.",
  "outro-tenant": "Esta conta não pertence a esta plataforma.",
};

export function LoginForm({
  tenantId,
  loginPath,
  erro,
}: {
  tenantId?: string;
  loginPath: string;
  erro?: string;
}) {
  return (
    <form action={login} className="flex flex-col gap-4">
      {tenantId && <input type="hidden" name="tenant_id" value={tenantId} />}
      <input type="hidden" name="login_path" value={loginPath} />
      <div className="grid gap-2">
        <Label htmlFor="email">E-mail</Label>
        <Input
          id="email"
          name="email"
          type="email"
          placeholder="voce@email.com"
          autoComplete="email"
          required
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="password">Senha</Label>
        <Input
          id="password"
          name="password"
          type="password"
          placeholder="••••••••"
          autoComplete="current-password"
          required
        />
      </div>
      {erro && (
        <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {ERROS[erro] ?? "Não foi possível entrar. Tente novamente."}
        </p>
      )}
      <SubmitButton size="lg" className="mt-2 w-full">
        Entrar
      </SubmitButton>
    </form>
  );
}
