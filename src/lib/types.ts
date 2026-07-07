// ─── Tipos do banco (espelham supabase/migrations/0001_schema.sql) ──────────

export type Plano = "starter" | "profissional" | "aceleradora";
export type Papel = "super_admin" | "mentor" | "aluno";
export type TenantStatus = "ativo" | "suspenso" | "trial";
export type FieldTipo = "numero" | "texto" | "data";

export interface Tenant {
  id: string;
  nome: string;
  subdominio: string;
  dominio_custom: string | null;
  logo_url: string | null;
  cor_primaria: string;
  cor_secundaria: string;
  fonte: string;
  favicon_url: string | null;
  video_boas_vindas_url: string | null;
  plano: Plano;
  status: TenantStatus;
  criado_em: string;
}

export interface UserProfile {
  id: string;
  tenant_id: string | null;
  nome: string;
  email: string;
  papel: Papel;
  foto_url: string | null;
  status_assinatura: "ativa" | "inadimplente" | "cancelada" | "revogada";
  fase_mentoria: string;
  criado_em: string;
}

export interface Subscription {
  id: string;
  tenant_id: string;
  plano: Plano;
  valor: number;
  ciclo: "mensal" | "anual";
  status: "ativa" | "atrasada" | "cancelada" | "trial";
  inicio: string;
  proxima_cobranca: string | null;
}

export interface Module {
  id: string;
  tenant_id: string;
  titulo: string;
  descricao: string | null;
  ordem: number;
}

export interface Lesson {
  id: string;
  tenant_id: string;
  module_id: string;
  titulo: string;
  descricao: string | null;
  video_url: string | null;
  duracao: number;
  ordem: number;
  e_gravacao_ao_vivo: boolean;
}

export interface LessonProgress {
  id: string;
  tenant_id: string;
  user_id: string;
  lesson_id: string;
  concluida: boolean;
  segundo_onde_parou: number;
  atualizado_em: string;
}

export interface Material {
  id: string;
  tenant_id: string;
  titulo: string;
  tipo: "pdf" | "planilha" | "video" | "link" | "imagem" | "outro";
  arquivo_url: string;
  tema: string;
  criado_em: string;
}

export interface EventItem {
  id: string;
  tenant_id: string;
  titulo: string;
  descricao: string | null;
  data_hora: string;
  link_reuniao: string | null;
  gravacao_url: string | null;
  status: "agendado" | "ao_vivo" | "concluido" | "cancelado";
}

/**
 * Campo dinâmico do Painel de Operações — definido pelo MENTOR.
 * `nome_campo` é a chave usada em Operation.dados_json.
 */
export interface OperationField {
  id: string;
  tenant_id: string;
  nome_campo: string;
  rotulo: string;
  tipo: FieldTipo;
  ordem: number;
}

/**
 * Uma operação registrada pelo ALUNO. Os campos do segmento vivem em
 * `dados_json`; investido/retorno são colunas fixas para agregação.
 */
export interface Operation {
  id: string;
  tenant_id: string;
  user_id: string;
  dados_json: Record<string, string | number | null>;
  valor_investido: number;
  valor_retorno: number;
  criado_em: string;
}

export interface CommunityPost {
  id: string;
  tenant_id: string;
  user_id: string;
  conteudo: string;
  canal: "comunidade" | "duvidas";
  parent_id: string | null;
  criado_em: string;
  users?: Pick<UserProfile, "nome" | "foto_url" | "papel">;
}

export interface AppNotification {
  id: string;
  tenant_id: string;
  user_id: string;
  titulo: string;
  mensagem: string;
  lida: boolean;
  criado_em: string;
}

export interface Diagnostic {
  id: string;
  tenant_id: string;
  user_id: string;
  respostas_json: Record<string, string | number>;
  criado_em: string;
}
