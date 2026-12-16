from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from app.database import supabase
from app.services.auth_service import obter_usuario_atual

router = APIRouter(prefix="/pedidos", tags=["Histórico de Pedidos"])


@router.get("/{pedido_id}/historico")
def listar_historico_pedido(
    pedido_id: UUID,
    usuario: dict = Depends(obter_usuario_atual),
):
    pedido_resp = (
        supabase.table("pedidos")
        .select("id,comprador_id,vendedor_id")
        .eq("id", str(pedido_id))
        .limit(1)
        .execute()
    )

    if not pedido_resp.data:
        raise HTTPException(
            status_code=404,
            detail="Pedido não encontrado.",
        )

    pedido = pedido_resp.data[0]

    vendedor_resp = (
        supabase.table("perfis_vendedor")
        .select("usuario_id")
        .eq("id", pedido["vendedor_id"])
        .limit(1)
        .execute()
    )
    dono_vendedor_id = (
        vendedor_resp.data[0]["usuario_id"]
        if vendedor_resp.data
        else None
    )

    is_admin = usuario.get("papel") == "admin"

    if (
        usuario["id"] not in (pedido["comprador_id"], dono_vendedor_id)
        and not is_admin
    ):
        raise HTTPException(
            status_code=403,
            detail="Você não tem permissão para visualizar o histórico deste pedido.",
        )

    historico_resp = (
        supabase.table("pedido_status_historico")
        .select(
            "id,pedido_id,status_anterior,status_novo,"
            "alterado_por,motivo,criado_em"
        )
        .eq("pedido_id", str(pedido_id))
        .order("criado_em")
        .execute()
    )

    registros = historico_resp.data or []
    usuarios_ids = list(
        {r["alterado_por"] for r in registros if r.get("alterado_por")}
    )

    nomes_usuarios = {}
    if usuarios_ids:
        usuarios_resp = (
            supabase.table("usuarios")
            .select("id,nome")
            .in_("id", usuarios_ids)
            .execute()
        )
        nomes_usuarios = {
            u["id"]: u["nome"] for u in (usuarios_resp.data or [])
        }

    historico = [
        {
            "id": r["id"],
            "pedido_id": r["pedido_id"],
            "status_anterior": r["status_anterior"],
            "status_novo": r["status_novo"],
            "alterado_por": r["alterado_por"],
            "alterado_por_nome": nomes_usuarios.get(
                r.get("alterado_por"), "Sistema"
            ),
            "motivo": r["motivo"],
            "criado_em": r["criado_em"],
        }
        for r in registros
    ]

    return {
        "pedido_id": str(pedido_id),
        "historico": historico,
    }