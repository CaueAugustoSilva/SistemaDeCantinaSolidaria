
import uuid
from datetime import datetime, timezone, timedelta
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import Query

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

# =====================================================
# RESUMO MENSAL DO VENDEDOR
# Pedidos: mês da data_solicitacao.
# Receita/vendas: mês da data_consolidacao.
# Mês civil em America/Sao_Paulo.
# =====================================================

STATUS_PEDIDO = (
    "Pendente", "Aceito", "Em Preparo", "Pronto para Retirada",
    "Entregue", "Recusado", "Cancelado",
)
STATUS_FORA_DA_RECEITA = {"Pendente", "Recusado", "Cancelado"}
try:
    FUSO_RELATORIO = ZoneInfo("America/Sao_Paulo")
except ZoneInfoNotFoundError:
    # Windows sem base IANA instalada: UTC-03 é válido para meses atuais
    # (Brasil não adota horário de verão desde 2019).
    FUSO_RELATORIO = timezone(timedelta(hours=-3))
TAMANHO_PAGINA = 1000


def _intervalo_mes(mes: str | None):
    """Retorna início e fim exclusivo do mês em UTC para consultar timestamptz."""
    if mes is None:
        agora = datetime.now(FUSO_RELATORIO)
        ano, numero_mes = agora.year, agora.month
    else:
        try:
            ano, numero_mes = map(int, mes.split("-"))
            if not (1 <= ano <= 9999 and 1 <= numero_mes <= 12):
                raise ValueError("Mês fora do intervalo")
        except (TypeError, ValueError) as exc:
            raise HTTPException(422, "Informe o mês no formato AAAA-MM.") from exc

    if ano == 9999 and numero_mes == 12:
        raise HTTPException(422, "Mês fora do intervalo suportado.")

    inicio = datetime(ano, numero_mes, 1, tzinfo=FUSO_RELATORIO)
    if numero_mes == 12:
        fim = datetime(ano + 1, 1, 1, tzinfo=FUSO_RELATORIO)
    else:
        fim = datetime(ano, numero_mes + 1, 1, tzinfo=FUSO_RELATORIO)

    return (
        inicio.astimezone(timezone.utc).isoformat(),
        fim.astimezone(timezone.utc).isoformat(),
    )


def _paginar(construir_consulta):
    """Busca todas as páginas, evitando truncamento dos resultados Supabase."""
    todos = []
    deslocamento = 0
    while True:
        dados = construir_consulta().range(
            deslocamento, deslocamento + TAMANHO_PAGINA - 1
        ).execute().data or []
        todos.extend(dados)
        if len(dados) < TAMANHO_PAGINA:
            break
        deslocamento += TAMANHO_PAGINA
    return todos


@router.get("/resumo", response_model=ResumoVendedorResponse)
def resumo_vendas_vendedor(
    mes: str | None = Query(
        default=None,
        pattern=r"^\d{4}-(0[1-9]|1[0-2])$",
        description="Mês de referência no formato AAAA-MM. Padrão: mês atual.",
    ),
    vendedor: dict = Depends(exigir_vendedor),
):
    inicio_utc, fim_utc = _intervalo_mes(mes)

    perfil = (
        supabase.table("perfis_vendedor")
        .select("id")
        .eq("usuario_id", vendedor["id"])
        .limit(1)
        .execute()
    )
    if not perfil.data:
        raise HTTPException(404, "Perfil de vendedor não encontrado.")
    vendedor_id = perfil.data[0]["id"]

    # Situações dos pedidos CRIADOS no mês selecionado.
    pedidos_mes = _paginar(lambda: (
        supabase.table("pedidos")
        .select("id,status")
        .eq("vendedor_id", vendedor_id)
        .gte("data_solicitacao", inicio_utc)
        .lt("data_solicitacao", fim_utc)
        .order("id")
    ))
    contagens = {situacao: 0 for situacao in STATUS_PEDIDO}
    for pedido in pedidos_mes:
        situacao = pedido["status"]
        contagens[situacao] = contagens.get(situacao, 0) + 1

    # Vendas consolidadas NO MÊS, inclusive de pedidos feitos antes.
    # Consulta apenas IDs pertencentes ao vendedor autenticado.
    pedidos_vendedor = _paginar(lambda: (
        supabase.table("pedidos")
        .select("id,status")
        .eq("vendedor_id", vendedor_id)
        .order("id")
    ))
    status_por_id = {p["id"]: p["status"] for p in pedidos_vendedor}
    ids = list(status_por_id)
    vendas_mes = []
    for posicao in range(0, len(ids), 100):
        bloco = ids[posicao:posicao + 100]
        vendas_mes.extend(_paginar(lambda bloco=bloco: (
            supabase.table("vendas")
            .select("id,pedido_id,valor_final_recebido")
            .in_("pedido_id", bloco)
            .gte("data_consolidacao", inicio_utc)
            .lt("data_consolidacao", fim_utc)
            .order("id")
        )))

    vendas_validas = [
        venda for venda in vendas_mes
        if status_por_id.get(venda["pedido_id"]) not in STATUS_FORA_DA_RECEITA
    ]

    return {
        "pedidos_por_status": contagens,
        "total_pedidos": len(pedidos_mes),
        "vendas_concluidas": len(vendas_validas),
        "receita_recebida": round(
            sum(float(venda["valor_final_recebido"]) for venda in vendas_validas),
            2,
        ),
    }
