import React from 'react';
import { Badge } from './ui';
import { useHistoricoPedido } from '../hooks/useCantinaApi';

function formatarDataHoraBR(isoString) {
  if (!isoString) return '';
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(isoString));
}

export default function PedidoTimeline({ pedidoId }) {
  const { data, isLoading, error } = useHistoricoPedido(pedidoId);
  const eventos = data?.historico || [];

  if (isLoading) {
    return (
      <div className="py-3 text-sm text-gray-500 animate-pulse">
        Carregando linha do tempo do pedido...
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
        Não foi possível carregar o histórico de status.
      </div>
    );
  }

  if (eventos.length === 0) {
    return (
      <p className="py-2 text-sm text-gray-500">
        Nenhuma movimentação registrada até o momento.
      </p>
    );
  }

  return (
    <div className="mt-3 rounded-xl border border-gray-200 bg-gray-50/70 p-4">
      <h4 className="mb-3 text-xs font-semibold uppercase tracking-wider text-gray-600">
        Linha do Tempo do Pedido
      </h4>

      <ol className="relative ml-2 border-l-2 border-[#006633]/30 space-y-4">
        {eventos.map((item, idx) => {
          const isUltimo = idx === eventos.length - 1;
          return (
            <li key={item.id} className="ml-4">
              <span
                className={`absolute -left-[9px] mt-1.5 h-4 w-4 rounded-full border-2 border-white ${
                  isUltimo ? 'bg-[#006633] ring-4 ring-[#006633]/15' : 'bg-gray-400'
                }`}
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge status={item.status_novo}>
                    {item.status_novo}
                  </Badge>
                  <span className="text-xs text-gray-500">
                    por <strong className="font-medium text-gray-700">{item.alterado_por_nome}</strong>
                  </span>
                </div>

                <time className="text-xs font-medium text-gray-500">
                  {formatarDataHoraBR(item.criado_em)}
                </time>
              </div>

              {item.motivo && (
                <p className="mt-1 rounded-md bg-white px-2.5 py-1.5 text-xs text-gray-600 border border-gray-200">
                  Motivo: {item.motivo}
                </p>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}