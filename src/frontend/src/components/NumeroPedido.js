
/**
 * Sistema de Cantina Solidária - IFRJ
 *
 * Formata o número público sequencial do pedido.
 *
 * O UUID original permanece armazenado no banco
 * e continua sendo utilizado nas operações internas.
 *
 * Exemplo:
 * numero_pedido = 7
 * Exibição = Pedido #000007
 */

export function numeroPedido(pedido) {
  const numero = Number(pedido?.numero_pedido);

  if (Number.isSafeInteger(numero) && numero > 0) {
    return String(numero).padStart(6, '0');
  }

  return '—';
}
