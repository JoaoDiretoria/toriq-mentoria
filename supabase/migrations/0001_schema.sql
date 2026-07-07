-- ═══════════════════════════════════════════════════════════════════════════
-- PLATAFORMA DE MENTORIA — SCHEMA MULTI-TENANT (single database + RLS)
--
-- Estratégia de isolamento:
--   • Todas as tabelas de domínio carregam `tenant_id`.
--   • Row-Level Security ativa em TODAS as tabelas.
--   • As policies usam duas funções helper (SECURITY DEFINER) que leem o
--     perfil do usuário autenticado UMA vez, evitando recursão de RLS na
--     própria tabela `users`.
--   • O Super Admin (papel = 'super_admin') atravessa qualquer tenant.
-- ═══════════════════════════════════════════════════════════════════════════

create extension if not exists pgcrypto;

-- ─── TENANTS ────────────────────────────────────────────────────────────────
create table public.tenants (
  id             uuid primary key default gen_random_uuid(),
  nome           text not null,
  subdominio     text not null unique check (subdominio ~ '^[a-z0-9-]{3,63}$'),
  dominio_custom text unique,
  logo_url       text,
  cor_primaria   text not null default '#f59e0b',   -- hex; vira CSS var em runtime
  cor_secundaria text not null default '#18181b',
  fonte          text not null default 'inter',      -- inter | sora | space-grotesk | manrope
  favicon_url    text,
  video_boas_vindas_url text,
  plano          text not null default 'starter' check (plano in ('starter','profissional','aceleradora')),
  status         text not null default 'ativo' check (status in ('ativo','suspenso','trial')),
  criado_em      timestamptz not null default now()
);

-- ─── USERS (perfil; a senha vive em auth.users, gerida pelo Supabase Auth) ──
create table public.users (
  id                uuid primary key references auth.users(id) on delete cascade,
  tenant_id         uuid references public.tenants(id) on delete cascade, -- null p/ super_admin
  nome              text not null,
  email             text not null,
  papel             text not null default 'aluno' check (papel in ('super_admin','mentor','aluno')),
  foto_url          text,
  status_assinatura text not null default 'ativa' check (status_assinatura in ('ativa','inadimplente','cancelada','revogada')),
  fase_mentoria     text not null default 'onboarding',
  criado_em         timestamptz not null default now(),
  unique (tenant_id, email)
);
create index users_tenant_idx on public.users (tenant_id);

-- ─── ASSINATURAS DO SAAS (billing recorrente dos tenants) ───────────────────
create table public.subscriptions (
  id              uuid primary key default gen_random_uuid(),
  tenant_id       uuid not null references public.tenants(id) on delete cascade,
  plano           text not null check (plano in ('starter','profissional','aceleradora')),
  valor           numeric(10,2) not null,
  ciclo           text not null default 'mensal' check (ciclo in ('mensal','anual')),
  status          text not null default 'ativa' check (status in ('ativa','atrasada','cancelada','trial')),
  inicio          date not null default current_date,
  proxima_cobranca date
);
create index subscriptions_tenant_idx on public.subscriptions (tenant_id);

-- ─── CONTEÚDO: MÓDULOS E AULAS ──────────────────────────────────────────────
create table public.modules (
  id        uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  titulo    text not null,
  descricao text,
  ordem     int not null default 0
);
create index modules_tenant_idx on public.modules (tenant_id);

create table public.lessons (
  id                 uuid primary key default gen_random_uuid(),
  tenant_id          uuid not null references public.tenants(id) on delete cascade,
  module_id          uuid not null references public.modules(id) on delete cascade,
  titulo             text not null,
  descricao          text,
  video_url          text,
  duracao            int not null default 0,          -- segundos
  ordem              int not null default 0,
  e_gravacao_ao_vivo boolean not null default false
);
create index lessons_tenant_idx on public.lessons (tenant_id, module_id);

create table public.lesson_progress (
  id                uuid primary key default gen_random_uuid(),
  tenant_id         uuid not null references public.tenants(id) on delete cascade,
  user_id           uuid not null references public.users(id) on delete cascade,
  lesson_id         uuid not null references public.lessons(id) on delete cascade,
  concluida         boolean not null default false,
  segundo_onde_parou int not null default 0,           -- player retoma daqui
  atualizado_em     timestamptz not null default now(),
  unique (user_id, lesson_id)
);
create index lesson_progress_tenant_idx on public.lesson_progress (tenant_id, user_id);

-- ─── MATERIAIS ──────────────────────────────────────────────────────────────
create table public.materials (
  id          uuid primary key default gen_random_uuid(),
  tenant_id   uuid not null references public.tenants(id) on delete cascade,
  titulo      text not null,
  tipo        text not null default 'pdf' check (tipo in ('pdf','planilha','video','link','imagem','outro')),
  arquivo_url text not null,
  tema        text not null default 'Geral',
  criado_em   timestamptz not null default now()
);
create index materials_tenant_idx on public.materials (tenant_id);

-- ─── AGENDA / ENCONTROS ─────────────────────────────────────────────────────
create table public.events (
  id           uuid primary key default gen_random_uuid(),
  tenant_id    uuid not null references public.tenants(id) on delete cascade,
  titulo       text not null,
  descricao    text,
  data_hora    timestamptz not null,
  link_reuniao text,                                   -- Zoom / Meet
  gravacao_url text,                                   -- card vira gravação depois
  status       text not null default 'agendado' check (status in ('agendado','ao_vivo','concluido','cancelado'))
);
create index events_tenant_idx on public.events (tenant_id, data_hora);

-- ═══════════════════════════════════════════════════════════════════════════
-- PAINEL DE OPERAÇÕES — o diferencial da plataforma
--
-- `operation_fields`  → o MENTOR define os campos do seu segmento
--                       (automotivo: modelo, ano; consultoria: cliente, nicho;
--                        fitness: peso, medida...).
-- `operations`        → o ALUNO registra cada operação. Os campos dinâmicos
--                       vão em `dados_json` (chave = operation_fields.nome_campo);
--                       `valor_investido` / `valor_retorno` são colunas fixas
--                       para permitir agregação SQL (soma, margem, evolução)
--                       independente do segmento.
-- Resultado: qualquer nicho é atendido SEM alterar o schema.
-- ═══════════════════════════════════════════════════════════════════════════
create table public.operation_fields (
  id         uuid primary key default gen_random_uuid(),
  tenant_id  uuid not null references public.tenants(id) on delete cascade,
  nome_campo text not null,                             -- slug: "modelo_carro"
  rotulo     text not null,                             -- exibição: "Modelo do carro"
  tipo       text not null default 'texto' check (tipo in ('numero','texto','data')),
  ordem      int not null default 0,
  unique (tenant_id, nome_campo)
);
create index operation_fields_tenant_idx on public.operation_fields (tenant_id);

create table public.operations (
  id              uuid primary key default gen_random_uuid(),
  tenant_id       uuid not null references public.tenants(id) on delete cascade,
  user_id         uuid not null references public.users(id) on delete cascade,
  dados_json      jsonb not null default '{}'::jsonb,   -- valores dos campos dinâmicos
  valor_investido numeric(12,2) not null default 0,
  valor_retorno   numeric(12,2) not null default 0,
  criado_em       timestamptz not null default now()
);
create index operations_tenant_idx on public.operations (tenant_id, user_id, criado_em);

-- ─── COMUNIDADE / NOTIFICAÇÕES / DIAGNÓSTICO ────────────────────────────────
create table public.community_posts (
  id        uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id   uuid not null references public.users(id) on delete cascade,
  conteudo  text not null,
  canal     text not null default 'comunidade' check (canal in ('comunidade','duvidas')),
  parent_id uuid references public.community_posts(id) on delete cascade,
  criado_em timestamptz not null default now()
);
create index community_posts_tenant_idx on public.community_posts (tenant_id, canal, criado_em);

create table public.notifications (
  id        uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references public.tenants(id) on delete cascade,
  user_id   uuid not null references public.users(id) on delete cascade,
  titulo    text not null,
  mensagem  text not null,
  lida      boolean not null default false,
  criado_em timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, lida);

create table public.diagnostics (
  id             uuid primary key default gen_random_uuid(),
  tenant_id      uuid not null references public.tenants(id) on delete cascade,
  user_id        uuid not null references public.users(id) on delete cascade,
  respostas_json jsonb not null default '{}'::jsonb,    -- linha de base p/ medir evolução
  criado_em      timestamptz not null default now(),
  unique (user_id)
);

-- ═══════════════════════════════════════════════════════════════════════════
-- FUNÇÕES HELPER DE RLS
-- SECURITY DEFINER: rodam como owner e portanto NÃO disparam as policies da
-- tabela `users` — é isso que quebra a recursão (policy de users chamaria a
-- função, que leria users, que dispararia a policy...).
-- ═══════════════════════════════════════════════════════════════════════════
create or replace function public.auth_tenant_id()
returns uuid language sql stable security definer set search_path = public as
$$ select tenant_id from public.users where id = auth.uid() $$;

create or replace function public.auth_papel()
returns text language sql stable security definer set search_path = public as
$$ select papel from public.users where id = auth.uid() $$;

-- ═══════════════════════════════════════════════════════════════════════════
-- ROW-LEVEL SECURITY
-- Padrão por tabela:
--   • super_admin  → tudo, em qualquer tenant
--   • mentor       → tudo, apenas no PRÓPRIO tenant
--   • aluno        → leitura no próprio tenant; escrita só nas próprias linhas
--   • anon         → apenas branding de tenants ativos (telas de login/tema)
-- ═══════════════════════════════════════════════════════════════════════════
alter table public.tenants          enable row level security;
alter table public.users            enable row level security;
alter table public.subscriptions    enable row level security;
alter table public.modules          enable row level security;
alter table public.lessons          enable row level security;
alter table public.lesson_progress  enable row level security;
alter table public.materials        enable row level security;
alter table public.events           enable row level security;
alter table public.operation_fields enable row level security;
alter table public.operations       enable row level security;
alter table public.community_posts  enable row level security;
alter table public.notifications    enable row level security;
alter table public.diagnostics      enable row level security;

-- ── tenants ──
-- Branding é público: o middleware e a tela de login precisam resolver o
-- tenant ANTES de existir sessão. Nada sensível vive nesta tabela.
create policy tenants_public_read on public.tenants
  for select using (status in ('ativo','trial') or public.auth_papel() = 'super_admin');
create policy tenants_super_admin_all on public.tenants
  for all using (public.auth_papel() = 'super_admin')
  with check (public.auth_papel() = 'super_admin');
create policy tenants_mentor_update on public.tenants
  for update using (public.auth_papel() = 'mentor' and id = public.auth_tenant_id())
  with check (id = public.auth_tenant_id());

-- ── users ──
create policy users_self_read on public.users
  for select using (id = auth.uid());
create policy users_same_tenant_read on public.users
  for select using (tenant_id is not null and tenant_id = public.auth_tenant_id());
create policy users_super_admin_all on public.users
  for all using (public.auth_papel() = 'super_admin')
  with check (public.auth_papel() = 'super_admin');
create policy users_mentor_manage on public.users
  for all using (public.auth_papel() = 'mentor' and tenant_id = public.auth_tenant_id())
  with check (tenant_id = public.auth_tenant_id() and papel <> 'super_admin');
create policy users_self_update on public.users
  for update using (id = auth.uid())
  with check (id = auth.uid());

-- ── subscriptions ──
create policy subscriptions_super_admin_all on public.subscriptions
  for all using (public.auth_papel() = 'super_admin')
  with check (public.auth_papel() = 'super_admin');
create policy subscriptions_mentor_read on public.subscriptions
  for select using (public.auth_papel() = 'mentor' and tenant_id = public.auth_tenant_id());

-- ── Macro de conteúdo: leitura por membros do tenant, escrita pelo mentor ──
-- (repetida por tabela porque Postgres não tem "policy template")
create policy modules_member_read on public.modules
  for select using (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin');
create policy modules_mentor_write on public.modules
  for all using (public.auth_papel() in ('mentor','super_admin') and (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin'))
  with check (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin');

create policy lessons_member_read on public.lessons
  for select using (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin');
create policy lessons_mentor_write on public.lessons
  for all using (public.auth_papel() in ('mentor','super_admin') and (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin'))
  with check (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin');

create policy materials_member_read on public.materials
  for select using (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin');
create policy materials_mentor_write on public.materials
  for all using (public.auth_papel() in ('mentor','super_admin') and (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin'))
  with check (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin');

create policy events_member_read on public.events
  for select using (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin');
create policy events_mentor_write on public.events
  for all using (public.auth_papel() in ('mentor','super_admin') and (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin'))
  with check (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin');

create policy operation_fields_member_read on public.operation_fields
  for select using (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin');
create policy operation_fields_mentor_write on public.operation_fields
  for all using (public.auth_papel() in ('mentor','super_admin') and (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin'))
  with check (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin');

-- ── lesson_progress: aluno escreve o PRÓPRIO progresso; mentor lê todos ──
create policy lesson_progress_own_all on public.lesson_progress
  for all using (user_id = auth.uid() and tenant_id = public.auth_tenant_id())
  with check (user_id = auth.uid() and tenant_id = public.auth_tenant_id());
create policy lesson_progress_mentor_read on public.lesson_progress
  for select using (public.auth_papel() in ('mentor','super_admin') and (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin'));

-- ── operations: aluno gerencia as PRÓPRIAS operações; mentor lê todas ──
-- É esta separação que permite ao mentor "ver quem executa sem depender de
-- relato" mantendo cada aluno cego para os números dos colegas.
create policy operations_own_all on public.operations
  for all using (user_id = auth.uid() and tenant_id = public.auth_tenant_id())
  with check (user_id = auth.uid() and tenant_id = public.auth_tenant_id());
create policy operations_mentor_read on public.operations
  for select using (public.auth_papel() in ('mentor','super_admin') and (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin'));

-- ── diagnostics: idem operations ──
create policy diagnostics_own_all on public.diagnostics
  for all using (user_id = auth.uid() and tenant_id = public.auth_tenant_id())
  with check (user_id = auth.uid() and tenant_id = public.auth_tenant_id());
create policy diagnostics_mentor_read on public.diagnostics
  for select using (public.auth_papel() in ('mentor','super_admin') and (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin'));

-- ── community_posts: membros leem e postam no próprio tenant ──
create policy community_member_read on public.community_posts
  for select using (tenant_id = public.auth_tenant_id() or public.auth_papel() = 'super_admin');
create policy community_member_insert on public.community_posts
  for insert with check (user_id = auth.uid() and tenant_id = public.auth_tenant_id());
create policy community_own_delete on public.community_posts
  for delete using (user_id = auth.uid() or (public.auth_papel() = 'mentor' and tenant_id = public.auth_tenant_id()));

-- ── notifications: usuário lê/marca as suas; mentor cria para o tenant ──
create policy notifications_own_read on public.notifications
  for select using (user_id = auth.uid());
create policy notifications_own_update on public.notifications
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy notifications_mentor_insert on public.notifications
  for insert with check (public.auth_papel() in ('mentor','super_admin') and tenant_id = public.auth_tenant_id());
create policy notifications_mentor_read on public.notifications
  for select using (public.auth_papel() in ('mentor','super_admin') and tenant_id = public.auth_tenant_id());

-- ─── STORAGE: bucket público para logos/materiais/fotos ─────────────────────
insert into storage.buckets (id, name, public) values ('branding', 'branding', true)
on conflict (id) do nothing;
create policy branding_public_read on storage.objects
  for select using (bucket_id = 'branding');
create policy branding_auth_write on storage.objects
  for insert with check (bucket_id = 'branding' and auth.role() = 'authenticated');
