import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    BookOpen,
    RefreshCw,
    AlertCircle,
    CalendarDays,
    Users
} from 'lucide-react';

import { apiRequest } from '../services/api';

const formatarData = (data) => {
    if (!data) return '-';

    return new Date(
        `${data.slice(0, 10)}T12:00:00`
    ).toLocaleDateString('pt-BR');
};

export default function RegrasPage({ publico = false }) {
    const [regras, setRegras] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');
    const [versao, setVersao] = useState(0);

    useEffect(() => {
        let ativo = true;

        async function buscarRegras() {
            try {
                const dados = await apiRequest('/regras');

                if (!ativo) return;

                setRegras(dados || []);
                setErro('');
            } catch (err) {
                if (!ativo) return;

                setErro(
                    err.message || 'Erro ao carregar as regras.'
                );
            } finally {
                if (ativo) setCarregando(false);
            }
        }

        buscarRegras();

        return () => {
            ativo = false;
        };
    }, [versao]);

    function atualizar() {
        setCarregando(true);
        setVersao((v) => v + 1);
    }

    const conteudo = (
        <div className="space-y-5">

            <div className="rounded-2xl bg-gradient-to-r from-[#0F3D20] to-[#1B6B38] text-white p-5">
                <h1 className="text-xl font-extrabold flex items-center gap-2">
                    <BookOpen size={22} />
                    Regras e orientações
                </h1>

                <p className="text-sm text-emerald-100 mt-1">
                    Condições de participação e orientações gerais
                    divulgadas pela administração da Cantina Solidária.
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
                    Carregando regras...
                </p>
            )}

            {!carregando && !erro && regras.length === 0 && (
                <div className="ifrj-card p-8 text-center">
                    <BookOpen
                        size={35}
                        className="mx-auto text-[#1B6B38] mb-3"
                    />
                    <p className="font-semibold">
                        Nenhuma regra publicada ainda.
                    </p>
                    <p className="text-sm text-[#4A5550]">
                        Assim que a administração publicar orientações,
                        elas aparecerão aqui.
                    </p>
                </div>
            )}

            {regras.map((regra) => (
                <article
                    key={regra.id}
                    className="ifrj-card p-5 space-y-3"
                >
                    <h2 className="font-extrabold text-[#0F3D20]">
                        {regra.titulo}
                    </h2>

                    <p className="text-sm whitespace-pre-wrap">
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
