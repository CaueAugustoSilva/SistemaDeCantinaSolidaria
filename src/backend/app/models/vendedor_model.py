
from typing import Dict, Optional

from pydantic import BaseModel, Field


class PerfilVendedorUpdate(BaseModel):
    apresentacao: Optional[str] = Field(
        None,
        max_length=1000,
        description="Descrição da produção do vendedor"
    )

    turnos_habituais: Optional[str] = Field(
        None,
        max_length=120,
        description="Turnos habituais no campus"
    )

    chave_pix: Optional[str] = Field(
        None,
        max_length=140,
        description="Chave Pix opcional"
    )


class PerfilVendedorResponse(BaseModel):
    id: str
    usuario_id: str
    apresentacao: Optional[str] = None
    turnos_habituais: Optional[str] = None
    chave_pix: Optional[str] = None

    # Novo campo: foto salva no Supabase Storage.
    url_foto: Optional[str] = None


class ResumoVendedorResponse(BaseModel):
    pedidos_por_status: Dict[str, int]
    total_pedidos: int
    vendas_concluidas: int
    receita_recebida: float
