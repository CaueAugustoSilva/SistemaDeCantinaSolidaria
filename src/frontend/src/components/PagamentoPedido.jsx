import React, { useState } from 'react';
import { Badge, Button, Card, CardContent } from './ui';
import {
  useConfirmarDinheiro,
  useIniciarPagamento,
  usePagamentoPedido,
} from '../hooks/useCantinaApi';

export default function PagamentoPedido({ pedido, isVendedor = false }) {
  const [copiado, setCopiado] = useState(false);
  const { data, isLoading } = usePagamentoPedido(pedido.id);
  const iniciarPagamento = useIniciarPagamento(pedido.id);
  const confirmarDinheiro = useConfirmarDinheiro(pedido.id);

  const pagamento = data?.pagamento;
  const statusPgto = pagamento?.status_pagamento;
  const meioPgto = pagamento?.meio_pagamento;

  const handleCopiarCodigo = async (codigo) => {
    if (!codigo) return;
    await navigator.clipboard.writeText(codigo);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  };

  if (isLoading) {
    return (
      <div className="py-2 text-sm text-gray-500">
        Verificando status financeiro...
      </div>
    );
  }

  return (
    <Card className="mt-3 border-gray-200 bg-white">
      <CardContent className="p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-gray-800">
            Pagamento do Pedido
          </span>
          {pagamento ? (
            <Badge
              variant={
                statusPgto === 'Confirmado'
                  ? 'success'
                  : statusPgto === 'Recusado' || statusPgto === 'Estornado'
                  ? 'danger'
                  : 'warning'
              }
            >
              {statusPgto === 'Confirmado'
                ? `Pago (${meioPgto})`
                : meioPgto === 'Dinheiro'
                ? 'Aguardando pagamento presencial (Dinheiro)'
                : 'Aguardando confirmação automática (Pix)'}
            </Badge>
          ) : (
            <Badge variant="neutral">Não iniciado</Badge>
          )}
        </div>

        {/* Visão do Comprador */}
        {!isVendedor && (!pagamento || statusPgto === 'Recusado') && (
          <div className="flex flex-wrap gap-2 pt-1">
            <Button
              size="sm"
              variant="primary"
              loading={iniciarPagamento.isPending}
              onClick={() =>
                iniciarPagamento.mutate({
                  pedido_id: pedido.id,
                  meio_pagamento: 'Pix',
                })
              }
            >
              Pagar com Pix (Automático)
            </Button>
            <Button
              size="sm"
              variant="outline"
              loading={iniciarPagamento.isPending}
              onClick={() =>
                iniciarPagamento.mutate({
                  pedido_id: pedido.id,
                  meio_pagamento: 'Dinheiro',
                })
              }
            >
              Pagar em Dinheiro na Retirada
            </Button>
          </div>
        )}

        {/* Código Pix aguardando webhook */}
        {pagamento && meioPgto === 'Pix' && statusPgto === 'Pendente' && (
          <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 space-y-2">
            <p className="text-xs text-emerald-900">
              Identificador da transação Pix (confirmação automática via webhook):
            </p>
            <div className="flex items-center gap-2">
              <code className="flex-1 truncate rounded border border-emerald-200 bg-white px-2.5 py-1.5 font-mono text-xs text-gray-800">
                {pagamento.referencia_externa}
              </code>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => handleCopiarCodigo(pagamento.referencia_externa)}
              >
                {copiado ? 'Copiado!' : 'Copiar'}
              </Button>
            </div>
          </div>
        )}

        {/* Visão do Vendedor: fallback exclusivo para dinheiro */}
        {isVendedor &&
          pagamento &&
          meioPgto === 'Dinheiro' &&
          statusPgto !== 'Confirmado' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3">
              <span className="text-xs text-amber-900">
                Pagamento presencial em dinheiro selecionado pelo comprador.
              </span>
              <Button
                size="sm"
                variant="primary"
                loading={confirmarDinheiro.isPending}
                onClick={() => confirmarDinheiro.mutate()}
              >
                Confirmar Recebimento em Dinheiro
              </Button>
            </div>
          )}

        {isVendedor &&
          pagamento &&
          meioPgto === 'Pix' &&
          statusPgto !== 'Confirmado' && (
            <p className="text-xs text-gray-500">
              Pagamentos via Pix são baixados automaticamente após confirmação bancária.
            </p>
          )}
      </CardContent>
    </Card>
  );
}