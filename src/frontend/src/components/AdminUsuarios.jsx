import { useEffect, useState } from 'react';
import {
    Search,
    UserCheck,
    UserX,
    AlertCircle,
    CheckCircle2
} from 'lucide-react';

import { apiRequest } from '../services/api';

const VINCULOS = {
    estudante: 'Estudante',
    docente: 'Docente',
    tecnico_administrativo: 'Técnico-Administrativo',
    terceirizado: 'Terceirizado'
};

const PAPEIS = {
    comprador: 'Comprador',
    vendedor: 'Vendedor',
    ambos: 'Comprador e Vendedor',
    admin: 'Administrador'
};

export default function AdminUsuarios() {
    const [usuarios, setUsuarios] = useState([]);
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState('');
    const [sucesso, setSucesso] = useState('');
    const [busca, setBusca] = useState('');
    const [termo, setTermo] = useState('');
    const [situacao, setSituacao] = useState('todos');
    const [versao, setVersao] = useState(0);
    const [confirmando, setConfirmando] = useState(null);
    const [processando, setProcessando] = useState(null);

    useEffect(() => {
        let ativo = true;

        async function buscarUsuarios() {
            try {
                const params = new URLSearchParams({
                    situacao,
                    busca: termo
                });

                const dados = await apiRequest(
                    `/admin/usuarios?${params.toString()}`
                );

                if (!ativo) return;

                setUsuarios(dados || []);
                setErro('');
            } catch (err) {
                if (!ativo) return;

                setErro(
                    err.message || 'Erro ao carregar usuários.'
                );
            } finally {
                if (ativo) setCarregando(false);
            }
        }

        buscarUsuarios();

        return () => {
            ativo = false;
        };
    }, [situacao, termo, versao]);

    function pesquisar(evento) {
        evento.preventDefault();
        setCarregando(true);
        setTermo(busca.trim());
        setVersao((v) => v + 1);
    }

    function mudarSituacao(valor) {
        setCarregando(true);
        setSituacao(valor);
    }

    async function alterarConta(usuario, acao) {
        setProcessando(usuario.id);
        setErro('');
        setSucesso('');

        try {
            const resposta = await apiRequest(
                `/admin/usuarios/${usuario.id}/${acao}`,
                { method: 'PATCH' }
            );

            setSucesso(`${resposta.mensagem} (${usuario.nome})`);
            setConfirmando(null);
            setVersao((v) => v + 1);
        } catch (err) {
            setErro(
                err.message || 'Erro ao atualizar a conta.'
            );
        } finally {
            setProcessando(null);
        }
    }

    return (
        <div className="space-y-4">

            <form
                onSubmit={pesquisar}
                className="ifrj-card p-4 space-y-3"
            >
                <div>
                    <label
                        htmlFor="busca-usuario"
                        className="ifrj-label"
                    >
                        Buscar por nome ou e-mail
                    </label>

                    <div className="flex gap-2">
                        <input
                            id="busca-usuario"
                            type="text"
                            className="ifrj-input"
                            maxLength={120}
                            value={busca}
                            onChange={(e) => setBusca(e.target.value)}
                            placeholder="Ex: maria@..."
                        />

                        <button
                            type="submit"
                            className="ifrj-btn-primary"
                        >
                            <Search size={16} />
                            Buscar
                        </button>
                    </div>
                </div>

                <div>
                    <label
                        htmlFor="situacao-usuario"
                        className="ifrj-label"
                    >
                        Situação da conta
                    </label>

                    <select
                        id="situacao-usuario"
                        className="ifrj-input"
                        value={situacao}
                        onChange={(e) => mudarSituacao(e.target.value)}
                    >
                        <option value="todos">Todas</option>
                        <option value="ativos">Ativas</option>
                        <option value="suspensos">Suspensas</option>
                    </select>
                </div>
            </form>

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

            {carregando && (
                <p className="text-sm text-[#4A5550]">
                    Carregando usuários...
                </p>
            )}

            {!carregando && !erro && usuarios.length === 0 && (
                <div className="ifrj-card p-6 text-center text-sm text-[#4A5550]">
                    Nenhum usuário encontrado.
                </div>
            )}

            {usuarios.map((usuario) => (
                <div
                    key={usuario.id}
                    className="ifrj-card p-4 space-y-3"
                >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                            <p className="font-bold text-[#0F3D20] break-words">
                                {usuario.nome}
                            </p>

                            <p className="text-xs text-[#4A5550] break-all">
                                {usuario.email}
                            </p>
                        </div>

                        <span
                            className={`rounded-full px-3 py-1 text-xs font-bold ${usuario.ativo
                                ? 'bg-green-100 text-green-800'
                                : 'bg-red-100 text-red-800'
                                }`}
                        >
                            {usuario.ativo ? 'Ativa' : 'Suspensa'}
                        </span>
                    </div>

                    <p className="text-xs text-[#4A5550]">
                        {PAPEIS[usuario.papel] || usuario.papel}
                        {' · '}
                        {VINCULOS[usuario.vinculo] || usuario.vinculo}
                        {' · '}
                        Campus {usuario.campus}
                    </p>

                    {usuario.papel === 'admin' ? (
                        <p className="text-xs text-[#4A5550]">
                            Contas administrativas não podem ser
                            suspensas por aqui.
                        </p>
                    ) : usuario.ativo ? (
                        confirmando === usuario.id ? (
                            <div className="rounded-xl bg-[#FDECEC] p-3 space-y-2">
                                <p className="text-sm text-[#C8102E] font-semibold">
                                    Suspender a conta de {usuario.nome}?
                                    O acesso será bloqueado e os pedidos
                                    e vendas anteriores serão preservados.
                                </p>

                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        className="ifrj-btn-secondary"
                                        disabled={processando === usuario.id}
                                        onClick={() => setConfirmando(null)}
                                    >
                                        Voltar
                                    </button>

                                    <button
                                        type="button"
                                        className="ifrj-btn-danger"
                                        disabled={processando === usuario.id}
                                        onClick={() =>
                                            alterarConta(usuario, 'suspender')
                                        }
                                    >
                                        {processando === usuario.id
                                            ? 'Suspendendo...'
                                            : 'Confirmar suspensão'}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <button
                                type="button"
                                className="ifrj-btn-danger"
                                onClick={() => {
                                    setSucesso('');
                                    setConfirmando(usuario.id);
                                }}
                            >
                                <UserX size={15} />
                                Suspender conta
                            </button>
                        )
                    ) : (
                        <button
                            type="button"
                            className="ifrj-btn-primary"
                            disabled={processando === usuario.id}
                            onClick={() =>
                                alterarConta(usuario, 'reativar')
                            }
                        >
                            <UserCheck size={15} />
                            {processando === usuario.id
                                ? 'Reativando...'
                                : 'Reativar conta'}
                        </button>
                    )}
                </div>
            ))}
        </div>
    );
}
