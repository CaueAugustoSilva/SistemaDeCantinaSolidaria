from typing import Literal, Optional
from pydantic import BaseModel, EmailStr, Field

VinculoPermitido = Literal["estudante", "docente", "tecnico_administrativo", "terceirizado"]
PapelCadastroPublico = Literal["comprador", "vendedor", "ambos"]


class UsuarioCreate(BaseModel):
    nome: str = Field(..., min_length=3, max_length=120)
    email: EmailStr
    senha: str = Field(..., min_length=6, max_length=72)
    vinculo: VinculoPermitido
    campus: str = Field(default="Niterói", min_length=2, max_length=80)
    telefone: str = Field(..., min_length=8, max_length=25)
    papel: PapelCadastroPublico = Field(default="comprador")
    apresentacao: Optional[str] = Field(default="", max_length=500)
    turnos_habituais: Optional[str] = Field(default="", max_length=120)
    chave_pix: Optional[str] = Field(default=None, max_length=140)


class UsuarioLogin(BaseModel):
    email: EmailStr
    senha: str = Field(..., min_length=1)


class UsuarioResponse(BaseModel):
    id: str
    nome: str
    email: str
    vinculo: str
    campus: str
    telefone: str
    papel: str
    ativo: bool


class TokenResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    usuario: UsuarioResponse