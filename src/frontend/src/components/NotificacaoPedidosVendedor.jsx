import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { BellRing, ShoppingBag, X } from 'lucide-react';
import { apiRequest } from '../services/api';

const INTERVALO_MS = 10000;
const LIMITE_HISTORICO = 500;

function chavePedidosVistos(usuarioId) {
  return `cantina_pedidos_notificados_v1_${usuarioId}`;
}

function recuperarIds(usuarioId) {
  try {
    const json = localStorage.getItem(chavePedidosVistos(usuarioId));
    const lista = json ? JSON.parse(json) : null;
    return Array.isArray(lista) ? lista.filter((x) => typeof x === 'string') : null;
  } catch {
    return null;
  }
}

function guardarIds(usuarioId, ids) {
  try {
    localStorage.setItem(
      chavePedidosVistos(usuarioId),
      JSON.stringify([...ids].slice(-LIMITE_HISTORICO))
    );
  } catch {
    // Falha de armazenamento não deve impedir os pedidos.
  }
}

function tocarPlin(contextoRef) {
  try {
    const TipoAudio = window.AudioContext || window.webkitAudioContext;
    if (!TipoAudio) return;
    const ctx = contextoRef.current || new TipoAudio();
    contextoRef.current = ctx;
    if (ctx.state === 'suspended') void ctx.resume();
    if (ctx.state !== 'running') return;

    const agora = ctx.currentTime;
    [880, 1174.66].forEach((frequencia, indice) => {
      const oscilador = ctx.createOscillator();
      const ganho = ctx.createGain();
      oscilador.type = 'sine';
      oscilador.frequency.value = frequencia;
      const inicio = agora + indice * 0.11;
      ganho.gain.setValueAtTime(0.0001, inicio);
      ganho.gain.exponentialRampToValueAtTime(0.13, inicio + 0.015);
      ganho.gain.exponentialRampToValueAtTime(0.0001, inicio + 0.32);
      oscilador.connect(ganho);
      ganho.connect(ctx.destination);
      oscilador.start(inicio);
      oscilador.stop(inicio + 0.34);
    });
  } catch {
    // O navegador pode bloquear áudio automático antes de uma interação.
  }
}

export default function NotificacaoPedidosVendedor({ usuarioId, onPendentesChange }) {
  const navigate = useNavigate();
  const [novos, setNovos] = useState([]);
  const vistosRef = useRef(null);
  const contextoRef = useRef(null);

  useEffect(() => {
    let ativo = true;
    let consultando = false;
    vistosRef.current = recuperarIds(usuarioId);

    // Libera som em navegadores que exigem interação do usuário.
    function habilitarAudio() {
      const TipoAudio = window.AudioContext || window.webkitAudioContext;
      if (!TipoAudio) return;
      try {
        if (!contextoRef.current) contextoRef.current = new TipoAudio();
        if (contextoRef.current.state === 'suspended') void contextoRef.current.resume();
      } catch {
        // Notificação visual segue funcionando.
      }
    }
    window.addEventListener('pointerdown', habilitarAudio, { once: true });

    async function consultar() {
      if (consultando || !ativo) return;
      consultando = true;
      try {
        const resposta = await apiRequest('/pedidos/recebidos');
        if (!ativo) return;
        const pedidos = Array.isArray(resposta?.pedidos) ? resposta.pedidos : [];
        const pendentesAtuais = pedidos.filter((p) => p.status === 'Pendente');
        onPendentesChange(pendentesAtuais.length);

        // Na primeira consulta, considera os pedidos existentes como já conhecidos.
        if (vistosRef.current === null) {
          const idsIniciais = new Set(pedidos.map((p) => p.id).filter(Boolean));
          vistosRef.current = idsIniciais;
          guardarIds(usuarioId, idsIniciais);
          return;
        }

        const vistos = vistosRef.current;
        const novidades = pendentesAtuais.filter((p) => p.id && !vistos.has(p.id));
        for (const pedido of pedidos) {
          if (pedido.id) vistos.add(pedido.id);
        }
        guardarIds(usuarioId, vistos);

        if (novidades.length) {
          setNovos(novidades);
          tocarPlin(contextoRef);
        }
      } catch (erro) {
        // Evita notificações falsas se o backend estiver temporariamente indisponível.
        console.warn('Não foi possível verificar novos pedidos:', erro);
      } finally {
        consultando = false;
      }
    }

    const inicio = setTimeout(() => void consultar(), 0);
    const intervalo = setInterval(() => void consultar(), INTERVALO_MS);
    function aoVoltar() {
      if (!document.hidden) void consultar();
    }
    document.addEventListener('visibilitychange', aoVoltar);

    return () => {
      ativo = false;
      clearTimeout(inicio);
      clearInterval(intervalo);
      document.removeEventListener('visibilitychange', aoVoltar);
      window.removeEventListener('pointerdown', habilitarAudio);
      if (contextoRef.current) {
        void contextoRef.current.close().catch(() => {});
        contextoRef.current = null;
      }
    };
  }, [usuarioId, onPendentesChange]);

  useEffect(() => {
    if (!novos.length) return undefined;
    const timer = setTimeout(() => setNovos([]), 9000);
    return () => clearTimeout(timer);
  }, [novos]);

  function abrirPedidos(evento) {
    evento?.preventDefault();
    evento?.stopPropagation();
    setNovos([]);
    navigate('/vendedor/pedidos');
  }

  return (
    <>
      {novos.length > 0 && createPortal(
        <div className="fixed z-[100] top-20 right-4 left-4 sm:left-auto sm:w-80 rounded-2xl bg-white border border-[#B5D8C1] shadow-2xl p-4 text-[#0F3D20]" role="alert" aria-live="assertive">
          <div className="flex items-start gap-3">
            <span className="rounded-xl bg-[#E8F5EC] p-2 text-[#1B6B38] shrink-0"><BellRing size={22} /></span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-extrabold">{novos.length === 1 ? 'Novo pedido recebido!' : `${novos.length} novos pedidos!`}</p>
              <p className="text-xs text-[#4A5550] mt-1">{novos.length === 1 ? `Pedido #${String(novos[0].id).slice(0, 8)} aguardando atendimento.` : 'Há novos pedidos aguardando seu atendimento.'}</p>
              <button type="button" onClick={abrirPedidos} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#1B6B38] text-white px-3 py-2 text-xs font-bold hover:bg-[#0F3D20]">
                <ShoppingBag size={15} /> Ver pedidos
              </button>
            </div>
            <button type="button" onClick={() => setNovos([])} aria-label="Fechar aviso" className="text-[#4A5550] p-1"><X size={17} /></button>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}