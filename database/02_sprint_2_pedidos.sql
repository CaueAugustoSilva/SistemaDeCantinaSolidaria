-- M3: executar no SQL Editor do Supabase APÓS 01_sprint_r1_schema.sql.
-- Mantém intactas as tabelas já existentes.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS public.pedidos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    comprador_id UUID NOT NULL REFERENCES public.usuarios(id),
    vendedor_id UUID NOT NULL REFERENCES public.perfis_vendedor(id),
    data_solicitacao TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    data_retirada DATE NOT NULL,
    faixa_horario VARCHAR(80),
    status VARCHAR(30) NOT NULL DEFAULT 'Pendente' CHECK (
        status IN (
            'Pendente',
            'Aceito',
            'Em Preparo',
            'Pronto para Retirada',
            'Entregue',
            'Recusado',
            'Cancelado'
        )
    ),
    observacoes TEXT,
    motivo_cancelamento TEXT,
    data_entrega TIMESTAMPTZ,
    valor_total NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (valor_total >= 0)
);

CREATE TABLE IF NOT EXISTS public.itens_pedido (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    pedido_id UUID NOT NULL REFERENCES public.pedidos(id) ON DELETE CASCADE,
    produto_id UUID NOT NULL REFERENCES public.produtos(id),
    quantidade INTEGER NOT NULL CHECK (quantidade >= 1),
    preco_unitario_registrado NUMERIC(10, 2) NOT NULL CHECK (preco_unitario_registrado > 0),
    subtotal NUMERIC(10, 2) NOT NULL CHECK (subtotal >= 0),
    UNIQUE (pedido_id, produto_id)
);

CREATE INDEX IF NOT EXISTS idx_pedidos_comprador_id ON public.pedidos(comprador_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_vendedor_id ON public.pedidos(vendedor_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_status ON public.pedidos(status);
CREATE INDEX IF NOT EXISTS idx_itens_pedido_pedido_id ON public.itens_pedido(pedido_id);

-- Operação atômica: valida todos os itens e cria um pedido para cada vendedor.
-- Usa preços do banco (jamais os valores informados pelo navegador).
CREATE OR REPLACE FUNCTION public.criar_pedidos_m3(
    p_comprador_id UUID,
    p_data_retirada DATE,
    p_faixa_horario TEXT,
    p_observacoes TEXT,
    p_itens JSONB
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_item JSONB;
    v_produto RECORD;
    v_quantidade INTEGER;
    v_id UUID;
    v_pedido UUID;
    v_vendedor UUID;
    v_total NUMERIC(10, 2);
    v_resultado JSONB := '[]'::jsonb;
    v_esperados INTEGER;
BEGIN
    -- Para clientes que enviem JWT do usuário diretamente, impeça identidade falsificada.
    IF auth.uid() IS NOT NULL AND auth.uid() <> p_comprador_id THEN
        RAISE EXCEPTION 'Comprador diferente do usuário autenticado';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.usuarios
        WHERE id = p_comprador_id
          AND ativo = TRUE
          AND papel IN ('comprador', 'ambos')
    ) THEN
        RAISE EXCEPTION 'Comprador inexistente, inativo ou sem permissão';
    END IF;

    IF p_data_retirada IS NULL OR p_data_retirada < (NOW() AT TIME ZONE 'America/Sao_Paulo')::date THEN
        RAISE EXCEPTION 'A data de retirada não pode estar no passado';
    END IF;

    IF p_itens IS NULL OR jsonb_typeof(p_itens) <> 'array' OR jsonb_array_length(p_itens) = 0 THEN
        RAISE EXCEPTION 'Informe pelo menos um produto';
    END IF;

    IF jsonb_array_length(p_itens) > 100 THEN
        RAISE EXCEPTION 'Limite de 100 produtos por envio';
    END IF;

    -- Não permite IDs repetidos nem quantidades não inteiras.
    CREATE TEMP TABLE IF NOT EXISTS pg_temp.itens_m3_validos (
        produto_id UUID PRIMARY KEY,
        vendedor_id UUID NOT NULL,
        quantidade INTEGER NOT NULL,
        preco NUMERIC(10, 2) NOT NULL
    ) ON COMMIT DROP;

    TRUNCATE pg_temp.itens_m3_validos;

    FOR v_item IN SELECT value FROM jsonb_array_elements(p_itens)
    LOOP
        IF jsonb_typeof(v_item) <> 'object'
           OR COALESCE(v_item->>'produto_id', '') !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
           OR COALESCE(v_item->>'quantidade', '') !~ '^[1-9][0-9]*$' THEN
            RAISE EXCEPTION 'Produto ou quantidade inválida';
        END IF;

        v_id := (v_item->>'produto_id')::uuid;
        v_quantidade := (v_item->>'quantidade')::integer;

        IF v_quantidade > 10000 THEN
            RAISE EXCEPTION 'Quantidade excessiva';
        END IF;

        SELECT p.*, pv.usuario_id AS vendedor_usuario_id
        INTO v_produto
        FROM public.produtos p
        JOIN public.perfis_vendedor pv ON pv.id = p.vendedor_id
        JOIN public.usuarios u ON u.id = pv.usuario_id AND u.ativo = TRUE
        WHERE p.id = v_id
        FOR UPDATE OF p;

        IF NOT FOUND OR NOT v_produto.ativo OR NOT v_produto.disponivel THEN
            RAISE EXCEPTION 'Produto sem disponibilidade para pedido: %', v_id;
        END IF;

        IF v_produto.vendedor_usuario_id = p_comprador_id THEN
            RAISE EXCEPTION 'Não é permitido comprar seu próprio produto';
        END IF;

        IF p_data_retirada > (NOW() AT TIME ZONE 'America/Sao_Paulo')::date AND NOT v_produto.aceita_encomenda THEN
            RAISE EXCEPTION 'Produto não aceita encomendas futuras: %', v_id;
        END IF;

        IF NOT EXISTS (
            SELECT 1
            FROM public.ofertas_data o
            WHERE o.produto_id = v_id
              AND o.data_disponivel = p_data_retirada
              AND (o.quantidade_prevista IS NULL OR o.quantidade_prevista >= v_quantidade)
        ) THEN
            RAISE EXCEPTION 'Produto sem oferta ou quantidade prevista suficiente na data: %', v_id;
        END IF;

        INSERT INTO pg_temp.itens_m3_validos
        VALUES (v_id, v_produto.vendedor_id, v_quantidade, v_produto.preco_unitario);
    END LOOP;

    FOR v_vendedor IN SELECT DISTINCT vendedor_id FROM pg_temp.itens_m3_validos
    LOOP
        SELECT SUM(ROUND(preco * quantidade, 2))
        INTO v_total
        FROM pg_temp.itens_m3_validos
        WHERE vendedor_id = v_vendedor;

        INSERT INTO public.pedidos (
            comprador_id,
            vendedor_id,
            data_retirada,
            faixa_horario,
            observacoes,
            status,
            valor_total
        )
        VALUES (
            p_comprador_id,
            v_vendedor,
            p_data_retirada,
            NULLIF(TRIM(p_faixa_horario), ''),
            NULLIF(TRIM(p_observacoes), ''),
            'Pendente',
            v_total
        )
        RETURNING id INTO v_pedido;

        INSERT INTO public.itens_pedido (
            pedido_id,
            produto_id,
            quantidade,
            preco_unitario_registrado,
            subtotal
        )
        SELECT
            v_pedido,
            produto_id,
            quantidade,
            preco,
            ROUND(quantidade * preco, 2)
        FROM pg_temp.itens_m3_validos
        WHERE vendedor_id = v_vendedor;

        v_resultado := v_resultado || jsonb_build_array(
            jsonb_build_object(
                'id', v_pedido,
                'vendedor_id', v_vendedor,
                'status', 'Pendente',
                'valor_total', v_total
            )
        );
    END LOOP;

    RETURN v_resultado;
END;
$$;

-- Restringe a execução da função ao backend via chave de serviço ou usuário JWT autenticado.
REVOKE ALL ON FUNCTION public.criar_pedidos_m3(UUID, DATE, TEXT, TEXT, JSONB) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.criar_pedidos_m3(UUID, DATE, TEXT, TEXT, JSONB) TO service_role;

-- A API FastAPI é o único ponto de entrada autorizado para criação de pedidos.
