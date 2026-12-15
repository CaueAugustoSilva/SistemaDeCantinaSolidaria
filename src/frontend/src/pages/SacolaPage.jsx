
import { useState } from 'react';
import { Link } from 'react-router-dom';

import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingBag,
  Trash2,
  Store,
  Info
} from 'lucide-react';

import { apiRequest } from '../services/api';

const moeda = (valor) =>
  Number(valor).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });

const hojeLocal = () => {
  const d = new Date();

  return (
    `${d.getFullYear()}-` +
    `${String(d.getMonth() + 1).padStart(2, '0')}-` +
    `${String(d.getDate()).padStart(2, '0')}`
  );
};

export default function SacolaPage({
  itens,
  onAtualizarQuantidade,
  onRemover,
  onLimpar,
  onVoltar
}) {
  const [faixaHorario, setFaixaHorario] = useState('');
  const [observacoes, setObservacoes] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const [conclusao, setConclusao] = useState(null);

  // ===================================================
  // AGRUPAR PRODUTOS POR VENDEDOR
  // ===================================================

  const grupos = Object.values(
    itens.reduce((acc, item) => {
      const chave = item.vendedor_id;

      if (!acc[chave]) {
        acc[chave] = {
          id: chave,
          nome: item.vendedor_nome,
          itens: [],
          total: 0
        };
      }

      acc[chave].itens.push(item);

      acc[chave].total +=
        Number(item.preco_unitario) * item.quantidade;

      return acc;
    }, {})
  );

  const total = grupos.reduce(
    (soma, grupo) => soma + grupo.total,
    0
  );

  const datas = [
    ...new Set(
      itens.map((item) => item.data_retirada)
    )
  ];

  // ===================================================
  // CONFIRMAR SOLICITAÇÃO
  // ===================================================

  async function confirmar(evento) {
    evento.preventDefault();

    if (
      !itens.length ||
      datas.length !== 1 ||
      datas[0] < hojeLocal()
    ) {
      setErro(
        'Confira a data de retirada: todos os itens ' +
        'devem ter a mesma data válida.'
      );

      return;
    }

    setErro('');
    setEnviando(true);

    try {
      const resposta = await apiRequest('/pedidos', {
        method: 'POST',
        body: JSON.stringify({
          data_retirada: datas[0],
          faixa_horario: faixaHorario.trim() || null,
          observacoes: observacoes.trim() || null,
          itens: itens.map(({ id, quantidade }) => ({
            produto_id: id,
            quantidade
          }))
        })
      });

      setConclusao(resposta);

      // Mantém o comportamento original:
      // a sacola é limpa apenas após o sucesso.
      onLimpar();

    } catch (err) {
      setErro(
        err.message ||
        'Não foi possível enviar sua solicitação.'
      );

    } finally {
      setEnviando(false);
    }
  }

  // ===================================================
  // PEDIDO ENVIADO COM SUCESSO
  // ===================================================

  if (conclusao) {
    return (
      <div className="ifrj-card p-6 space-y-4 text-center">
        <CheckCircle2
          size={40}
          className="text-[#1B6B38] mx-auto"
        />

        <h1 className="text-xl font-extrabold">
          Solicitação enviada!
        </h1>

        <p className="text-sm text-[#4A5550]">
          Foram criados {conclusao.quantidade_pedidos}{' '}
          {conclusao.quantidade_pedidos === 1
            ? 'pedido'
            : 'pedidos'}{' '}
          independentes.
        </p>

        <div className="rounded-xl bg-[#E8F5EC] p-3 text-sm font-semibold text-[#0F3D20]">
          Os pedidos estão Pendentes.
          A reserva só será confirmada quando
          cada vendedor aceitar.
        </div>

        {conclusao.pedidos?.map((pedido) => (
          <p
            key={pedido.id}
            className="text-xs text-[#4A5550]"
          >
            Pedido {pedido.id.slice(0, 8)} •{' '}
            {moeda(pedido.valor_total)} • {pedido.status}
          </p>
        ))}

        <button
          type="button"
          className="ifrj-btn-primary"
          onClick={onVoltar}
        >
          Voltar à vitrine
        </button>
      </div>
    );
  }

  // ===================================================
  // SACOLA
  // ===================================================

  return (
    <div className="space-y-5">

      {/* CABEÇALHO ORIGINAL */}

      <div className="rounded-2xl bg-gradient-to-r from-[#0F3D20] to-[#1B6B38] text-white p-5 shadow-xs">
        <h1 className="text-lg sm:text-xl font-extrabold flex items-center gap-2">
          <ShoppingBag size={20} />
          Minha sacola
        </h1>

        <p className="text-xs sm:text-sm text-emerald-100 mt-1">
          Confira os itens, a retirada e o valor
          estimado antes de solicitar.
        </p>
      </div>

      <button
        type="button"
        onClick={onVoltar}
        className="ifrj-btn-secondary text-xs"
      >
        <ArrowLeft size={15} />
        Continuar escolhendo
      </button>

      {/* PEDIDOS DE MÚLTIPLOS VENDEDORES */}

      {grupos.length > 1 && (
        <div
          className="p-3.5 rounded-xl bg-[#E8F5EC] border border-[#B5D8C1] text-[#0F3D20] text-sm font-medium"
          role="status"
        >
          Sua sacola tem produtos de {grupos.length} vendedores.
          Ao confirmar, serão criados {grupos.length} pedidos
          independentes (RN01).
        </div>
      )}

      {/* SACOLA VAZIA */}

      {!itens.length ? (
        <div className="ifrj-card p-8 text-center text-sm text-[#4A5550]">
          Sua sacola está vazia. Escolha produtos na vitrine.
        </div>
      ) : (

        <form
          onSubmit={confirmar}
          className="space-y-4"
        >

          {/* ITENS AGRUPADOS POR VENDEDOR */}

          {grupos.map((grupo) => (
            <section
              key={grupo.id}
              className="ifrj-card p-4 space-y-3"
              aria-label={`Itens do vendedor ${grupo.nome}`}
            >

              <h2 className="text-sm font-bold text-[#0F3D20] flex items-center gap-2">
                <Store size={16} />
                {grupo.nome}
              </h2>

              {grupo.itens.map((item) => (
                <div
                  key={item.id}
                  className="border-t border-[#D5DDD8] pt-3 flex flex-wrap justify-between gap-3 items-center"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">
                      {item.nome}
                    </p>

                    <p className="text-xs text-[#4A5550]">
                      {moeda(item.preco_unitario)} por unidade
                    </p>

                    <p className="text-xs font-semibold text-[#1B6B38] mt-1">
                      Subtotal:{' '}
                      {moeda(
                        item.preco_unitario * item.quantidade
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      aria-label={`Diminuir ${item.nome}`}
                      className="ifrj-btn-secondary p-2"
                      onClick={() =>
                        onAtualizarQuantidade(
                          item.id,
                          item.quantidade - 1
                        )
                      }
                    >
                      <Minus size={14} />
                    </button>

                    <span className="text-sm font-bold min-w-6 text-center">
                      {item.quantidade}
                    </span>

                    <button
                      type="button"
                      aria-label={`Aumentar ${item.nome}`}
                      className="ifrj-btn-secondary p-2"
                      onClick={() =>
                        onAtualizarQuantidade(
                          item.id,
                          item.quantidade + 1
                        )
                      }
                    >
                      <Plus size={14} />
                    </button>

                    <button
                      type="button"
                      aria-label={`Remover ${item.nome}`}
                      className="ifrj-btn-danger p-2"
                      onClick={() =>
                        onRemover(item.id)
                      }
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}

              <p className="text-right text-sm font-bold border-t border-[#D5DDD8] pt-3">
                Total do vendedor: {moeda(grupo.total)}
              </p>
            </section>
          ))}

          {/* DADOS DE RETIRADA */}

          <section className="ifrj-card p-4 space-y-3">
            <h2 className="text-sm font-bold text-[#0F3D20]">
              Dados para retirada
            </h2>

            <div>
              <label
                className="ifrj-label"
                htmlFor="checkout-data"
              >
                Data de retirada
              </label>

              <input
                className="ifrj-input bg-[#F4F6F5]"
                id="checkout-data"
                value={
                  datas.length === 1
                    ? new Date(
                        `${datas[0]}T12:00:00`
                      ).toLocaleDateString('pt-BR')
                    : 'Datas diferentes'
                }
                readOnly
              />

              <p className="text-xs text-[#4A5550] mt-1">
                Para trocar a data, volte à vitrine e
                selecione a data desejada.
              </p>
            </div>

            <div>
              <label
                className="ifrj-label"
                htmlFor="checkout-horario"
              >
                Faixa de horário (opcional)
              </label>

              <input
                className="ifrj-input"
                id="checkout-horario"
                value={faixaHorario}
                maxLength={80}
                onChange={(e) =>
                  setFaixaHorario(e.target.value)
                }
                placeholder="Ex.: intervalo da manhã, 10h–10h30"
              />
            </div>

            <div>
              <label
                className="ifrj-label"
                htmlFor="checkout-observacoes"
              >
                Observações para os vendedores (opcional)
              </label>

              <textarea
                className="ifrj-input"
                id="checkout-observacoes"
                value={observacoes}
                maxLength={2000}
                onChange={(e) =>
                  setObservacoes(e.target.value)
                }
                placeholder="Informe orientações sobre sua encomenda"
                rows={3}
              />
            </div>
          </section>

          {/* TOTAL E CONFIRMAÇÃO */}

          <div className="ifrj-card p-4 space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold">
                Total estimado da sacola
              </span>

              <span className="text-lg font-extrabold text-[#1B6B38]">
                {moeda(total)}
              </span>
            </div>

            <p className="text-xs text-[#4A5550]">
              Os preços serão conferidos novamente pelo servidor
              no momento do envio.
            </p>

            <p className="text-xs font-semibold text-[#0F3D20]">
              A reserva depende do aceite de cada vendedor.
            </p>

            {/* NOVO AVISO DE RESPONSABILIDADE */}

            <div className="rounded-xl bg-[#E8F5EC] border border-[#B5D8C1] p-3 flex items-start gap-3">
              <Info
                size={19}
                className="text-[#1B6B38] shrink-0 mt-0.5"
              />

              <div className="space-y-2">
                <p className="text-xs font-bold text-[#0F3D20]">
                  Antes de confirmar seu pedido
                </p>

                <p className="text-xs text-[#0F3D20] leading-relaxed">
                  Ao confirmar, você declara que conferiu
                  os produtos, as quantidades e a data
                  de retirada, e está ciente de que
                  a reserva depende do aceite do vendedor.
                </p>

                <Link
                  to="/regras"
                  className="inline-flex text-xs font-bold text-[#1B6B38] underline underline-offset-2 hover:text-[#0F3D20]"
                >
                  Consultar regras para o comprador
                </Link>
              </div>
            </div>

            {/* ERROS */}

            {erro && (
              <p
                role="alert"
                className="p-3 rounded-xl bg-[#FDECEC] text-[#C8102E] text-xs flex gap-2"
              >
                <AlertCircle
                  size={16}
                  className="shrink-0"
                />
                {erro}
              </p>
            )}

            {/* BOTÃO ORIGINAL */}

            <button
              type="submit"
              disabled={
                enviando ||
                !itens.length ||
                datas.length !== 1
              }
              className="ifrj-btn-primary w-full"
            >
              <ShoppingBag size={16} />

              {enviando
                ? 'Enviando...'
                : `Confirmar solicitação${
                    grupos.length > 1
                      ? ` (${grupos.length} pedidos)`
                      : ''
                  }`}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
