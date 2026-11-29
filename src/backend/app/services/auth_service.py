from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from app.database import supabase

security = HTTPBearer(auto_error=True)


def obter_usuario_atual(
    credentials: HTTPAuthorizationCredentials = Depends(security),
) -> dict:
    """Valida o token JWT via Supabase Auth e retorna o perfil ativo do usuário (RNF04, RN12)."""
    token = credentials.credentials
    credenciais_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Sessão expirada ou credenciais inválidas. Faça login novamente.",
        headers={"WWW-Authenticate": "Bearer"},
    )

    try:
        auth_res = supabase.auth.get_user(token)
        if not auth_res or not auth_res.user:
            raise credenciais_exception
        user_id = auth_res.user.id
    except Exception:
        raise credenciais_exception

    res = supabase.table("usuarios").select("*").eq("id", user_id).limit(1).execute()
    if not res.data:
        raise credenciais_exception

    usuario = res.data[0]
    if not usuario.get("ativo", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Conta suspensa pela administração da Cantina Solidária.",
        )

    return usuario


def exigir_vendedor(usuario: dict = Depends(obter_usuario_atual)) -> dict:
    """Garante que o usuário autenticado possua perfil comercial ativo (RF02, RF14)."""
    if usuario.get("papel") not in ("vendedor", "ambos"):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acesso restrito a usuários com perfil de vendedor ativo.",
        )
    return usuario


def exigir_admin(usuario: dict = Depends(obter_usuario_atual)) -> dict:
    """Garante que o usuário autenticado seja Administrador Geral (RF13, RF15, RN12)."""
    if usuario.get("papel") != "admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Acesso restrito ao Administrador Geral.",
        )
    return usuario