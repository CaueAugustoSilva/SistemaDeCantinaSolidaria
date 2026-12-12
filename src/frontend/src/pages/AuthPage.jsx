import { useState } from 'react';
import { Link } from 'react-router-dom';
import { LogIn, UserPlus, Store, ShoppingBag, Users, AlertCircle, CheckCircle2 } from 'lucide-react';
import {
  apiRequest,
  salvarSessao
} from '../services/api';

const CADASTRO_INICIAL = {
  nome: '',
  email: '',
  senha: '',
  vinculo: 'estudante',
  campus: 'Niterói',
  telefone: '',
  papel: 'comprador',
  apresentacao: '',
  turnos_habituais: '',
  chave_pix: '',
};

export default function AuthPage({ onAutenticado }) {
  const [modo, setModo] = useState('login'); // 'login' | 'cadastro'
  const [emailLogin, setEmailLogin] = useState('');
  const [senhaLogin, setSenhaLogin] = useState('');
  const [cadastro, setCadastro] = useState(CADASTRO_INICIAL);

  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');
  const [aviso, setAviso] = useState('');

  const incluiVendedor = cadastro.papel === 'vendedor' || cadastro.papel === 'ambos';

  function handleCadastroChange(e) {
    const { name, value } = e.target;
    setCadastro((prev) => ({ ...prev, [name]: value }));
  }

  async function handleLogin(e) {
    e.preventDefault();
    setErro('');
    setAviso('');

    try {
      setCarregando(true);
      const res = await apiRequest('/usuarios/login', {
        method: 'POST',
        body: JSON.stringify({
          email: emailLogin.trim(),
          senha: senhaLogin,
        }),
      });
      salvarSessao(res);
      onAutenticado(res.usuario);
    } catch (err) {
      setErro(err.message || 'Não foi possível entrar. Verifique seus dados.');
    } finally {
      setCarregando(false);
    }
  }

  async function handleCadastro(e) {
    e.preventDefault();
    setErro('');
    setAviso('');

    try {
      setCarregando(true);
      await apiRequest('/usuarios/cadastro', {
        method: 'POST',
        body: JSON.stringify({
          ...cadastro,
          nome: cadastro.nome.trim(),
          email: cadastro.email.trim(),
          telefone: cadastro.telefone.trim(),
          chave_pix: cadastro.chave_pix.trim() || null,
        }),
      });

      // Autentica automaticamente após o cadastro bem-sucedido
      const loginRes = await apiRequest('/usuarios/login', {
        method: 'POST',
        body: JSON.stringify({
          email: cadastro.email.trim(),
          senha: cadastro.senha,
        }),
      });
      salvarSessao(loginRes);
      onAutenticado(loginRes.usuario);
    } catch (err) {
      setErro(err.message || 'Erro ao concluir o cadastro.');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F4F6F5] flex flex-col justify-center px-4 py-8">
      <div className="w-full max-w-md mx-auto space-y-5">
        {/* Identidade Institucional */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F5EC] border border-[#1B6B38]/20 text-[#1B6B38] text-xs font-bold">
            <span className="w-2 h-2 rounded-full bg-[#C8102E]" />
            Instituto Federal do Rio de Janeiro
          </div>
          <h1 className="text-2xl font-extrabold text-[#0F3D20] tracking-tight">
            Cantina Solidária IFRJ
          </h1>
          <p className="text-xs sm:text-sm text-[#4A5550]">
            Vitrine digital e encomendas da comunidade acadêmica • Campus Niterói
          </p>
        </div>

        {/* Cartão Principal */}
        <div className="ifrj-card overflow-hidden">
          {/* Seletor de Aba */}
          <div role="tablist" className="grid grid-cols-2 border-b border-[#D5DDD8] bg-[#F4F6F5]/60">
            <button
              type="button"
              role="tab"
              aria-selected={modo === 'login'}
              onClick={() => {
                setModo('login');
                setErro('');
              }}
              className={`py-3.5 text-sm font-bold inline-flex items-center justify-center gap-2 border-b-2 transition cursor-pointer ${modo === 'login'
                ? 'bg-white border-[#1B6B38] text-[#1B6B38]'
                : 'border-transparent text-[#4A5550] hover:text-[#1A1D1B]'
                }`}
            >
              <LogIn size={16} />
              Entrar
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={modo === 'cadastro'}
              onClick={() => {
                setModo('cadastro');
                setErro('');
              }}
              className={`py-3.5 text-sm font-bold inline-flex items-center justify-center gap-2 border-b-2 transition cursor-pointer ${modo === 'cadastro'
                ? 'bg-white border-[#1B6B38] text-[#1B6B38]'
                : 'border-transparent text-[#4A5550] hover:text-[#1A1D1B]'
                }`}
            >
              <UserPlus size={16} />
              Criar Conta
            </button>
          </div>

          <div className="p-5 sm:p-6 space-y-4">
            {erro && (
              <div role="alert" className="p-3 rounded-xl bg-[#FDECEC] border border-[#F5C2C9] text-[#C8102E] text-xs font-medium flex items-start gap-2">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{erro}</span>
              </div>
            )}

            {aviso && (
              <div role="status" className="p-3 rounded-xl bg-[#E8F5EC] border border-[#1B6B38]/30 text-[#1B6B38] text-xs font-medium flex items-start gap-2">
                <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                <span>{aviso}</span>
              </div>
            )}

            {modo === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label htmlFor="login-email" className="ifrj-label">
                    E-mail institucional ou pessoal *
                  </label>
                  <input
                    id="login-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={emailLogin}
                    onChange={(e) => setEmailLogin(e.target.value)}
                    placeholder="seu.nome@aluno.ifrj.edu.br"
                    className="ifrj-input"
                  />
                </div>

                <div>
                  <label htmlFor="login-senha" className="ifrj-label">
                    Senha *
                  </label>
                  <input
                    id="login-senha"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={senhaLogin}
                    onChange={(e) => setSenhaLogin(e.target.value)}
                    placeholder="Digite sua senha"
                    className="ifrj-input"
                  />
                </div>

                <button type="submit" disabled={carregando} className="ifrj-btn-primary w-full">
                  {carregando ? 'Autenticando...' : 'Acessar Cantina Solidária'}
                </button>
              </form>
            ) : (
              <form onSubmit={handleCadastro} className="space-y-4">
                <div>
                  <label htmlFor="cad-nome" className="ifrj-label">
                    Nome completo *
                  </label>
                  <input
                    id="cad-nome"
                    name="nome"
                    type="text"
                    required
                    minLength={3}
                    value={cadastro.nome}
                    onChange={handleCadastroChange}
                    placeholder="Ex: Ana Clara Souza"
                    className="ifrj-input"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cad-vinculo" className="ifrj-label">
                      Vínculo no IFRJ *
                    </label>
                    <select
                      id="cad-vinculo"
                      name="vinculo"
                      value={cadastro.vinculo}
                      onChange={handleCadastroChange}
                      className="ifrj-input"
                    >
                      <option value="estudante">Estudante</option>
                      <option value="docente">Docente</option>
                      <option value="tecnico_administrativo">Técnico-Administrativo</option>
                      <option value="terceirizado">Terceirizado Autorizado</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="cad-campus" className="ifrj-label">
                      Campus *
                    </label>
                    <input
                      id="cad-campus"
                      name="campus"
                      type="text"
                      required
                      value={cadastro.campus}
                      onChange={handleCadastroChange}
                      className="ifrj-input"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="cad-email" className="ifrj-label">
                      E-mail *
                    </label>
                    <input
                      id="cad-email"
                      name="email"
                      type="email"
                      required
                      value={cadastro.email}
                      onChange={handleCadastroChange}
                      placeholder="voce@email.com"
                      className="ifrj-input"
                    />
                  </div>

                  <div>
                    <label htmlFor="cad-telefone" className="ifrj-label">
                      WhatsApp / Telefone *
                    </label>
                    <input
                      id="cad-telefone"
                      name="telefone"
                      type="tel"
                      required
                      value={cadastro.telefone}
                      onChange={handleCadastroChange}
                      placeholder="(21) 99999-9999"
                      className="ifrj-input"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="cad-senha" className="ifrj-label">
                    Senha (mínimo 6 caracteres) *
                  </label>
                  <input
                    id="cad-senha"
                    name="senha"
                    type="password"
                    required
                    minLength={6}
                    value={cadastro.senha}
                    onChange={handleCadastroChange}
                    placeholder="Crie uma senha segura"
                    className="ifrj-input"
                  />
                </div>

                {/* Seletor de Papel (HU01 - sem opção de admin) */}
                <div>
                  <span className="ifrj-label">Como você deseja participar? *</span>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'comprador', label: 'Comprador', icon: ShoppingBag },
                      { id: 'vendedor', label: 'Vendedor', icon: Store },
                      { id: 'ambos', label: 'Ambos', icon: Users },
                    ].map((item) => {
                      const Icone = item.icon;
                      const ativo = cadastro.papel === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setCadastro((prev) => ({ ...prev, papel: item.id }))}
                          className={`p-2.5 rounded-xl border text-xs font-bold flex flex-col items-center gap-1 transition cursor-pointer ${ativo
                            ? 'border-[#1B6B38] bg-[#E8F5EC] text-[#1B6B38]'
                            : 'border-[#D5DDD8] bg-white text-[#4A5550] hover:bg-[#F4F6F5]'
                            }`}
                        >
                          <Icone size={16} />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Campos Comerciais Opcionais/Iniciais se Vendedor ou Ambos (RF14) */}
                {incluiVendedor && (
                  <div className="p-3.5 rounded-xl bg-[#E8F5EC]/60 border border-[#1B6B38]/20 space-y-3">
                    <p className="text-xs font-bold text-[#0F3D20]">
                      Dados Iniciais do Perfil Comercial
                    </p>

                    <div>
                      <label htmlFor="cad-apresentacao" className="ifrj-label">
                        Apresentação (o que você vende)
                      </label>
                      <input
                        id="cad-apresentacao"
                        name="apresentacao"
                        type="text"
                        value={cadastro.apresentacao}
                        onChange={handleCadastroChange}
                        placeholder="Ex: Bolos caseiros, salgados assados e sucos naturais"
                        className="ifrj-input"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label htmlFor="cad-turnos" className="ifrj-label">
                          Turnos habituais
                        </label>
                        <input
                          id="cad-turnos"
                          name="turnos_habituais"
                          type="text"
                          value={cadastro.turnos_habituais}
                          onChange={handleCadastroChange}
                          placeholder="Ex: Manhã e Tarde"
                          className="ifrj-input"
                        />
                      </div>

                      <div>
                        <label htmlFor="cad-pix" className="ifrj-label">
                          Chave Pix (opcional)
                        </label>
                        <input
                          id="cad-pix"
                          name="chave_pix"
                          type="text"
                          value={cadastro.chave_pix}
                          onChange={handleCadastroChange}
                          placeholder="CPF, e-mail ou aleatória"
                          className="ifrj-input"
                        />
                      </div>
                    </div>
                  </div>
                )}

                <button type="submit" disabled={carregando} className="ifrj-btn-primary w-full">
                  {carregando ? 'Criando conta...' : 'Concluir Cadastro'}
                </button>
              </form>
            )}
          </div>
        </div>

        <p className="text-center text-xs">
          <Link to="/regras" className="font-semibold text-[#1B6B38] underline">
            Ver regras e orientações da Cantina
          </Link>
        </p>

        <p className="text-center text-[11px] text-[#4A5550]">
          Coleta mínima de dados conforme LGPD (Lei nº 13.709/2018).
        </p>
      </div>
    </div>
  );
}
