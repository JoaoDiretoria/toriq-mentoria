import { getTenantBySubdomain } from "@/lib/tenant";
import { getSessionProfile } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { CommunityPost } from "@/lib/types";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Card, CardContent } from "@/components/ui/card";
import { PostForm } from "@/components/aluno/post-form";
import { PostList } from "@/components/aluno/post-list";
import { criarPost, excluirPost } from "./actions";

export const metadata = { title: "Comunidade" };

/**
 * ─── COMUNIDADE ─────────────────────────────────────────────────────────────
 * Feed do tenant: resultados, perguntas e trocas entre alunos — com o mentor
 * destacado por badge. Prova social dentro de casa.
 */
export default async function ComunidadePage({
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
    .eq("canal", "comunidade")
    .order("criado_em", { ascending: false });
  const posts = (data ?? []) as CommunityPost[];

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Comunidade"
        description="Compartilhe resultados, faça perguntas e aprenda com quem está no mesmo jogo."
      />

      <Card className="mb-6">
        <CardContent className="p-5">
          <PostForm
            action={criarPost}
            placeholder="Compartilhe um resultado ou pergunta..."
            buttonLabel="Publicar"
          />
        </CardContent>
      </Card>

      {posts.length === 0 ? (
        <EmptyState
          title="Ainda não há publicações"
          description="Seja a primeira pessoa a compartilhar um resultado com a turma."
        />
      ) : (
        <PostList
          posts={posts}
          currentUserId={profile.id}
          excluirAction={excluirPost}
        />
      )}
    </div>
  );
}
