
import uuid

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    UploadFile,
    status,
)

from app.database import supabase
from app.models.vendedor_model import (
    PerfilVendedorUpdate,
    PerfilVendedorResponse,
    ResumoVendedorResponse,
)
from app.services.auth_service import (
    obter_usuario_atual,
    exigir_vendedor,
)

router = APIRouter(
    prefix="/vendedores",
    tags=["Perfil de Vendedor"]
)


# =====================================================
# ATIVAR PERFIL DE VENDEDOR
# =====================================================

@router.post(
    "/ativar",
    response_model=PerfilVendedorResponse,
    status_code=status.HTTP_201_CREATED
)
def ativar_perfil_vendedor(
    usuario: dict = Depends(obter_usuario_atual)
):
    if usuario.get("papel") in ("vendedor", "ambos"):
        raise HTTPException(
            status_code=400,
            detail="Seu usuário já possui perfil de vendedor ativo."
        )

    if usuario.get("papel") == "admin":
        raise HTTPException(
            status_code=403,
            detail="Contas administrativas não podem atuar como vendedores."
        )

    supabase.table("usuarios").update({
        "papel": "ambos"
    }).eq("id", usuario["id"]).execute()

    res = supabase.table("perfis_vendedor").insert({
        "usuario_id": usuario["id"]
    }).execute()

    if not res.data:
        raise HTTPException(
            status_code=500,
            detail="Erro ao ativar o perfil de vendedor."
        )

    return res.data[0]


# =====================================================
# CONSULTAR PERFIL
# =====================================================

@router.get(
    "/perfil",
    response_model=PerfilVendedorResponse
)
def consultar_perfil_vendedor(
    vendedor: dict = Depends(exigir_vendedor)
):
    res = (
        supabase.table("perfis_vendedor")
        .select("*")
        .eq("usuario_id", vendedor["id"])
        .execute()
    )

    if not res.data:
        raise HTTPException(
            status_code=404,
            detail="Perfil de vendedor não encontrado."
        )

    return res.data[0]


# =====================================================
# ATUALIZAR INFORMAÇÕES COMERCIAIS
# =====================================================

@router.put(
    "/perfil",
    response_model=PerfilVendedorResponse
)
def atualizar_perfil_vendedor(
    dados: PerfilVendedorUpdate,
    vendedor: dict = Depends(exigir_vendedor)
):
    payload = dados.model_dump(exclude_unset=True)

    existente = (
        supabase.table("perfis_vendedor")
        .select("id")
        .eq("usuario_id", vendedor["id"])
        .execute()
    )

    if not existente.data:
        payload["usuario_id"] = vendedor["id"]

        res = (
            supabase.table("perfis_vendedor")
            .insert(payload)
            .execute()
        )
    else:
        res = (
            supabase.table("perfis_vendedor")
            .update(payload)
            .eq("usuario_id", vendedor["id"])
            .execute()
        )

    if not res.data:
        raise HTTPException(
            status_code=500,
            detail="Erro ao atualizar o perfil de vendedor."
        )

    return res.data[0]


# =====================================================
# UPLOAD DA FOTO DE PERFIL
# =====================================================

@router.post(
    "/perfil/foto",
    response_model=PerfilVendedorResponse
)
async def enviar_foto_perfil(
    arquivo: UploadFile = File(...),
    vendedor: dict = Depends(exigir_vendedor)
):
    """
    Envia uma foto para o Storage e associa
    a imagem ao vendedor autenticado.
    """

    tipos_permitidos = {
        "image/jpeg": "jpg",
        "image/jpg": "jpg",
        "image/png": "png",
        "image/webp": "webp",
    }

    tipo = (arquivo.content_type or "").lower()

    if tipo not in tipos_permitidos:
        raise HTTPException(
            status_code=400,
            detail="Escolha uma foto JPG, PNG ou WEBP."
        )

    # Limite de 3 MB, sem carregar arquivos
    # de tamanho arbitrário na memória.
    tamanho_maximo = 3 * 1024 * 1024

    conteudo = await arquivo.read(tamanho_maximo + 1)

    await arquivo.close()

    if not conteudo:
        raise HTTPException(
            status_code=400,
            detail="A imagem enviada está vazia."
        )

    if len(conteudo) > tamanho_maximo:
        raise HTTPException(
            status_code=400,
            detail="A foto deve ter no máximo 3 MB."
        )

    # Confere o conteúdo real, não apenas
    # o tipo declarado pelo navegador.
    jpeg_valido = conteudo.startswith(b"\xff\xd8\xff")

    png_valido = conteudo.startswith(
        b"\x89PNG\r\n\x1a\n"
    )

    webp_valido = (
        len(conteudo) >= 12
        and conteudo[:4] == b"RIFF"
        and conteudo[8:12] == b"WEBP"
    )

    formato_valido = (
        (tipo in ("image/jpeg", "image/jpg") and jpeg_valido)
        or (tipo == "image/png" and png_valido)
        or (tipo == "image/webp" and webp_valido)
    )

    if not formato_valido:
        raise HTTPException(
            status_code=400,
            detail="O conteúdo não corresponde a uma imagem válida."
        )

    perfil = (
        supabase.table("perfis_vendedor")
        .select("id")
        .eq("usuario_id", vendedor["id"])
        .limit(1)
        .execute()
    )

    if not perfil.data:
        raise HTTPException(
            status_code=404,
            detail="Perfil comercial não encontrado."
        )

    extensao = tipos_permitidos[tipo]

    caminho = (
        f"{vendedor['id']}/"
        f"{uuid.uuid4().hex}.{extensao}"
    )

    bucket = supabase.storage.from_("perfis-fotos")

    try:
        bucket.upload(
            path=caminho,
            file=conteudo,
            file_options={
                "content-type": tipo,
                "cache-control": "3600",
            }
        )

    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=(
                "Não foi possível enviar a foto ao Storage. "
                "Confira o bucket perfis-fotos."
            )
        ) from exc

    url_publica = bucket.get_public_url(caminho)

    try:
        atualizado = (
            supabase.table("perfis_vendedor")
            .update({
                "url_foto": url_publica
            })
            .eq("usuario_id", vendedor["id"])
            .execute()
        )

        if not atualizado.data:
            raise RuntimeError(
                "Perfil não encontrado após o upload."
            )

    except Exception as exc:
        # Evita deixar um arquivo novo sem associação
        # quando a atualização do banco falhar.
        try:
            bucket.remove([caminho])
        except Exception:
            pass

        raise HTTPException(
            status_code=500,
            detail="A foto foi enviada, mas não pôde ser salva no perfil."
        ) from exc

    return atualizado.data[0]


# =====================================================
# RESUMO DE PEDIDOS E VENDAS
# =====================================================

STATUS_PEDIDO = (
    "Pendente",
    "Aceito",
    "Em Preparo",
    "Pronto para Retirada",
    "Entregue",
    "Recusado",
    "Cancelado",
)

STATUS_FORA_DA_RECEITA = (
    "Pendente",
    "Recusado",
    "Cancelado",
)


@router.get(
    "/resumo",
    response_model=ResumoVendedorResponse
)
def resumo_vendas_vendedor(
    vendedor: dict = Depends(exigir_vendedor)
):
    perfil = (
        supabase.table("perfis_vendedor")
        .select("id")
        .eq("usuario_id", vendedor["id"])
        .limit(1)
        .execute()
    )

    if not perfil.data:
        raise HTTPException(
            status_code=404,
            detail="Perfil de vendedor não encontrado."
        )

    pedidos = (
        supabase.table("pedidos")
        .select("id,status")
        .eq("vendedor_id", perfil.data[0]["id"])
        .execute()
    ).data or []

    pedidos_por_status = {
        s: 0 for s in STATUS_PEDIDO
    }

    status_por_pedido = {}

    for pedido in pedidos:
        status_por_pedido[pedido["id"]] = pedido["status"]

        pedidos_por_status[pedido["status"]] = (
            pedidos_por_status.get(pedido["status"], 0) + 1
        )

    vendas = []

    if status_por_pedido:
        vendas = (
            supabase.table("vendas")
            .select("pedido_id,valor_final_recebido")
            .in_("pedido_id", list(status_por_pedido))
            .execute()
        ).data or []

    vendas_validas = [
        venda for venda in vendas
        if status_por_pedido.get(
            venda["pedido_id"]
        ) not in STATUS_FORA_DA_RECEITA
    ]

    return {
        "pedidos_por_status": pedidos_por_status,
        "total_pedidos": len(pedidos),
        "vendas_concluidas": len(vendas_validas),
        "receita_recebida": round(
            sum(
                float(v["valor_final_recebido"])
                for v in vendas_validas
            ),
            2
        ),
    }
