-- =====================================================================
-- [M5 - DB] Issue #26 - Criar tabelas pagamentos, vendas e regras_avisos
-- Modelo Logico v1.1 - Supabase (PostgreSQL)
-- Pre-requisito: tabelas usuarios e pedidos ja existentes (id uuid).
-- =====================================================================

begin;

-- ---------------------------------------------------------------------
-- PAGAMENTOS (RF10)
-- Cada pagamento pertence a um pedido; um pedido pode ter varios pagamentos.
-- ---------------------------------------------------------------------
create table if not exists public.pagamentos (
    id                uuid primary key default gen_random_uuid(),
    pedido_id         uuid not null
                        references public.pedidos (id) on delete restrict,
    valor_pago        numeric(10,2) not null check (valor_pago >= 0),
    data_pagamento    timestamptz   not null default now(),
    meio_pagamento    text          not null,
    status_pagamento  text          not null,
    url_comprovante   text
);

create index if not exists idx_pagamentos_pedido_id
    on public.pagamentos (pedido_id);

-- ---------------------------------------------------------------------
-- VENDAS (RN04)
-- pedido_id UNIQUE garante no maximo 1 venda por pedido.
-- ---------------------------------------------------------------------
create table if not exists public.vendas (
    id                    uuid primary key default gen_random_uuid(),
    pedido_id             uuid not null
                            references public.pedidos (id) on delete restrict,
    data_consolidacao     timestamptz   not null default now(),
    valor_final_recebido  numeric(10,2) not null check (valor_final_recebido >= 0),
    saldo_restante        numeric(10,2) not null default 0,
    status_venda          text          not null,
    constraint vendas_pedido_id_key unique (pedido_id)
);

-- ---------------------------------------------------------------------
-- REGRAS_AVISOS (RF13)
-- Regras/avisos publicados por um administrador (usuarios.id).
-- ---------------------------------------------------------------------
create table if not exists public.regras_avisos (
    id               uuid primary key default gen_random_uuid(),
    admin_id         uuid not null
                       references public.usuarios (id) on delete restrict,
    titulo           text not null,
    descricao        text not null,
    data_publicacao  date not null default current_date,
    publico_alvo     text not null
);

create index if not exists idx_regras_avisos_admin_id
    on public.regras_avisos (admin_id);

-- ---------------------------------------------------------------------
-- RLS: habilita nas 3 tabelas (padrao do Supabase).
-- Sem policies, apenas o service_role acessa. Criar as policies
-- conforme as regras de acesso do projeto.
-- ---------------------------------------------------------------------
alter table public.pagamentos    enable row level security;
alter table public.vendas        enable row level security;
alter table public.regras_avisos enable row level security;

commit;
