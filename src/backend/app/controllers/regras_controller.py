from typing import List
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException

from app.database import supabase
from app.models.admin_model import (
    RegraAvisoCreate,
    RegraAvisoResponse,
)
from app.services.auth_service import exigir_admin

router = APIRouter(prefix="/regras", tags=["Regras e Avisos"])


# ====================================================
# M8 - GET /regras  (RF13, HU16) - consulta pública
# ====================================================

@router.get("", response_model=List[RegraAvisoResponse])
def listar_regras():
    resultado = (
        supabase.table("regras_avisos")
        .select("*")
        .order("data_publicacao", desc=True)
        .execute()
    )

    return resultado.data or []


# ====================================================
# M8 - POST /regras  (RF13, HU17) - somente admin
# ====================================================

@router.post("", response_model=RegraAvisoResponse, status_code=201)
def publicar_regra(
    dados: RegraAvisoCreate,
    admin: dict = Depends(exigir_admin)
):
    titulo = dados.titulo.strip()
    descricao = dados.descricao.strip()

    if len(titulo) < 3 or len(descricao) < 3:
        raise HTTPException(
            status_code=422,
            detail="Informe título e descrição válidos."
        )

    try:
        resultado = (
            supabase.table("regras_avisos")
            .insert({
                "admin_id": admin["id"],
                "titulo": titulo,
                "descricao": descricao,
                "publico_alvo": dados.publico_alvo,
            })
            .execute()
        )

    except Exception as erro:
        raise HTTPException(
            status_code=400,
            detail=f"Erro ao publicar: {erro}"
        ) from erro

    return resultado.data[0]


# ====================================================
# M8 - PUT /regras/{id}  (RF13, HU17) - somente admin
# Preserva autor e data da publicação original.
# ====================================================

@router.put("/{regra_id}", response_model=RegraAvisoResponse)
def editar_regra(
    regra_id: UUID,
    dados: RegraAvisoCreate,
    admin: dict = Depends(exigir_admin)
):
    titulo = dados.titulo.strip()
    descricao = dados.descricao.strip()

    if len(titulo) < 3 or len(descricao) < 3:
        raise HTTPException(
            status_code=422,
            detail="Informe título e descrição válidos."
        )

    existente = (
        supabase.table("regras_avisos")
        .select("id")
        .eq("id", str(regra_id))
        .limit(1)
        .execute()
    )

    if not existente.data:
        raise HTTPException(
            status_code=404,
            detail="Regra ou aviso não encontrado."
        )

    try:
        resultado = (
            supabase.table("regras_avisos")
            .update({
                "titulo": titulo,
                "descricao": descricao,
                "publico_alvo": dados.publico_alvo,
            })
            .eq("id", str(regra_id))
            .execute()
        )

    except Exception as erro:
        raise HTTPException(
            status_code=400,
            detail=f"Erro ao atualizar: {erro}"
        ) from erro

    return resultado.data[0]
