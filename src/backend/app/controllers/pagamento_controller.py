from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from app.controllers.pedido_controller import obter_perfil_vendedor
from app.database import supabase
from app.models.pagamento_model import PagamentoCreate
from app.services.auth_service import exigir_vendedor

router = APIRouter(prefix="/pedidos", tags=["Pagamentos"])


def buscar_pedido_do_vendedor(pedido_id: UUID, vendedor: dict) -> dict:
    """Retorna o pedido, garantindo que pertence ao vendedor logado."""

    resultado = (
        supabase.table("pedidos")
        .select("id,vendedor_id,status,valor_total")
        .eq("id", str(pedido_id))
        .limit(1)
        .execute()
    )

    if not resultado.data:
        raise HTTPException(
            status_code=404,
            detail="Pedido não encontrado."
        )

    pedido = resultado.data[0]
    vendedor_id = obter_perfil_vendedor(vendedor["id"])

    if str(pedido["vendedor_id"]) != str(vendedor_id):
        raise HTTPException(
            status_code=403,
            detail="Este pedido pertence a outro vendedor."
        )

    return pedido


# ====================================================
# M5 - POST /pedidos/{id}/pagamentos  (RN07)
# Lançamento manual, sem integração bancária.
# ====================================================

@router.post("/{pedido_id}/pagamentos", status_code=201)
def registrar_pagamento(
    pedido_id: UUID,
    dados: PagamentoCreate,
    vendedor: dict = Depends(exigir_vendedor)
):
    pedido = buscar_pedido_do_vendedor(pedido_id, vendedor)

    if pedido["status"] in ("Recusado", "Cancelado"):
        raise HTTPException(
            status_code=409,
            detail="Não é possível lançar pagamento em pedido "
                   f"{pedido['status'].lower()}."
        )

    if dados.status_pagamento == "Pendente" and dados.valor_pago > 0:
        raise HTTPException(
            status_code=422,
            detail="Pagamento pendente não tem valor recebido. "
                   "Use Parcial ou Total para registrar um valor."
        )

    if dados.status_pagamento != "Pendente" and dados.valor_pago <= 0:
        raise HTTPException(
            status_code=422,
            detail="Informe um valor pago maior que zero."
        )

    try:
        resultado = (
            supabase.table("pagamentos")
            .insert({
                "pedido_id": str(pedido_id),
                "valor_pago": float(dados.valor_pago),
                "meio_pagamento": dados.meio_pagamento,
                "status_pagamento": dados.status_pagamento,
                "url_comprovante": dados.url_comprovante,
            })
            .execute()
        )

    except Exception as erro:
        raise HTTPException(
            status_code=400,
            detail=f"Erro ao registrar pagamento: {erro}"
        ) from erro

    return {
        "mensagem": "Pagamento registrado com sucesso.",
        "pagamento": resultado.data[0] if resultado.data else None
    }


# ====================================================
# M5 - POST /pedidos/{id}/consolidar-venda  (HU13)
# Exige status Entregue, valor recebido > 0 e bloqueia duplicidade.
# ====================================================

@router.post("/{pedido_id}/consolidar-venda", status_code=201)
def consolidar_venda(
    pedido_id: UUID,
    vendedor: dict = Depends(exigir_vendedor)
):
    pedido = buscar_pedido_do_vendedor(pedido_id, vendedor)

    if pedido["status"] != "Entregue":
        raise HTTPException(
            status_code=409,
            detail="A venda só pode ser consolidada após a "
                   "entrega do pedido."
        )

    venda_existente = (
        supabase.table("vendas")
        .select("id")
        .eq("pedido_id", str(pedido_id))
        .limit(1)
        .execute()
    )

    if venda_existente.data:
        raise HTTPException(
            status_code=409,
            detail="Este pedido já teve a venda consolidada."
        )

    pagamentos = (
        supabase.table("pagamentos")
        .select("valor_pago,status_pagamento")
        .eq("pedido_id", str(pedido_id))
        .execute()
    )

    valor_recebido = sum(
        (
            Decimal(str(p["valor_pago"]))
            for p in (pagamentos.data or [])
            if p.get("status_pagamento") != "Pendente"
        ),
        Decimal("0")
    )

    if valor_recebido <= 0:
        raise HTTPException(
            status_code=422,
            detail="Registre ao menos um pagamento com valor "
                   "maior que zero antes de consolidar."
        )

    saldo = max(
        Decimal(str(pedido["valor_total"])) - valor_recebido,
        Decimal("0")
    )

    try:
        resultado = (
            supabase.table("vendas")
            .insert({
                "pedido_id": str(pedido_id),
                "valor_final_recebido": float(valor_recebido),
                "saldo_restante": float(saldo),
                "status_venda": "Quitada" if saldo == 0 else "Parcial",
            })
            .execute()
        )

    except Exception as erro:
        # UNIQUE(pedido_id): cobre duas requisições simultâneas.
        if "23505" in str(erro) or "duplicate" in str(erro).lower():
            raise HTTPException(
                status_code=409,
                detail="Este pedido já teve a venda consolidada."
            ) from erro

        raise HTTPException(
            status_code=400,
            detail=f"Erro ao consolidar venda: {erro}"
        ) from erro

    return {
        "mensagem": "Venda consolidada com sucesso.",
        "venda": resultado.data[0] if resultado.data else None
    }
