-- ═══════════════════════════════════════════════════════════════════════════
-- SEED — dados de demonstração
--
-- Tenant demo: "Acelera Motors" (mentoria automotiva estilo aceleradora)
--   Mentor:  ricardo@aceleramotors.com  / senha: demo1234
--   Alunos:  joao@demo.com, maria@demo.com, pedro@demo.com,
--            ana@demo.com, lucas@demo.com               / senha: demo1234
--   Super Admin (domínio raiz): admin@plataforma.com    / senha: admin1234
--
-- Rode DEPOIS de 0001_schema.sql (SQL Editor do Supabase ou `supabase db reset`).
-- Os inserts em auth.users usam crypt() — padrão para seeds de dev.
-- ═══════════════════════════════════════════════════════════════════════════

-- UUIDs fixos para o seed ser determinístico e re-rodável
do $$
declare
  v_tenant   uuid := 'a0000000-0000-4000-8000-000000000001';
  v_admin    uuid := 'b0000000-0000-4000-8000-000000000001';
  v_mentor   uuid := 'b0000000-0000-4000-8000-000000000002';
  v_joao     uuid := 'b0000000-0000-4000-8000-000000000003';
  v_maria    uuid := 'b0000000-0000-4000-8000-000000000004';
  v_pedro    uuid := 'b0000000-0000-4000-8000-000000000005';
  v_ana      uuid := 'b0000000-0000-4000-8000-000000000006';
  v_lucas    uuid := 'b0000000-0000-4000-8000-000000000007';
  v_mod1     uuid := 'c0000000-0000-4000-8000-000000000001';
  v_mod2     uuid := 'c0000000-0000-4000-8000-000000000002';
  v_mod3     uuid := 'c0000000-0000-4000-8000-000000000003';
  v_aula     uuid;
  v_email    text;
  v_uid      uuid;
  v_nome     text;
begin
  -- ── Tenant ──────────────────────────────────────────────────────────────
  insert into public.tenants (id, nome, subdominio, cor_primaria, cor_secundaria, fonte, plano, status, video_boas_vindas_url)
  values (v_tenant, 'Acelera Motors', 'aceleramotors', '#f59e0b', '#0a0a0a', 'sora', 'profissional', 'ativo',
          'https://www.youtube.com/embed/dQw4w9WgXcQ')
  on conflict (id) do nothing;

  insert into public.subscriptions (tenant_id, plano, valor, ciclo, status, inicio, proxima_cobranca)
  values (v_tenant, 'profissional', 397.00, 'mensal', 'ativa', current_date - interval '4 months', current_date + interval '12 days');

  -- ── Usuários (auth.users + public.users) ────────────────────────────────
  for v_uid, v_email, v_nome in
    select * from (values
      (v_admin,  'admin@plataforma.com',      'Administrador SaaS'),
      (v_mentor, 'ricardo@aceleramotors.com', 'Ricardo Sanches'),
      (v_joao,   'joao@demo.com',             'João Ferreira'),
      (v_maria,  'maria@demo.com',            'Maria Oliveira'),
      (v_pedro,  'pedro@demo.com',            'Pedro Almeida'),
      (v_ana,    'ana@demo.com',              'Ana Costa'),
      (v_lucas,  'lucas@demo.com',            'Lucas Martins')
    ) as t(uid, email, nome)
  loop
    insert into auth.users (id, instance_id, aud, role, email, encrypted_password,
                            email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
    values (v_uid, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated',
            v_email,
            crypt(case when v_uid = v_admin then 'admin1234' else 'demo1234' end, gen_salt('bf')),
            now(), '{"provider":"email","providers":["email"]}', jsonb_build_object('nome', v_nome), now(), now())
    on conflict (id) do nothing;
    insert into auth.identities (id, provider_id, user_id, identity_data, provider, created_at, updated_at, last_sign_in_at)
    values (gen_random_uuid(), v_uid::text, v_uid,
            jsonb_build_object('sub', v_uid::text, 'email', v_email), 'email', now(), now(), now())
    on conflict do nothing;
  end loop;

  insert into public.users (id, tenant_id, nome, email, papel, fase_mentoria, status_assinatura, foto_url) values
    (v_admin,  null,     'Administrador SaaS', 'admin@plataforma.com',      'super_admin', 'n/a',        'ativa', null),
    (v_mentor, v_tenant, 'Ricardo Sanches',    'ricardo@aceleramotors.com', 'mentor',      'n/a',        'ativa', 'https://api.dicebear.com/9.x/initials/svg?seed=RS'),
    (v_joao,   v_tenant, 'João Ferreira',      'joao@demo.com',             'aluno',       'execucao',   'ativa', 'https://api.dicebear.com/9.x/initials/svg?seed=JF'),
    (v_maria,  v_tenant, 'Maria Oliveira',     'maria@demo.com',            'aluno',       'escala',     'ativa', 'https://api.dicebear.com/9.x/initials/svg?seed=MO'),
    (v_pedro,  v_tenant, 'Pedro Almeida',      'pedro@demo.com',            'aluno',       'execucao',   'ativa', 'https://api.dicebear.com/9.x/initials/svg?seed=PA'),
    (v_ana,    v_tenant, 'Ana Costa',          'ana@demo.com',              'aluno',       'onboarding', 'ativa', 'https://api.dicebear.com/9.x/initials/svg?seed=AC'),
    (v_lucas,  v_tenant, 'Lucas Martins',      'lucas@demo.com',            'aluno',       'onboarding', 'inadimplente', 'https://api.dicebear.com/9.x/initials/svg?seed=LM')
  on conflict (id) do nothing;

  -- ── Painel de Operações: campos do segmento AUTOMOTIVO ──────────────────
  -- É esta configuração que o mentor de outro nicho trocaria pelos campos dele.
  insert into public.operation_fields (tenant_id, nome_campo, rotulo, tipo, ordem) values
    (v_tenant, 'modelo',      'Modelo do carro',   'texto',  1),
    (v_tenant, 'ano',         'Ano',               'numero', 2),
    (v_tenant, 'data_compra', 'Data da compra',    'data',   3),
    (v_tenant, 'data_venda',  'Data da venda',     'data',   4),
    (v_tenant, 'origem',      'Origem do carro',   'texto',  5);

  -- ── Operações dos alunos (compra e venda de carros) ─────────────────────
  insert into public.operations (tenant_id, user_id, dados_json, valor_investido, valor_retorno, criado_em) values
    (v_tenant, v_joao,  '{"modelo":"Onix LT 1.0","ano":2019,"data_compra":"2026-04-02","data_venda":"2026-04-28","origem":"Leilão"}',        38500, 46900, now() - interval '90 days'),
    (v_tenant, v_joao,  '{"modelo":"HB20 Comfort","ano":2020,"data_compra":"2026-05-05","data_venda":"2026-05-30","origem":"Particular"}',   45200, 52800, now() - interval '55 days'),
    (v_tenant, v_joao,  '{"modelo":"Argo Drive 1.3","ano":2021,"data_compra":"2026-06-10","data_venda":"2026-07-01","origem":"Leilão"}',     51000, 60400, now() - interval '12 days'),
    (v_tenant, v_maria, '{"modelo":"Corolla XEi","ano":2018,"data_compra":"2026-03-15","data_venda":"2026-04-10","origem":"Repasse"}',       78000, 91500, now() - interval '110 days'),
    (v_tenant, v_maria, '{"modelo":"Civic EXL","ano":2019,"data_compra":"2026-04-20","data_venda":"2026-05-18","origem":"Leilão"}',          84500, 99800, now() - interval '70 days'),
    (v_tenant, v_maria, '{"modelo":"Compass Sport","ano":2020,"data_compra":"2026-05-25","data_venda":"2026-06-22","origem":"Particular"}',  98000, 114500, now() - interval '30 days'),
    (v_tenant, v_maria, '{"modelo":"T-Cross 200 TSI","ano":2021,"data_compra":"2026-06-18","data_venda":null,"origem":"Leilão"}',            89000, 0,      now() - interval '8 days'),
    (v_tenant, v_pedro, '{"modelo":"Gol 1.6 MSI","ano":2017,"data_compra":"2026-05-12","data_venda":"2026-06-09","origem":"Particular"}',    29800, 34200, now() - interval '40 days'),
    (v_tenant, v_ana,   '{"modelo":"Kwid Zen","ano":2020,"data_compra":"2026-06-28","data_venda":null,"origem":"Leilão"}',                   31500, 0,      now() - interval '9 days');

  -- ── Diagnóstico inicial (linha de base) ─────────────────────────────────
  insert into public.diagnostics (tenant_id, user_id, respostas_json) values
    (v_tenant, v_joao,  '{"faturamento_mensal": 4500, "operacoes_por_mes": 1, "capital_disponivel": 40000, "principal_dificuldade": "Precificar na compra", "meta_6_meses": "3 carros/mês"}'),
    (v_tenant, v_maria, '{"faturamento_mensal": 12000, "operacoes_por_mes": 2, "capital_disponivel": 90000, "principal_dificuldade": "Escalar sem pátio", "meta_6_meses": "5 carros/mês"}'),
    (v_tenant, v_pedro, '{"faturamento_mensal": 0, "operacoes_por_mes": 0, "capital_disponivel": 30000, "principal_dificuldade": "Primeira compra segura", "meta_6_meses": "2 carros/mês"}'),
    (v_tenant, v_ana,   '{"faturamento_mensal": 0, "operacoes_por_mes": 0, "capital_disponivel": 35000, "principal_dificuldade": "Avaliar carro de leilão", "meta_6_meses": "1 carro/mês"}');

  -- ── Módulos e aulas ──────────────────────────────────────────────────────
  insert into public.modules (id, tenant_id, titulo, descricao, ordem) values
    (v_mod1, v_tenant, 'Fundamentos da Compra Certa', 'Avaliação, precificação e onde encontrar carro com margem.', 1),
    (v_mod2, v_tenant, 'Operação: do Leilão à Venda', 'O passo a passo completo de uma operação lucrativa.', 2),
    (v_mod3, v_tenant, 'Escala e Gestão do Negócio',  'Capital de giro, estoque e rotina para operar 5+ carros/mês.', 3);

  insert into public.lessons (tenant_id, module_id, titulo, descricao, video_url, duracao, ordem, e_gravacao_ao_vivo) values
    (v_tenant, v_mod1, 'Como avaliar um carro em 15 minutos', 'Checklist de mecânica, lataria e documentação.', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 1260, 1, false),
    (v_tenant, v_mod1, 'Precificação: o preço que compra e o preço que vende', 'A regra de margem mínima de 18%.', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 1980, 2, false),
    (v_tenant, v_mod1, 'FIPE, tabela real e o mercado da sua cidade', null, 'https://www.youtube.com/embed/dQw4w9WgXcQ', 1560, 3, false),
    (v_tenant, v_mod2, 'Leilão sem medo: lances, taxas e pátio', null, 'https://www.youtube.com/embed/dQw4w9WgXcQ', 2400, 1, false),
    (v_tenant, v_mod2, 'Reparos que valem a pena (e os que não valem)', null, 'https://www.youtube.com/embed/dQw4w9WgXcQ', 1740, 2, false),
    (v_tenant, v_mod2, 'Anúncio que vende em 7 dias', 'Fotos, copy e negociação.', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 1320, 3, false),
    (v_tenant, v_mod3, 'Capital de giro e reinvestimento', null, 'https://www.youtube.com/embed/dQw4w9WgXcQ', 2100, 1, false),
    (v_tenant, v_mod3, '[AO VIVO] Análise de operações da turma — Junho', 'Gravação do encontro ao vivo.', 'https://www.youtube.com/embed/dQw4w9WgXcQ', 4500, 2, true);

  -- ── Progresso de aulas ───────────────────────────────────────────────────
  -- Cada aluno concluiu as N primeiras aulas (ordem global) e está no meio
  -- da seguinte — demonstra o "player que retoma de onde parou".
  insert into public.lesson_progress (tenant_id, user_id, lesson_id, concluida, segundo_onde_parou)
  with ordered as (
    select l.id, l.duracao,
           row_number() over (order by m.ordem, l.ordem) as pos
    from public.lessons l
    join public.modules m on m.id = l.module_id
    where l.tenant_id = v_tenant
  )
  select v_tenant, u.uid, o.id,
         o.pos <= u.done,
         case when o.pos = u.done + 1 then (o.duracao * 0.4)::int else 0 end
  from ordered o
  cross join (values (v_joao, 5), (v_maria, 8), (v_pedro, 2), (v_ana, 1)) as u(uid, done)
  where o.pos <= u.done + 1;

  -- ── Materiais ────────────────────────────────────────────────────────────
  insert into public.materials (tenant_id, titulo, tipo, arquivo_url, tema) values
    (v_tenant, 'Checklist de Avaliação de Veículo', 'pdf',      'https://example.com/checklist.pdf',    'Compra'),
    (v_tenant, 'Planilha de Precificação e Margem', 'planilha', 'https://example.com/precificacao.xlsx','Precificação'),
    (v_tenant, 'Modelo de Contrato de Compra e Venda', 'pdf',   'https://example.com/contrato.pdf',     'Documentação'),
    (v_tenant, 'Guia de Taxas de Leilão 2026', 'pdf',           'https://example.com/leilao.pdf',       'Leilão'),
    (v_tenant, 'Script de Negociação por WhatsApp', 'pdf',      'https://example.com/script.pdf',       'Venda'),
    (v_tenant, 'Planilha de Fluxo de Caixa da Operação', 'planilha', 'https://example.com/caixa.xlsx',  'Gestão');

  -- ── Agenda ───────────────────────────────────────────────────────────────
  insert into public.events (tenant_id, titulo, descricao, data_hora, link_reuniao, gravacao_url, status) values
    (v_tenant, 'Mentoria ao vivo — Análise de operações', 'Traga sua operação para análise em grupo.', now() + interval '2 days',  'https://meet.google.com/abc-defg-hij', null, 'agendado'),
    (v_tenant, 'Plantão de dúvidas — Leilão',             null,                                        now() + interval '6 days',  'https://zoom.us/j/123456789',          null, 'agendado'),
    (v_tenant, 'Mentoria ao vivo — Junho',                'Encontro mensal da turma.',                 now() - interval '20 days', 'https://meet.google.com/xyz-1234',
               'https://www.youtube.com/embed/dQw4w9WgXcQ', 'concluido');

  -- ── Comunidade ───────────────────────────────────────────────────────────
  insert into public.community_posts (tenant_id, user_id, conteudo, canal, criado_em) values
    (v_tenant, v_maria,  'Fechei o Compass hoje! R$ 16.500 de lucro em 28 dias. A aula de precificação pagou a mentoria inteira. 🚀', 'comunidade', now() - interval '3 days'),
    (v_tenant, v_joao,   'Alguém já comprou no leilão do Detran-SP? Vale a pena o deslocamento?', 'comunidade', now() - interval '2 days'),
    (v_tenant, v_mentor, 'Turma: encontro ao vivo quinta-feira. Tragam UMA operação real para analisarmos juntos.', 'comunidade', now() - interval '1 day'),
    (v_tenant, v_ana,    'Como funciona a vistoria cautelar em carro de leilão? Faço antes ou depois do lance?', 'duvidas', now() - interval '10 hours'),
    (v_tenant, v_pedro,  'Qual documentação preciso separar para a primeira transferência?', 'duvidas', now() - interval '5 hours');

  -- ── Notificações ─────────────────────────────────────────────────────────
  insert into public.notifications (tenant_id, user_id, titulo, mensagem, lida, criado_em)
  select v_tenant, uid, 'Encontro ao vivo em 48h', 'Mentoria ao vivo quinta às 20h. O link está na sua agenda.', false, now() - interval '6 hours'
  from unnest(array[v_joao, v_maria, v_pedro, v_ana, v_lucas]) as uid;
  insert into public.notifications (tenant_id, user_id, titulo, mensagem, lida, criado_em) values
    (v_tenant, v_ana, 'Bem-vinda à Acelera Motors!', 'Comece pelo vídeo de boas-vindas e preencha seu diagnóstico inicial.', true, now() - interval '9 days');
end $$;
