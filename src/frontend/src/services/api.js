
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'http://127.0.0.1:8000';

const TOKEN_KEY = 'cantina_token';
const REFRESH_KEY = 'cantina_refresh_token';

let renovacaoEmAndamento = null;

export function salvarSessao(dados) {
  sessionStorage.setItem(
    TOKEN_KEY,
    dados.access_token
  );

  sessionStorage.setItem(
    REFRESH_KEY,
    dados.refresh_token
  );

  // Remove credenciais do formato antigo.
  localStorage.removeItem(TOKEN_KEY);
}

export function limparSessao() {
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(TOKEN_KEY);
}

export function obterToken() {
  return sessionStorage.getItem(TOKEN_KEY);
}

function encerrarSessaoExpirada() {
  limparSessao();

  window.dispatchEvent(
    new Event('cantina:sessao-expirada')
  );
}

async function lerResposta(response) {
  const dados = await response.json().catch(() => null);

  if (!response.ok) {
    const detalhe = dados?.detail;

    throw new Error(
      typeof detalhe === 'string'
        ? detalhe
        : `Erro HTTP ${response.status}`
    );
  }

  return dados;
}

async function renovarToken() {
  const refreshToken =
    sessionStorage.getItem(REFRESH_KEY);

  if (!refreshToken) {
    throw new Error('Sessão expirada.');
  }

  if (!renovacaoEmAndamento) {
    renovacaoEmAndamento = (async () => {
      const response = await fetch(
        `${API_BASE_URL}/usuarios/renovar`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            refresh_token: refreshToken
          })
        }
      );

      const dados = await lerResposta(response);
      salvarSessao(dados);

      return dados.access_token;
    })().finally(() => {
      renovacaoEmAndamento = null;
    });
  }

  return renovacaoEmAndamento;
}

export async function apiRequest(
  endpoint,
  options = {}
) {
  const tokenInicial = obterToken();

  async function executar(token) {
    return fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token
          ? { Authorization: `Bearer ${token}` }
          : {}),
        ...(options.headers || {})
      }
    });
  }

  let response = await executar(tokenInicial);

  const endpointAutenticacao = [
    '/usuarios/login',
    '/usuarios/cadastro',
    '/usuarios/renovar'
  ].includes(endpoint);

  if (
    response.status === 401 &&
    !endpointAutenticacao &&
    tokenInicial
  ) {
    try {
      // Se outra requisição já renovou,
      // aproveita o novo token.
      let tokenAtual = obterToken();

      if (tokenAtual === tokenInicial) {
        tokenAtual = await renovarToken();
      }

      response = await executar(tokenAtual);

    } catch {
      encerrarSessaoExpirada();

      throw new Error(
        'Sua sessão expirou. Faça login novamente.'
      );
    }

    if (response.status === 401) {
      encerrarSessaoExpirada();

      throw new Error(
        'Sua sessão expirou. Faça login novamente.'
      );
    }
  }

  return lerResposta(response);
}

export async function uploadProdutoFoto(arquivo) {
  const tokenInicial = obterToken();

  async function executar(token) {
    const formData = new FormData();
    formData.append('arquivo', arquivo);

    return fetch(
      `${API_BASE_URL}/produtos/upload-foto`,
      {
        method: 'POST',
        headers: token
          ? { Authorization: `Bearer ${token}` }
          : {},
        body: formData
      }
    );
  }

  let response = await executar(tokenInicial);

  if (response.status === 401 && tokenInicial) {
    try {
      const token = obterToken() !== tokenInicial
        ? obterToken()
        : await renovarToken();

      response = await executar(token);
    } catch {
      encerrarSessaoExpirada();

      throw new Error(
        'Sua sessão expirou. Faça login novamente.'
      );
    }

    if (response.status === 401) {
      encerrarSessaoExpirada();

      throw new Error(
        'Sua sessão expirou. Faça login novamente.'
      );
    }
  }

  const dados = await lerResposta(response);
  return dados.url_foto;
}
