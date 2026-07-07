import type { Plano } from "./types";

/** Planos do SaaS e seus limites — usados no billing e no enforcement por tenant. */
export const PLANS: Record<
  Plano,
  {
    nome: string;
    precoMensal: number;
    limiteAlunos: number | null; // null = ilimitado
    recursos: string[];
    destaque?: boolean;
  }
> = {
  starter: {
    nome: "Starter",
    precoMensal: 197,
    limiteAlunos: 50,
    recursos: [
      "Até 50 alunos ativos",
      "Marca própria (logo + cores)",
      "Trilha de aulas, materiais e agenda",
      "Painel de Operações básico",
      "Comunidade",
    ],
  },
  profissional: {
    nome: "Profissional",
    precoMensal: 397,
    limiteAlunos: 300,
    destaque: true,
    recursos: [
      "Até 300 alunos ativos",
      "Tudo do Starter",
      "Domínio próprio",
      "Painel de Operações configurável por segmento",
      "Notificações automáticas e relatórios de engajamento",
      "Suporte prioritário",
    ],
  },
  aceleradora: {
    nome: "Aceleradora",
    precoMensal: 897,
    limiteAlunos: null,
    recursos: [
      "Alunos ilimitados",
      "Tudo do Profissional",
      "Ranking, certificados e gamificação",
      "Calculadoras/ferramentas do segmento",
      "Gestor de conta dedicado",
    ],
  },
};

export function planoPermiteDominioCustom(plano: Plano) {
  return plano !== "starter";
}
