import Link from "next/link";
import { Trash2 } from "lucide-react";
import { getTenantBySubdomain } from "@/lib/tenant";
import { createClient } from "@/lib/supabase/server";
import { consolidar } from "@/lib/operations";
import { brl, cn, formatDate, getInitials } from "@/lib/utils";
import type { Operation, OperationField, UserProfile } from "@/lib/types";
import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FieldFormDialog } from "@/components/mentor/field-form";
import { excluirCampo, salvarCampo } from "./actions";

export const metadata = { title: "Operações" };

const TIPO_LABEL: Record<OperationField["tipo"], string> = {
  numero: "Número",
  texto: "Texto",
  data: "Data",
};

/**
 * ─── OPERAÇÕES (visão do mentor) ────────────────────────────────────────────
 * a) Resultados da turma: o consolidado de cada aluno, na mesma régua do
 *    painel do aluno (consolidar) — quem executa aparece em número.
 * b) Configurar campos: o CORE do produto — o mentor define o que os alunos
 *    registram, e a plataforma atende qualquer segmento sem mudar schema.
 */
export default async function OperacoesMentorPage({
  params,
}: {
  params: Promise<{ tenant: string }>;
}) {
  const { tenant: sub } = await params;
  const tenant = await getTenantBySubdomain(sub);
  const supabase = await createClient();

  const [{ data: alunosData }, { data: opsData }, { data: fieldsData }] =
    await Promise.all([
      supabase
        .from("users")
        .select("*")
        .eq("tenant_id", tenant.id)
        .eq("papel", "aluno")
        .order("nome"),
      supabase
        .from("operations")
        .select("*")
        .eq("tenant_id", tenant.id)
        .order("criado_em", { ascending: false }),
      supabase
        .from("operation_fields")
        .select("*")
        .eq("tenant_id", tenant.id)
        .order("ordem"),
    ]);

  const alunos = (alunosData ?? []) as UserProfile[];
  const ops = (opsData ?? []) as Operation[];
  const fields = (fieldsData ?? []) as OperationField[];

  const opsPorAluno = new Map<string, Operation[]>();
  for (const op of ops) {
    const lista = opsPorAluno.get(op.user_id) ?? [];
    lista.push(op);
    opsPorAluno.set(op.user_id, lista);
  }

  const linhas = alunos
    .map((aluno) => {
      const doAluno = opsPorAluno.get(aluno.id) ?? [];
      return {
        aluno,
        c: consolidar(doAluno),
        ultima: doAluno.length > 0 ? doAluno[0].criado_em : null, // já vem desc
      };
    })
    .sort((x, y) => y.c.lucro - x.c.lucro);

  const totais = consolidar(ops);
  const proximaOrdemCampo =
    fields.length > 0 ? Math.max(...fields.map((f) => f.ordem)) + 1 : 0;

  return (
    <div>
      <PageHeader
        title="Operações"
        description="O resultado da turma em número — e a configuração do que seus alunos registram."
      />

      <Tabs defaultValue="resultados">
        <TabsList>
          <TabsTrigger value="resultados">Resultados da turma</TabsTrigger>
          <TabsTrigger value="campos">Configurar campos</TabsTrigger>
        </TabsList>

        {/* ── a) Resultados da turma ── */}
        <TabsContent value="resultados">
          <Card className="mt-4">
            <CardContent className="p-0">
              {alunos.length === 0 ? (
                <div className="p-6">
                  <EmptyState
                    title="Nenhum aluno cadastrado"
                    description="Cadastre alunos para acompanhar os resultados da turma aqui."
                  />
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead>Aluno</TableHead>
                      <TableHead className="text-right">Investido</TableHead>
                      <TableHead className="text-right">Retorno</TableHead>
                      <TableHead className="text-right">Lucro</TableHead>
                      <TableHead className="text-right">Margem</TableHead>
                      <TableHead className="text-right">Operações</TableHead>
                      <TableHead>Última operação</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {linhas.map(({ aluno, c, ultima }) => (
                      <TableRow key={aluno.id}>
                        <TableCell>
                          <Link
                            href={`/mentor/alunos/${aluno.id}`}
                            className="flex items-center gap-3 hover:underline"
                          >
                            <Avatar className="size-8">
                              {aluno.foto_url && (
                                <AvatarImage src={aluno.foto_url} alt={aluno.nome} />
                              )}
                              <AvatarFallback>
                                {getInitials(aluno.nome)}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-medium">{aluno.nome}</span>
                          </Link>
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right tabular-nums">
                          {brl(c.investido)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right tabular-nums">
                          {brl(c.retorno)}
                        </TableCell>
                        <TableCell
                          className={cn(
                            "whitespace-nowrap text-right font-semibold tabular-nums",
                            c.lucro > 0 && "text-success",
                            c.lucro < 0 && "text-destructive"
                          )}
                        >
                          {brl(c.lucro)}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-right tabular-nums">
                          {c.fechadas > 0 ? `${c.margemMedia.toFixed(1)}%` : "—"}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {c.totalOperacoes}
                        </TableCell>
                        <TableCell className="whitespace-nowrap text-muted-foreground">
                          {ultima ? formatDate(ultima) : "—"}
                        </TableCell>
                      </TableRow>
                    ))}
                    {/* Linha de totais */}
                    <TableRow className="border-t-2 font-semibold hover:bg-transparent">
                      <TableCell>Total da turma</TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular-nums">
                        {brl(totais.investido)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular-nums">
                        {brl(totais.retorno)}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "whitespace-nowrap text-right tabular-nums",
                          totais.lucro > 0 && "text-success",
                          totais.lucro < 0 && "text-destructive"
                        )}
                      >
                        {brl(totais.lucro)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap text-right tabular-nums">
                        {totais.fechadas > 0
                          ? `${totais.margemMedia.toFixed(1)}%`
                          : "—"}
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {totais.totalOperacoes}
                      </TableCell>
                      <TableCell />
                    </TableRow>
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ── b) Configurar campos (core do produto) ── */}
        <TabsContent value="campos">
          <Card className="mt-4">
            <CardHeader className="flex-row items-start justify-between space-y-0">
              <div className="flex flex-col gap-1.5">
                <CardTitle>Campos do Painel de Operações</CardTitle>
                <CardDescription className="max-w-2xl">
                  Estes campos definem o que seus alunos registram no Painel de
                  Operações. Exemplos: automotivo (modelo, ano), consultoria
                  (cliente, nicho), fitness (peso, medida).
                </CardDescription>
              </div>
              <FieldFormDialog action={salvarCampo} proximaOrdem={proximaOrdemCampo} />
            </CardHeader>
            <CardContent>
              {fields.length === 0 ? (
                <EmptyState
                  title="Nenhum campo configurado"
                  description="Sem campos, seus alunos registram apenas investido e retorno. Crie os campos do seu segmento."
                >
                  <FieldFormDialog action={salvarCampo} proximaOrdem={0} />
                </EmptyState>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="w-16">Ordem</TableHead>
                      <TableHead>Rótulo</TableHead>
                      <TableHead>Chave técnica</TableHead>
                      <TableHead>Tipo</TableHead>
                      <TableHead className="text-right">Ações</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {fields.map((field) => (
                      <TableRow key={field.id}>
                        <TableCell className="tabular-nums text-muted-foreground">
                          {field.ordem}
                        </TableCell>
                        <TableCell className="font-medium">{field.rotulo}</TableCell>
                        <TableCell>
                          <code className="rounded bg-secondary px-1.5 py-0.5 text-xs">
                            {field.nome_campo}
                          </code>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{TIPO_LABEL[field.tipo]}</Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-end gap-1">
                            <FieldFormDialog action={salvarCampo} field={field} />
                            <form action={excluirCampo}>
                              <input type="hidden" name="id" value={field.id} />
                              <Button
                                variant="ghost"
                                size="icon"
                                type="submit"
                                title="Excluir campo"
                                className="text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            </form>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
