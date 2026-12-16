import React, { forwardRef } from 'react';

export const Input = forwardRef(function Input(
  {
    label,
    id,
    error,
    helperText,
    multiline = false,
    select = false,
    rows = 3,
    children,
    className = '',
    ...props
  },
  ref
) {
  const inputId = id || props.name;
  const baseClasses = `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#1A1D1B] placeholder-[#7A8680] transition focus:outline-none focus:ring-2 ${
    error
      ? 'border-[#C8102E] focus:border-[#C8102E] focus:ring-[#C8102E]/20'
      : 'border-[#D5DDD8] focus:border-[#1B6B38] focus:ring-[#1B6B38]/20'
  } disabled:bg-[#F4F6F5] disabled:text-[#4A5550] ${className}`;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-bold text-[#0F3D20]"
        >
          {label}
        </label>
      )}

      {select ? (
        <select ref={ref} id={inputId} className={baseClasses} {...props}>
          {children}
        </select>
      ) : multiline ? (
        <textarea
          ref={ref}
          id={inputId}
          rows={rows}
          className={baseClasses}
          {...props}
        />
      ) : (
        <input ref={ref} id={inputId} className={baseClasses} {...props} />
      )}

      {error ? (
        <p className="text-[11px] font-medium text-[#C8102E]">{error}</p>
      ) : helperText ? (
        <p className="text-[11px] text-[#4A5550]">{helperText}</p>
      ) : null}
    </div>
  );
});