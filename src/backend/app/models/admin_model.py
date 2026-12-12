from typing import Literal, Optional

from pydantic import BaseModel, Field

PublicoAlvo = Literal["Todos", "Compradores", "Vendedores"]


class RegraAvisoCreate(BaseModel):
    titulo: str = Field(min_length=3, max_length=150)
    descricao: str = Field(min_length=3, max_length=5000)
    publico_alvo: PublicoAlvo = "Todos"


class RegraAvisoResponse(BaseModel):
    id: str
    admin_id: str
    titulo: str
    descricao: str
    data_publicacao: str
    publico_alvo: str


class UsuarioAdminResponse(BaseModel):
    id: str
    nome: str
    email: str
    vinculo: str
    campus: str
    papel: str
    ativo: bool
    criado_em: Optional[str] = None
