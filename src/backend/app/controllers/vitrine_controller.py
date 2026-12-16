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
    vendedor_usuario_id: str
    vendedor_nome: str
    vendedor_turnos: Optional[str] = None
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
    data: Optional[date] = Query(None, description="Data de retirada desejada (padrão: hoje)"),
    categoria: Optional[str] = Query(None, description="Filtrar por categoria"),
    vendedor_id: Optional[str] = Query(None, description="Filtrar por ID do perfil do vendedor"),
):
    """Consulta otimizada da vitrine digital (RF04, RF05, RN09, RN12, RNF03)."""
    hoje = date.today()
    data_alvo = data if data is not None else hoje

    if data_alvo < hoje:
        return VitrineResponse(
            data_consultada=data_alvo,
            produtos=[],
            categorias_disponiveis=[],
            vendedores_disponiveis=[],
        )

    ofertas_lista = (
        supabase.table("ofertas_data")
        .select("produto_id, data_disponivel, turno, quantidade_prevista")
        .eq("data_disponivel", data_alvo.isoformat())
        .execute()
        .data
        or []
    )
    if not ofertas_lista:
        return VitrineResponse(
            data_consultada=data_alvo,
            produtos=[],
            categorias_disponiveis=[],
            vendedores_disponiveis=[],
        )

    ofertas_por_produto = {}
    for of in ofertas_lista:
        ofertas_por_produto.setdefault(of["produto_id"], []).append(
            {
                "data_disponivel": of["data_disponivel"],
                "turno": of.get("turno"),
                "quantidade_prevista": of.get("quantidade_prevista"),
            }
        )

    produtos_ativos = (
        supabase.table("produtos")
        .select("*")
        .eq("ativo", True)
        .in_("id", list(ofertas_por_produto.keys()))
        .execute()
        .data
        or []
    )
    if not produtos_ativos:
        return VitrineResponse(
            data_consultada=data_alvo,
            produtos=[],
            categorias_disponiveis=[],
            vendedores_disponiveis=[],
        )

    ids_vendedores = list({p["vendedor_id"] for p in produtos_ativos})
    perfis = (
        supabase.table("perfis_vendedor")
        .select("id, usuario_id, turnos_habituais, url_foto")
        .in_("id", ids_vendedores)
        .execute()
        .data
        or []
    )

    ids_usuarios = list({pf["usuario_id"] for pf in perfis if pf.get("usuario_id")})
    usuarios_map = {}
    if ids_usuarios:
        users_res = (
            supabase.table("usuarios")
            .select("id, nome")
            .eq("ativo", True)
            .in_("id", ids_usuarios)
            .execute()
        )
        usuarios_map = {u["id"]: u["nome"] for u in (users_res.data or [])}

    perfis_map = {}
    for pf in perfis:
        uid = pf.get("usuario_id", "")
        # Vendedor suspenso não aparece na vitrine; criar_pedidos_m3
        # já recusa pedidos para os produtos dele (HU18).
        if uid not in usuarios_map or not pf.get("url_foto"):
            continue
        perfis_map[pf["id"]] = {
            "usuario_id": uid,
            "nome": usuarios_map[uid],
            "turnos": pf.get("turnos_habituais") or "",
        }

    categorias_disponiveis = sorted({
        p["categoria"] for p in produtos_ativos
        if p.get("categoria") and p["vendedor_id"] in perfis_map
    })
    vendedores_disponiveis = sorted(
        [
            VendedorFiltroItem(id=vid, nome=perfis_map.get(vid, {}).get("nome", "Vendedor do Campus"))
            for vid in ids_vendedores
            if vid in perfis_map
        ],
        key=lambda v: v.nome.lower(),
    )

    produtos_filtrados = []
    for p in produtos_ativos:
        if not p.get("url_foto"):
            continue
        if categoria and p["categoria"].strip().lower() != categoria.strip().lower():
            continue
        if vendedor_id and p["vendedor_id"] != vendedor_id:
            continue

        info_vendedor = perfis_map.get(p["vendedor_id"])
        if not info_vendedor:
            continue

        produtos_filtrados.append(
            ProdutoVitrineItem(
                id=p["id"],
                vendedor_id=p["vendedor_id"],
                vendedor_usuario_id=info_vendedor["usuario_id"],
                vendedor_nome=info_vendedor["nome"],
                vendedor_turnos=info_vendedor["turnos"],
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

    produtos_filtrados.sort(key=lambda item: (not item.disponivel, item.nome.lower()))

    return VitrineResponse(
        data_consultada=data_alvo,
        produtos=produtos_filtrados,
        categorias_disponiveis=categorias_disponiveis,
        vendedores_disponiveis=vendedores_disponiveis,
    )
