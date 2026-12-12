from typing import List, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query

from app.database import supabase
from app.models.admin_model import UsuarioAdminResponse
from app.services.auth_service import exigir_admin

router = APIRouter(prefix="/admin", tags=["Administração"])

CAMPOS_USUARIO = "id,nome,email,vinculo,campus,papel,ativo,criado_em"


# ====================================================
# M8 - GET /admin/usuarios  (RF15, HU18)
# ====================================================

@router.get("/usuarios", response_model=List[UsuarioAdminResponse])
def listar_usuarios(
    busca: str = Query(default="", max_length=120),
    situacao: Literal["todos", "ativos", "suspensos"] = "todos",
    admin: dict = Depends(exigir_admin)
):
    consulta = (
        supabase.table("usuarios")
        .select(CAMPOS_USUARIO)
        .order("nome")
        .limit(1000)
    )

    if situacao == "ativos":
        consulta = consulta.eq("ativo", True)
    elif situacao == "suspensos":
        consulta = consulta.eq("ativo", False)

    usuarios = consulta.execute().data or []

    termo = busca.strip().lower()

    if termo:
        usuarios = [
            u for u in usuarios
            if termo in u["nome"].lower()
            or termo in u["email"].lower()
        ]

    return usuarios


def alterar_situacao_conta(
    usuario_id: UUID,
    ativo: bool,
    admin: dict
) -> dict:
    """Suspende ou reativa a conta sem apagar nenhum registro."""

    alvo = (
        supabase.table("usuarios")
        .select(CAMPOS_USUARIO)
        .eq("id", str(usuario_id))
        .limit(1)
        .execute()
    ).data

    if not alvo:
        raise HTTPException(
            status_code=404,
            detail="Usuário não encontrado."
        )

    alvo = alvo[0]

    if str(alvo["id"]) == str(admin["id"]):
        raise HTTPException(
            status_code=400,
            detail="Você não pode alterar a situação da própria conta."
        )

    if alvo["papel"] == "admin":
        raise HTTPException(
            status_code=403,
            detail="Contas administrativas não podem ser "
                   "suspensas ou reativadas por aqui."
        )

    if alvo["ativo"] == ativo:
        raise HTTPException(
            status_code=409,
            detail="A conta já está ativa."
            if ativo else "A conta já está suspensa."
        )

    try:
        resultado = (
            supabase.table("usuarios")
            .update({"ativo": ativo})
            .eq("id", str(usuario_id))
            .execute()
        )

    except Exception as erro:
        raise HTTPException(
            status_code=400,
            detail=f"Não foi possível atualizar a conta: {erro}"
        ) from erro

    return {
        "mensagem": "Conta reativada com sucesso."
        if ativo else "Conta suspensa com sucesso.",
        "usuario": resultado.data[0] if resultado.data else {
            **alvo, "ativo": ativo
        }
    }


# ====================================================
# M8 - PATCH /admin/usuarios/{id}/suspender  (RF15, HU18)
# ====================================================

@router.patch("/usuarios/{usuario_id}/suspender")
def suspender_usuario(
    usuario_id: UUID,
    admin: dict = Depends(exigir_admin)
):
    return alterar_situacao_conta(usuario_id, False, admin)


# ====================================================
# M8 - PATCH /admin/usuarios/{id}/reativar  (RF15, HU18)
# ====================================================

@router.patch("/usuarios/{usuario_id}/reativar")
def reativar_usuario(
    usuario_id: UUID,
    admin: dict = Depends(exigir_admin)
):
    return alterar_situacao_conta(usuario_id, True, admin)
