# Mentora — SaaS white-label de mentoria/aceleração

Plataforma multi-tenant para mentores, influenciadores e experts venderem
mentoria com a **própria marca**: aulas em módulos, materiais, agenda de
encontros, comunidade e o **Painel de Operações** — o diferencial que mostra,
em número, quem realmente executa.

## Stack

- **Next.js 15** (App Router) + TypeScript
- **Tailwind CSS v4** + shadcn/ui
- **Supabase** (PostgreSQL + Auth + Storage) com **Row-Level Security por `tenant_id`**
- Multi-tenancy por **subdomínio** (`mentor.plataforma.com`) e **domínio custom**, com theming dinâmico por tenant (logo, cores, fonte, favicon)

## Arquitetura em 60 segundos

| Camada | Onde | O que faz |
|---|---|---|
| Resolução de tenant | [src/middleware.ts](src/middleware.ts) | Host → subdomínio (ou lookup de domínio custom) → rewrite invisível para `/t/[tenant]/*` |
| Theming dinâmico | [src/lib/tenant.ts](src/lib/tenant.ts) + [src/app/t/[tenant]/layout.tsx](src/app/t/%5Btenant%5D/layout.tsx) | CSS vars (`--primary`, fonte) injetadas por tenant — toda a UI reflete a marca em tempo real |
| Isolamento de dados | [supabase/migrations/0001_schema.sql](supabase/migrations/0001_schema.sql) | RLS em **todas** as tabelas: aluno vê só o próprio, mentor vê o tenant, super admin vê tudo |
| Painel de Operações | `operation_fields` + `operations.dados_json` | O mentor define os campos do segmento; o aluno preenche; agregação via colunas fixas `valor_investido`/`valor_retorno` — **qualquer nicho sem alterar schema** |

Três papéis:

- **Super Admin** (`/admin`, domínio raiz): tenants, planos/assinaturas, MRR, churn
- **Mentor** (`/mentor`, host do tenant): marca, campos do painel, alunos, conteúdo, agenda, avisos
- **Mentorado** (`/aluno`, host do tenant): boas-vindas + diagnóstico, trilha de aulas com resume, materiais, agenda, **Painel de Operações**, comunidade, perfil

## Setup

### 1. Supabase

1. Crie um projeto em [supabase.com](https://supabase.com).
2. No **SQL Editor**, execute na ordem:
   1. `supabase/migrations/0001_schema.sql` (schema + RLS + bucket de storage)
   2. `supabase/seed.sql` (dados de demonstração)
3. Copie as chaves em *Settings → API*.

### 2. Variáveis de ambiente

```bash
cp .env.example .env.local
```

Preencha `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY` e mantenha `NEXT_PUBLIC_ROOT_DOMAIN=localhost:3000`
em desenvolvimento.

### 3. Rodar

```bash
npm install
npm run dev
```

| Área | URL | Login (seed) |
|---|---|---|
| Landing + Super Admin | http://localhost:3000 | `admin@plataforma.com` / `admin1234` |
| Tenant demo (mentor) | http://aceleramotors.localhost:3000 | `ricardo@aceleramotors.com` / `demo1234` |
| Tenant demo (aluno) | http://aceleramotors.localhost:3000 | `maria@demo.com` / `demo1234` (também joao/pedro/ana/lucas@demo.com) |

> Subdomínios de `localhost` funcionam nativamente em Chrome/Edge/Firefox —
> não precisa editar hosts.

### 4. Produção

- Aponte um wildcard DNS `*.seudominio.com` para o deploy (Vercel: adicione o
  domínio wildcard ao projeto) e defina `NEXT_PUBLIC_ROOT_DOMAIN=seudominio.com`.
- Domínio custom de tenant: o mentor cadastra em *Marca*; adicione o domínio ao
  projeto na Vercel (ou proxy) — o middleware resolve via `tenants.dominio_custom`.

## O Painel de Operações (diferencial)

1. O **mentor** define campos em *Operações → Configurar campos*
   (ex. automotivo: modelo, ano, data de compra/venda; consultoria: cliente,
   nicho; fitness: peso, medida). Vira linhas em `operation_fields`.
2. O **aluno** registra cada operação num formulário **gerado dinamicamente**
   a partir desses campos ([operation-form.tsx](src/components/operations/operation-form.tsx)),
   sempre com `valor_investido`/`valor_retorno` fixos.
3. A plataforma consolida ([src/lib/operations.ts](src/lib/operations.ts)):
   total investido, retorno acumulado, lucro, margem média e evolução vs. a
   linha de base do diagnóstico inicial.
4. O **mentor** vê o ranking de execução da turma e o detalhe por aluno — sem
   depender de relato.

## Estrutura

```
src/
├── middleware.ts               # tenant por host + refresh de sessão
├── app/
│   ├── page.tsx                # landing comercial (domínio raiz)
│   ├── login/                  # login super admin
│   ├── admin/                  # Super Admin: métricas, tenants, assinaturas
│   └── t/[tenant]/             # tudo que vive sob host de tenant
│       ├── layout.tsx          # theming dinâmico (CSS vars da marca)
│       ├── login/              # login white-label
│       ├── mentor/             # painel do mentor
│       └── aluno/              # área do aluno (operacoes/ = diferencial)
├── components/                 # ui/ (shadcn) · shell/ · operations/ · ...
└── lib/                        # supabase clients · tenant · auth · operations
supabase/
├── migrations/0001_schema.sql  # schema + RLS + policies
└── seed.sql                    # tenant demo automotivo + alunos
```

## Segurança

- **RLS em todas as tabelas** — o isolamento por tenant é imposto no banco;
  mesmo um bug de aplicação não vaza dados entre tenants.
- Helpers `auth_tenant_id()` / `auth_papel()` são `SECURITY DEFINER` para
  evitar recursão de policy.
- A `service_role` key só é usada em server actions administrativas
  ([src/lib/supabase/admin.ts](src/lib/supabase/admin.ts), protegida por `server-only`).
- Server actions derivam `tenant_id`/`user_id` **da sessão**, nunca do form.
