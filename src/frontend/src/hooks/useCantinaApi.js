import { apiRequest } from '../services/api';
import { useCachedMutation, useCachedQuery } from './useServerCache';

// --- PRODUTOS E VITRINE ---

export function useVitrineProdutos(filtros = {}) {
  const params = new URLSearchParams();
  if (filtros.busca) params.set('busca', filtros.busca);
  if (filtros.categoria) params.set('categoria', filtros.categoria);
  if (filtros.data) params.set('data', filtros.data);
  const queryString = params.toString();

  return useCachedQuery(
    `produtos:vitrine:${queryString}`,
    () => apiRequest(`/vitrine${queryString ? `?${queryString}` : ''}`),
    { staleTime: 60_000 }
  );
}

export function useMeusProdutos() {
  return useCachedQuery(
    'produtos:vendedor:meus',
    () => apiRequest('/produtos/meus'),
    { staleTime: 30_000 }
  );
}

export function useSalvarProduto() {
  return useCachedMutation(
    ({ id, dados }) =>
      id
        ? apiRequest(`/produtos/${id}`, {
            method: 'PUT',
            body: JSON.stringify(dados),
          })
        : apiRequest('/produtos', {
            method: 'POST',
            body: JSON.stringify(dados),
          }),
    {
      invalidateKeys: ['produtos:'],
    }
  );
}

export function useExcluirProduto() {
  return useCachedMutation(
    (produtoId) =>
      apiRequest(`/produtos/${produtoId}`, {
        method: 'DELETE',
      }),
    {
      invalidateKeys: ['produtos:'],
    }
  );
}

// --- PEDIDOS E HISTÓRICO ---

export function useMeusPedidos() {
  return useCachedQuery(
    'pedidos:comprador:meus',
    () => apiRequest('/pedidos/meus'),
    { staleTime: 15_000, refetchInterval: 20_000 }
  );
}

export function usePedidosVendedor() {
  return useCachedQuery(
    'pedidos:vendedor:recebidos',
    () => apiRequest('/pedidos/recebidos'),
    { staleTime: 10_000, refetchInterval: 15_000 }
  );
}

export function useCriarPedido() {
  return useCachedMutation(
    (payload) =>
      apiRequest('/pedidos', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    {
      invalidateKeys: ['pedidos:', 'produtos:vitrine'],
    }
  );
}

export function useAtualizarStatusPedido() {
  return useCachedMutation(
    ({ pedidoId, status, justificativa }) =>
      apiRequest(`/pedidos/${pedidoId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, justificativa }),
      }),
    {
      invalidateKeys: ['pedidos:', 'historico:'],
    }
  );
}

export function useHistoricoPedido(pedidoId) {
  return useCachedQuery(
    pedidoId ? `historico:pedido:${pedidoId}` : null,
    () => apiRequest(`/pedidos/${pedidoId}/historico`),
    { enabled: Boolean(pedidoId), staleTime: 10_000 }
  );
}

// --- PAGAMENTOS ---

export function usePagamentoPedido(pedidoId) {
  return useCachedQuery(
    pedidoId ? `pagamentos:pedido:${pedidoId}` : null,
    () => apiRequest(`/pagamentos/pedido/${pedidoId}`),
    { enabled: Boolean(pedidoId), staleTime: 5_000, refetchInterval: 10_000 }
  );
}

export function useIniciarPagamento(pedidoId) {
  return useCachedMutation(
    (payload) =>
      apiRequest('/pagamentos/iniciar', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    {
      invalidateKeys: [`pagamentos:pedido:${pedidoId}`, 'pedidos:'],
    }
  );
}

export function useConfirmarDinheiro(pedidoId) {
  return useCachedMutation(
    () =>
      apiRequest(`/pagamentos/${pedidoId}/confirmar-dinheiro`, {
        method: 'PATCH',
      }),
    {
      invalidateKeys: [`pagamentos:pedido:${pedidoId}`, 'pedidos:', 'historico:'],
    }
  );
}