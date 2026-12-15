
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';


import {
  BookOpen,
  RefreshCw,
  AlertCircle,
  CalendarDays,
  Users,
  ShoppingBag,
  Store,
  Wallet,
  ShieldCheck,
  HeartHandshake,
  Info,
  ClipboardList,
  CheckCircle2,
  Utensils,
  XCircle,
  HeartPulse,
  Handshake,
  ListChecks,
  ChevronDown
} from 'lucide-react';


import { apiRequest } from '../services/api';

const formatarData = (data) => {
  if (!data) return '-';

  return new Date(
    `${data.slice(0, 10)}T12:00:00`
  ).toLocaleDateString('pt-BR');
};

// =====================================================
// ORIENTAÇÕES BÁSICAS DA PLATAFORMA
// =====================================================

const orientacoes = [
  {
    id: 'participacao',
    titulo: 'Participação na Cantina Solidária',
    icone: Users,
    itens: [
      'A plataforma é destinada à comunidade acadêmica do IFRJ, conforme as condições de participação aplicáveis.',
      'Cada participante deve utilizar sua própria conta e manter seus dados atualizados.',
      'As atividades devem respeitar as orientações institucionais do campus.'
    ]
  },
  {
    id: 'vendas',
    titulo: 'Responsabilidades dos vendedores',
    icone: Store,
    itens: [
      'Anuncie produtos com informações claras e preços atualizados.',
      'Mantenha a disponibilidade dos produtos compatível com sua capacidade de produção.',
      'Aceite ou recuse pedidos conforme sua disponibilidade e informe os motivos quando necessário.',
      'Atualize o status dos pedidos durante o atendimento.'
    ]
  },
  {
    id: 'alimentos',
    titulo: 'Higiene e informações alimentares',
    icone: Utensils,
    itens: [
      'Os alimentos devem ser preparados, conservados e transportados em condições adequadas de higiene.',
      'Os vendedores devem informar corretamente ingredientes e possíveis alergênicos.',
      'Compradores com restrições alimentares devem esclarecer suas dúvidas antes de consumir.'
    ]
  },
  {
    id: 'convivencia',
    titulo: 'Respeito e convivência',
    icone: HeartHandshake,
    itens: [
      'Trate todos os participantes com cordialidade e respeito.',
      'Evite mensagens ofensivas, informações falsas ou atitudes que prejudiquem outras pessoas.',
      'Utilize a plataforma para atividades relacionadas à Cantina Solidária.'
    ]
  }
];

// =====================================================
// NOVAS REGRAS PARA O COMPRADOR
// =====================================================

const regrasComprador = [
  {
    id: 'confirmacao',
    titulo: 'Confirmação do pedido',
    icone: ShoppingBag,
    descricao:
      'Ao finalizar uma solicitação, o comprador deverá aguardar o aceite do vendedor. O envio do pedido não garante a reserva imediata do produto.'
  },
  {
    id: 'conferencia',
    titulo: 'Conferência dos produtos',
    icone: ClipboardList,
    descricao:
      'Antes de confirmar, confira os produtos, quantidades, preços, data de retirada e observações. Informações incorretas podem comprometer o atendimento.'
  },
  {
    id: 'pagamento',
    titulo: 'Pagamento seguro',
    icone: Wallet,
    descricao:
      'O pagamento deverá ser combinado diretamente com o vendedor. Antes de realizar um PIX, confira a chave e o nome do destinatário. A plataforma não realiza transferências automáticas.'
  },
  {
    id: 'retirada',
    titulo: 'Retirada das encomendas',
    icone: CalendarDays,
    descricao:
      'Compareça ao local e horário combinados. Caso não possa retirar o pedido, avise o vendedor com antecedência para tentar reorganizar a entrega.'
  },
  {
    id: 'cancelamento',
    titulo: 'Cancelamento de pedidos',
    icone: XCircle,
    descricao:
      'Caso precise cancelar uma encomenda, comunique o vendedor o quanto antes. Pedidos já preparados podem gerar prejuízo, portanto, evite solicitações sem intenção de compra.'
  },
  {
    id: 'restricoes',
    titulo: 'Restrições alimentares',
    icone: HeartPulse,
    descricao:
      'Antes de comprar, verifique os ingredientes e possíveis alergênicos. Em caso de alergias ou restrições alimentares, esclareça suas dúvidas diretamente com o vendedor.'
  },
  {
    id: 'respeito',
    titulo: 'Respeito aos vendedores',
    icone: Handshake,
    descricao:
      'Mantenha uma comunicação educada e respeitosa. Evite pedidos falsos, informações enganosas e atitudes que prejudiquem os demais participantes.'
  },
  {
    id: 'acompanhamento',
    titulo: 'Acompanhamento do pedido',
    icone: ListChecks,
    descricao:
      'Acompanhe o andamento pela aba Meus pedidos. Não considere a encomenda pronta para retirada antes da confirmação do vendedor.'
  }
];

// =====================================================
// COMPONENTE
// =====================================================

export default function RegrasPage({ publico = false }) {
  const [regras, setRegras] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');
  const [versao, setVersao] = useState(0);

  const [orientacoesAbertas, setOrientacoesAbertas] =
    useState(true);

  useEffect(() => {
    let ativo = true;

    async function buscarRegras() {
      try {
        const dados = await apiRequest('/regras');

        if (!ativo) return;

        setRegras(
          Array.isArray(dados) ? dados : []
        );

        setErro('');
      } catch (err) {
        if (!ativo) return;

        setErro(
          err.message ||
          'Não foi possível carregar as regras oficiais.'
        );
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    buscarRegras();

    return () => {
      ativo = false;
    };
  }, [versao]);

  function atualizar() {
    setCarregando(true);
    setVersao((anterior) => anterior + 1);
  }

  const conteudo = (
    <div className="space-y-5">

      {/* CABEÇALHO */}

      <div className="rounded-2xl bg-gradient-to-r from-[#0F3D20] to-[#1B6B38] text-white p-5">
        <h1 className="text-xl font-extrabold flex items-center gap-2">
          <BookOpen size={22} />
          Regras e orientações
        </h1>

        <p className="text-sm text-emerald-100 mt-2">
          Conheça as orientações para comprar,
          vender e participar da Cantina Solidária
          do IFRJ.
        </p>
      </div>

      {/* APRESENTAÇÃO */}

      <section className="ifrj-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <HeartHandshake
            size={21}
            className="text-[#1B6B38]"
          />

          <h2 className="font-extrabold text-[#0F3D20]">
            Uma cantina feita pela comunidade
          </h2>
        </div>

        <p className="text-sm text-[#4A5550] leading-relaxed">
          A Cantina Solidária aproxima compradores
          e vendedores da comunidade acadêmica,
          facilitando a divulgação de produtos,
          a organização das encomendas e a
          retirada presencial no campus.
        </p>

        <p className="text-sm text-[#4A5550] leading-relaxed">
          Para que a experiência seja positiva,
          é importante manter uma comunicação clara,
          respeitar os combinados e utilizar a
          plataforma com responsabilidade.
        </p>
      </section>

      {/* COMO FUNCIONA */}

      <section className="ifrj-card p-5 space-y-4">
        <h2 className="font-extrabold text-[#0F3D20] flex items-center gap-2">
          <ClipboardList size={19} />
          Como funciona uma encomenda?
        </h2>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {[
            {
              numero: '01',
              titulo: 'Escolha',
              descricao: 'Selecione os produtos na vitrine.'
            },
            {
              numero: '02',
              titulo: 'Solicite',
              descricao: 'Informe os dados de retirada.'
            },
            {
              numero: '03',
              titulo: 'Acompanhe',
              descricao: 'Aguarde o aceite do vendedor.'
            },
            {
              numero: '04',
              titulo: 'Retire',
              descricao: 'Combine a retirada no campus.'
            }
          ].map((etapa) => (
            <div
              key={etapa.numero}
              className="rounded-xl bg-[#F4F6F5] p-3"
            >
              <span className="text-lg font-extrabold text-[#1B6B38]">
                {etapa.numero}
              </span>

              <h3 className="text-xs font-bold mt-1">
                {etapa.titulo}
              </h3>

              <p className="text-[11px] text-[#4A5550] mt-1 leading-relaxed">
                {etapa.descricao}
              </p>
            </div>
          ))}
        </div>

        <div className="flex items-start gap-2 rounded-xl bg-[#E8F5EC] p-3">
          <Info
            size={18}
            className="shrink-0 text-[#1B6B38]"
          />

          <p className="text-xs text-[#0F3D20]">
            A solicitação depende da confirmação
            do vendedor. Acompanhe o status
            na página Meus pedidos.
          </p>
        </div>
      </section>

      {/* NOVA SEÇÃO: REGRAS PARA O COMPRADOR */}

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-extrabold text-[#0F3D20] flex items-center gap-2">
            <ShoppingBag
              size={21}
              className="text-[#1B6B38]"
            />
            Regras para o Comprador
          </h2>

          <p className="text-sm text-[#4A5550] mt-2">
            Confira os cuidados e compromissos
            recomendados ao fazer compras
            na Cantina Solidária.
          </p>
        </div>

        <div className="rounded-xl border border-[#D5DDD8] bg-[#F4F6F5] p-3 flex items-start gap-2">
          <Info
            size={17}
            className="text-[#1B6B38] shrink-0 mt-0.5"
          />

          <p className="text-xs text-[#4A5550] leading-relaxed">
            Estas são orientações gerais sugeridas
            pela plataforma. Elas não substituem
            normas institucionais ou regras oficialmente
            publicadas pela administração.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {regrasComprador.map((regra, indice) => {
            const Icone = regra.icone;

            return (
              <article
                key={regra.id}
                className="ifrj-card p-4 space-y-3"
              >
                <div className="flex items-center gap-3">
                  <span className="w-10 h-10 rounded-xl bg-[#E8F5EC] text-[#1B6B38] flex items-center justify-center shrink-0">
                    <Icone size={20} />
                  </span>

                  <div className="min-w-0">
                    <span className="text-[11px] font-bold text-[#1B6B38]">
                      ORIENTAÇÃO {String(indice + 1).padStart(2, '0')}
                    </span>

                    <h3 className="text-sm font-extrabold text-[#0F3D20]">
                      {regra.titulo}
                    </h3>
                  </div>
                </div>

                <p className="text-sm text-[#4A5550] leading-relaxed">
                  {regra.descricao}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      {/* ORIENTAÇÕES COMPLEMENTARES */}

      <section className="space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#0F3D20]">
              Orientações gerais de convivência
            </h2>

            <p className="text-xs text-[#4A5550] mt-1">
              Recomendações para compradores e vendedores.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setOrientacoesAbertas((atual) => !atual)
            }
            className="ifrj-btn-secondary"
          >
            {orientacoesAbertas
              ? 'Recolher orientações'
              : 'Expandir orientações'}
          </button>
        </div>

        {orientacoes.map((orientacao) => {
          const Icone = orientacao.icone;

          return (
            <details
              key={`${orientacao.id}-${orientacoesAbertas}`}
              open={orientacoesAbertas}
              className="ifrj-card p-4 sm:p-5 group"
            >
              <summary className="cursor-pointer list-none flex items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                <span className="flex items-center gap-3">
                  <span className="h-9 w-9 rounded-xl bg-[#E8F5EC] text-[#1B6B38] flex items-center justify-center shrink-0">
                    <Icone size={19} />
                  </span>

                  <span className="font-extrabold text-sm text-[#0F3D20]">
                    {orientacao.titulo}
                  </span>
                </span>

                <ChevronDown
                  size={17}
                  className="text-[#1B6B38] shrink-0 transition-transform group-open:rotate-180"
                />
              </summary>

              <div className="mt-4 pt-4 border-t border-[#D5DDD8] space-y-3">
                {orientacao.itens.map((item) => (
                  <div
                    key={item}
                    className="flex items-start gap-2"
                  >
                    <CheckCircle2
                      size={16}
                      className="text-[#1B6B38] shrink-0 mt-0.5"
                    />

                    <p className="text-sm text-[#4A5550] leading-relaxed">
                      {item}
                    </p>
                  </div>
                ))}
              </div>
            </details>
          );
        })}
      </section>

      {/* REGRAS OFICIAIS */}

      <section className="space-y-4">
        <div className="flex flex-wrap justify-between items-center gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-[#0F3D20] flex items-center gap-2">
              <ShieldCheck size={20} />
              Regras publicadas pela administração
            </h2>

            <p className="text-xs text-[#4A5550] mt-1">
              Comunicados e regras cadastrados
              oficialmente no sistema.
            </p>
          </div>

          <button
            type="button"
            onClick={atualizar}
            disabled={carregando}
            className="ifrj-btn-secondary"
          >
            <RefreshCw size={16} />
            Atualizar
          </button>
        </div>

        {erro && (
          <div
            role="alert"
            className="p-3 rounded-xl bg-[#FDECEC] text-[#C8102E] text-sm flex gap-2"
          >
            <AlertCircle
              size={18}
              className="shrink-0"
            />

            <span>{erro}</span>
          </div>
        )}

        {carregando && (
          <div className="ifrj-card p-5 text-sm text-[#4A5550]">
            Carregando regras publicadas...
          </div>
        )}

        {!carregando && !erro && regras.length === 0 && (
          <div className="ifrj-card p-6 text-center space-y-2">
            <BookOpen
              size={31}
              className="mx-auto text-[#1B6B38]"
            />

            <p className="font-bold text-[#0F3D20]">
              Nenhuma regra oficial publicada ainda
            </p>

            <p className="text-sm text-[#4A5550]">
              Quando a administração publicar novas
              orientações, elas aparecerão nesta seção.
            </p>
          </div>
        )}

        {!carregando && regras.map((regra) => (
          <article
            key={regra.id}
            className="ifrj-card p-5 space-y-3"
          >
            <div className="flex items-start gap-2">
              <ShieldCheck
                size={19}
                className="text-[#1B6B38] shrink-0"
              />

              <h3 className="font-extrabold text-[#0F3D20]">
                {regra.titulo}
              </h3>
            </div>

            <p className="text-sm text-[#4A5550] whitespace-pre-wrap leading-relaxed">
              {regra.descricao}
            </p>

            <div className="flex flex-wrap gap-3 text-xs text-[#4A5550]">
              <span className="inline-flex items-center gap-1">
                <CalendarDays size={13} />
                Publicado em{' '}
                {formatarData(regra.data_publicacao)}
              </span>

              <span className="inline-flex items-center gap-1 rounded-full bg-[#E8F5EC] text-[#0F3D20] px-2 py-0.5 font-bold">
                <Users size={12} />
                {regra.publico_alvo}
              </span>
            </div>
          </article>
        ))}
      </section>

      {/* AVISO FINAL */}

      <div className="rounded-xl bg-[#E8F5EC] border border-[#D5DDD8] p-4 flex items-start gap-3">
        <HeartHandshake
          size={22}
          className="text-[#1B6B38] shrink-0"
        />

        <div>
          <p className="font-bold text-sm text-[#0F3D20]">
            Colabore para uma Cantina Solidária melhor!
          </p>

          <p className="text-xs text-[#4A5550] mt-2 leading-relaxed">
            Respeito, organização, higiene e boa
            comunicação tornam a experiência mais
            segura e agradável para todos.
          </p>
        </div>
      </div>
    </div>
  );

  if (!publico) return conteudo;

  return (
    <div className="min-h-screen bg-[#F4F6F5] text-[#1A1D1B]">
      <header className="bg-[#0F3D20] text-white">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <p className="text-sm font-bold">
            Cantina Solidária IFRJ
          </p>

          <Link
            to="/login"
            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold"
          >
            Entrar
          </Link>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6">
        {conteudo}
      </main>
    </div>
  );
}
