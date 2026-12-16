import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  RefreshCw,
  AlertCircle,
  Wallet,
  BadgeCheck,
  ClipboardList,
  ChartPie,
  ChartBar,
  CalendarDays,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

import { apiRequest } from '../services/api';

const moeda = (valor) =>
  Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

const SITUACOES = [
  { nome: 'Pendente', cor: '#EAB308' },
  { nome: 'Aceito', cor: '#3B82F6' },
  { nome: 'Em Preparo', cor: '#F97316' },
  { nome: 'Pronto para Retirada', cor: '#10B981' },
  { nome: 'Entregue', cor: '#15803D' },
  { nome: 'Recusado', cor: '#DC2626' },
  { nome: 'Cancelado', cor: '#94A3B8' }
];

function GraficosPedidos({ contagens }) {
  const dados = SITUACOES.map((situacao) => ({
    ...situacao,
    quantidade: Math.max(0, Number(contagens?.[situacao.nome]) || 0)
  }));

  const total = dados.reduce((soma, item) => soma + item.quantidade, 0);
  const maior = Math.max(1, ...dados.map((item) => item.quantidade));
  const raio = 73;
  const circunferencia = 2 * Math.PI * raio;
  const fatias = dados
    .filter((item) => item.quantidade > 0)
    .reduce((anteriores, item) => {
      const ultimo = anteriores[anteriores.length - 1];
      const inicio = ultimo ? ultimo.inicio + ultimo.tamanho : 0;
      const tamanho = (item.quantidade / total) * circunferencia;
      return [...anteriores, { ...item, inicio, tamanho }];
    }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* GRÁFICO 1: DISTRIBUIÇÃO DOS PEDIDOS */}
      <section className="ifrj-card p-4 sm:p-5 space-y-4" aria-label="Gráfico de distribuição de pedidos por situação">
        <div>
          <h3 className="text-sm font-extrabold text-[#0F3D20] flex items-center gap-2">
            <ChartPie size={18} /> Distribuição dos pedidos
          </h3>
          <p className="text-xs text-[#4A5550] mt-1">
            Participação de cada situação no total de pedidos.
          </p>
        </div>

        <div className="flex justify-center">
          <div className="relative w-56 h-56 max-w-full">
            <svg viewBox="0 0 220 220" role="img" aria-label={total ? `Gráfico de rosca com ${total} pedidos` : 'Nenhum pedido para mostrar'} className="w-full h-full">
              <circle cx="110" cy="110" r={raio} fill="none" stroke="#E7EEEA" strokeWidth="27" />
              {fatias.map((item) => (
                <circle
                  key={item.nome}
                  cx="110"
                  cy="110"
                  r={raio}
                  fill="none"
                  stroke={item.cor}
                  strokeWidth="27"
                  strokeDasharray={`${item.tamanho} ${circunferencia - item.tamanho}`}
                  strokeDashoffset={-item.inicio}
                  transform="rotate(-90 110 110)"
                >
                  <title>{`${item.nome}: ${item.quantidade} (${((item.quantidade / total) * 100).toFixed(1)}%)`}</title>
                </circle>
              ))}
              <text x="110" y="104" textAnchor="middle" fontSize="34" fontWeight="800" fill="#0F3D20">
                {total}
              </text>
              <text x="110" y="126" textAnchor="middle" fontSize="12" fill="#4A5550">
                {total === 1 ? 'pedido' : 'pedidos'}
              </text>
            </svg>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
          {dados.map((item) => (
            <div key={item.nome} className="flex items-center justify-between gap-2 text-xs">
              <span className="flex items-center gap-2 min-w-0 text-[#4A5550]">
                <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.cor }} />
                <span>{item.nome}</span>
              </span>
              <span className="font-bold text-[#0F3D20] tabular-nums">
                {item.quantidade} <span className="text-[#4A5550] font-normal">({total ? Math.round((item.quantidade / total) * 100) : 0}%)</span>
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* GRÁFICO 2: COMPARAÇÃO POR SITUAÇÃO */}
      <section className="ifrj-card p-4 sm:p-5 space-y-4" aria-label="Gráfico de barras de quantidade de pedidos por situação">
        <div>
          <h3 className="text-sm font-extrabold text-[#0F3D20] flex items-center gap-2">
            <ChartBar size={18} /> Pedidos por situação
          </h3>
          <p className="text-xs text-[#4A5550] mt-1">
            Compare rapidamente a quantidade em cada etapa.
          </p>
        </div>

        <div className="space-y-4 pt-2">
          {dados.map((item) => (
            <div key={item.nome} className="space-y-1.5">
              <div className="flex justify-between items-center gap-3 text-xs">
                <span className="font-semibold text-[#0F3D20]">{item.nome}</span>
                <span className="font-extrabold text-[#0F3D20] tabular-nums">{item.quantidade}</span>
              </div>
              <div
                className="h-3 w-full overflow-hidden rounded-full bg-[#E7EEEA]"
                role="img"
                aria-label={`${item.nome}: ${item.quantidade} ${item.quantidade === 1 ? 'pedido' : 'pedidos'}`}
              >
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${(item.quantidade / maior) * 100}%`,
                    backgroundColor: item.cor
                  }}
                />
              </div>
            </div>
          ))}
        </div>

        <p className="text-[11px] text-[#4A5550] border-t border-[#D5DDD8] pt-3">
          As barras são proporcionais à situação com mais pedidos. Os valores indicam quantidades, não faturamento.
        </p>
      </section>
    </div>
  );
}

function mesAtual() {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit'
  }).formatToParts(new Date());
  const ano = partes.find((p) => p.type === 'year')?.value;
  const mes = partes.find((p) => p.type === 'month')?.value;
  return `${ano}-${mes}`;
}

function deslocarMes(referencia, diferenca) {
  const [ano, mes] = referencia.split('-').map(Number);
  const data = new Date(Date.UTC(ano, mes - 1 + diferenca, 1));
  return `${data.getUTCFullYear()}-${String(data.getUTCMonth() + 1).padStart(2, '0')}`;
}

function tituloMes(referencia) {
  const [ano, mes] = referencia.split('-').map(Number);
  const data = new Date(Date.UTC(ano, mes - 1, 1, 12));
  const texto = new Intl.DateTimeFormat('pt-BR', {
    month: 'long', year: 'numeric', timeZone: 'UTC'
  }).format(data);
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export default function ResumoVendedorPage() {
  const [mesSelecionado, setMesSelecionado] = useState(mesAtual);
  const [resumo, setResumo] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    let ativo = true;

    async function buscarResumo() {
      try {
        const dados = await apiRequest(`/vendedores/resumo?mes=${encodeURIComponent(mesSelecionado)}`);
        if (!ativo) return;
        setResumo(dados);
        setErro('');
      } catch (err) {
        if (!ativo) return;
        setErro(err.message || 'Erro ao carregar o resumo.');
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    // Evita atualização síncrona de estado disparada no próprio efeito.
    const inicio = setTimeout(() => {
      void buscarResumo();
    }, 0);

    return () => {
      ativo = false;
      clearTimeout(inicio);
    };
  }, [versao, mesSelecionado]);

  function atualizar() {
    setCarregando(true);
    setVersao((valor) => valor + 1);
  }

  function mudarMes(novoMes) {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(novoMes)) return;
    setResumo(null);
    setCarregando(true);
    setMesSelecionado(novoMes);
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-r from-[#0F3D20] to-[#1B6B38] text-white p-5">
        <h1 className="text-xl font-extrabold flex items-center gap-2">
          <LayoutDashboard size={22} /> Resumo de vendas
        </h1>
        <p className="text-sm text-emerald-100 mt-1">
          Consulte o desempenho de cada mês: pedidos realizados e vendas consolidadas.
        </p>
      </div>

      {/* FILTRO DO MÊS DE REFERÊNCIA */}
      <section className="ifrj-card p-4 space-y-3" aria-label="Selecionar mês do resumo">
        <label htmlFor="mes-resumo" className="text-sm font-extrabold text-[#0F3D20] flex items-center gap-2">
          <CalendarDays size={17} /> Mês de referência
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className="ifrj-btn-secondary p-2" aria-label="Mês anterior"
            onClick={() => mudarMes(deslocarMes(mesSelecionado, -1))}>
            <ChevronLeft size={18} />
          </button>
          <input
            id="mes-resumo"
            type="month"
            value={mesSelecionado}
            onChange={(e) => mudarMes(e.target.value)}
            className="ifrj-input max-w-[190px]"
          />
          <button type="button" className="ifrj-btn-secondary p-2" aria-label="Próximo mês"
            onClick={() => mudarMes(deslocarMes(mesSelecionado, 1))}>
            <ChevronRight size={18} />
          </button>
          <button type="button" className="ifrj-btn-secondary text-xs"
            onClick={() => mudarMes(mesAtual())}>
            Mês atual
          </button>
        </div>
        <p className="text-xs text-[#4A5550]">
          Exibindo <strong>{tituloMes(mesSelecionado)}</strong>.
          Os pedidos são agrupados pela data da solicitação. A receita e as vendas concluídas
          são agrupadas pela data da consolidação da venda (horário de Brasília).
        </p>
      </section>

      <button
        type="button"
        onClick={atualizar}
        disabled={carregando}
        className="ifrj-btn-secondary"
      >
        <RefreshCw size={16} /> {carregando ? 'Atualizando...' : 'Atualizar resumo'}
      </button>

      {erro && (
        <div role="alert" className="p-3 rounded-xl bg-[#FDECEC] text-[#C8102E] text-sm flex gap-2">
          <AlertCircle size={18} className="shrink-0" /> {erro}
        </div>
      )}

      {carregando && !resumo && (
        <p className="text-sm text-[#4A5550]">Carregando resumo...</p>
      )}

      {resumo && !carregando && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="ifrj-card p-4 sm:col-span-3 border-l-4 border-[#1B6B38]">
              <p className="text-xs font-bold text-[#4A5550] flex items-center gap-2">
                <Wallet size={15} /> Receita recebida
              </p>
              <p className="text-3xl font-extrabold text-[#1B6B38] mt-1">
                {moeda(resumo.receita_recebida)}
              </p>
              <p className="text-xs text-[#4A5550] mt-1">Valor recebido nas vendas consolidadas neste mês.</p>
            </div>

            <div className="ifrj-card p-4 sm:col-span-3 grid grid-cols-2 gap-3">
              <div>
                <p className="text-xs font-bold text-[#4A5550] flex items-center gap-2">
                  <BadgeCheck size={15} /> Vendas concluídas
                </p>
                <p className="text-2xl font-extrabold text-[#0F3D20] mt-1">
                  {resumo.vendas_concluidas}
                </p>
              </div>
              <div>
                <p className="text-xs font-bold text-[#4A5550] flex items-center gap-2">
                  <ClipboardList size={15} /> Total de pedidos
                </p>
                <p className="text-2xl font-extrabold text-[#0F3D20] mt-1">
                  {resumo.total_pedidos}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="font-bold text-sm text-[#0F3D20]">Pedidos criados em {tituloMes(mesSelecionado)}</h2>
            <GraficosPedidos contagens={resumo.pedidos_por_status} />
          </div>
        </>
      )}
    </div>
  );
}
