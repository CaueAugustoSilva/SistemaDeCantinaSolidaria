"""Chat e avaliações vinculados a pedidos, com autorização por participante."""
from uuid import UUID
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from app.database import supabase
from app.services.auth_service import obter_usuario_atual

router = APIRouter(prefix="/interacoes", tags=["Chat e avaliações"])
ATIVOS = {"Aceito", "Em Preparo", "Pronto para Retirada"}
FINALIZADOS = {"Entregue", "Recusado", "Cancelado"}

class MensagemEntrada(BaseModel):
    texto: str = Field(min_length=1, max_length=1000)

class AvaliacaoEntrada(BaseModel):
    estrelas: int = Field(ge=1, le=5)
    comentario: Optional[str] = Field(default=None, max_length=500)


def obter_pedido_autorizado(pedido_id: UUID, usuario: dict):
    """Retorna pedido apenas para o comprador ou vendedor envolvido."""
    resultado = (supabase.table("pedidos").select("id,numero_pedido,comprador_id,vendedor_id,status")
                 .eq("id", str(pedido_id)).limit(1).execute())
    if not resultado.data:
        raise HTTPException(404, "Pedido não encontrado.")
    pedido = resultado.data[0]
    perfil = (supabase.table("perfis_vendedor").select("usuario_id")
              .eq("id", pedido["vendedor_id"]).limit(1).execute())
    vendedor_id = perfil.data[0]["usuario_id"] if perfil.data else None
    usuario_id = str(usuario["id"])
    if usuario_id not in (pedido["comprador_id"], vendedor_id):
        raise HTTPException(403, "Você não participa deste pedido.")
    pedido["vendedor_usuario_id"] = vendedor_id
    return pedido


@router.get("/pedidos/{pedido_id}")
def consultar_interacoes(pedido_id: UUID, usuario: dict = Depends(obter_usuario_atual)):
    pedido = obter_pedido_autorizado(pedido_id, usuario)
    mensagens = (supabase.table("mensagens_pedido")
                 .select("id,pedido_id,remetente_id,texto,criado_em")
                 .eq("pedido_id", str(pedido_id))
                 .order("criado_em").limit(500).execute())
    avaliacoes = (supabase.table("avaliacoes_pedido")
                  .select("id,autor_id,destinatario_id,estrelas,comentario,criado_em,atualizado_em")
                  .eq("pedido_id", str(pedido_id)).execute())
    ids_participantes = [pedido["comprador_id"], pedido["vendedor_usuario_id"]]
    participantes = (
        supabase.table("usuarios")
        .select("id,nome")
        .in_("id", ids_participantes)
        .execute()
    )
    nomes = {p["id"]: p["nome"] for p in (participantes.data or [])}
    outro_id = (
        pedido["vendedor_usuario_id"]
        if str(usuario["id"]) == pedido["comprador_id"]
        else pedido["comprador_id"]
    )
    mensagens_nomeadas = [
        {**m, "remetente_nome": nomes.get(m["remetente_id"], "Participante")}
        for m in (mensagens.data or [])
    ]
    return {
        "pedido_id": str(pedido_id),
        "numero_pedido": pedido.get("numero_pedido"),
        "outro_participante_nome": nomes.get(outro_id, "Participante"),
        "status": pedido["status"],
        "chat_aberto": pedido["status"] in ATIVOS,
        "pode_avaliar": pedido["status"] == "Entregue",
        "usuario_atual_id": str(usuario["id"]),
        "mensagens": mensagens_nomeadas,
        "avaliacoes": avaliacoes.data or [],
    }


@router.post("/pedidos/{pedido_id}/mensagens", status_code=201)
def enviar_mensagem(pedido_id: UUID, dados: MensagemEntrada,
                    usuario: dict = Depends(obter_usuario_atual)):
    pedido = obter_pedido_autorizado(pedido_id, usuario)
    if pedido["status"] not in ATIVOS:
        raise HTTPException(409, "O chat está fechado para este pedido.")
    try:
        resultado = supabase.rpc("enviar_mensagem_pedido", {
            "p_pedido_id": str(pedido_id),
            "p_remetente_id": str(usuario["id"]),
            "p_texto": dados.texto.strip(),
        }).execute()
    except Exception as exc:
        # A função SQL também verifica o status sob bloqueio de linha.
        raise HTTPException(409, "Não foi possível enviar. Verifique se o pedido continua ativo.") from exc
    return resultado.data


@router.post("/pedidos/{pedido_id}/avaliacao")
def avaliar(pedido_id: UUID, dados: AvaliacaoEntrada,
            usuario: dict = Depends(obter_usuario_atual)):
    pedido = obter_pedido_autorizado(pedido_id, usuario)
    if pedido["status"] != "Entregue":
        raise HTTPException(409, "A avaliação fica disponível após a entrega.")
    try:
        resultado = supabase.rpc("avaliar_pedido", {
            "p_pedido_id": str(pedido_id),
            "p_autor_id": str(usuario["id"]),
            "p_estrelas": dados.estrelas,
            "p_comentario": dados.comentario,
        }).execute()
    except Exception as exc:
        raise HTTPException(409, "Não foi possível registrar a avaliação.") from exc
    return resultado.data