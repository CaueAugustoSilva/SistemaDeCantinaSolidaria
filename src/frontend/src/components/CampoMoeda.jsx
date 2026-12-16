import { useRef } from 'react';

// Campo monetário em centavos: 5 -> 0,05 -> 0,50 -> 5,00.
// O valor controlado é uma string formatada em pt-BR (ex.: "5,00").
const MAX_CENTAVOS = 9999999999; // até R$ 99.999.999,99

function somenteDigitos(texto) {
  return String(texto ?? '').replace(/\D/g, '');
}

function formatarCentavos(centavos) {
  return (Math.min(Math.max(centavos, 0), MAX_CENTAVOS) / 100)
    .toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
}

function extrairCentavos(valor) {
  const digitos = somenteDigitos(valor);
  return Math.min(Number(digitos || '0'), MAX_CENTAVOS);
}

export default function CampoMoeda({
  value = '0,00',
  onChange,
  disabled = false,
  className = 'ifrj-input',
  ...props
}) {
  const inputRef = useRef(null);
  const centavos = extrairCentavos(value);

  function moverCursorParaFim() {
    const campo = inputRef.current;
    if (!campo) return;
    const fim = campo.value.length;
    try { campo.setSelectionRange(fim, fim); } catch { /* sem seleção disponível */ }
  }

  function atualizar(novosCentavos) {
    onChange(formatarCentavos(novosCentavos));
  }

  function aoTeclar(evento) {
    if (disabled || evento.ctrlKey || evento.metaKey || evento.altKey) return;

    if (/^[0-9]$/.test(evento.key)) {
      evento.preventDefault();
      atualizar(Math.min(centavos * 10 + Number(evento.key), MAX_CENTAVOS));
    } else if (evento.key === 'Backspace') {
      evento.preventDefault();
      atualizar(Math.floor(centavos / 10));
    } else if (evento.key === 'Delete') {
      evento.preventDefault();
      atualizar(0);
    } else if (evento.key === '.' || evento.key === ',') {
      evento.preventDefault();
    }
  }

  function aoAlterar(evento) {
    // Entrada por teclado virtual, acessibilidade e preenchimento automático.
    atualizar(extrairCentavos(evento.target.value));
  }

  function aoColar(evento) {
    evento.preventDefault();
    atualizar(extrairCentavos(evento.clipboardData.getData('text')));
  }

  return (
    <input
      {...props}
      ref={inputRef}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      value={formatarCentavos(centavos)}
      onChange={aoAlterar}
      onKeyDown={aoTeclar}
      onPaste={aoColar}
      onFocus={moverCursorParaFim}
      onClick={moverCursorParaFim}
      disabled={disabled}
      className={className}
      aria-label={props['aria-label'] || 'Valor em reais, digitado em centavos'}
    />
  );
}
