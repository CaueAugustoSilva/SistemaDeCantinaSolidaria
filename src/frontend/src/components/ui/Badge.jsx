import React from 'react';

const VARIANTES = {
  success: 'bg-[#E8F5EC] text-[#1B6B38] border-[#1B6B38]/25',
  warning: 'bg-amber-100 text-amber-800 border-amber-200',
  danger: 'bg-[#FDECEC] text-[#C8102E] border-[#F5C2C9]',
  info: 'bg-sky-100 text-sky-800 border-sky-200',
  neutral: 'bg-[#F4F6F5] text-[#4A5550] border-[#D5DDD8]',
};

const MAPA_STATUS_PEDIDO = {
  Pendente: 'warning',
  Solicitado: 'warning',
  Aceito: 'info',
  'Em Preparo': 'info',
  'Pronto para Retirada': 'success',
  Entregue: 'success',
  Cancelado: 'danger',
  Recusado: 'danger',
};

export function Badge({
  children,
  variant,
  status,
  className = '',
}) {
  const resolvedVariant =
    variant || (status && MAPA_STATUS_PEDIDO[status]) || 'neutral';

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
        VARIANTES[resolvedVariant] || VARIANTES.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}