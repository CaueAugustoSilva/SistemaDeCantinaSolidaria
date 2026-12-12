import { useEffect, useState } from 'react';
import {
    LayoutDashboard,
    RefreshCw,
    AlertCircle,
    Wallet,
    BadgeCheck,
    ClipboardList
} from 'lucide-react';

import { apiRequest } from '../services/api';

const moeda = (valor) =>
    Number(valor).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
    });

const STATUS_PEDIDO = [
    'Pendente',
    'Aceito',
    'Em Preparo',
    'Pronto para Retirada',
    'Entregue',
    'Recusado',
    'Cancelado'
];

const cores = {
    Pendente: 'bg-yellow-100 text-yellow-800',
    Aceito: 'bg-blue-100 text-blue-800',
    'Em Preparo': 'bg-orange-100 text-orange-800',
    'Pronto para Retirada': 'bg-emerald-100 text-emerald-800',
    Entregue: 'bg-green-100 text-green-800',
    Recusado: 'bg-red-100 text-red-800',
    Cancelado: 'bg-gray-200 text-gray-700'
};

export default function ResumoVendedorPage() {
    const [resumo, setResumo] = useState(null);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');

    const [versao, setVersao] = useState(0);

    useEffect(() => {
        let ativo = true;

        async function buscarResumo() {
            try {
                const dados = await apiRequest('/vendedores/resumo');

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

        buscarResumo();

        return () => {
            ativo = false;
        };
    }, [versao]);

    function atualizar() {
        setCarregando(true);
        setVersao((v) => v + 1);
    }

    return (
        <div className="space-y-5">

            <div className="rounded-2xl bg-gradient-to-r from-[#0F3D20] to-[#1B6B38] text-white p-5">
                <h1 className="text-xl font-extrabold flex items-center gap-2">
                    <LayoutDashboard size={22} />
                    Resumo de vendas
                </h1>

                <p className="text-sm text-emerald-100 mt-1">
                    Acompanhe seus pedidos, as vendas concluídas
                    e a receita efetivamente recebida.
                </p>
            </div>

            <button
                type="button"
                onClick={atualizar}
                disabled={carregando}
                className="ifrj-btn-secondary"
            >
                <RefreshCw size={16} />
                Atualizar resumo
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

            {carregando && !resumo && (
                <p className="text-sm text-[#4A5550]">
                    Carregando resumo...
                </p>
            )}

            {resumo && (
                <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="ifrj-card p-4 sm:col-span-3 border-l-4 border-[#1B6B38]">
                            <p className="text-xs font-bold text-[#4A5550] flex items-center gap-2">
                                <Wallet size={15} />
                                Receita recebida
                            </p>

                            <p className="text-3xl font-extrabold text-[#1B6B38] mt-1">
                                {moeda(resumo.receita_recebida)}
                            </p>

                            <p className="text-xs text-[#4A5550] mt-1">
                                Soma apenas das vendas consolidadas.
                            </p>
                        </div>

                        <div className="ifrj-card p-4 sm:col-span-3 grid grid-cols-2 gap-3">
                            <div>
                                <p className="text-xs font-bold text-[#4A5550] flex items-center gap-2">
                                    <BadgeCheck size={15} />
                                    Vendas concluídas
                                </p>

                                <p className="text-2xl font-extrabold text-[#0F3D20] mt-1">
                                    {resumo.vendas_concluidas}
                                </p>
                            </div>

                            <div>
                                <p className="text-xs font-bold text-[#4A5550] flex items-center gap-2">
                                    <ClipboardList size={15} />
                                    Total de pedidos
                                </p>

                                <p className="text-2xl font-extrabold text-[#0F3D20] mt-1">
                                    {resumo.total_pedidos}
                                </p>
                            </div>
                        </div>
                    </div>

                    <div>
                        <h2 className="font-bold text-sm mb-2 text-[#0F3D20]">
                            Pedidos por situação
                        </h2>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                            {STATUS_PEDIDO.map((status) => (
                                <div
                                    key={status}
                                    className="ifrj-card p-3 text-center"
                                >
                                    <p className="text-2xl font-extrabold text-[#1B6B38]">
                                        {resumo.pedidos_por_status?.[status] ?? 0}
                                    </p>

                                    <span
                                        className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-bold mt-1 ${cores[status]}`}
                                    >
                                        {status}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
