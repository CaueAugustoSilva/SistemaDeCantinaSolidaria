import { useCallback, useEffect, useState } from 'react';
import {
    ClipboardList,
    RefreshCw,
    User,
    Phone,
    CalendarDays,
    Clock3,
    CheckCircle2,
    XCircle,
    AlertCircle,
    PackageCheck
} from 'lucide-react';

import { apiRequest } from '../services/api';
import PagamentoPedido from '../components/PagamentoPedido';

const moeda = (valor) =>
    Number(valor).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });

const formatarData = (data) => {
    if (!data) return '-';

    return new Date(
        `${data.slice(0, 10)}T12:00:00`
    ).toLocaleDateString('pt-BR');
};

const proximoStatus = {
    Pendente: 'Aceito',
    Aceito: 'Em Preparo',
    'Em Preparo': 'Pronto para Retirada',
    'Pronto para Retirada': 'Entregue'
};

const textoBotao = {
    Pendente: 'Aceitar pedido',
    Aceito: 'Iniciar preparo',
    'Em Preparo': 'Marcar como pronto',
    'Pronto para Retirada': 'Confirmar entrega'
};

const cores = {
    Pendente: 'bg-yellow-100 text-yellow-800',
    Aceito: 'bg-blue-100 text-blue-800',
    'Em Preparo': 'bg-orange-100 text-orange-800',
    'Pronto para Retirada':
        'bg-emerald-100 text-emerald-800',
    Entregue: 'bg-green-100 text-green-800',
    Recusado: 'bg-red-100 text-red-800',
    Cancelado: 'bg-gray-200 text-gray-700'
};

export default function PedidosVendedorPage() {
    const [pedidos, setPedidos] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [atualizando, setAtualizando] = useState(null);
    const [erro, setErro] = useState('');
    const [modal, setModal] = useState(null);
    const [justificativa, setJustificativa] = useState('');

    const carregarPedidos = useCallback(
        async (mostrarCarregamento = false) => {
            if (mostrarCarregamento) setCarregando(true);

            try {
                const resposta = await apiRequest(
                    '/pedidos/recebidos'
                );

                setPedidos(resposta.pedidos || []);
                setErro('');
            } catch (err) {
                setErro(
                    err.message || 'Erro ao carregar pedidos.'
                );
            } finally {
                setCarregando(false);
            }
        }, []
    );

    useEffect(() => {
        carregarPedidos(true);

        // Atualiza automaticamente a cada 5 segundos.
        const intervalo = setInterval(() => {
            if (!document.hidden) carregarPedidos();
        }, 5000);

        return () => clearInterval(intervalo);
    }, [carregarPedidos]);

    async function alterarStatus(
        pedidoId,
        novoStatus,
        motivo = null
    ) {
        setAtualizando(pedidoId);
        setErro('');

        try {
            await apiRequest(
                `/pedidos/${pedidoId}/status`,
                {
                    method: 'PATCH',
                    body: JSON.stringify({
                        status: novoStatus,
                        justificativa: motivo
                    })
                }
            );

            setModal(null);
            setJustificativa('');
            await carregarPedidos();
        } catch (err) {
            setErro(
                err.message || 'Erro ao atualizar status.'
            );
        } finally {
            setAtualizando(null);
        }
    }

    function abrirJustificativa(pedido, status) {
        setJustificativa('');
        setModal({ pedido, status });
    }

    const pendentes = pedidos.filter(
        (p) => p.status === 'Pendente'
    ).length;

    const emAndamento = pedidos.filter(
        (p) =>
            ['Aceito', 'Em Preparo', 'Pronto para Retirada']
                .includes(p.status)
    ).length;

    const concluidos = pedidos.filter(
        (p) => p.status === 'Entregue'
    ).length;

    return (
        <div className="space-y-5">

            <div className="rounded-2xl bg-gradient-to-r from-[#0F3D20] to-[#1B6B38] text-white p-5">
                <h1 className="text-xl font-extrabold flex items-center gap-2">
                    <ClipboardList size={22} />
                    Pedidos recebidos
                </h1>

                <p className="text-sm text-emerald-100 mt-1">
                    Gerencie suas encomendas e acompanhe
                    o atendimento dos compradores.
                </p>
            </div>

            <div className="grid grid-cols-3 gap-3">
                {[
                    ['Pendentes', pendentes],
                    ['Em andamento', emAndamento],
                    ['Entregues', concluidos]
                ].map(([titulo, valor]) => (
                    <div
                        key={titulo}
                        className="ifrj-card p-3 text-center"
                    >
                        <p className="text-2xl font-extrabold text-[#1B6B38]">
                            {valor}
                        </p>
                        <p className="text-xs text-[#4A5550]">
                            {titulo}
                        </p>
                    </div>
                ))}
            </div>

            <button
                type="button"
                onClick={() => carregarPedidos(true)}
                disabled={carregando}
                className="ifrj-btn-secondary"
            >
                <RefreshCw size={16} />
                Atualizar pedidos
            </button>

            {erro && (
                <div
                    role="alert"
                    className="p-3 rounded-xl bg-[#FDECEC] text-[#C8102E] text-sm flex gap-2"
                >
                    <AlertCircle size={18} />
                    {erro}
                </div>
            )}

            {carregando && (
                <p className="text-sm text-[#4A5550]">
                    Carregando pedidos...
                </p>
            )}

            {!carregando && !erro && pedidos.length === 0 && (
                <div className="ifrj-card p-8 text-center">
                    <PackageCheck
                        size={35}
                        className="mx-auto text-[#1B6B38] mb-3"
                    />
                    <p className="font-semibold">
                        Nenhum pedido recebido ainda.
                    </p>
                    <p className="text-sm text-[#4A5550]">
                        As encomendas aparecerão aqui quando
                        os compradores realizarem pedidos.
                    </p>
                </div>
            )}

            {pedidos.map((pedido) => {
                const proximo = proximoStatus[pedido.status];

                const podeCancelar = [
                    'Pendente',
                    'Aceito',
                    'Em Preparo',
                    'Pronto para Retirada'
                ].includes(pedido.status);

                return (
                    <div
                        key={pedido.id}
                        className="ifrj-card p-5 space-y-4"
                    >
                        <div className="flex flex-wrap justify-between gap-2">
                            <div>
                                <h2 className="font-bold text-[#0F3D20]">
                                    Pedido #{pedido.id.slice(0, 8)}
                                </h2>

                                <p className="text-xs text-[#4A5550]">
                                    Recebido em{' '}
                                    {new Date(
                                        pedido.data_solicitacao
                                    ).toLocaleString('pt-BR')}
                                </p>
                            </div>

                            <span
                                className={`rounded-full px-3 py-1 text-xs font-bold self-start ${cores[pedido.status] || 'bg-gray-100'
                                    }`}
                            >
                                {pedido.status}
                            </span>
                        </div>

                        <div className="rounded-xl bg-[#F4F6F5] p-3 space-y-2 text-sm">
                            <p className="flex items-center gap-2">
                                <User size={15} />
                                <strong>Comprador:</strong>
                                {pedido.comprador?.nome}
                            </p>

                            <p className="flex items-center gap-2">
                                <Phone size={15} />
                                <strong>Contato:</strong>
                                {pedido.comprador?.telefone || 'Não informado'}
                            </p>

                            <p className="flex items-center gap-2">
                                <CalendarDays size={15} />
                                <strong>Retirada:</strong>
                                {formatarData(pedido.data_retirada)}
                            </p>

                            {pedido.faixa_horario && (
                                <p className="flex items-center gap-2">
                                    <Clock3 size={15} />
                                    {pedido.faixa_horario}
                                </p>
                            )}
                        </div>

                        <div>
                            <h3 className="font-bold text-sm mb-2">
                                Itens solicitados
                            </h3>

                            {pedido.itens?.map((item) => (
                                <div
                                    key={item.id}
                                    className="flex justify-between gap-3 border-b border-[#D5DDD8] py-2 text-sm"
                                >
                                    <span>
                                        {item.quantidade}x {item.nome_produto}
                                    </span>

                                    <span className="font-semibold">
                                        {moeda(item.subtotal)}
                                    </span>
                                </div>
                            ))}
                        </div>

                        {pedido.observacoes && (
                            <div className="rounded-xl bg-[#E8F5EC] p-3">
                                <p className="text-xs font-bold text-[#0F3D20]">
                                    Observações do comprador
                                </p>
                                <p className="text-sm mt-1 whitespace-pre-wrap">
                                    {pedido.observacoes}
                                </p>
                            </div>
                        )}

                        {pedido.motivo_cancelamento && (
                            <div className="rounded-xl bg-[#FDECEC] p-3">
                                <p className="text-xs font-bold text-[#C8102E]">
                                    Justificativa
                                </p>
                                <p className="text-sm mt-1 whitespace-pre-wrap">
                                    {pedido.motivo_cancelamento}
                                </p>
                            </div>
                        )}

                        <div className="flex justify-between items-center">
                            <span className="font-bold">
                                Total do pedido
                            </span>

                            <span className="text-lg font-extrabold text-[#1B6B38]">
                                {moeda(pedido.valor_total)}
                            </span>
                        </div>

                        {[
                            'Aceito',
                            'Em Preparo',
                            'Pronto para Retirada',
                            'Entregue'
                        ].includes(pedido.status) && (
                            <PagamentoPedido
                                pedido={pedido}
                                onAtualizado={carregarPedidos}
                            />
                        )}

                        {proximo && (
                            <button
                                type="button"
                                disabled={atualizando === pedido.id}
                                onClick={() =>
                                    alterarStatus(pedido.id, proximo)
                                }
                                className="ifrj-btn-primary w-full"
                            >
                                <CheckCircle2 size={17} />
                                {atualizando === pedido.id
                                    ? 'Atualizando...'
                                    : textoBotao[pedido.status]}
                            </button>
                        )}

                        {podeCancelar && (
                            <div className="flex flex-wrap gap-2">
                                {pedido.status === 'Pendente' && (
                                    <button
                                        type="button"
                                        className="ifrj-btn-danger"
                                        disabled={atualizando === pedido.id}
                                        onClick={() =>
                                            abrirJustificativa(pedido, 'Recusado')
                                        }
                                    >
                                        <XCircle size={15} />
                                        Recusar
                                    </button>
                                )}

                                <button
                                    type="button"
                                    className="ifrj-btn-danger"
                                    disabled={atualizando === pedido.id}
                                    onClick={() =>
                                        abrirJustificativa(pedido, 'Cancelado')
                                    }
                                >
                                    Cancelar pedido
                                </button>
                            </div>
                        )}
                    </div>
                );
            })}

            {modal && (
                <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="titulo-justificativa"
                        className="ifrj-card w-full max-w-md p-5 space-y-4"
                    >
                        <h2
                            id="titulo-justificativa"
                            className="font-extrabold text-lg text-[#0F3D20]"
                        >
                            {modal.status === 'Recusado'
                                ? 'Recusar pedido'
                                : 'Cancelar pedido'}
                        </h2>

                        <p className="text-sm text-[#4A5550]">
                            Informe obrigatoriamente o motivo.
                            O comprador poderá visualizar a justificativa.
                        </p>

                        <label
                            htmlFor="motivo-pedido"
                            className="ifrj-label"
                        >
                            Justificativa *
                        </label>

                        <textarea
                            id="motivo-pedido"
                            className="ifrj-input"
                            rows={4}
                            maxLength={2000}
                            value={justificativa}
                            onChange={(e) =>
                                setJustificativa(e.target.value)
                            }
                            placeholder="Descreva o motivo..."
                        />

                        <div className="flex flex-wrap gap-2">
                            <button
                                type="button"
                                className="ifrj-btn-secondary"
                                onClick={() => {
                                    setModal(null);
                                    setJustificativa('');
                                }}
                            >
                                Voltar
                            </button>

                            <button
                                type="button"
                                className="ifrj-btn-danger"
                                disabled={
                                    !justificativa.trim() ||
                                    atualizando === modal.pedido.id
                                }
                                onClick={() =>
                                    alterarStatus(
                                        modal.pedido.id,
                                        modal.status,
                                        justificativa.trim()
                                    )
                                }
                            >
                                Confirmar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
