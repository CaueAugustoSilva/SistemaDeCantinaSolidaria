
-- M4 e M6 - Sistema de Cantina Solidária
-- Executar depois de 02_m3_pedidos.sql

CREATE OR REPLACE FUNCTION public.atualizar_status_pedido(
    p_pedido_id UUID,
    p_usuario_id UUID,
    p_novo_status TEXT,
    p_justificativa TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_pedido public.pedidos%ROWTYPE;
    v_dono UUID;
    v_motivo TEXT;
BEGIN

    -- Impede falsificar o usuário em chamadas com JWT.
    IF auth.uid() IS NOT NULL
       AND auth.uid() <> p_usuario_id THEN
        RAISE EXCEPTION 'Usuário não autorizado';
    END IF;

    -- Bloqueia alterações simultâneas no mesmo pedido.
    SELECT *
    INTO v_pedido
    FROM public.pedidos
    WHERE id = p_pedido_id
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pedido não encontrado';
    END IF;

    SELECT pv.usuario_id
    INTO v_dono
    FROM public.perfis_vendedor pv
    JOIN public.usuarios u
      ON u.id = pv.usuario_id
    WHERE pv.id = v_pedido.vendedor_id
      AND u.ativo = TRUE
      AND u.papel IN ('vendedor', 'ambos');

    IF v_dono IS NULL OR v_dono <> p_usuario_id THEN
        RAISE EXCEPTION
            'Somente o vendedor responsável pode atualizar';
    END IF;

    v_motivo := NULLIF(TRIM(p_justificativa), '');

    -- RN08 - Transições permitidas.
    IF NOT (
        (v_pedido.status = 'Pendente'
         AND p_novo_status IN ('Aceito', 'Recusado'))

        OR (v_pedido.status = 'Aceito'
            AND p_novo_status = 'Em Preparo')

        OR (v_pedido.status = 'Em Preparo'
            AND p_novo_status = 'Pronto para Retirada')

        OR (v_pedido.status = 'Pronto para Retirada'
            AND p_novo_status = 'Entregue')

        OR (v_pedido.status IN (
             'Pendente',
             'Aceito',
             'Em Preparo',
             'Pronto para Retirada'
            )
            AND p_novo_status = 'Cancelado')
    ) THEN
        RAISE EXCEPTION
            'Transição de status não permitida';
    END IF;

    -- HU09 e HU11 - Justificativa obrigatória.
    IF p_novo_status IN ('Recusado', 'Cancelado')
       AND v_motivo IS NULL THEN
        RAISE EXCEPTION
            'Informe uma justificativa obrigatória';
    END IF;

    UPDATE public.pedidos
    SET
        status = p_novo_status,
        motivo_cancelamento = CASE
            WHEN p_novo_status IN ('Recusado', 'Cancelado')
            THEN v_motivo
            ELSE motivo_cancelamento
        END,
        data_entrega = CASE
            WHEN p_novo_status = 'Entregue'
            THEN NOW()
            ELSE data_entrega
        END
    WHERE id = p_pedido_id
    RETURNING * INTO v_pedido;

    RETURN jsonb_build_object(
        'id', v_pedido.id,
        'status', v_pedido.status,
        'motivo_cancelamento',
            v_pedido.motivo_cancelamento,
        'data_entrega', v_pedido.data_entrega
    );

END;
$$;

-- A atualização deve passar pela API FastAPI.
REVOKE ALL ON FUNCTION
    public.atualizar_status_pedido(UUID, UUID, TEXT, TEXT)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.atualizar_status_pedido(UUID, UUID, TEXT, TEXT)
TO service_role;

CREATE INDEX IF NOT EXISTS idx_pedidos_vendedor_data
ON public.pedidos(vendedor_id, data_solicitacao DESC);

CREATE INDEX IF NOT EXISTS idx_pedidos_comprador_data
ON public.pedidos(comprador_id, data_solicitacao DESC);
