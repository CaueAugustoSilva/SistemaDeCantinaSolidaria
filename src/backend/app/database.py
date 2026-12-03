
import os

from dotenv import load_dotenv
from supabase import Client, create_client

load_dotenv()

SUPABASE_URL = os.getenv("SUPABASE_URL")

# A chave administrativa só pode existir no backend.
SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")

# Chave usada em clientes temporários de autenticação.
AUTH_KEY = os.getenv("SUPABASE_ANON_KEY") or SERVICE_ROLE_KEY

if not SUPABASE_URL:
    raise RuntimeError("SUPABASE_URL não configurada.")

if not SERVICE_ROLE_KEY:
    raise RuntimeError(
        "Configure SUPABASE_SERVICE_ROLE_KEY no .env do backend."
    )

if not AUTH_KEY:
    raise RuntimeError("Chave de autenticação não configurada.")


# Cliente exclusivo para operações autorizadas da API.
# Nunca executar sign_in, sign_up, refresh_session,
# set_session ou sign_out neste objeto.
supabase: Client = create_client(
    SUPABASE_URL,
    SERVICE_ROLE_KEY
)


def criar_cliente_auth() -> Client:
    """
    Cria uma instância independente para cada operação
    de autenticação.

    A sessão de um usuário nunca é armazenada no
    cliente administrativo compartilhado.
    """
    return create_client(
        SUPABASE_URL,
        AUTH_KEY
    )
