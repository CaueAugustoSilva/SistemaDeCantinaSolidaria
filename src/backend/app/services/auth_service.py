
from fastapi import Depends, HTTPException, status
from fastapi.security import (
    HTTPAuthorizationCredentials,
    HTTPBearer,
)

from app.database import (
    supabase,
    criar_cliente_auth,
)

security = HTTPBearer(auto_error=True)


def obter_usuario_atual(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> dict:
    """
    Valida o token recebido sem alterar a sessão
    do cliente administrativo Supabase.
    """

    token = credentials.credentials

    erro_autenticacao = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=(
            "Sessão expirada ou inválida. "
            "Faça login novamente."
        ),
        headers={"WWW-Authenticate": "Bearer"},
    )

    # Instância temporária, nunca compartilhada.
    cliente_auth = criar_cliente_auth()

    try:
        resposta = cliente_auth.auth.get_user(token)

        if not resposta or not resposta.user:
            raise erro_autenticacao

        usuario_id = str(resposta.user.id)

    except Exception:
        raise erro_autenticacao

    try:
        resposta_perfil = (
            supabase.table("usuarios")
            .select("*")
            .eq("id", usuario_id)
            .limit(1)
            .execute()
        )

    except Exception as exc:
        raise HTTPException(
            status_code=503,
            detail="Não foi possível consultar o perfil do usuário."
        ) from exc

    if not resposta_perfil.data:
        raise erro_autenticacao

    usuario = resposta_perfil.data[0]

    if not usuario.get("ativo", True):
        raise HTTPException(
            status_code=403,
            detail="Sua conta está suspensa."
        )

    return usuario


def exigir_vendedor(
    usuario: dict = Depends(obter_usuario_atual),
) -> dict:

    if usuario.get("papel") not in ("vendedor", "ambos"):
        raise HTTPException(
            status_code=403,
            detail=(
                "Acesso restrito a usuários "
                "com perfil de vendedor ativo."
            )
        )

    return usuario


def exigir_admin(
    usuario: dict = Depends(obter_usuario_atual),
) -> dict:

    if usuario.get("papel") != "admin":
        raise HTTPException(
            status_code=403,
            detail="Acesso restrito ao Administrador Geral."
        )

    return usuario
