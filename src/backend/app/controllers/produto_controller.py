import uuid
from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from app.database import supabase
from app.models.produto_model import (
    DisponibilidadePatch,
    OfertaDataItem,
    OfertasDataCreate,
    ProdutoCreate,
    ProdutoResponse,
    ProdutoUpdate,
)
from app.services.auth_service import exigir_vendedor

router = APIRouter(prefix="/produtos", tags=["Produtos e Ofertas"])


def _obter_perfil_vendedor_id(usuario_id: str) -> str:
    res = (
        supabase.table("perfis_vendedor")
        .select("id")
        .eq("usuario_id", usuario_id)
        .limit(1)
        .execute()
    )
    if res.data:
        return res.data[0]["id"]

    novo_perfil = (
        supabase.table("perfis_vendedor")
        .insert({"usuario_id": usuario_id, "apresentacao": "", "turnos_habituais": ""})
        .execute()
    )
    if not novo_perfil.data:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Não foi possível localizar ou inicializar o perfil comercial.",
        )
    return novo_perfil.data[0]["id"]


def _buscar_ofertas_produto(produto_id: str) -> List[dict]:
    res = (
        supabase.table("ofertas_data")
        .select("data_disponivel, turno, quantidade_prevista")
        .eq("produto_id", produto_id)
        .order("data_disponivel")
        .execute()
    )
    return res.data or []


def _salvar_ofertas_produto(produto_id: str, ofertas: List[OfertaDataItem]) -> List[dict]:
    supabase.table("ofertas_data").delete().eq("produto_id", produto_id).execute()
    if not ofertas:
        return []

    unicas = {}
    for item in ofertas:
        chave = (item.data_disponivel.isoformat(), item.turno)
        unicas[chave] = {
            "produto_id": produto_id,
            "data_disponivel": item.data_disponivel.isoformat(),
            "turno": item.turno,
            "quantidade_prevista": item.quantidade_prevista,
        }

    registros = list(unicas.values())
    res = supabase.table("ofertas_data").insert(registros).execute()
    return res.data or registros


def _validar_propriedade_produto(produto_id: str, perfil_vendedor_id: str) -> dict:
    res = (
        supabase.table("produtos")
        .select("*")
        .eq("id", produto_id)
        .eq("ativo", True)
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Produto não encontrado.",
        )
    produto = res.data[0]
    if produto["vendedor_id"] != perfil_vendedor_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Você não tem permissão para alterar este produto.",
        )
    return produto


@router.post("/upload-foto", status_code=status.HTTP_201_CREATED)
async def upload_foto_produto(
    arquivo: UploadFile = File(...),
    vendedor: dict = Depends(exigir_vendedor),
):
    """Envia foto opcional do produto para o bucket 'produtos-fotos' do Supabase Storage."""
    tipos_permitidos = {"image/jpeg", "image/png", "image/webp", "image/jpg"}
    if arquivo.content_type not in tipos_permitidos:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Formato inválido. Utilize JPG, PNG ou WEBP.",
        )

    conteudo = await arquivo.read()
    if len(conteudo) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A imagem deve ter no máximo 5 MB.",
        )

    extensao = arquivo.filename.rsplit(".", 1)[-1].lower() if "." in (arquivo.filename or "") else "jpg"
    caminho_storage = f"{vendedor['id']}/{uuid.uuid4()}.{extensao}"

    supabase.storage.from_("produtos-fotos").upload(
        path=caminho_storage,
        file=conteudo,
        file_options={"content-type": arquivo.content_type},
    )

    url_publica = supabase.storage.from_("produtos-fotos").get_public_url(caminho_storage)
    return {"url_foto": url_publica}


@router.post("", response_model=ProdutoResponse, status_code=status.HTTP_201_CREATED)
def criar_produto(
    dados: ProdutoCreate,
    vendedor: dict = Depends(exigir_vendedor),
):
    """Cadastra um novo produto no catálogo do vendedor (RF02)."""
    perfil_vendedor_id = _obter_perfil_vendedor_id(vendedor["id"])
    perfil = (supabase.table("perfis_vendedor").select("url_foto")
              .eq("id", perfil_vendedor_id).single().execute()).data or {}
    if not perfil.get("url_foto"):
        raise HTTPException(400, "Adicione sua foto de perfil comercial antes de anunciar produtos.")
    if not dados.url_foto:
        raise HTTPException(400, "A foto do produto é obrigatória para publicar um anúncio.")

    payload = dados.model_dump(exclude={"datas_oferta"})
    payload["vendedor_id"] = perfil_vendedor_id
    payload["ativo"] = True

    res = supabase.table("produtos").insert(payload).execute()
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erro ao cadastrar o produto.",
        )

    produto_criado = res.data[0]
    produto_criado["datas_oferta"] = (
        _salvar_ofertas_produto(produto_criado["id"], dados.datas_oferta)
        if dados.datas_oferta
        else []
    )
    return produto_criado


@router.get("", response_model=List[ProdutoResponse])
def listar_produtos(
    vendedor_id: Optional[str] = Query(None),
    categoria: Optional[str] = Query(None),
    data: Optional[date] = Query(None),
    apenas_disponiveis: bool = Query(False),
):
    """Lista produtos ativos com carregamento em lote de ofertas (RN06, RNF03)."""
    query = supabase.table("produtos").select("*").eq("ativo", True)

    if vendedor_id:
        query = query.eq("vendedor_id", vendedor_id)
    if categoria:
        query = query.ilike("categoria", categoria)
    if apenas_disponiveis:
        query = query.eq("disponivel", True)

    produtos = query.execute().data or []
    if not produtos:
        return []

    ids_produtos = [p["id"] for p in produtos]
    ofertas_res = (
        supabase.table("ofertas_data")
        .select("produto_id, data_disponivel, turno, quantidade_prevista")
        .in_("produto_id", ids_produtos)
        .order("data_disponivel")
        .execute()
    )

    ofertas_por_produto = {}
    ids_na_data = set()
    for of in ofertas_res.data or []:
        pid = of["produto_id"]
        ofertas_por_produto.setdefault(pid, []).append(
            {
                "data_disponivel": of["data_disponivel"],
                "turno": of.get("turno"),
                "quantidade_prevista": of.get("quantidade_prevista"),
            }
        )
        if data and of["data_disponivel"] == data.isoformat():
            ids_na_data.add(pid)

    resultado = []
    for prod in produtos:
        if data and prod["id"] not in ids_na_data:
            continue
        prod["datas_oferta"] = ofertas_por_produto.get(prod["id"], [])
        resultado.append(prod)

    return resultado


@router.put("/{produto_id}", response_model=ProdutoResponse)
def atualizar_produto(
    produto_id: str,
    dados: ProdutoUpdate,
    vendedor: dict = Depends(exigir_vendedor),
):
    """Atualiza os dados de um produto pertencente ao vendedor autenticado (RF02)."""
    perfil_vendedor_id = _obter_perfil_vendedor_id(vendedor["id"])
    atual = _validar_propriedade_produto(produto_id, perfil_vendedor_id)

    payload = dados.model_dump(exclude_unset=True)
    if "url_foto" in payload and not payload["url_foto"]:
        raise HTTPException(400, "Todo produto anunciado precisa manter uma foto.")
    if not (payload.get("url_foto") or atual.get("url_foto")):
        raise HTTPException(400, "Adicione uma foto ao produto para editá-lo.")
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Nenhum campo enviado para atualização.",
        )

    res = supabase.table("produtos").update(payload).eq("id", produto_id).execute()
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erro ao atualizar o produto.",
        )

    atualizado = res.data[0]
    atualizado["datas_oferta"] = _buscar_ofertas_produto(produto_id)
    return atualizado


@router.patch("/{produto_id}/disponibilidade", response_model=ProdutoResponse)
def alternar_disponibilidade(
    produto_id: str,
    dados: DisponibilidadePatch,
    vendedor: dict = Depends(exigir_vendedor),
):
    """Alterna o status Disponível/Esgotado na vitrine (RF02, RF05)."""
    perfil_vendedor_id = _obter_perfil_vendedor_id(vendedor["id"])
    produto = _validar_propriedade_produto(produto_id, perfil_vendedor_id)
    if dados.disponivel and not produto.get("url_foto"):
        raise HTTPException(400, "Adicione uma foto ao produto antes de disponibilizá-lo.")

    res = (
        supabase.table("produtos")
        .update({"disponivel": dados.disponivel})
        .eq("id", produto_id)
        .execute()
    )
    atualizado = res.data[0]
    atualizado["datas_oferta"] = _buscar_ofertas_produto(produto_id)
    return atualizado


@router.post("/{produto_id}/datas", response_model=ProdutoResponse)
def vincular_datas_oferta(
    produto_id: str,
    dados: OfertasDataCreate,
    vendedor: dict = Depends(exigir_vendedor),
):
    """Substitui/vincula as datas de oferta do produto na tabela OFERTAS_DATA (RF03)."""
    perfil_vendedor_id = _obter_perfil_vendedor_id(vendedor["id"])
    produto = _validar_propriedade_produto(produto_id, perfil_vendedor_id)

    produto["datas_oferta"] = _salvar_ofertas_produto(produto_id, dados.ofertas)
    return produto


@router.delete("/{produto_id}", status_code=status.HTTP_204_NO_CONTENT)
def remover_produto(
    produto_id: str,
    vendedor: dict = Depends(exigir_vendedor),
):
    """Exclusão lógica (soft delete via ativo = false) preservando histórico (RN06)."""
    perfil_vendedor_id = _obter_perfil_vendedor_id(vendedor["id"])
    _validar_propriedade_produto(produto_id, perfil_vendedor_id)

    supabase.table("produtos").update({"ativo": False}).eq("id", produto_id).execute()
    return None