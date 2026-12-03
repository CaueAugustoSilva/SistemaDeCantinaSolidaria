
import { useCallback, useEffect, useState } from 'react';
import {
    ShoppingBag,
    RefreshCw,
    CalendarDays,
    Clock3,
    AlertCircle,
    CheckCircle2
} from 'lucide-react';

import { apiRequest } from '../services/api';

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

const etapas = [
    'Pendente',
    'Aceito',
    'Em Preparo',
    'Pronto para Retirada',
    'Entregue'
];

export default function MeusPedidosPage() {
    const [pedidos, setPedidos] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');

    const carregarPedidos = useCallback(
        async (mostrarCarregamento = false) => {
            if (mostrarCarregamento) setCarregando(true);

            try {
                const resposta = await apiRequest('/pedidos/meus');
                setPedidos(resposta.pedidos || []);
                setErro('');
            } catch (err) {
                setErro(
                    err.message || 'Erro ao buscar pedidos.'
                );
            } finally {
                setCarregando(false);
            }
        }, []
    );

    useEffect(() => {
        carregarPedidos(true);

        // Atualização periódica do acompanhamento.
        const intervalo = setInterval(() => {
            if (!document.hidden) carregarPedidos();
        }, 5000);

        return () => clearInterval(intervalo);
    }, [carregarPedidos]);

    const ativos = pedidos.filter(
        (pedido) => ![
            'Entregue',
            'Recusado',
            'Cancelado'
        ].includes(pedido.status)
    );

    const historico = pedidos.filter(
        (pedido) => [
            'Entregue',
            'Recusado',
            'Cancelado'
        ].includes(pedido.status)
    );

    function renderizarPedido(pedido) {
        const recusado = [
            'Recusado',
            'Cancelado'
        ].includes(pedido.status);

        const etapaAtual = etapas.indexOf(pedido.status);

        return (
            <article
                key={pedido.id}
                className="ifrj-card p-5 space-y-4"
            >
                <div className="flex flex-wrap justify-between gap-2">
                    <div>
                        <h3 className="font-extrabold text-[#0F3D20]">
                            Pedido #{pedido.id.slice(0, 8)}
                        </h3>

                        <p className="text-xs text-[#4A5550] mt-1">
                            Vendedor: {pedido.vendedor_nome}
                        </p>
                    </div>

                    <span
                        className={`rounded-full px-3 py-1 text-xs font-bold self-start ${cores[pedido.status] || 'bg-gray-100'
                            }`}
                    >
                        {pedido.status}
                    </span>
                </div>

                <div className="rounded-xl bg-[#F4F6F5] p-3 space-y-2">
                    <p className="text-sm flex items-center gap-2">
                        <CalendarDays size={16} />
                        Retirada: {formatarData(pedido.data_retirada)}
                    </p>

                    {pedido.faixa_horario && (
                        <p className="text-sm flex items-center gap-2">
                            <Clock3 size={16} />
                            Horário: {pedido.faixa_horario}
                        </p>
                    )}
                </div>

                {!recusado && (
                    <div>
                        <p className="text-xs font-bold text-[#4A5550] mb-2">
                            Acompanhamento do pedido
                        </p>

                        <div className="grid grid-cols-5 gap-1.5">
                            {etapas.map((etapa, indice) => (
                                <div
                                    key={etapa}
                                    className="min-w-0 text-center"
                                >
                                    <div
                                        className={`h-2 rounded-full ${indice <= etapaAtual
                                            ? 'bg-[#1B6B38]'
                                            : 'bg-[#D5DDD8]'
                                            }`}
                                    />

                                    <p className="mt-2 text-[10px] text-[#4A5550] break-words">
                                        {etapa}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div className="space-y-2">
                    <h4 className="font-bold text-sm">
                        Produtos
                    </h4>

                    {pedido.itens?.map((item) => (
                        <div
                            key={item.id}
                            className="flex justify-between gap-3 border-b border-[#D5DDD8] pb-2 text-sm"
                        >
                            <div>
                                <p className="font-semibold">
                                    {item.quantidade}x {item.nome_produto}
                                </p>

                                <p className="text-xs text-[#4A5550]">
                                    {moeda(item.preco_unitario_registrado)}
                                    {' '}por unidade
                                </p>
                            </div>

                            <span className="font-semibold">
                                {moeda(item.subtotal)}
                            </span>
                        </div>
                    ))}
                </div>

                {pedido.observacoes && (
                    <div className="rounded-xl bg-[#E8F5EC] p-3">
                        <p className="text-xs font-bold text-[#0F3D20]">
                            Observações
                        </p>

                        <p className="text-sm mt-1 whitespace-pre-wrap">
                            {pedido.observacoes}
                        </p>
                    </div>
                )}

                {recusado && (
                    <div className="rounded-xl bg-[#FDECEC] p-3">
                        <p className="font-bold text-sm text-[#C8102E] flex gap-2">
                            <AlertCircle size={17} />
                            Pedido {pedido.status.toLowerCase()}
                        </p>

                        <p className="text-sm mt-2 whitespace-pre-wrap">
                            <strong>Motivo:</strong>{' '}
                            {pedido.motivo_cancelamento ||
                                'Motivo não informado.'}
                        </p>
                    </div>
                )}

                {pedido.status === 'Entregue' && (
                    <div className="rounded-xl bg-[#E8F5EC] p-3">
                        <p className="font-semibold text-sm text-[#0F3D20] flex gap-2">
                            <CheckCircle2 size={17} />
                            Pedido entregue com sucesso!
                        </p>
                    </div>
                )}

                {pedido.status === 'Pendente' && (
                    <p className="text-xs text-[#4A5550]">
                        A reserva depende da confirmação do vendedor.
                    </p>
                )}

                <div className="flex justify-between items-center border-t border-[#D5DDD8] pt-3">
                    <span className="font-bold text-sm">
                        Total registrado
                    </span>

                    <span className="text-lg font-extrabold text-[#1B6B38]">
                        {moeda(pedido.valor_total)}
                    </span>
                </div>
            </article>
        );
    }

    return (
        <div className="space-y-5">
            <div className="rounded-2xl bg-gradient-to-r from-[#0F3D20] to-[#1B6B38] text-white p-5">
                <h1 className="text-xl font-extrabold flex items-center gap-2">
                    <ShoppingBag size={22} />
                    Meus pedidos
                </h1>

                <p className="text-sm text-emerald-100 mt-1">
                    Acompanhe suas encomendas e consulte
                    seu histórico de compras.
                </p>
            </div>

            <button
                type="button"
                onClick={() => carregarPedidos(true)}
                disabled={carregando}
                className="ifrj-btn-secondary"
            >
                <RefreshCw size={16} />
                Atualizar
            </button>

            {erro && (
                <div
                    role="alert"
                    className="p-3 rounded-xl bg-[#FDECEC] text-[#C8102E] text-sm"
                >
                    {erro}
                </div>
            )}

            {carregando && (
                <p className="text-sm text-[#4A5550]">
                    Carregando seus pedidos...
                </p>
            )}

            {!carregando && !erro && pedidos.length === 0 && (
                <div className="ifrj-card p-8 text-center">
                    <ShoppingBag
                        size={35}
                        className="mx-auto text-[#1B6B38] mb-3"
                    />

                    <p className="font-bold">
                        Você ainda não realizou pedidos.
                    </p>

                    <p className="text-sm text-[#4A5550] mt-2">
                        Explore a vitrine e faça sua primeira encomenda!
                    </p>
                </div>
            )}

            {ativos.length > 0 && (
                <section className="space-y-4">
                    <h2 className="font-extrabold text-lg">
                        Pedidos em andamento ({ativos.length})
                    </h2>

                    {ativos.map(renderizarPedido)}
                </section>
            )}

            {historico.length > 0 && (
                <section className="space-y-4">
                    <h2 className="font-extrabold text-lg">
                        Histórico ({historico.length})
                    </h2>

                    {historico.map(renderizarPedido)}
                </section>
            )}
        </div>
    );
}
