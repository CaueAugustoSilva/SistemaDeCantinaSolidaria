import React from 'react';

const VARIANTES = {
  primary:
    'bg-[#1B6B38] text-white hover:bg-[#0F3D20] focus-visible:ring-[#1B6B38] shadow-sm',
  secondary:
    'bg-[#E8F5EC] text-[#1B6B38] hover:bg-[#D5ECDC] focus-visible:ring-[#1B6B38]',
  danger:
    'bg-[#C8102E] text-white hover:bg-[#A10D24] focus-visible:ring-[#C8102E] shadow-sm',
  outline:
    'border border-[#D5DDD8] bg-white text-[#4A5550] hover:bg-[#F4F6F5] focus-visible:ring-[#1B6B38]',
  ghost:
    'bg-transparent text-[#4A5550] hover:text-[#1A1D1B] hover:bg-[#F4F6F5] focus-visible:ring-[#1B6B38]',
};

const TAMANHOS = {
  sm: 'px-3 py-2 text-xs rounded-xl',
  md: 'px-4 py-2.5 text-sm rounded-xl',
  lg: 'px-6 py-3 text-base rounded-xl',
};

export function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-bold transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
        VARIANTES[variant] || VARIANTES.primary
      } ${TAMANHOS[size] || TAMANHOS.md} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    >
      {loading && (
        <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
      )}
      {children}
    </button>
  );
}