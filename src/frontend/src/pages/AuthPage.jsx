import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LogIn,
  UserPlus,
  Store,
  ShoppingBag,
  Users,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { apiRequest, salvarSessao } from '../services/api';
import { Button, Card, CardContent, Input } from '../components/ui';
import logoIfrjNiteroi from '../assets/logo-ifrj-niteroi.png';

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

  const incluiVendedor =
    cadastro.papel === 'vendedor' || cadastro.papel === 'ambos';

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
        <div className="text-center space-y-3">
          <img
            src={logoIfrjNiteroi}
            alt="Instituto Federal do Rio de Janeiro – Campus Niterói"
            className="h-40 w-auto mx-auto"
          />
          <div className="space-y-1">
            <h1 className="text-2xl font-extrabold text-[#0F3D20] tracking-tight">
              Cantina Solidária
            </h1>
            <p className="text-xs sm:text-sm text-[#4A5550]">
              Vitrine digital e encomendas da comunidade acadêmica
            </p>
          </div>
        </div>

        {/* Cartão Principal */}
        <Card className="overflow-hidden">
          {/* Seletor de Aba */}
          <div
            role="tablist"
            className="grid grid-cols-2 border-b border-[#D5DDD8] bg-[#F4F6F5]/60"
          >
            <button
              type="button"
              role="tab"
              aria-selected={modo === 'login'}
              onClick={() => {
                setModo('login');
                setErro('');
              }}
              className={`py-3.5 text-sm font-bold inline-flex items-center justify-center gap-2 border-b-2 transition cursor-pointer ${
                modo === 'login'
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
              className={`py-3.5 text-sm font-bold inline-flex items-center justify-center gap-2 border-b-2 transition cursor-pointer ${
                modo === 'cadastro'
                  ? 'bg-white border-[#1B6B38] text-[#1B6B38]'
                  : 'border-transparent text-[#4A5550] hover:text-[#1A1D1B]'
              }`}
            >
              <UserPlus size={16} />
              Criar Conta
            </button>
          </div>

          <CardContent className="space-y-4">
            {erro && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-[#FDECEC] border border-[#F5C2C9] text-[#C8102E] text-xs font-medium flex items-start gap-2"
              >
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{erro}</span>
              </div>
            )}

            {aviso && (
              <div
                role="status"
                className="p-3 rounded-xl bg-[#E8F5EC] border border-[#1B6B38]/30 text-[#1B6B38] text-xs font-medium flex items-start gap-2"
              >
                <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
                <span>{aviso}</span>
              </div>
            )}

            {modo === 'login' ? (
              <form onSubmit={handleLogin} className="space-y-4">
                <Input
                  id="login-email"
                  label="E-mail institucional ou pessoal *"
                  type="email"
                  required
                  autoComplete="email"
                  value={emailLogin}
                  onChange={(e) => setEmailLogin(e.target.value)}
                  placeholder="seu.nome@aluno.ifrj.edu.br"
                />

                <Input
                  id="login-senha"
                  label="Senha *"
                  type="password"
                  required
                  autoComplete="current-password"
                  value={senhaLogin}
                  onChange={(e) => setSenhaLogin(e.target.value)}
                  placeholder="Digite sua senha"
                />

                <Button type="submit" fullWidth loading={carregando}>
                  {carregando ? 'Autenticando...' : 'Acessar Cantina Solidária'}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleCadastro} className="space-y-4">
                <Input
                  id="cad-nome"
                  name="nome"
                  label="Nome completo *"
                  type="text"
                  required
                  minLength={3}
                  value={cadastro.nome}
                  onChange={handleCadastroChange}
                  placeholder="Ex: Ana Clara Souza"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    id="cad-vinculo"
                    name="vinculo"
                    label="Vínculo no IFRJ *"
                    select
                    value={cadastro.vinculo}
                    onChange={handleCadastroChange}
                  >
                    <option value="estudante">Estudante</option>
                    <option value="docente">Docente</option>
                    <option value="tecnico_administrativo">
                      Técnico-Administrativo
                    </option>
                    <option value="terceirizado">Terceirizado Autorizado</option>
                  </Input>

                  <Input
                    id="cad-campus"
                    name="campus"
                    label="Campus *"
                    type="text"
                    required
                    value={cadastro.campus}
                    onChange={handleCadastroChange}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    id="cad-email"
                    name="email"
                    label="E-mail *"
                    type="email"
                    required
                    value={cadastro.email}
                    onChange={handleCadastroChange}
                    placeholder="voce@email.com"
                  />

                  <Input
                    id="cad-telefone"
                    name="telefone"
                    label="WhatsApp / Telefone *"
                    type="tel"
                    required
                    value={cadastro.telefone}
                    onChange={handleCadastroChange}
                    placeholder="(21) 99999-9999"
                  />
                </div>

                <Input
                  id="cad-senha"
                  name="senha"
                  label="Senha (mínimo 6 caracteres) *"
                  type="password"
                  required
                  minLength={6}
                  value={cadastro.senha}
                  onChange={handleCadastroChange}
                  placeholder="Crie uma senha segura"
                />

                {/* Seletor de Papel */}
                <div className="space-y-1.5">
                  <span className="block text-xs font-bold text-[#0F3D20]">
                    Como você deseja participar? *
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'comprador', label: 'Comprador', icon: ShoppingBag },
                      { id: 'vendedor', label: 'Vendedor', icon: Store },
                      { id: 'ambos', label: 'Ambos', icon: Users },
                    ].map((item) => {
                      const Icone = item.icon;
                      const ativo = cadastro.papel === item.id;
                      return (
                        <Button
                          key={item.id}
                          type="button"
                          size="sm"
                          variant={ativo ? 'secondary' : 'outline'}
                          onClick={() =>
                            setCadastro((prev) => ({ ...prev, papel: item.id }))
                          }
                          className={`flex-col py-2.5 ${
                            ativo ? 'border border-[#1B6B38]' : ''
                          }`}
                        >
                          <Icone size={16} />
                          <span>{item.label}</span>
                        </Button>
                      );
                    })}
                  </div>
                </div>

                {/* Campos Comerciais Opcionais/Iniciais se Vendedor ou Ambos */}
                {incluiVendedor && (
                  <div className="p-3.5 rounded-xl bg-[#E8F5EC]/60 border border-[#1B6B38]/20 space-y-3">
                    <p className="text-xs font-bold text-[#0F3D20]">
                      Dados Iniciais do Perfil Comercial
                    </p>

                    <Input
                      id="cad-apresentacao"
                      name="apresentacao"
                      label="Apresentação (o que você vende)"
                      type="text"
                      value={cadastro.apresentacao}
                      onChange={handleCadastroChange}
                      placeholder="Ex: Bolos caseiros, salgados assados e sucos naturais"
                    />

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        id="cad-turnos"
                        name="turnos_habituais"
                        label="Turnos habituais"
                        type="text"
                        value={cadastro.turnos_habituais}
                        onChange={handleCadastroChange}
                        placeholder="Ex: Manhã e Tarde"
                      />

                      <Input
                        id="cad-pix"
                        name="chave_pix"
                        label="Chave Pix (opcional)"
                        type="text"
                        value={cadastro.chave_pix}
                        onChange={handleCadastroChange}
                        placeholder="CPF, e-mail ou aleatória"
                      />
                    </div>
                  </div>
                )}

                <Button type="submit" fullWidth loading={carregando}>
                  {carregando ? 'Criando conta...' : 'Concluir Cadastro'}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>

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