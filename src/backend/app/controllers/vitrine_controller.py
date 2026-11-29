from datetime import date
from typing import List, Optional
from fastapi import APIRouter, Query
from pydantic import BaseModel
from app.database import supabase

router = APIRouter(prefix="/vitrine", tags=["Vitrine Digital"])


class OfertaVitrineItem(BaseModel):
    data_disponivel: date
    turno: Optional[str] = None
    quantidade_prevista: Optional[int] = None


class ProdutoVitrineItem(BaseModel):
    id: str
    vendedor_id: str
    vendedor_nome: str
    nome: str
    descricao: Optional[str] = None
    tipo: str
    categoria: str
    preco_unitario: float
    url_foto: Optional[str] = None
    disponivel: bool
    aceita_encomenda: bool
    ofertas_na_data: List[OfertaVitrineItem] = []


class VendedorFiltroItem(BaseModel):
    id: str
    nome: str


class VitrineResponse(BaseModel):
    data_consultada: date
    produtos: List[ProdutoVitrineItem]
    categorias_disponiveis: List[str]
    vendedores_disponiveis: List[VendedorFiltroItem]


@router.get("", response_model=VitrineResponse)
def consultar_vitrine(
    data: Optional[date] = Query(
        None,
        description="Data de retirada desejada (padrão: data atual)"
    ),
    categoria: Optional[str] = Query(
        None,
        description="Filtrar por categoria do produto"
    ),
    vendedor_id: Optional[str] = Query(
        None,
        description="Filtrar por ID do perfil do vendedor"
    ),
):
    """
    Retorna os produtos ativos ofertados na data selecionada (RF04, RF05, RN09, RNF03).
    """
    hoje = date.today()
    data_alvo = data if data is not None else hoje

    # RN09: Não exibe ofertas de datas passadas anteriores a hoje
    if data_alvo < hoje:
        return VitrineResponse(
            data_consultada=data_alvo,
            produtos=[],
            categorias_disponiveis=[],
            vendedores_disponiveis=[],
        )

    # 1. Busca todas as ofertas cadastradas exatamente para a data_alvo
    ofertas_res = (
        supabase.table("ofertas_data")
        .select("produto_id, data_disponivel, turno, quantidade_prevista")
        .eq("data_disponivel", data_alvo.isoformat())
        .execute()
    )
    ofertas_lista = ofertas_res.data or []
    if not ofertas_lista:
        return VitrineResponse(
            data_consultada=data_alvo,
            produtos=[],
            categorias_disponiveis=[],
            vendedores_disponiveis=[],
        )

    ofertas_por_produto = {}
    for of in ofertas_lista:
        ofertas_por_produto.setdefault(of["produto_id"], []).append({
            "data_disponivel": of["data_disponivel"],
            "turno": of.get("turno"),
            "quantidade_prevista": of.get("quantidade_prevista"),
        })

    ids_produtos_ofertados = list(ofertas_por_produto.keys())

    # 2. Busca em lote os produtos ativos (RN09: ativo = true) vinculados às ofertas da data
    produtos_res = (
        supabase.table("produtos")
        .select("*")
        .eq("ativo", True)
        .in_("id", ids_produtos_ofertados)
        .execute()
    )
    produtos_ativos = produtos_res.data or []
    if not produtos_ativos:
        return VitrineResponse(
            data_consultada=data_alvo,
            produtos=[],
            categorias_disponiveis=[],
            vendedores_disponiveis=[],
        )

    # 3. Busca em lote os nomes dos vendedores (perfis_vendedor -> usuarios)
    ids_vendedores = list({p["vendedor_id"] for p in produtos_ativos})
    perfis_res = (
        supabase.table("perfis_vendedor")
        .select("id, usuario_id")
        .in_("id", ids_vendedores)
        .execute()
    )
    perfis = perfis_res.data or []

    ids_usuarios = list({pf["usuario_id"] for pf in perfis if pf.get("usuario_id")})
    usuarios_map = {}
    if ids_usuarios:
        users_res = (
            supabase.table("usuarios")
            .select("id, nome")
            .in_("id", ids_usuarios)
            .execute()
        )
        usuarios_map = {u["id"]: u["nome"] for u in (users_res.data or [])}

    vendedores_map = {}
    for pf in perfis:
        nome_exibicao = (
            pf.get("nome_loja")
            or usuarios_map.get(pf.get("usuario_id"))
            or "Vendedor do Campus"
        )
        vendedores_map[pf["id"]] = nome_exibicao

    # Monta opções dinâmicas de filtro para a data selecionada
    categorias_disponiveis = sorted({p["categoria"] for p in produtos_ativos if p.get("categoria")})
    vendedores_disponiveis = sorted(
        [
            VendedorFiltroItem(id=vid, nome=vendedores_map.get(vid, "Vendedor do Campus"))
            for vid in ids_vendedores
        ],
        key=lambda v: v.nome.lower()
    )

    # Aplica filtros opcionais de categoria e vendedor_id
    produtos_filtrados = []
    for p in produtos_ativos:
        if categoria and p["categoria"].strip().lower() != categoria.strip().lower():
            continue
        if vendedor_id and p["vendedor_id"] != vendedor_id:
            continue

        produtos_filtrados.append(
            ProdutoVitrineItem(
                id=p["id"],
                vendedor_id=p["vendedor_id"],
                vendedor_nome=vendedores_map.get(p["vendedor_id"], "Vendedor do Campus"),
                nome=p["nome"],
                descricao=p.get("descricao"),
                tipo=p["tipo"],
                categoria=p["categoria"],
                preco_unitario=p["preco_unitario"],
                url_foto=p.get("url_foto"),
                disponivel=p["disponivel"],
                aceita_encomenda=p["aceita_encomenda"],
                ofertas_na_data=ofertas_por_produto.get(p["id"], []),
            )
        )

    # Ordena: itens disponíveis primeiro, esgotados por último
    produtos_filtrados.sort(key=lambda item: (not item.disponivel, item.nome.lower()))

    return VitrineResponse(
        data_consultada=data_alvo,
        produtos=produtos_filtrados,
        categorias_disponiveis=categorias_disponiveis,
        vendedores_disponiveis=vendedores_disponiveis,
    )