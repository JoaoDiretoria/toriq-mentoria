import { Trash2 } from "lucide-react";
import { formatDateTime, getInitials } from "@/lib/utils";
import type { CommunityPost } from "@/lib/types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

/**
 * Lista de posts (comunidade e canal de dúvidas) — server component.
 * O botão de excluir só aparece no próprio post; a RLS
 * (`community_own_delete`) garante isso também no banco.
 */
export function PostList({
  posts,
  currentUserId,
  excluirAction,
}: {
  posts: CommunityPost[];
  currentUserId: string;
  excluirAction: (formData: FormData) => Promise<void>;
}) {
  return (
    <div className="grid gap-4">
      {posts.map((post) => {
        const autor = post.users;
        const ehMentor = autor?.papel === "mentor";
        const ehMeu = post.user_id === currentUserId;
        return (
          <Card key={post.id}>
            <CardContent className="p-5">
              <div className="flex items-start gap-3">
                <Avatar>
                  {autor?.foto_url && (
                    <AvatarImage src={autor.foto_url} alt={autor.nome} />
                  )}
                  <AvatarFallback>
                    {getInitials(autor?.nome ?? "?")}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-medium">
                      {autor?.nome ?? "Membro"}
                    </p>
                    {ehMentor && <Badge>Mentor</Badge>}
                    <span className="text-xs text-muted-foreground">
                      {formatDateTime(post.criado_em)}
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">
                    {post.conteudo}
                  </p>
                </div>
                {ehMeu && (
                  <form action={excluirAction}>
                    <input type="hidden" name="id" value={post.id} />
                    <Button
                      type="submit"
                      variant="ghost"
                      size="icon"
                      title="Excluir publicação"
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </form>
                )}
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
