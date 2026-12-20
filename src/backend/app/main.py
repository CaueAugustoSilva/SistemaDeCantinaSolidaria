import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.controllers import (
    usuario_controller,
    vendedor_controller,
    produto_controller,
    vitrine_controller,
    pedido_controller,
    pagamento_controller,
    admin_controller,
    regras_controller,
    interacao_controller,
    favoritos_controller,
    perfil_comprador_controller,
    historico_pedido_controller,
)

app = FastAPI(
    title="API Cantina Solidária IFRJ",
    description="API REST para gestão de vitrine, encomendas e vendas da Cantina Solidária.",
    version="0.1.0",
)

# =====================================================
# CONFIGURAÇÃO DO CORS
# =====================================================

origens_env = os.getenv(
    "CORS_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173",
)
origens_permitidas = [
    origem.strip().rstrip("/")
    for origem in origens_env.split(",")
    if origem.strip()
]
origem_regex = os.getenv("CORS_ORIGIN_REGEX") or None

app.add_middleware(
    CORSMiddleware,
    allow_origins=origens_permitidas,
    allow_origin_regex=origem_regex,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Webhook-Signature"],
)

# =====================================================
# REGISTRO DOS CONTROLLERS
# =====================================================

app.include_router(usuario_controller.router)
app.include_router(vendedor_controller.router)
app.include_router(produto_controller.router)
app.include_router(vitrine_controller.router)
app.include_router(pedido_controller.router)
app.include_router(pagamento_controller.router)
app.include_router(admin_controller.router)
app.include_router(regras_controller.router)
app.include_router(interacao_controller.router)
app.include_router(favoritos_controller.router)
app.include_router(historico_pedido_controller.router)

# Novo controller - Perfil do comprador
app.include_router(perfil_comprador_controller.router)

# =====================================================
# VERIFICAÇÃO DA API
# =====================================================


@app.get("/")
def health_check():
    return {
        "status": "online",
        "projeto": "Cantina Solidária IFRJ",
    }