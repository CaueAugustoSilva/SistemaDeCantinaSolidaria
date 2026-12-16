import { useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';

function isoParaBR(iso) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return '';
  const [ano, mes, dia] = iso.split('-');
  return `${dia}/${mes}/${ano}`;
}

function brParaISO(texto) {
  if (!/^\d{2}\/\d{2}\/\d{4}$/.test(texto)) return null;
  const [dia, mes, ano] = texto.split('/').map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, dia));
  if (data.getUTCFullYear() !== ano || data.getUTCMonth() !== mes - 1 || data.getUTCDate() !== dia) return null;
  return `${ano}-${String(mes).padStart(2,'0')}-${String(dia).padStart(2,'0')}`;
}

// Na tela dd/mm/aaaa; na API ISO yyyy-mm-dd.
export default function DataBR({ id, value, onChange, min, required = false, className = 'ifrj-input' }) {
  const [texto, setTexto] = useState(() => isoParaBR(value));
  useEffect(() => {
    const t = setTimeout(() => setTexto(isoParaBR(value)), 0);
    return () => clearTimeout(t);
  }, [value]);
  const valida = (valor) => {
    const iso = brParaISO(valor);
    if (iso && (!min || iso >= min)) onChange(iso);
  };
  return <div className="relative flex items-center gap-2">
    <input id={id} type="text" inputMode="numeric" placeholder="dd/mm/aaaa" maxLength={10}
      className={className} value={texto} required={required} pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}"
      aria-label="Data no formato dia/mês/ano"
      onBlur={() => { if (!brParaISO(texto) || (min && brParaISO(texto) < min)) setTexto(isoParaBR(value)); }}
      onChange={(e) => {
        const numeros = e.target.value.replace(/\D/g, '').slice(0, 8);
        const mascara = numeros.length <= 2 ? numeros : numeros.length <= 4 ? `${numeros.slice(0,2)}/${numeros.slice(2)}` : `${numeros.slice(0,2)}/${numeros.slice(2,4)}/${numeros.slice(4)}`;
        setTexto(mascara);
        valida(mascara);
      }} />
    <label className="relative flex items-center justify-center p-2 rounded-xl border border-[#D5DDD8] cursor-pointer" title="Abrir calendário">
      <CalendarDays size={19} className="text-[#1B6B38]"/>
      <input type="date" min={min} value={value || ''} aria-label="Selecionar data pelo calendário"
        className="absolute inset-0 opacity-0 w-full cursor-pointer" onChange={(e) => onChange(e.target.value)} />
    </label>
  </div>;
}