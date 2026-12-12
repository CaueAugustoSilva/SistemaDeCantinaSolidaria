import { useEffect, useState } from 'react';
import {
    Pencil,
    Send,
    AlertCircle,
    CheckCircle2
} from 'lucide-react';

import { apiRequest } from '../services/api';

const PUBLICOS = ['Todos', 'Compradores', 'Vendedores'];

const FORM_VAZIO = {
    id: null,
    titulo: '',
    descricao: '',
    publico_alvo: 'Todos'
};

const formatarData = (data) => {
    if (!data) return '-';

    return new Date(
        `${data.slice(0, 10)}T12:00:00`
    ).toLocaleDateString('pt-BR');
};

export default function AdminRegras() {
    const [regras, setRegras] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');
    const [sucesso, setSucesso] = useState('');
    const [form, setForm] = useState(FORM_VAZIO);
    const [salvando, setSalvando] = useState(false);
    const [versao, setVersao] = useState(0);

    useEffect(() => {
        let ativo = true;

        async function buscarRegras() {
            try {
                const dados = await apiRequest('/regras');

                if (!ativo) return;

                setRegras(dados || []);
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

    function alterarCampo(campo, valor) {
        setForm((atual) => ({ ...atual, [campo]: valor }));
    }

    function editar(regra) {
        setErro('');
        setSucesso('');
        setForm({
            id: regra.id,
            titulo: regra.titulo,
            descricao: regra.descricao,
            publico_alvo: regra.publico_alvo
        });

        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    function cancelarEdicao() {
        setForm(FORM_VAZIO);
        setErro('');
    }

    async function salvar(evento) {
        evento.preventDefault();
        setErro('');
        setSucesso('');

        const titulo = form.titulo.trim();
        const descricao = form.descricao.trim();

        if (titulo.length < 3) {
            setErro('Informe um título com ao menos 3 caracteres.');
            return;
        }

        if (descricao.length < 3) {
            setErro(
                'Informe uma descrição com ao menos 3 caracteres.'
            );
            return;
        }

        const editando = Boolean(form.id);
        setSalvando(true);

        try {
            await apiRequest(
                editando ? `/regras/${form.id}` : '/regras',
                {
                    method: editando ? 'PUT' : 'POST',
                    body: JSON.stringify({
                        titulo,
                        descricao,
                        publico_alvo: form.publico_alvo
                    })
                }
            );

            setSucesso(
                editando
                    ? 'Orientação atualizada com sucesso.'
                    : 'Orientação publicada com sucesso.'
            );
            setForm(FORM_VAZIO);
            setVersao((v) => v + 1);
        } catch (err) {
            setErro(err.message || 'Erro ao salvar a orientação.');
        } finally {
            setSalvando(false);
        }
    }

    return (
        <div className="space-y-4">

            <form
                onSubmit={salvar}
                className="ifrj-card p-4 space-y-3"
            >
                <h2 className="font-extrabold text-[#0F3D20]">
                    {form.id
                        ? 'Editar orientação'
                        : 'Publicar nova orientação'}
                </h2>

                <div>
                    <label
                        htmlFor="regra-titulo"
                        className="ifrj-label"
                    >
                        Título *
                    </label>

                    <input
                        id="regra-titulo"
                        type="text"
                        className="ifrj-input"
                        maxLength={150}
                        value={form.titulo}
                        onChange={(e) =>
                            alterarCampo('titulo', e.target.value)
                        }
                        placeholder="Ex: Horário de retirada"
                    />
                </div>

                <div>
                    <label
                        htmlFor="regra-descricao"
                        className="ifrj-label"
                    >
                        Descrição *
                    </label>

                    <textarea
                        id="regra-descricao"
                        className="ifrj-input"
                        rows={5}
                        maxLength={5000}
                        value={form.descricao}
                        onChange={(e) =>
                            alterarCampo('descricao', e.target.value)
                        }
                        placeholder="Descreva a regra ou orientação..."
                    />
                </div>

                <div>
                    <label
                        htmlFor="regra-publico"
                        className="ifrj-label"
                    >
                        Público-alvo
                    </label>

                    <select
                        id="regra-publico"
                        className="ifrj-input"
                        value={form.publico_alvo}
                        onChange={(e) =>
                            alterarCampo('publico_alvo', e.target.value)
                        }
                    >
                        {PUBLICOS.map((publico) => (
                            <option key={publico} value={publico}>
                                {publico}
                            </option>
                        ))}
                    </select>
                </div>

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
                    <div
                        role="status"
                        className="p-3 rounded-xl bg-[#E8F5EC] text-[#0F3D20] text-sm flex gap-2"
                    >
                        <CheckCircle2 size={18} />
                        {sucesso}
                    </div>
                )}

                <div className="flex flex-wrap gap-2">
                    {form.id && (
                        <button
                            type="button"
                            className="ifrj-btn-secondary"
                            disabled={salvando}
                            onClick={cancelarEdicao}
                        >
                            Cancelar edição
                        </button>
                    )}

                    <button
                        type="submit"
                        className="ifrj-btn-primary"
                        disabled={salvando}
                    >
                        <Send size={15} />
                        {salvando
                            ? 'Salvando...'
                            : form.id
                                ? 'Salvar alterações'
                                : 'Publicar'}
                    </button>
                </div>
            </form>

            <div>
                <h2 className="font-bold text-sm mb-2 text-[#0F3D20]">
                    Orientações publicadas
                </h2>

                <p className="text-xs text-[#4A5550] mb-3">
                    A edição mantém a data da publicação original.
                </p>

                {carregando && (
                    <p className="text-sm text-[#4A5550]">
                        Carregando...
                    </p>
                )}

                {!carregando && regras.length === 0 && (
                    <div className="ifrj-card p-6 text-center text-sm text-[#4A5550]">
                        Nenhuma orientação publicada ainda.
                    </div>
                )}

                <div className="space-y-3">
                    {regras.map((regra) => (
                        <div
                            key={regra.id}
                            className="ifrj-card p-4 space-y-2"
                        >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <h3 className="font-bold text-[#0F3D20]">
                                    {regra.titulo}
                                </h3>

                                <span className="rounded-full bg-[#E8F5EC] text-[#0F3D20] px-2 py-0.5 text-[11px] font-bold">
                                    {regra.publico_alvo}
                                </span>
                            </div>

                            <p className="text-sm whitespace-pre-wrap">
                                {regra.descricao}
                            </p>

                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-xs text-[#4A5550]">
                                    Publicado em{' '}
                                    {formatarData(regra.data_publicacao)}
                                </span>

                                <button
                                    type="button"
                                    className="ifrj-btn-secondary"
                                    onClick={() => editar(regra)}
                                >
                                    <Pencil size={14} />
                                    Editar
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
