import type { Operation, OperationField } from "./types";

/**
 * ─── AGREGAÇÃO DO PAINEL DE OPERAÇÕES ───────────────────────────────────────
 * Compartilhada entre a visão do ALUNO (meus números) e a do MENTOR
 * (números de cada aluno) — mesma régua nos dois lados.
 *
 * Regra: uma operação está "fechada" quando tem retorno registrado (> 0);
 * caso contrário está em andamento e conta só como capital investido.
 */
export interface Consolidado {
  totalOperacoes: number;
  fechadas: number;
  emAndamento: number;
  investido: number;
  retorno: number;
  lucro: number; // apenas das fechadas
  margemMedia: number; // % média sobre o investido das fechadas
  lucroMedioPorOperacao: number;
}

export function consolidar(ops: Operation[]): Consolidado {
  const fechadas = ops.filter((o) => Number(o.valor_retorno) > 0);
  const investido = ops.reduce((s, o) => s + Number(o.valor_investido), 0);
  const retorno = fechadas.reduce((s, o) => s + Number(o.valor_retorno), 0);
  const investidoFechadas = fechadas.reduce(
    (s, o) => s + Number(o.valor_investido),
    0
  );
  const lucro = retorno - investidoFechadas;

  return {
    totalOperacoes: ops.length,
    fechadas: fechadas.length,
    emAndamento: ops.length - fechadas.length,
    investido,
    retorno,
    lucro,
    margemMedia: investidoFechadas > 0 ? (lucro / investidoFechadas) * 100 : 0,
    lucroMedioPorOperacao: fechadas.length > 0 ? lucro / fechadas.length : 0,
  };
}

/** Série mensal (últimos 6 meses) para o gráfico de evolução. */
export function serieMensal(ops: Operation[]) {
  const meses: { mes: string; lucro: number; investido: number }[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    const doMes = ops.filter((o) => {
      const c = new Date(o.criado_em);
      return `${c.getFullYear()}-${c.getMonth()}` === key;
    });
    const fechadas = doMes.filter((o) => Number(o.valor_retorno) > 0);
    meses.push({
      mes: d.toLocaleDateString("pt-BR", { month: "short" }).replace(".", ""),
      lucro: fechadas.reduce(
        (s, o) => s + (Number(o.valor_retorno) - Number(o.valor_investido)),
        0
      ),
      investido: doMes.reduce((s, o) => s + Number(o.valor_investido), 0),
    });
  }
  return meses;
}

/** Formata o valor de um campo dinâmico conforme o tipo definido pelo mentor. */
export function formatFieldValue(
  field: OperationField,
  value: string | number | null | undefined
): string {
  if (value === null || value === undefined || value === "") return "—";
  if (field.tipo === "data") {
    const d = new Date(String(value));
    return isNaN(d.getTime())
      ? String(value)
      : d.toLocaleDateString("pt-BR", { timeZone: "UTC" });
  }
  return String(value);
}
