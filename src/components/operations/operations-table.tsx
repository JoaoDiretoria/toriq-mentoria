import type { Operation, OperationField } from "@/lib/types";
import { formatFieldValue } from "@/lib/operations";
import { brl, formatDate, cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";

/**
 * Tabela de operações com COLUNAS DINÂMICAS: uma coluna por campo definido
 * pelo mentor + as colunas fixas de resultado. Reutilizada pelo aluno (suas
 * operações) e pelo mentor (operações de cada aluno).
 */
export function OperationsTable({
  operations,
  fields,
  actions,
}: {
  operations: Operation[];
  fields: OperationField[];
  /** Célula extra de ações por linha (fechar/excluir) — opcional */
  actions?: (op: Operation) => React.ReactNode;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          <TableHead>Data</TableHead>
          {fields.map((f) => (
            <TableHead key={f.id}>{f.rotulo}</TableHead>
          ))}
          <TableHead className="text-right">Investido</TableHead>
          <TableHead className="text-right">Retorno</TableHead>
          <TableHead className="text-right">Lucro</TableHead>
          <TableHead>Status</TableHead>
          {actions && <TableHead />}
        </TableRow>
      </TableHeader>
      <TableBody>
        {operations.map((op) => {
          const fechada = Number(op.valor_retorno) > 0;
          const lucro = Number(op.valor_retorno) - Number(op.valor_investido);
          return (
            <TableRow key={op.id}>
              <TableCell className="whitespace-nowrap text-muted-foreground">
                {formatDate(op.criado_em)}
              </TableCell>
              {fields.map((f) => (
                <TableCell key={f.id} className="max-w-[180px] truncate">
                  {formatFieldValue(f, op.dados_json?.[f.nome_campo])}
                </TableCell>
              ))}
              <TableCell className="whitespace-nowrap text-right tabular-nums">
                {brl(Number(op.valor_investido))}
              </TableCell>
              <TableCell className="whitespace-nowrap text-right tabular-nums">
                {fechada ? brl(Number(op.valor_retorno)) : "—"}
              </TableCell>
              <TableCell
                className={cn(
                  "whitespace-nowrap text-right font-semibold tabular-nums",
                  fechada && lucro >= 0 && "text-success",
                  fechada && lucro < 0 && "text-destructive"
                )}
              >
                {fechada ? brl(lucro) : "—"}
              </TableCell>
              <TableCell>
                {fechada ? (
                  <Badge variant="success">Fechada</Badge>
                ) : (
                  <Badge variant="warning">Em andamento</Badge>
                )}
              </TableCell>
              {actions && <TableCell className="text-right">{actions(op)}</TableCell>}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
