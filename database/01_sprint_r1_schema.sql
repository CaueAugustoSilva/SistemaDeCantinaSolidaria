-- ============================================================================
-- SISTEMA CANTINA SOLIDÁRIA IFRJ (CAMPUS NITERÓI)
-- Schema Relacional Consolidado (Sprints 1 e 2 - Módulo M1 e M2)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. USUARIOS (RF01, RF15, RN12, RNF09)
CREATE TABLE IF NOT EXISTS public.usuarios (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    nome VARCHAR(120) NOT NULL,
    email VARCHAR(160) NOT NULL UNIQUE,
    vinculo VARCHAR(40) NOT NULL CHECK (vinculo IN ('estudante', 'docente', 'tecnico_administrativo', 'terceirizado')),
    campus VARCHAR(80) NOT NULL DEFAULT 'Niterói',
    telefone VARCHAR(25) NOT NULL,
    papel VARCHAR(20) NOT NULL DEFAULT 'comprador' CHECK (papel IN ('comprador', 'vendedor', 'ambos', 'admin')),
    ativo BOOLEAN NOT NULL DEFAULT TRUE,
    criado_em TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. PERFIS_VENDEDOR (RF14, RN12)
CREATE TABLE IF NOT EXISTS public.perfis_vendedor (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    usuario_id UUID NOT NULL UNIQUE REFERENCES public.usuarios(id) ON DELETE CASCADE,
    apresentacao TEXT NOT NULL DEFAULT '',
    turnos_habituais VARCHAR(120) NOT NULL DEFAULT '',
    chave_pix VARCHAR(140)
);

-- 3. PRODUTOS (RF02, RN03, RN06, RN10)
CREATE TABLE IF NOT EXISTS public.produtos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vendedor_id UUID NOT NULL REFERENCES public.perfis_vendedor(id) ON DELETE CASCADE,
    nome VARCHAR(120) NOT NULL,
    descricao TEXT,
    tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('comida', 'bebida')),
    categoria VARCHAR(60) NOT NULL,
    preco_unitario NUMERIC(10, 2) NOT NULL CHECK (preco_unitario > 0),
    url_foto TEXT,
    disponivel BOOLEAN NOT NULL DEFAULT TRUE,
    aceita_encomenda BOOLEAN NOT NULL DEFAULT TRUE,
    ativo BOOLEAN NOT NULL DEFAULT TRUE
);

-- 4. OFERTAS_DATA (RF03, RN09)
CREATE TABLE IF NOT EXISTS public.ofertas_data (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    produto_id UUID NOT NULL REFERENCES public.produtos(id) ON DELETE CASCADE,
    data_disponivel DATE NOT NULL,
    turno VARCHAR(50),
    quantidade_prevista INTEGER CHECK (quantidade_prevista IS NULL OR quantidade_prevista >= 0),
    UNIQUE (produto_id, data_disponivel, turno)
);

-- Índices para garantir carregamento da vitrine < 2s (RNF03)
CREATE INDEX IF NOT EXISTS idx_produtos_vendedor_ativo ON public.produtos(vendedor_id, ativo);
CREATE INDEX IF NOT EXISTS idx_ofertas_data_disponivel ON public.ofertas_data(data_disponivel);
CREATE INDEX IF NOT EXISTS idx_ofertas_produto_id ON public.ofertas_data(produto_id);