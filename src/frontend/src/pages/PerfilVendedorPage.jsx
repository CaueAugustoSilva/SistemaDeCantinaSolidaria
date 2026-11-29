import { useEffect, useState } from 'react';
import { Store, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest } from '../services/api';

export default function PerfilVendedorPage({ usuario, onAtualizarUsuario }) {
  const [apresentacao, setApresentacao] = useState('');
  const [turnosHabituais, setTurnosHabituais] = useState('');
  const [chavePix, setChavePix] = useState('');

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  useEffect(() => {
    async function carregarPerfil() {
      try {
        setCarregando(true);
        const dados = await apiRequest('/vendedores/perfil');
        setApresentacao(dados.apresentacao || '');
        setTurnosHabituais(dados.turnos_habituais || '');
        setChavePix(dados.chave_pix || '');
      } catch (err) {
        setErro(err.message || 'Erro ao carregar dados comerciais.');
      } finally {
        setCarregando(false);
      }
    }

    carregarPerfil();
  }, []);

  async function handleSalvar(e) {
    e.preventDefault();
    setErro('');
    setSucesso('');

    try {
      setSalvando(true);
      await apiRequest('/vendedores/perfil', {
        method: 'PUT',
        body: JSON.stringify({
          apresentacao: apresentacao.trim(),
          turnos_habituais: turnosHabituais.trim(),
          chave_pix: chavePix.trim() || null,
        }),
      });
      setSucesso('Perfil comercial atualizado com sucesso!');
      if (onAtualizarUsuario) {
        onAtualizarUsuario({ ...usuario });
      }
    } catch (err) {
      setErro(err.message || 'Não foi possível atualizar o perfil comercial.');
    } finally {
      setSalvando(false);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-extrabold text-[#0F3D20] flex items-center gap-2">
          <Store size={20} className="text-[#1B6B38]" />
          Perfil Comercial do Vendedor
        </h1>
        <p className="text-xs sm:text-sm text-[#4A5550] mt-1">
          Configure sua apresentação, os turnos em que costuma estar no campus e sua chave Pix opcional (RF14).
        </p>
      </div>

      {erro && (
        <div role="alert" className="p-3.5 rounded-xl bg-[#FDECEC] border border-[#F5C2C9] text-[#C8102E] text-xs font-medium flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      {sucesso && (
        <div role="status" className="p-3.5 rounded-xl bg-[#E8F5EC] border border-[#1B6B38]/30 text-[#1B6B38] text-xs font-medium flex items-center gap-2">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{sucesso}</span>
        </div>
      )}

      {carregando ? (
        <div className="ifrj-card p-6 text-center text-xs text-[#4A5550]">
          Carregando perfil comercial...
        </div>
      ) : (
        <form onSubmit={handleSalvar} className="ifrj-card p-4 sm:p-6 space-y-4">
          <div>
            <label htmlFor="perf-apresentacao" className="ifrj-label">
              Apresentação da sua banca / produção *
            </label>
            <textarea
              id="perf-apresentacao"
              rows={3}
              required
              value={apresentacao}
              onChange={(e) => setApresentacao(e.target.value)}
              placeholder="Conte aos compradores o que você produz e onde costuma entregar no campus..."
              className="ifrj-input resize-y"
            />
          </div>

          <div>
            <label htmlFor="perf-turnos" className="ifrj-label">
              Turnos habituais no Campus {usuario.campus} *
            </label>
            <input
              id="perf-turnos"
              type="text"
              required
              value={turnosHabituais}
              onChange={(e) => setTurnosHabituais(e.target.value)}
              placeholder="Ex: Segunda a Quinta — Intervalos da Manhã e Tarde"
              className="ifrj-input"
            />
          </div>

          <div>
            <label htmlFor="perf-pix" className="ifrj-label">
              Chave Pix para pagamento direto (opcional — RN07)
            </label>
            <input
              id="perf-pix"
              type="text"
              value={chavePix}
              onChange={(e) => setChavePix(e.target.value)}
              placeholder="CPF, telefone, e-mail ou chave aleatória"
              className="ifrj-input"
            />
            <p className="text-[11px] text-[#4A5550] mt-1">
              O sistema não intermedia transferências; a chave é exibida apenas como orientação ao comprador.
            </p>
          </div>

          <button type="submit" disabled={salvando} className="ifrj-btn-primary w-full sm:w-auto">
            {salvando ? 'Salvando...' : 'Salvar Perfil Comercial'}
          </button>
        </form>
      )}
    </div>
  );
}