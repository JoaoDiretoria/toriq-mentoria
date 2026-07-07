import Link from "next/link";
import { Rocket } from "lucide-react";
import { LoginForm } from "@/components/auth/login-form";

export const metadata = { title: "Entrar" };

/** Login do domínio raiz — Super Admin e acesso geral ao painel do SaaS. */
export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ erro?: string }>;
}) {
  const { erro } = await searchParams;
  return (
    <div className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 flex items-center justify-center gap-2">
          <Rocket className="size-6 text-primary" />
          <span className="font-display text-xl font-bold tracking-tight">
            Mentora
          </span>
        </Link>
        <div className="rounded-2xl border bg-card p-8 shadow-xl">
          <h1 className="font-display text-2xl font-bold">Entrar</h1>
          <p className="mb-6 mt-1 text-sm text-muted-foreground">
            Acesse o painel de administração do SaaS.
          </p>
          <LoginForm loginPath="/login" erro={erro} />
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          É mentor ou aluno? Acesse pelo endereço da sua mentoria
          <br />
          (ex.: <span className="text-foreground">suamarca.plataforma.com</span>)
        </p>
      </div>
    </div>
  );
}
