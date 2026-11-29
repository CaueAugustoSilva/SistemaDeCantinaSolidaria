from fastapi import APIRouter, Depends, HTTPException, status
from app.database import supabase
from app.models.usuario_model import (
    TokenResponse,
    UsuarioCreate,
    UsuarioLogin,
    UsuarioResponse,
)
from app.services.auth_service import obter_usuario_atual

router = APIRouter(prefix="/usuarios", tags=["Usuários e Autenticação"])


@router.post("/cadastro", response_model=UsuarioResponse, status_code=status.HTTP_201_CREATED)
def cadastrar_usuario(dados: UsuarioCreate):
    """Realiza o cadastro mínimo institucional (RF01, RN12, RNF09)."""
    existente = (
        supabase.table("usuarios")
        .select("id")
        .eq("email", dados.email.lower().strip())
        .limit(1)
        .execute()
    )
    if existente.data:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Este e-mail já está cadastrado na Cantina Solidária.",
        )

    try:
        auth_res = supabase.auth.sign_up(
            {
                "email": dados.email.lower().strip(),
                "password": dados.senha,
            }
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Não foi possível criar as credenciais de acesso: {exc}",
        )

    if not auth_res or not auth_res.user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Falha ao registrar usuário no serviço de autenticação.",
        )

    user_id = auth_res.user.id
    novo_usuario = {
        "id": user_id,
        "nome": dados.nome.strip(),
        "email": dados.email.lower().strip(),
        "vinculo": dados.vinculo,
        "campus": dados.campus.strip(),
        "telefone": dados.telefone.strip(),
        "papel": dados.papel,
        "ativo": True,
    }

    res = supabase.table("usuarios").insert(novo_usuario).execute()
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Erro ao salvar dados cadastrais do usuário.",
        )

    if dados.papel in ("vendedor", "ambos"):
        supabase.table("perfis_vendedor").insert(
            {
                "usuario_id": user_id,
                "apresentacao": (dados.apresentacao or "").strip(),
                "turnos_habituais": (dados.turnos_habituais or "").strip(),
                "chave_pix": dados.chave_pix.strip() if dados.chave_pix else None,
            }
        ).execute()

    return res.data[0]


@router.post("/login", response_model=TokenResponse)
def login_usuario(dados: UsuarioLogin):
    """Autentica o usuário e valida se a conta está ativa (RF01, RN12, RNF04)."""
    try:
        auth_res = supabase.auth.sign_in_with_password(
            {
                "email": dados.email.lower().strip(),
                "password": dados.senha,
            }
        )
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou senha incorretos.",
        )

    if not auth_res or not auth_res.user or not auth_res.session:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Não foi possível iniciar a sessão.",
        )

    res = (
        supabase.table("usuarios")
        .select("*")
        .eq("id", auth_res.user.id)
        .limit(1)
        .execute()
    )
    if not res.data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Perfil de usuário não localizado na base.",
        )

    usuario = res.data[0]
    if not usuario.get("ativo", True):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Sua conta está suspensa. Procure a administração da Cantina.",
        )

    return TokenResponse(
        access_token=auth_res.session.access_token,
        usuario=usuario,
    )


@router.get("/me", response_model=UsuarioResponse)
def obter_me(usuario: dict = Depends(obter_usuario_atual)):
    """Retorna os dados do usuário autenticado."""
    return usuario