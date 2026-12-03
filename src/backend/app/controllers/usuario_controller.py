
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    status,
)

from pydantic import BaseModel

from app.database import (
    supabase,
    criar_cliente_auth,
)

from app.models.usuario_model import (
    TokenResponse,
    UsuarioCreate,
    UsuarioLogin,
    UsuarioResponse,
)

from app.services.auth_service import obter_usuario_atual

router = APIRouter(
    prefix="/usuarios",
    tags=["Usuários e Autenticação"]
)


class RenovarSessao(BaseModel):
    refresh_token: str


def consultar_perfil(usuario_id: str):
    resposta = (
        supabase.table("usuarios")
        .select("*")
        .eq("id", usuario_id)
        .limit(1)
        .execute()
    )

    if not resposta.data:
        raise HTTPException(
            status_code=404,
            detail="Perfil do usuário não encontrado."
        )

    usuario = resposta.data[0]

    if not usuario.get("ativo", True):
        raise HTTPException(
            status_code=403,
            detail="Sua conta está suspensa."
        )

    return usuario


@router.post(
    "/cadastro",
    response_model=UsuarioResponse,
    status_code=201,
)
def cadastrar_usuario(dados: UsuarioCreate):

    email = dados.email.lower().strip()

    existente = (
        supabase.table("usuarios")
        .select("id")
        .eq("email", email)
        .limit(1)
        .execute()
    )

    if existente.data:
        raise HTTPException(
            status_code=409,
            detail="Este e-mail já está cadastrado."
        )

    cliente_auth = criar_cliente_auth()

    try:
        resposta_auth = cliente_auth.auth.sign_up({
            "email": email,
            "password": dados.senha,
        })

    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail="Não foi possível criar a conta."
        ) from exc

    if not resposta_auth or not resposta_auth.user:
        raise HTTPException(
            status_code=400,
            detail="Falha ao registrar o usuário."
        )

    usuario_id = str(resposta_auth.user.id)

    novo_usuario = {
        "id": usuario_id,
        "nome": dados.nome.strip(),
        "email": email,
        "vinculo": dados.vinculo,
        "campus": dados.campus.strip(),
        "telefone": dados.telefone.strip(),
        "papel": dados.papel,
        "ativo": True,
    }

    try:
        resposta = (
            supabase.table("usuarios")
            .insert(novo_usuario)
            .execute()
        )

        if dados.papel in ("vendedor", "ambos"):
            supabase.table("perfis_vendedor").insert({
                "usuario_id": usuario_id,
                "apresentacao":
                    (dados.apresentacao or "").strip(),
                "turnos_habituais":
                    (dados.turnos_habituais or "").strip(),
                "chave_pix":
                    dados.chave_pix.strip()
                    if dados.chave_pix else None,
            }).execute()

    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail="Erro ao concluir o cadastro do perfil."
        ) from exc

    return resposta.data[0]


@router.post(
    "/login",
    response_model=TokenResponse,
)
def login_usuario(dados: UsuarioLogin):

    cliente_auth = criar_cliente_auth()

    try:
        resposta_auth = (
            cliente_auth.auth.sign_in_with_password({
                "email": dados.email.lower().strip(),
                "password": dados.senha,
            })
        )

    except Exception as exc:
        raise HTTPException(
            status_code=401,
            detail="E-mail ou senha incorretos."
        ) from exc

    if (
        not resposta_auth
        or not resposta_auth.user
        or not resposta_auth.session
    ):
        raise HTTPException(
            status_code=401,
            detail="Não foi possível iniciar a sessão."
        )

    usuario = consultar_perfil(
        str(resposta_auth.user.id)
    )

    return TokenResponse(
        access_token=resposta_auth.session.access_token,
        refresh_token=resposta_auth.session.refresh_token,
        usuario=usuario,
    )


@router.post(
    "/renovar",
    response_model=TokenResponse,
)
def renovar_sessao(dados: RenovarSessao):

    cliente_auth = criar_cliente_auth()

    try:
        resposta = cliente_auth.auth.refresh_session(
            dados.refresh_token
        )

    except Exception as exc:
        raise HTTPException(
            status_code=401,
            detail="Sessão expirada. Entre novamente."
        ) from exc

    if (
        not resposta
        or not resposta.user
        or not resposta.session
    ):
        raise HTTPException(
            status_code=401,
            detail="Não foi possível renovar a sessão."
        )

    usuario = consultar_perfil(
        str(resposta.user.id)
    )

    return TokenResponse(
        access_token=resposta.session.access_token,
        refresh_token=resposta.session.refresh_token,
        usuario=usuario,
    )


@router.get(
    "/me",
    response_model=UsuarioResponse,
)
def obter_me(
    usuario: dict = Depends(obter_usuario_atual)
):
    return usuario
