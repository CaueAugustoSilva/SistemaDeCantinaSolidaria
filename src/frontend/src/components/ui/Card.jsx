import React from 'react';

export function Card({ children, className = '', ...props }) {
  return (
    <div
      className={`rounded-2xl border border-[#D5DDD8] bg-white shadow-sm ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return (
    <div className={`border-b border-[#D5DDD8] px-5 py-4 ${className}`}>
      {children}
    </div>
  );
}

export function CardTitle({ children, className = '' }) {
  return (
    <h2 className={`font-extrabold text-[#0F3D20] ${className}`}>
      {children}
    </h2>
  );
}

export function CardContent({ children, className = '' }) {
  return <div className={`p-5 sm:p-6 ${className}`}>{children}</div>;
}

export function CardFooter({ children, className = '' }) {
  return (
    <div
      className={`border-t border-[#D5DDD8] bg-[#F4F6F5]/60 px-5 py-4 rounded-b-2xl ${className}`}
    >
      {children}
    </div>
  );
}