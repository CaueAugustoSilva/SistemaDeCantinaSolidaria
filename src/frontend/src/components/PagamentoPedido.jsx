import { useState } from 'react';
import {
    Wallet,
    Receipt,
    CheckCircle2,
    AlertCircle
} from 'lucide-react';

import { apiRequest } from '../services/api';

const moeda = (valor) =>
    Number(valor).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });

const MEIOS_PAGAMENTO = [
    'Pix',
    'Dinheiro',
    'Cartão de débito',
    'Cartão de crédito',
    'Outro'
];

const STATUS_PAGAMENTO = ['Pendente', 'Parcial', 'Total'];

const FORM_INICIAL = {
    valor: '',
    meio: MEIOS_PAGAMENTO[0],
    status: 'Total'
};

export default function PagamentoPedido({
    pedido,
    onAtualizado
}) {
    const [aberto, setAberto] = useState(false);
    const [form, setForm] = useState(FORM_INICIAL);
    const [enviando, setEnviando] = useState(false);
    const [consolidando, setConsolidando] = useState(false);
    const [erro, setErro] = useState('');
    const [sucesso, setSucesso] = useState('');

    const pagamentos = pedido.pagamentos || [];
    const totalPago = Number(pedido.total_pago || 0);
    const saldo = Math.max(
        Number(pedido.valor_total) - totalPago,
        0
    );

    const entregue = pedido.status === 'Entregue';
    const vendaConsolidada = Boolean(pedido.venda);
    const podeConsolidar =
        entregue && totalPago > 0 && !vendaConsolidada;

    function alterarCampo(campo, valor) {
        setForm((atual) => ({ ...atual, [campo]: valor }));
    }

    async function registrarPagamento(evento) {
        evento.preventDefault();
        setErro('');
        setSucesso('');

        const pendente = form.status === 'Pendente';
        const valor = pendente ? 0 : Number(form.valor);

        if (
            !pendente &&
            (form.valor === '' || Number.isNaN(valor) || valor <= 0)
        ) {
            setErro('Informe um valor pago maior que zero.');
            return;
        }

        setEnviando(true);

        try {
            await apiRequest(
                `/pedidos/${pedido.id}/pagamentos`,
                {
                    method: 'POST',
                    body: JSON.stringify({
                        valor_pago: valor,
                        meio_pagamento: form.meio,
                        status_pagamento: form.status
                    })
                }
            );

            setForm(FORM_INICIAL);
            setAberto(false);
            setSucesso('Pagamento registrado com sucesso.');
            await onAtualizado();
        } catch (err) {
            setErro(
                err.message || 'Erro ao registrar pagamento.'
            );
        } finally {
            setEnviando(false);
        }
    }

    async function consolidarVenda() {
        setErro('');
        setSucesso('');
        setConsolidando(true);

        try {
            await apiRequest(
                `/pedidos/${pedido.id}/consolidar-venda`,
                { method: 'POST' }
            );

            setSucesso('Venda consolidada com sucesso.');
            await onAtualizado();
        } catch (err) {
            setErro(
                err.message || 'Erro ao consolidar venda.'
            );
        } finally {
            setConsolidando(false);
        }
    }

    return (
        <div className="rounded-xl border border-[#D5DDD8] p-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-sm flex items-center gap-2">
                    <Wallet size={16} />
                    Pagamentos
                </h3>

                <p className="text-xs text-[#4A5550]">
                    Recebido:{' '}
                    <strong className="text-[#1B6B38]">
                        {moeda(totalPago)}
                    </strong>
                    {' · '}
                    Saldo:{' '}
                    <strong>{moeda(saldo)}</strong>
                </p>
            </div>

            {pagamentos.length === 0 ? (
                <p className="text-sm text-[#4A5550]">
                    Nenhum pagamento registrado.
                </p>
            ) : (
                <ul className="text-sm divide-y divide-[#D5DDD8]">
                    {pagamentos.map((pagamento) => (
                        <li
                            key={pagamento.id}
                            className="flex flex-wrap justify-between gap-2 py-2"
                        >
                            <span>
                                {pagamento.meio_pagamento}
                                {' · '}
                                {pagamento.status_pagamento}
                                <span className="text-xs text-[#4A5550]">
                                    {' · '}
                                    {new Date(
                                        pagamento.data_pagamento
                                    ).toLocaleDateString('pt-BR')}
                                </span>
                            </span>

                            <strong>
                                {moeda(pagamento.valor_pago)}
                            </strong>
                        </li>
                    ))}
                </ul>
            )}

            {!vendaConsolidada && !aberto && (
                <button
                    type="button"
                    className="ifrj-btn-secondary"
                    onClick={() => {
                        setErro('');
                        setSucesso('');
                        setAberto(true);
                    }}
                >
                    <Receipt size={15} />
                    Registrar pagamento
                </button>
            )}

            {!vendaConsolidada && aberto && (
                <form
                    onSubmit={registrarPagamento}
                    className="space-y-3 rounded-xl bg-[#F4F6F5] p-3"
                >
                    <div>
                        <label
                            htmlFor={`valor-${pedido.id}`}
                            className="ifrj-label"
                        >
                            Valor pago (R$) *
                        </label>

                        <input
                            id={`valor-${pedido.id}`}
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="0.01"
                            className="ifrj-input"
                            value={form.valor}
                            disabled={form.status === 'Pendente'}
                            onChange={(e) =>
                                alterarCampo('valor', e.target.value)
                            }
                            placeholder="0,00"
                        />

                        {form.status === 'Pendente' && (
                            <p className="text-xs text-[#4A5550] mt-1">
                                Pagamento pendente é registrado sem
                                valor recebido.
                            </p>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label
                                htmlFor={`meio-${pedido.id}`}
                                className="ifrj-label"
                            >
                                Meio de pagamento *
                            </label>

                            <select
                                id={`meio-${pedido.id}`}
                                className="ifrj-input"
                                value={form.meio}
                                onChange={(e) =>
                                    alterarCampo('meio', e.target.value)
                                }
                            >
                                {MEIOS_PAGAMENTO.map((meio) => (
                                    <option key={meio} value={meio}>
                                        {meio}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label
                                htmlFor={`status-${pedido.id}`}
                                className="ifrj-label"
                            >
                                Status *
                            </label>

                            <select
                                id={`status-${pedido.id}`}
                                className="ifrj-input"
                                value={form.status}
                                onChange={(e) => {
                                    const status = e.target.value;

                                    setForm((atual) => ({
                                        ...atual,
                                        status,
                                        valor: status === 'Pendente'
                                            ? ''
                                            : atual.valor
                                    }));
                                }}
                            >
                                {STATUS_PAGAMENTO.map((status) => (
                                    <option key={status} value={status}>
                                        {status}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            className="ifrj-btn-secondary"
                            disabled={enviando}
                            onClick={() => {
                                setAberto(false);
                                setForm(FORM_INICIAL);
                                setErro('');
                            }}
                        >
                            Cancelar
                        </button>

                        <button
                            type="submit"
                            className="ifrj-btn-primary"
                            disabled={enviando}
                        >
                            {enviando ? 'Salvando...' : 'Salvar pagamento'}
                        </button>
                    </div>
                </form>
            )}

            {vendaConsolidada ? (
                <div className="rounded-xl bg-[#E8F5EC] p-3 text-sm flex items-start gap-2">
                    <CheckCircle2
                        size={18}
                        className="text-[#1B6B38] shrink-0 mt-0.5"
                    />

                    <div>
                        <p className="font-bold text-[#0F3D20]">
                            Venda consolidada ({pedido.venda.status_venda})
                        </p>
                        <p>
                            Recebido:{' '}
                            {moeda(pedido.venda.valor_final_recebido)}
                            {' · '}
                            Saldo restante:{' '}
                            {moeda(pedido.venda.saldo_restante)}
                        </p>
                    </div>
                </div>
            ) : (
                entregue && (
                    <div className="space-y-1">
                        <button
                            type="button"
                            className="ifrj-btn-primary w-full"
                            disabled={!podeConsolidar || consolidando}
                            onClick={consolidarVenda}
                        >
                            <CheckCircle2 size={17} />
                            {consolidando
                                ? 'Consolidando...'
                                : 'Consolidar venda'}
                        </button>

                        {totalPago <= 0 && (
                            <p className="text-xs text-[#4A5550]">
                                Registre ao menos um pagamento para
                                consolidar a venda.
                            </p>
                        )}
                    </div>
                )
            )}

            {erro && (
                <div
                    role="alert"
                    className="p-3 rounded-xl bg-[#FDECEC] text-[#C8102E] text-sm flex gap-2"
                >
                    <AlertCircle size={18} />
                    {erro}
                </div>
            )}

            {sucesso && (
                <p
                    role="status"
                    className="text-sm text-[#1B6B38] font-semibold"
                >
                    {sucesso}
                </p>
            )}
        </div>
    );
}
