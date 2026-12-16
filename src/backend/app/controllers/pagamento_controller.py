from typing import Literal, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Header, Request
from pydantic import BaseModel, Field

from app.database import supabase
from app.services.auth_service import exigir_vendedor, obter_usuario_atual
from app.services.pagamento_service import PagamentoService

router = APIRouter(prefix="/pagamentos", tags=["Pagamentos"])


class IniciarPagamentoRequest(BaseModel):
    pedido_id: UUID
    meio_pagamento: Literal["Pix", "Dinheiro", "pix", "dinheiro"]


class WebhookPagamentoPayload(BaseModel):
    evento: Literal[
        "pagamento.confirmado",
        "pagamento.expirado",
        "pagamento.falhou",
        "pagamento.estornado",
    ]
    referencia_externa: str = Field(..., min_length=4)
    valor_pago: Optional[float] = None


@router.post("/iniciar", status_code=201)
def iniciar_pagamento(
    dados: IniciarPagamentoRequest,
    usuario: dict = Depends(obter_usuario_atual),
):
    service = PagamentoService()
    pagamento = service.iniciar_pagamento(
        pedido_id=str(dados.pedido_id),
        comprador_id=usuario["id"],
        meio_pagamento=dados.meio_pagamento,
    )
    return {
        "mensagem": "Pagamento iniciado com sucesso.",
        "pagamento": pagamento,
    }


@router.post("/webhook")
async def receber_webhook_pagamento(
    request: Request,
    payload: WebhookPagamentoPayload,
    x_webhook_signature: Optional[str] = Header(default=None),
):
    raw_body = await request.body()
    service = PagamentoService()
    service.validar_assinatura_webhook(raw_body, x_webhook_signature)
    return service.processar_evento_webhook(
        evento=payload.evento,
        referencia_externa=payload.referencia_externa,
        valor_pago=payload.valor_pago,
    )


@router.patch("/{pedido_id}/confirmar-dinheiro")
def confirmar_recebimento_dinheiro(
    pedido_id: UUID,
    vendedor: dict = Depends(exigir_vendedor),
):
    service = PagamentoService()
    return service.confirmar_pagamento_presencial_dinheiro(
        pedido_id=str(pedido_id),
        usuario_vendedor_id=vendedor["id"],
    )


@router.get("/pedido/{pedido_id}")
def consultar_pagamento_pedido(
    pedido_id: UUID,
    usuario: dict = Depends(obter_usuario_atual),
):
    resp = (
        supabase.table("pagamentos")
        .select("*")
        .eq("pedido_id", str(pedido_id))
        .order("data_pagamento", desc=True)
        .limit(1)
        .execute()
    )
    return {
        "pagamento": resp.data[0] if resp.data else None,
    }