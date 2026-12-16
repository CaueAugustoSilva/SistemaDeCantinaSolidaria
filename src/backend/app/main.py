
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
    historico_pedido_controller
)

app = FastAPI(
    title="API Cantina Solidária IFRJ",
    description="API REST para gestão de vitrine, encomendas e vendas da Cantina Solidária.",
    version="0.1.0"
)

# =====================================================
# CONFIGURAÇÃO DO CORS
# =====================================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Em produção, restringir para a origem do frontend.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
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
        "projeto": "Cantina Solidária IFRJ"
    }
