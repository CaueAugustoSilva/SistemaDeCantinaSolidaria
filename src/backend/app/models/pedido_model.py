from datetime import date
from typing import List, Optional
from uuid import UUID
from pydantic import BaseModel, Field


class ItemPedidoCreate(BaseModel):
    produto_id: UUID
    quantidade: int = Field(ge=1, le=10000, strict=True)


class PedidoCreate(BaseModel):
    data_retirada: date
    faixa_horario: Optional[str] = Field(default=None, max_length=80)
    observacoes: Optional[str] = Field(default=None, max_length=2000)
    itens: List[ItemPedidoCreate] = Field(min_length=1, max_length=100)
