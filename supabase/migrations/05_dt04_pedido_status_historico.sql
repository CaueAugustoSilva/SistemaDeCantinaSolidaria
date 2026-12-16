-- DT-04: Tabela de histórico cronológico de status dos pedidos
CREATE TABLE IF NOT EXISTS public.pedido_status_historico (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pedido_id UUID NOT NULL REFERENCES public.pedidos(id) ON DELETE CASCADE,
  status_anterior TEXT,
  status_novo TEXT NOT NULL,
  alterado_por UUID REFERENCES public.usuarios(id) ON DELETE SET NULL,
  motivo TEXT,
  criado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_pedido_status_historico_pedido_id
  ON public.pedido_status_historico(pedido_id, criado_em ASC);

-- Trigger automático de auditoria (compatível com RPC atualizar_status_pedido e updates diretos)
CREATE OR REPLACE FUNCTION public.fn_registrar_historico_status_pedido()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_motivo TEXT;
  v_usuario UUID;
BEGIN
  v_motivo := COALESCE(
    NULLIF(trim(to_jsonb(NEW)->>'justificativa'), ''),
    NULLIF(trim(to_jsonb(NEW)->>'motivo_cancelamento'), ''),
    NULLIF(trim(to_jsonb(NEW)->>'motivo_recusa'), '')
  );

  v_usuario := COALESCE(
    auth.uid(),
    CASE WHEN TG_OP = 'INSERT' THEN NEW.comprador_id ELSE NULL END
  );

  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.pedido_status_historico (
      pedido_id,
      status_anterior,
      status_novo,
      alterado_por,
      motivo
    )
    VALUES (
      NEW.id,
      NULL,
      NEW.status,
      v_usuario,
      COALESCE(v_motivo, 'Pedido solicitado')
    );
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO public.pedido_status_historico (
      pedido_id,
      status_anterior,
      status_novo,
      alterado_por,
      motivo
    )
    VALUES (
      NEW.id,
      OLD.status,
      NEW.status,
      v_usuario,
      v_motivo
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_pedido_status_historico ON public.pedidos;
CREATE TRIGGER trg_pedido_status_historico
  AFTER INSERT OR UPDATE OF status ON public.pedidos
  FOR EACH ROW
  EXECUTE FUNCTION public.fn_registrar_historico_status_pedido();

ALTER TABLE public.pedido_status_historico ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Participantes podem visualizar historico do pedido" ON public.pedido_status_historico;
CREATE POLICY "Participantes podem visualizar historico do pedido"
  ON public.pedido_status_historico
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1
      FROM public.pedidos p
      LEFT JOIN public.perfis_vendedor pv ON pv.id = p.vendedor_id
      WHERE p.id = pedido_status_historico.pedido_id
        AND (p.comprador_id = auth.uid() OR pv.usuario_id = auth.uid())
    )
  );

-- DT-01: Coluna de referência externa para conciliação idempotente via webhook Pix
ALTER TABLE public.pagamentos
  ADD COLUMN IF NOT EXISTS referencia_externa TEXT UNIQUE;