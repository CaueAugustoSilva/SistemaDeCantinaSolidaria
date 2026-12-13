from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.database import supabase
from app.models.pedido_model import PedidoCreate
from app.services.auth_service import (
    obter_usuario_atual,
    exigir_vendedor,
)

router = APIRouter(prefix="/pedidos", tags=["Pedidos"])


class AtualizacaoStatus(BaseModel):
    status: str
    justificativa: Optional[str] = Field(
        default=None,
        max_length=2000
    )


def buscar_itens(pedidos):
    """Anexa itens e preços históricos aos pedidos."""

    if not pedidos:
        return []

    ids = [p["id"] for p in pedidos]

    resultado = (
        supabase.table("itens_pedido")
        .select(
            "id,pedido_id,produto_id,quantidade,"
            "preco_unitario_registrado,subtotal"
        )
        .in_("pedido_id", ids)
        .execute()
    )

    itens = resultado.data or []
    produtos_ids = list({
        i["produto_id"] for i in itens
    })

    nomes_produtos = {}

    if produtos_ids:
        produtos = (
            supabase.table("produtos")
            .select("id,nome")
            .in_("id", produtos_ids)
            .execute()
        )

        nomes_produtos = {
            p["id"]: p["nome"]
            for p in (produtos.data or [])
        }

    agrupados = {}

    for item in itens:
        item["nome_produto"] = nomes_produtos.get(
            item["produto_id"],
            "Produto indisponível"
        )

        agrupados.setdefault(
            item["pedido_id"], []
        ).append(item)

    for pedido in pedidos:
        pedido["itens"] = agrupados.get(
            pedido["id"], []
        )

    return pedidos


def anexar_pagamentos_e_vendas(pedidos):
    """Anexa pagamentos lançados e a venda consolidada (M5)."""

    if not pedidos:
        return []

    ids = [p["id"] for p in pedidos]

    pagamentos = (
        supabase.table("pagamentos")
        .select(
            "id,pedido_id,valor_pago,data_pagamento,"
            "meio_pagamento,status_pagamento"
        )
        .in_("pedido_id", ids)
        .order("data_pagamento")
        .execute()
    )

    vendas = (
        supabase.table("vendas")
        .select(
            "id,pedido_id,data_consolidacao,"
            "valor_final_recebido,saldo_restante,status_venda"
        )
        .in_("pedido_id", ids)
        .execute()
    )

    pagamentos_por_pedido = {}

    for pagamento in (pagamentos.data or []):
        pagamentos_por_pedido.setdefault(
            pagamento["pedido_id"], []
        ).append(pagamento)

    vendas_por_pedido = {
        v["pedido_id"]: v
        for v in (vendas.data or [])
    }

    for pedido in pedidos:
        lista = pagamentos_por_pedido.get(pedido["id"], [])

        pedido["pagamentos"] = lista
        pedido["total_pago"] = sum(
            float(p["valor_pago"]) for p in lista
            if p.get("status_pagamento") != "Pendente"
        )
        pedido["venda"] = vendas_por_pedido.get(pedido["id"])

    return pedidos


def obter_perfil_vendedor(usuario_id):
    resultado = (
        supabase.table("perfis_vendedor")
        .select("id")
        .eq("usuario_id", usuario_id)
        .limit(1)
        .execute()
    )

    if not resultado.data:
        raise HTTPException(
            status_code=404,
            detail="Perfil de vendedor não encontrado."
        )

    return resultado.data[0]["id"]


# ====================================================
# M3 - CRIAR PEDIDO (MANTIDO)
# ====================================================

@router.post("", status_code=201)
def criar_pedido(
    dados: PedidoCreate,
    usuario: dict = Depends(obter_usuario_atual)
):
    if usuario.get("papel") not in (
        "comprador", "ambos"
    ):
        raise HTTPException(
            status_code=403,
            detail="Seu perfil não pode realizar compras."
        )

    ids = [i.produto_id for i in dados.itens]

    if len(ids) != len(set(ids)):
        raise HTTPException(
            status_code=422,
            detail="Não repita produtos na sacola."
        )

    try:
        resultado = supabase.rpc(
            "criar_pedidos_m3",
            {
                "p_comprador_id": usuario["id"],
                "p_data_retirada":
                    dados.data_retirada.isoformat(),
                "p_faixa_horario":
                    dados.faixa_horario or "",
                "p_observacoes":
                    dados.observacoes or "",
                "p_itens": [
                    {
                        "produto_id": str(i.produto_id),
                        "quantidade": i.quantidade
                    }
                    for i in dados.itens
                ]
            }
        ).execute()

    except Exception as erro:
        raise HTTPException(
            status_code=400,
            detail=f"Erro ao criar pedido: {erro}"
        ) from erro

    pedidos = resultado.data or []

    return {
        "pedidos": pedidos,
        "quantidade_pedidos": len(pedidos),
        "mensagem":
            "Solicitação enviada. A reserva depende "
            "do aceite de cada vendedor."
    }


# ====================================================
# M4 - GET /pedidos/recebidos
# ====================================================

@router.get("/recebidos")
def listar_pedidos_recebidos(
    vendedor: dict = Depends(exigir_vendedor)
):
    vendedor_id = obter_perfil_vendedor(
        vendedor["id"]
    )

    resultado = (
        supabase.table("pedidos")
        .select("*")
        .eq("vendedor_id", vendedor_id)
        .order("data_solicitacao", desc=True)
        .execute()
    )

    pedidos = resultado.data or []

    if not pedidos:
        return {"pedidos": []}

    compradores_ids = list({
        p["comprador_id"] for p in pedidos
    })

    usuarios = (
        supabase.table("usuarios")
        .select("id,nome,telefone")
        .in_("id", compradores_ids)
        .execute()
    )

    compradores = {
        u["id"]: u
        for u in (usuarios.data or [])
    }

    for pedido in pedidos:
        comprador = compradores.get(
            pedido["comprador_id"], {}
        )

        pedido["comprador"] = {
            "nome": comprador.get(
                "nome", "Comprador"
            ),
            "telefone": comprador.get(
                "telefone", ""
            )
        }

    return {
        "pedidos": anexar_pagamentos_e_vendas(
            buscar_itens(pedidos)
        )
    }


# ====================================================
# M6 - GET /pedidos/meus
# ====================================================

@router.get("/meus")
def listar_meus_pedidos(
    usuario: dict = Depends(obter_usuario_atual)
):
    if usuario.get("papel") not in (
        "comprador", "ambos"
    ):
        raise HTTPException(
            status_code=403,
            detail="Acesso restrito ao comprador."
        )

    resultado = (
        supabase.table("pedidos")
        .select("*")
        .eq("comprador_id", usuario["id"])
        .order("data_solicitacao", desc=True)
        .execute()
    )

    pedidos = resultado.data or []

    if not pedidos:
        return {"pedidos": []}

    vendedores_ids = list({
        p["vendedor_id"] for p in pedidos
    })

    perfis = (
        supabase.table("perfis_vendedor")
        .select("id,usuario_id")
        .in_("id", vendedores_ids)
        .execute()
    )

    perfil_usuario = {
        p["id"]: p["usuario_id"]
        for p in (perfis.data or [])
    }

    ids_usuarios = list(
        set(perfil_usuario.values())
    )

    nomes = {}

    if ids_usuarios:
        usuarios = (
            supabase.table("usuarios")
            .select("id,nome")
            .in_("id", ids_usuarios)
            .execute()
        )

        nomes = {
            u["id"]: u["nome"]
            for u in (usuarios.data or [])
        }

    for pedido in pedidos:
        usuario_vendedor = perfil_usuario.get(
            pedido["vendedor_id"]
        )

        pedido["vendedor_nome"] = nomes.get(
            usuario_vendedor,
            "Vendedor"
        )

    return {
        "pedidos": buscar_itens(pedidos)
    }


# ====================================================
# M4 - PATCH /pedidos/{id}/status
# ====================================================

@router.patch("/{pedido_id}/status")
def atualizar_status(
    pedido_id: UUID,
    dados: AtualizacaoStatus,
    vendedor: dict = Depends(exigir_vendedor)
):
    status_validos = (
        "Aceito",
        "Recusado",
        "Em Preparo",
        "Pronto para Retirada",
        "Entregue",
        "Cancelado"
    )

    if dados.status not in status_validos:
        raise HTTPException(
            status_code=422,
            detail="Status inválido."
        )

    if dados.status in ("Recusado", "Cancelado"):
        if not dados.justificativa or not dados.justificativa.strip():
            raise HTTPException(
                status_code=422,
                detail="A justificativa é obrigatória."
            )

    try:
        resultado = supabase.rpc(
            "atualizar_status_pedido",
            {
                "p_pedido_id": str(pedido_id),
                "p_usuario_id": vendedor["id"],
                "p_novo_status": dados.status,
                "p_justificativa":
                    dados.justificativa or None
            }
        ).execute()

    except Exception as erro:
        raise HTTPException(
            status_code=400,
            detail=f"Não foi possível atualizar: {erro}"
        ) from erro

    return {
        "mensagem": "Status atualizado com sucesso.",
        "pedido": resultado.data
    }
