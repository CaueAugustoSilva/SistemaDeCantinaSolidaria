import { useState } from 'react';
import { Store, ArrowRight, CheckCircle2, AlertCircle } from 'lucide-react';
import { apiRequest } from '../services/api';

export default function AreaCompradorPage({ usuario, onAtualizarUsuario, onIrParaPainelVendedor }) {
  const [expandido, setExpandido] = useState(false);
  const [apresentacao, setApresentacao] = useState('');
  const [turnosHabituais, setTurnosHabituais] = useState('');
  const [chavePix, setChavePix] = useState('');

  const [ativando, setAtivando] = useState(false);
  const [erro, setErro] = useState('');

  if (usuario.papel !== 'comprador') {
    return null;
  }

  async function handleAtivarVendedor(e) {
    e.preventDefault();
    setErro('');

    try {
      setAtivando(true);
      await apiRequest('/vendedores/ativar', {
        method: 'POST',
        body: JSON.stringify({
          apresentacao: apresentacao.trim(),
          turnos_habituais: turnosHabituais.trim(),
          chave_pix: chavePix.trim() || null,
        }),
      });

      const atualizado = { ...usuario, papel: 'ambos' };
      onAtualizarUsuario(atualizado);
      if (onIrParaPainelVendedor) {
        onIrParaPainelVendedor();
      }
    } catch (err) {
      setErro(err.message || 'Erro ao ativar o perfil de vendedor.');
    } finally {
      setAtivando(false);
    }
  }

  return (
    <section aria-label="Ativar perfil comercial" className="ifrj-card p-5 border-[#1B6B38]/30 bg-[#E8F5EC]/50 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <h2 className="text-sm sm:text-base font-bold text-[#0F3D20] flex items-center gap-2">
            <Store size={18} className="text-[#1B6B38]" />
            Quer vender seus alimentos ou bebidas no IFRJ?
          </h2>
          <p className="text-xs text-[#4A5550]">
            Ative seu perfil de vendedor a qualquer momento sem perder sua conta de comprador (RF14).
          </p>
        </div>

        {!expandido && (
          <button
            type="button"
            onClick={() => setExpandido(true)}
            className="ifrj-btn-primary shrink-0 text-xs"
          >
            Ativar Perfil de Vendedor
            <ArrowRight size={14} />
          </button>
        )}
      </div>

      {erro && (
        <div role="alert" className="p-3 rounded-xl bg-[#FDECEC] border border-[#F5C2C9] text-[#C8102E] text-xs font-medium flex items-center gap-2">
          <AlertCircle size={15} className="shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      {expandido && (
        <form onSubmit={handleAtivarVendedor} className="bg-white rounded-xl border border-[#D5DDD8] p-4 space-y-3">
          <div>
            <label htmlFor="ativar-apresentacao" className="ifrj-label">
              O que você pretende comercializar? *
            </label>
            <textarea
              id="ativar-apresentacao"
              rows={2}
              required
              value={apresentacao}
              onChange={(e) => setApresentacao(e.target.value)}
              placeholder="Ex: Trufas, salgados assados e sucos naturais"
              className="ifrj-input"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="ativar-turnos" className="ifrj-label">
                Turnos habituais no campus *
              </label>
              <input
                id="ativar-turnos"
                type="text"
                required
                value={turnosHabituais}
                onChange={(e) => setTurnosHabituais(e.target.value)}
                placeholder="Ex: Manhã e Tarde"
                className="ifrj-input"
              />
            </div>

            <div>
              <label htmlFor="ativar-pix" className="ifrj-label">
                Chave Pix (opcional)
              </label>
              <input
                id="ativar-pix"
                type="text"
                value={chavePix}
                onChange={(e) => setChavePix(e.target.value)}
                placeholder="Opcional"
                className="ifrj-input"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setExpandido(false)}
              className="ifrj-btn-secondary text-xs"
            >
              Cancelar
            </button>
            <button type="submit" disabled={ativando} className="ifrj-btn-primary text-xs">
              <CheckCircle2 size={14} />
              {ativando ? 'Ativando...' : 'Confirmar e Abrir Painel'}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}