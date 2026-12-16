"""Edição segura de contato e credenciais para usuários autenticados."""
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
import uuid
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr, Field
from app.database import supabase, criar_cliente_auth
from app.services.auth_service import obter_usuario_atual

router = APIRouter(prefix="/usuarios/perfil", tags=["Meu perfil"])
seguranca = HTTPBearer()


class AtualizarTelefone(BaseModel):
    telefone: str = Field(min_length=8, max_length=25)


class AtualizarEmail(BaseModel):
    novo_email: EmailStr
    senha_atual: str = Field(min_length=1)


class AtualizarSenha(BaseModel):
    senha_atual: str = Field(min_length=1)
    nova_senha: str = Field(min_length=8, max_length=72)


def email_autenticacao(usuario_id: str) -> str:
    try:
        resposta = supabase.auth.admin.get_user_by_id(usuario_id)
        email = resposta.user.email if resposta and resposta.user else None
    except Exception as exc:
        raise HTTPException(503, "Não foi possível consultar o e-mail da conta.") from exc
    if not email:
        raise HTTPException(409, "Conta sem e-mail válido no Supabase Auth.")
    return email.strip().lower()


def sincronizar_email_confirmado(usuario: dict) -> dict:
    """Só sincroniza public.usuarios após o Auth efetivamente trocar o e-mail."""
    email_atual = email_autenticacao(str(usuario["id"]))
    if email_atual != (usuario.get("email") or "").lower():
        try:
            resultado = (supabase.table("usuarios")
                         .update({"email": email_atual})
                         .eq("id", usuario["id"]).execute())
            if resultado.data:
                usuario = {**usuario, "email": email_atual}
        except Exception as exc:
            raise HTTPException(409, "E-mail confirmado, mas não sincronizado. Contate o suporte.") from exc
    return usuario


def autenticar_senha_atual(usuario: dict, senha: str):
    email = email_autenticacao(str(usuario["id"]))
    cliente = criar_cliente_auth()
    try:
        resposta = cliente.auth.sign_in_with_password({
            "email": email,
            "password": senha,
        })
    except Exception as exc:
        raise HTTPException(401, "A senha atual informada está incorreta.") from exc
    if not resposta.user or str(resposta.user.id) != str(usuario["id"]):
        raise HTTPException(401, "Não foi possível confirmar a identidade.")
    return cliente


@router.get("")
def consultar_perfil(usuario: dict = Depends(obter_usuario_atual)):
    return sincronizar_email_confirmado(usuario)


@router.put("/telefone")
def atualizar_telefone(dados: AtualizarTelefone, usuario: dict = Depends(obter_usuario_atual)):
    telefone = dados.telefone.strip()
    if len(telefone) < 8 or len(telefone) > 25:
        raise HTTPException(422, "Informe um telefone válido.")
    try:
        resposta = (supabase.table("usuarios")
                    .update({"telefone": telefone})
                    .eq("id", usuario["id"]).execute())
    except Exception as exc:
        raise HTTPException(500, "Não foi possível atualizar o telefone.") from exc
    if not resposta.data:
        raise HTTPException(404, "Usuário não encontrado.")
    return resposta.data[0]


@router.post("/email")
def solicitar_atualizacao_email(dados: AtualizarEmail, usuario: dict = Depends(obter_usuario_atual)):
    novo = str(dados.novo_email).strip().lower()
    atual = email_autenticacao(str(usuario["id"]))
    if novo == atual:
        raise HTTPException(400, "Este já é o seu e-mail atual.")
    existente = (supabase.table("usuarios").select("id")
                 .eq("email", novo).neq("id", usuario["id"]).limit(1).execute())
    if existente.data:
        raise HTTPException(409, "Este e-mail já está cadastrado.")
    cliente = autenticar_senha_atual(usuario, dados.senha_atual)
    try:
        # O próprio Supabase Auth controla a confirmação da mudança de e-mail.
        cliente.auth.update_user({"email": novo})
    except Exception as exc:
        raise HTTPException(400, "Não foi possível solicitar a alteração do e-mail.") from exc
    return {
        "mensagem": (
            "Solicitação recebida. Confira seu e-mail atual e o novo para possíveis "
            "links de confirmação. Depois, entre com o endereço confirmado."
        )
    }


@router.post("/senha")
def atualizar_senha(dados: AtualizarSenha, usuario: dict = Depends(obter_usuario_atual)):
    if dados.nova_senha == dados.senha_atual:
        raise HTTPException(400, "A nova senha precisa ser diferente da atual.")
    cliente = autenticar_senha_atual(usuario, dados.senha_atual)
    try:
        cliente.auth.update_user({"password": dados.nova_senha})
    except Exception as exc:
        raise HTTPException(400, "Não foi possível alterar a senha.") from exc
    return {"mensagem": "Senha atualizada! Use a nova senha no próximo acesso."}

@router.post("/foto")
async def atualizar_foto_pessoal(arquivo: UploadFile = File(...), usuario: dict = Depends(obter_usuario_atual)):
    """Foto pessoal opcional, separada da foto comercial obrigatória do vendedor."""
    extensoes = {"image/jpeg": "jpg", "image/png": "png", "image/webp": "webp"}
    tipo = arquivo.content_type or ""
    if tipo not in extensoes:
        raise HTTPException(400, "Selecione uma foto JPG, PNG ou WEBP.")
    conteudo = await arquivo.read(3 * 1024 * 1024 + 1)
    await arquivo.close()
    if not conteudo or len(conteudo) > 3 * 1024 * 1024:
        raise HTTPException(400, "A foto deve possuir até 3 MB.")
    valido = ((tipo == "image/jpeg" and conteudo.startswith(b"\xff\xd8\xff"))
              or (tipo == "image/png" and conteudo.startswith(b"\x89PNG\r\n\x1a\n"))
              or (tipo == "image/webp" and conteudo.startswith(b"RIFF") and conteudo[8:12] == b"WEBP"))
    if not valido:
        raise HTTPException(400, "O conteúdo enviado não corresponde ao formato de imagem.")
    caminho = f"{usuario['id']}/{uuid.uuid4().hex}.{extensoes[tipo]}"
    bucket = supabase.storage.from_("perfis-usuarios")
    try:
        bucket.upload(path=caminho, file=conteudo,
                      file_options={"content-type": tipo})
        url = bucket.get_public_url(caminho)
        resultado = (supabase.table("usuarios").update({"foto_url": url})
                     .eq("id", usuario["id"]).execute())
        if not resultado.data:
            raise ValueError("Usuário não encontrado")
        return {"foto_url": url}
    except Exception as exc:
        try:
            bucket.remove([caminho])
        except Exception:
            pass
        raise HTTPException(502, "Não foi possível salvar a foto pessoal.") from exc
