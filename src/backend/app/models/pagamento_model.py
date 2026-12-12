from decimal import Decimal
from typing import Literal, Optional

from pydantic import BaseModel, Field


class PagamentoCreate(BaseModel):
    valor_pago: Decimal = Field(ge=0, max_digits=10, decimal_places=2)
    meio_pagamento: str = Field(min_length=1, max_length=50)
    status_pagamento: Literal["Pendente", "Parcial", "Total"]
    url_comprovante: Optional[str] = Field(default=None, max_length=500)
