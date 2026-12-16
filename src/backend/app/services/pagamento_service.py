import hashlib
import hmac
import os
import uuid
from datetime import datetime, timezone

from fastapi import HTTPException

from app.database import supabase


class PagamentoService:
    def __init__(self):
        self.webhook_secret = os.getenv("PAGAMENTO_WEBHOOK_SECRET", "")

    def validar_assinatura_webhook(
        self,
        raw_body: bytes,
        assinatura_recebida: str | None,
    ) -> None:
        if not self.webhook_secret:
            return

        if not assinatura_recebida:
            raise HTTPException(
                status_code=401,
                detail="Assinatura do webhook ausente.",
            )

        esperada = hmac.new(
            self.webhook_secret.encode("utf-8"),
            raw_body,
            hashlib.sha256,
        ).hexdigest()

        if not hmac.compare_digest(esperada, assinatura_recebida):
            raise HTTPException(
                status_code=401,
                detail="Assinatura do webhook inválida.",
            )

    def _obter_valor_pedido(self, pedido: dict) -> float:
        valor_direto = pedido.get("valor_total") or pedido.get("total")
        if valor_direto is not None:
            return float(valor_direto)

        itens_resp = (
            supabase.table("itens_pedido")
            .select("subtotal")
            .eq("pedido_id", pedido["id"])
            .execute()
        )
        return round(
            sum(float(i.get("subtotal") or 0) for i in (itens_resp.data or [])),
            2,
        )

    def iniciar_pagamento(
        self,
        pedido_id: str,
        comprador_id: str,
        meio_pagamento: str,
    ) -> dict:
        meio_normalizado = (
            "Pix" if meio_pagamento.strip().lower() == "pix" else "Dinheiro"
        )

        pedido_resp = (
            supabase.table("pedidos")
            .select("*")
            .eq("id", pedido_id)
            .limit(1)
            .execute()
        )
        if not pedido_resp.data:
            raise HTTPException(status_code=404, detail="Pedido não encontrado.")

        pedido = pedido_resp.data[0]
        if pedido["comprador_id"] != comprador_id:
            raise HTTPException(
                status_code=403,
                detail="Apenas o comprador do pedido pode iniciar o pagamento.",
            )

        if pedido.get("status") in ("Cancelado", "Recusado"):
            raise HTTPException(
                status_code=400,
                detail="Não é possível pagar um pedido cancelado ou recusado.",
            )

        existente_resp = (
            supabase.table("pagamentos")
            .select("*")
            .eq("pedido_id", pedido_id)
            .order("data_pagamento", desc=True)
            .limit(1)
            .execute()
        )
        if existente_resp.data:
            atual = existente_resp.data[0]
            if atual.get("status_pagamento") == "Confirmado":
                return atual

        valor_pedido = self._obter_valor_pedido(pedido)
        txid = f"CANTINA-{uuid.uuid4().hex[:20].upper()}"

        payload = {
            "pedido_id": pedido_id,
            "valor_pago": valor_pedido,
            "meio_pagamento": meio_normalizado,
            "status_pagamento": "Pendente",
            "referencia_externa": txid,
        }

        if existente_resp.data:
            resp = (
                supabase.table("pagamentos")
                .update(payload)
                .eq("id", existente_resp.data[0]["id"])
                .execute()
            )
        else:
            resp = supabase.table("pagamentos").insert(payload).execute()

        return resp.data[0]

    def processar_evento_webhook(
        self,
        evento: str,
        referencia_externa: str,
        valor_pago: float | None = None,
    ) -> dict:
        pagamento_resp = (
            supabase.table("pagamentos")
            .select("*")
            .eq("referencia_externa", referencia_externa)
            .limit(1)
            .execute()
        )

        if not pagamento_resp.data:
            raise HTTPException(
                status_code=404,
                detail="Transação não localizada para a referência informada.",
            )

        pagamento = pagamento_resp.data[0]

        if pagamento.get("status_pagamento") == "Confirmado":
            return {
                "status": "ja_processado",
                "pagamento_id": pagamento["id"],
            }

        pedido_resp = (
            supabase.table("pedidos")
            .select("*")
            .eq("id", pagamento["pedido_id"])
            .limit(1)
            .execute()
        )
        pedido = pedido_resp.data[0] if pedido_resp.data else {}

        if evento == "pagamento.confirmado":
            if valor_pago is not None and round(float(valor_pago), 2) < round(
                float(pagamento["valor_pago"]), 2
            ):
                raise HTTPException(
                    status_code=400,
                    detail="Valor pago inferior ao valor registrado no pedido.",
                )
            return self._liquidar_pagamento(
                pagamento=pagamento,
                pedido=pedido,
                origem="webhook_assincrono",
            )

        if evento in ("pagamento.expirado", "pagamento.falhou"):
            supabase.table("pagamentos").update(
                {"status_pagamento": "Recusado"}
            ).eq("id", pagamento["id"]).execute()
            return {"status": "recusado", "pagamento_id": pagamento["id"]}

        if evento == "pagamento.estornado":
            supabase.table("pagamentos").update(
                {"status_pagamento": "Estornado"}
            ).eq("id", pagamento["id"]).execute()
            return {"status": "estornado", "pagamento_id": pagamento["id"]}

        raise HTTPException(
            status_code=400,
            detail=f"Evento de webhook não suportado: {evento}",
        )

    def confirmar_pagamento_presencial_dinheiro(
        self,
        pedido_id: str,
        usuario_vendedor_id: str,
    ) -> dict:
        pedido_resp = (
            supabase.table("pedidos")
            .select("*")
            .eq("id", pedido_id)
            .limit(1)
            .execute()
        )
        if not pedido_resp.data:
            raise HTTPException(status_code=404, detail="Pedido não encontrado.")

        pedido = pedido_resp.data[0]

        perfil_resp = (
            supabase.table("perfis_vendedor")
            .select("usuario_id")
            .eq("id", pedido["vendedor_id"])
            .limit(1)
            .execute()
        )
        dono_id = (
            perfil_resp.data[0]["usuario_id"] if perfil_resp.data else None
        )

        if dono_id != usuario_vendedor_id:
            raise HTTPException(
                status_code=403,
                detail="Apenas o vendedor responsável pode confirmar o recebimento presencial.",
            )

        pagamento_resp = (
            supabase.table("pagamentos")
            .select("*")
            .eq("pedido_id", pedido_id)
            .order("data_pagamento", desc=True)
            .limit(1)
            .execute()
        )
        if not pagamento_resp.data:
            raise HTTPException(
                status_code=404,
                detail="Nenhum pagamento iniciado para este pedido.",
            )

        pagamento = pagamento_resp.data[0]

        if pagamento.get("meio_pagamento", "").lower() != "dinheiro":
            raise HTTPException(
                status_code=400,
                detail="Pagamentos via Pix são confirmados automaticamente pelo sistema via webhook.",
            )

        if pagamento.get("status_pagamento") == "Confirmado":
            return {
                "status": "ja_processado",
                "pagamento_id": pagamento["id"],
            }

        return self._liquidar_pagamento(
            pagamento=pagamento,
            pedido=pedido,
            origem="fallback_dinheiro_presencial",
        )

    def _liquidar_pagamento(
        self,
        pagamento: dict,
        pedido: dict,
        origem: str,
    ) -> dict:
        agora_iso = datetime.now(timezone.utc).isoformat()
        valor_recebido = float(pagamento.get("valor_pago") or 0)

        supabase.table("pagamentos").update(
            {
                "status_pagamento": "Confirmado",
                "data_pagamento": agora_iso,
            }
        ).eq("id", pagamento["id"]).execute()

        venda_resp = (
            supabase.table("vendas")
            .select("id")
            .eq("pedido_id", pagamento["pedido_id"])
            .limit(1)
            .execute()
        )

        if venda_resp.data:
            supabase.table("vendas").update(
                {
                    "data_consolidacao": agora_iso,
                    "valor_final_recebido": valor_recebido,
                    "saldo_restante": 0,
                    "status_venda": "Concluída",
                }
            ).eq("pedido_id", pagamento["pedido_id"]).execute()
        else:
            supabase.table("vendas").insert(
                {
                    "pedido_id": pagamento["pedido_id"],
                    "data_consolidacao": agora_iso,
                    "valor_final_recebido": valor_recebido,
                    "saldo_restante": 0,
                    "status_venda": "Concluída",
                }
            ).execute()

        if pedido.get("status") in ("Pendente", "Solicitado"):
            supabase.table("pedidos").update({"status": "Aceito"}).eq(
                "id", pagamento["pedido_id"]
            ).execute()

        return {
            "status": "Confirmado",
            "origem": origem,
            "pagamento_id": pagamento["id"],
            "pedido_id": pagamento["pedido_id"],
        }