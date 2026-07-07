import { ChevronDown } from "lucide-react";
import { getTenantBySubdomain } from "@/lib/tenant";
import { getSessionProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { CommunityPost } from "@/lib/types";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PostForm } from "@/components/aluno/post-form";
import { PostList } from "@/components/aluno/post-list";
import { criarDuvida, excluirDuvida } from "./actions";

export const metadata = { title: "Dúvidas & FAQ" };

const FAQ: { pergunta: string; resposta: string }[] = [
  {
    pergunta: "Por quanto tempo tenho acesso ao conteúdo?",
    resposta:
      "Enquanto sua assinatura estiver ativa, você acessa todas as aulas, materiais e gravações da mentoria. Se algo mudar no seu plano, seu mentor avisa com antecedência.",
  },
  {
    pergunta: "Os encontros ao vivo ficam gravados?",
    resposta:
      "Sim. Assim que a gravação é publicada pelo mentor, ela aparece na aba Agenda, na seção \"Anteriores\", com o botão \"Assistir gravação\".",
  },
  {
    pergunta: "Como fico sabendo dos próximos encontros?",
    resposta:
      "Todos os encontros aparecem na Agenda com data, horário e link da reunião. Você também recebe um aviso 24 horas e 1 hora antes de cada encontro.",
  },
  {
    pergunta: "Para que serve o Painel de Operações?",
    resposta:
      "É onde você registra cada operação que fizer (investimento e retorno). Ele consolida seus números e mostra sua evolução em relação à sua linha de base do diagnóstico — resultado em número, não em sensação.",
  },
  {
    pergunta: "Preciso refazer o diagnóstico inicial?",
    resposta:
      "Não é obrigatório. O diagnóstico é sua linha de base: quanto mais fiel ao seu momento de entrada, melhor a medição. Você pode atualizá-lo se seu contexto mudar significativamente.",
  },
  {
    pergunta: "Onde consigo suporte se algo não funcionar?",
    resposta:
      "Publique no Canal de Dúvidas descrevendo o problema — o mentor e a equipe acompanham por lá. Dúvidas sobre cobrança e acesso também podem ser tratadas diretamente com seu mentor.",
  },
];

/**
 * ─── DÚVIDAS & FAQ ──────────────────────────────────────────────────────────
 * Canal de dúvidas (posts, mesmo motor da comunidade) + FAQ estático com as
 * perguntas que todo aluno faz na primeira semana.
 */
export default async function DuvidasPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  const tenant = await getTenantBySubdomain(sub);
  const profile = (await getSessionProfile())!;
  const supabase = await createClient();

  const { data } = await supabase
    .from("community_posts")
    .select("*, users(nome, foto_url, papel)")
    .eq("tenant_id", tenant.id)
    .eq("canal", "duvidas")
    .order("criado_em", { ascending: false });
  const duvidas = (data ?? []) as CommunityPost[];

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Dúvidas & FAQ"
        description="Pergunte ao mentor e à turma — ou encontre a resposta pronta no FAQ."
      />

      <Tabs defaultValue="duvidas">
        <TabsList>
          <TabsTrigger value="duvidas">Canal de dúvidas</TabsTrigger>
          <TabsTrigger value="faq">FAQ</TabsTrigger>
        </TabsList>

        <TabsContent value="duvidas" className="mt-6">
          <Card className="mb-6">
            <CardContent className="p-5">
              <PostForm
                action={criarDuvida}
                placeholder="Qual sua dúvida?"
                buttonLabel="Enviar dúvida"
              />
            </CardContent>
          </Card>

          {duvidas.length === 0 ? (
            <EmptyState
              title="Nenhuma dúvida por aqui ainda"
              description="Não existe pergunta boba — o que travou você hoje provavelmente travou mais alguém."
            />
          ) : (
            <PostList
              posts={duvidas}
              currentUserId={profile.id}
              excluirAction={excluirDuvida}
            />
          )}
        </TabsContent>

        <TabsContent value="faq" className="mt-6">
          <div className="grid gap-3">
            {FAQ.map((item) => (
              <details
                key={item.pergunta}
                className="group rounded-xl border bg-card px-5 py-4 transition-colors open:border-primary/40"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 font-medium [&::-webkit-details-marker]:hidden">
                  {item.pergunta}
                  <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
                </summary>
                <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                  {item.resposta}
                </p>
              </details>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
