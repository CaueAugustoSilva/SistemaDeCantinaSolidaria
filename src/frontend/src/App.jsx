import { useEffect, useState } from 'react';
import {
  Routes,
  Route,
  Navigate,
  Link,
  useLocation,
  useNavigate
} from 'react-router-dom';

import {
  ShoppingBag,
  Store,
  LogOut,
  Package,
  UserCog,
  ShieldCheck,
  LayoutDashboard,
  BookOpen
} from 'lucide-react';

import {
  apiRequest,
  obterToken,
  limparSessao
} from './services/api';

import AuthPage from './pages/AuthPage';
import VitrinePage from './pages/VitrinePage';
import AreaCompradorPage from './pages/AreaCompradorPage';
import PerfilVendedorPage from './pages/PerfilVendedorPage';
import SacolaPage from './pages/SacolaPage';
import ProdutosVendedorPage from './pages/ProdutosVendedorPage';
import PedidosVendedorPage from './pages/PedidosVendedorPage';
import ResumoVendedorPage from './pages/ResumoVendedorPage';
import RegrasPage from './pages/RegrasPage';
import AdminPage from './pages/AdminPage';
import MeusPedidosPage from './pages/MeusPedidosPage';
import PerfilCompradorPage from './pages/PerfilCompradorPage';
import NotificacaoPedidosVendedor from './components/NotificacaoPedidosVendedor';

import logoIfrj from './assets/logo-ifrj.png';

// =====================================================
// FUNÇÕES AUXILIARES DA SACOLA
// =====================================================

// Cada usuário possui sua própria sacola.
// A chave contém o identificador da conta.
function chaveDaSacola(usuarioId) {
  return `cantina_sacola_v1_${usuarioId}`;
}

// Recupera a sacola armazenada no navegador.
function carregarSacola(usuarioId) {
  if (!usuarioId) return [];

  try {
    const dados = localStorage.getItem(
      chaveDaSacola(usuarioId)
    );

    if (!dados) return [];

    const itens = JSON.parse(dados);

    if (!Array.isArray(itens)) {
      return [];
    }

    return itens.filter((item) => {
      return (
        item &&
        typeof item.id === 'string' &&
        item.id.length > 0 &&
        typeof item.data_retirada === 'string' &&
        Number.isInteger(item.quantidade) &&
        item.quantidade >= 1 &&
        item.quantidade <= 10000
      );
    });

  } catch (erro) {
    console.error(
      'Erro ao recuperar a sacola:',
      erro
    );

    return [];
  }
}

// Salva a sacola no navegador.
function salvarSacola(usuarioId, itens) {
  if (!usuarioId) return;

  try {
    localStorage.setItem(
      chaveDaSacola(usuarioId),
      JSON.stringify(itens)
    );

  } catch (erro) {
    console.error(
      'Erro ao salvar a sacola:',
      erro
    );
  }
}

// =====================================================
// COMPONENTE PRINCIPAL DA APLICAÇÃO
// =====================================================

export default function App() {

  // ---------------------------------------------------
  // ESTADOS
  // ---------------------------------------------------

  const [usuario, setUsuario] = useState(null);

  const [sacolaPersistida, setSacolaPersistida] = useState({
    usuarioId: null,
    itens: []
  });

  const [mensagemSacola, setMensagemSacola] = useState('');

  // Contador de pedidos pendentes na navegação do vendedor.
  const [pendentesVendedor, setPendentesVendedor] = useState(0);

  // Evita atualização síncrona de estado no useEffect
  // quando não existe nenhuma sessão salva.
  const [carregandoSessao, setCarregandoSessao] = useState(
    () => Boolean(obterToken())
  );

  const location = useLocation();
  const navigate = useNavigate();

  // ---------------------------------------------------
  // SACOLA DO USUÁRIO ATUAL
  // ---------------------------------------------------

  // Não permite que um usuário visualize a sacola
  // pertencente a outra conta.
  const sacola =
    usuario?.id === sacolaPersistida.usuarioId
      ? sacolaPersistida.itens
      : [];

  // Atualiza a sacola mantendo a mesma interface
  // utilizada pelos componentes anteriores.
  function setSacola(atualizacao) {
    const usuarioId = usuario?.id;

    if (!usuarioId) return;

    setSacolaPersistida((anterior) => {

      const itensAtuais =
        anterior.usuarioId === usuarioId
          ? anterior.itens
          : carregarSacola(usuarioId);

      const novosItens =
        typeof atualizacao === 'function'
          ? atualizacao(itensAtuais)
          : atualizacao;

      return {
        usuarioId,
        itens: novosItens
      };
    });
  }

  // ---------------------------------------------------
  // SALVAR AUTOMATICAMENTE A SACOLA
  // ---------------------------------------------------

  useEffect(() => {

    if (
      sacolaPersistida.usuarioId &&
      sacolaPersistida.usuarioId === usuario?.id
    ) {
      salvarSacola(
        sacolaPersistida.usuarioId,
        sacolaPersistida.itens
      );
    }

  }, [sacolaPersistida, usuario?.id]);

  // ---------------------------------------------------
  // TRATAMENTO DE SESSÃO EXPIRADA
  // ---------------------------------------------------

  useEffect(() => {

    function aoExpirarSessao() {

      setUsuario(null);

      // Limpa apenas o estado em memória.
      // O localStorage da sacola permanece intacto.
      setSacolaPersistida({
        usuarioId: null,
        itens: []
      });

      setMensagemSacola('');

      navigate('/login', {
        replace: true
      });
    }

    window.addEventListener(
      'cantina:sessao-expirada',
      aoExpirarSessao
    );

    return () => {
      window.removeEventListener(
        'cantina:sessao-expirada',
        aoExpirarSessao
      );
    };

  }, [navigate]);

  // ---------------------------------------------------
  // RESTAURAR SESSÃO DO USUÁRIO
  // ---------------------------------------------------

  useEffect(() => {

    const token = obterToken();

    if (!token) {
      return;
    }

    let ativo = true;

    async function restaurarSessao() {

      try {

        const dados = await apiRequest(
          '/usuarios/me'
        );

        if (ativo && obterToken()) {

          setUsuario(dados);

          // Recupera os produtos armazenados
          // para o usuário autenticado.
          setSacolaPersistida({
            usuarioId: dados.id,
            itens: carregarSacola(dados.id)
          });
        }

      } catch {

        if (ativo) {

          limparSessao();

          setUsuario(null);

          setSacolaPersistida({
            usuarioId: null,
            itens: []
          });
        }

      } finally {

        if (ativo) {
          setCarregandoSessao(false);
        }
      }
    }

    restaurarSessao();

    return () => {
      ativo = false;
    };

  }, []);

  // ---------------------------------------------------
  // LOGIN REALIZADO
  // ---------------------------------------------------

  function handleAutenticado(dadosUsuario) {

    setUsuario(dadosUsuario);

    // Carrega a sacola específica do usuário.
    // Não apaga os produtos salvos anteriormente.
    setSacolaPersistida({
      usuarioId: dadosUsuario.id,
      itens: carregarSacola(dadosUsuario.id)
    });

    setMensagemSacola('');

    if (dadosUsuario.papel === 'admin') {

      navigate('/admin', {
        replace: true
      });

    } else if (
      dadosUsuario.papel === 'vendedor' ||
      dadosUsuario.papel === 'ambos'
    ) {

      navigate('/vendedor/produtos', {
        replace: true
      });

    } else {

      navigate('/vitrine', {
        replace: true
      });
    }
  }

  // ---------------------------------------------------
  // ADICIONAR PRODUTO À SACOLA
  // ---------------------------------------------------

  function adicionarNaSacola(produto, dataRetirada) {

    if (!usuario) return;

    const agora = new Date();

    const hojeLocal =
      `${agora.getFullYear()}-` +
      `${String(agora.getMonth() + 1).padStart(2, '0')}-` +
      `${String(agora.getDate()).padStart(2, '0')}`;

    setMensagemSacola('');

    // Mantém a regra da mesma data de retirada.
    if (
      sacola.length &&
      sacola[0].data_retirada !== dataRetirada
    ) {

      setMensagemSacola(
        'Sua sacola contém itens para outra data. ' +
        'Finalize ou esvazie a sacola antes ' +
        'de selecionar outra data.'
      );

      return;
    }

    // Impede a autocompra.
    if (
      produto.vendedor_usuario_id === usuario.id
    ) {

      setMensagemSacola(
        'Você não pode comprar seu próprio produto.'
      );

      return;
    }

    // Validação de encomendas futuras.
    if (
      dataRetirada > hojeLocal &&
      !produto.aceita_encomenda
    ) {

      setMensagemSacola(
        'Este produto não aceita encomendas ' +
        'para datas futuras.'
      );

      return;
    }

    setSacola((anterior) => {

      const jaExiste = anterior.some(
        (item) => item.id === produto.id
      );

      if (jaExiste) {

        return anterior.map((item) => {

          if (item.id === produto.id) {

            return {
              ...item,
              quantidade: Math.min(
                item.quantidade + 1,
                10000
              )
            };
          }

          return item;
        });
      }

      return [
        ...anterior,
        {
          ...produto,
          data_retirada: dataRetirada,
          quantidade: 1
        }
      ];
    });

    setMensagemSacola(
      `“${produto.nome}” adicionado à sacola.`
    );
  }

  // ---------------------------------------------------
  // ALTERAR QUANTIDADE
  // ---------------------------------------------------

  function alterarQuantidade(id, quantidade) {

    if (
      !Number.isInteger(quantidade) ||
      quantidade < 1 ||
      quantidade > 10000
    ) {
      return;
    }

    setSacola((itens) =>
      itens.map((item) => {

        if (item.id === id) {
          return {
            ...item,
            quantidade
          };
        }

        return item;
      })
    );
  }

  // ---------------------------------------------------
  // REMOVER PRODUTO
  // ---------------------------------------------------

  function removerDaSacola(id) {

    setSacola((itens) =>
      itens.filter(
        (item) => item.id !== id
      )
    );
  }

  // ---------------------------------------------------
  // LIMPAR SACOLA
  // ---------------------------------------------------

  // Usado pelo checkout após pedido bem-sucedido.
  function limparSacola() {
    setSacola([]);
  }

  // ---------------------------------------------------
  // LOGOUT SEM APAGAR OS PRODUTOS
  // ---------------------------------------------------

  function handleLogout() {

    setMensagemSacola('');

    // Remove somente os produtos da memória.
    // Os itens permanecem no localStorage da conta.
    setSacolaPersistida({
      usuarioId: null,
      itens: []
    });

    limparSessao();

    setUsuario(null);

    navigate('/login', {
      replace: true
    });
  }

  // ---------------------------------------------------
  // CARREGANDO SESSÃO
  // ---------------------------------------------------

  if (carregandoSessao) {

    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F5] p-4">

        <div className="ifrj-card p-6 text-center max-w-sm w-full space-y-2">

          <img
            src={logoIfrj}
            alt="Instituto Federal do Rio de Janeiro"
            className="h-12 w-auto mx-auto"
          />

          <p className="text-sm font-semibold text-[#1A1D1B]">
            Cantina Solidária IFRJ
          </p>

          <p className="text-xs text-[#4A5550]">
            Carregando ambiente acadêmico...
          </p>

        </div>
      </div>
    );
  }

  // ---------------------------------------------------
  // USUÁRIO NÃO AUTENTICADO
  // ---------------------------------------------------

  if (!usuario) {

    return (
      <Routes>

        <Route
          path="/login"
          element={
            <AuthPage
              onAutenticado={handleAutenticado}
            />
          }
        />

        <Route
          path="/regras"
          element={<RegrasPage publico />}
        />

        <Route
          path="*"
          element={
            <Navigate to="/login" replace />
          }
        />

      </Routes>
    );
  }

  // ---------------------------------------------------
  // PERMISSÕES
  // ---------------------------------------------------

  const podeComprar =
    usuario.papel === 'comprador' ||
    usuario.papel === 'ambos';

  const podeVender =
    usuario.papel === 'vendedor' ||
    usuario.papel === 'ambos';

  const podeAdministrar =
    usuario.papel === 'admin';

  const naAreaVendedor =
    location.pathname.startsWith('/vendedor');

  const naSacola =
    location.pathname === '/sacola';

  // Menu principal correspondente ao perfil.
  const rotaInicial = podeAdministrar
    ? '/admin'
    : podeVender
      ? '/vendedor/produtos'
      : '/vitrine';

  // ---------------------------------------------------
  // INTERFACE PRINCIPAL
  // ---------------------------------------------------

  return (
    <div className="min-h-screen bg-[#F4F6F5] text-[#1A1D1B] flex flex-col">

      {/* CABEÇALHO INSTITUCIONAL IFRJ */}

      <header className="sticky top-0 z-30 bg-[#0F3D20] text-white shadow-sm">

        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">

          <div className="flex items-center gap-2.5 min-w-0">

            {/* LOGO CLICÁVEL - VOLTAR AO INÍCIO */}

            <Link
              to={rotaInicial}
              aria-label="Voltar ao menu principal"
              title="Voltar ao menu principal"
              className="shrink-0 inline-flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >

              <img
                src={logoIfrj}
                alt="Instituto Federal do Rio de Janeiro"
                className="h-9 w-auto shrink-0 cursor-pointer"
              />

            </Link>

            <div className="min-w-0">

              <p className="text-sm font-bold leading-tight truncate">
                Cantina Solidária
              </p>

              <p className="text-[11px] text-emerald-200 truncate">
                Campus {usuario.campus} • {usuario.nome}
              </p>

            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">

            {/* ACESSO À SACOLA */}

            {podeComprar && (
              <Link
                to="/sacola"
                aria-label={`Minha sacola com ${sacola.reduce(
                  (total, item) =>
                    total + item.quantidade,
                  0
                )} itens`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold"
              >

                <ShoppingBag size={16} />

                <span>
                  {sacola.reduce(
                    (total, item) =>
                      total + item.quantidade,
                    0
                  )}
                </span>

              </Link>
            )}

            {/* HISTÓRICO DO COMPRADOR */}

            {podeComprar && (
              <Link
                to="/meus-pedidos"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                  location.pathname === '/meus-pedidos'
                    ? 'bg-white/25 text-white'
                    : 'bg-white/10 hover:bg-white/20'
                }`}
              >

                <Package size={16} />

                <span className="hidden sm:inline">
                  Meus pedidos
                </span>

              </Link>
            )}

            {/* MEU PERFIL - COMPRADOR */}
            {(podeComprar || podeVender || podeAdministrar) && (
              <Link
                to="/meu-perfil"
                title="Meu perfil"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                  location.pathname === '/meu-perfil'
                    ? 'bg-white/25 text-white'
                    : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                <UserCog size={16} />
                <span className="hidden sm:inline">Meu perfil</span>
              </Link>
            )}

            {/* ADMINISTRAÇÃO */}

            {podeAdministrar && (
              <Link
                to="/admin"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                  location.pathname === '/admin'
                    ? 'bg-white/25 text-white'
                    : 'bg-white/10 hover:bg-white/20'
                }`}
              >

                <ShieldCheck size={16} />

                <span className="hidden sm:inline">
                  Administração
                </span>

              </Link>
            )}

          {/* REGRAS */}

            <Link
              to="/regras"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition ${
                location.pathname === '/regras'
                  ? 'bg-white/25 text-white'
                  : 'bg-white/10 hover:bg-white/20'
              }`}
            >

              <BookOpen size={16} />

              <span className="hidden sm:inline">
                Regras
              </span>

            </Link>

            {/* PERFIL */}

            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-medium capitalize">

              <ShieldCheck
                size={12}
                className="text-emerald-300"
              />

              {usuario.papel === 'ambos'
                ? 'Comprador & Vendedor'
                : usuario.papel}

            </span>

            {/* SAIR */}

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sair da conta"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#C8102E] hover:bg-[#9E0C24] text-white text-xs font-semibold transition cursor-pointer"
            >

              <LogOut size={14} />

              <span>Sair</span>

            </button>

          </div>
        </div>

        {/* SUB-NAVEGAÇÃO DO VENDEDOR */}

        {naAreaVendedor && podeVender && (
          <nav
            aria-label="Seções do painel do vendedor"
            className="bg-white border-b border-[#D5DDD8] text-[#1A1D1B]"
          >

            <div className="max-w-3xl mx-auto px-4 flex">

              <Link
                to="/vendedor/resumo"
                className={`flex-1 py-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 border-b-2 transition ${
                  location.pathname === '/vendedor/resumo'
                    ? 'border-[#1B6B38] text-[#1B6B38]'
                    : 'border-transparent text-[#4A5550] hover:text-[#1A1D1B]'
                }`}
              >

                <LayoutDashboard size={16} />
                Resumo

              </Link>

              <Link
                to="/vendedor/produtos"
                className={`flex-1 py-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 border-b-2 transition ${
                  location.pathname === '/vendedor/produtos'
                    ? 'border-[#1B6B38] text-[#1B6B38]'
                    : 'border-transparent text-[#4A5550] hover:text-[#1A1D1B]'
                }`}
              >

                <Package size={16} />
                Meus Produtos

              </Link>

              <Link
                to="/vendedor/pedidos"
                className={`flex-1 py-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 border-b-2 transition ${
                  location.pathname === '/vendedor/pedidos'
                    ? 'border-[#1B6B38] text-[#1B6B38]'
                    : 'border-transparent text-[#4A5550] hover:text-[#1A1D1B]'
                }`}
              >

                <ShoppingBag size={16} />
                Pedidos

                {pendentesVendedor > 0 && (
                  <span
                    className="inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-[#C8102E] px-1 text-[10px] font-extrabold text-white"
                    title={`${pendentesVendedor} pedido(s) pendente(s)`}
                    aria-label={`${pendentesVendedor} pedido(s) pendente(s)`}
                  >
                    {pendentesVendedor > 99 ? '99+' : pendentesVendedor}
                  </span>
                )}

              </Link>

              <Link
                to="/vendedor/perfil"
                className={`flex-1 py-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 border-b-2 transition ${
                  location.pathname === '/vendedor/perfil'
                    ? 'border-[#1B6B38] text-[#1B6B38]'
                    : 'border-transparent text-[#4A5550] hover:text-[#1A1D1B]'
                }`}
              >

                <UserCog size={16} />
                Perfil Comercial

              </Link>

            </div>
          </nav>
        )}

      </header>

      {/* NOTIFICAÇÃO DE NOVOS PEDIDOS - APENAS PARA VENDEDORES */}

      {podeVender && (
        <NotificacaoPedidosVendedor
          key={usuario.id}
          usuarioId={usuario.id}
          onPendentesChange={setPendentesVendedor}
        />
      )}

      {/* CONTEÚDO PRINCIPAL */}

      <main
        className={`flex-1 w-full max-w-3xl mx-auto px-4 py-6 ${
          podeComprar && podeVender
            ? 'pb-24'
            : 'pb-10'
        }`}
      >

        {/* MENSAGENS DA SACOLA */}

        {mensagemSacola && (
          <div
            role="status"
            className="mb-4 ifrj-card p-3 text-xs font-semibold text-[#0F3D20] flex items-center justify-between gap-2"
          >

            <span>{mensagemSacola}</span>

            <button
              type="button"
              aria-label="Fechar aviso"
              onClick={() => setMensagemSacola('')}
              className="text-[#C8102E]"
            >
              ✕
            </button>

          </div>
        )}

        <Routes>

          {/* VITRINE */}

          <Route
            path="/vitrine"
            element={
              <div className="space-y-6">

                <VitrinePage
                  usuarioAtual={usuario}
                  onSelecionarProduto={adicionarNaSacola}
                />

                {usuario.papel === 'comprador' && (
                  <AreaCompradorPage
                    usuario={usuario}
                    onAtualizarUsuario={(atualizado) =>
                      setUsuario(atualizado)
                    }
                    onIrParaPainelVendedor={() =>
                      navigate('/vendedor/produtos')
                    }
                  />
                )}

              </div>
            }
          />

          {/* SACOLA */}

          <Route
            path="/sacola"
            element={
              podeComprar
                ? (
                  <SacolaPage
                    itens={sacola}
                    onAtualizarQuantidade={alterarQuantidade}
                    onRemover={removerDaSacola}
                    onLimpar={limparSacola}
                    onVoltar={() =>
                      navigate('/vitrine')
                    }
                  />
                )
                : <Navigate to="/vitrine" replace />
            }
          />

          {/* MEUS PEDIDOS */}

          <Route
            path="/meus-pedidos"
            element={
              podeComprar
                ? <MeusPedidosPage />
                : <Navigate to="/vitrine" replace />
            }
          />

          {/* PERFIL DO COMPRADOR */}
          <Route
            path="/meu-perfil"
            element={
              (podeComprar || podeVender || podeAdministrar)
                ? <PerfilCompradorPage
                    usuario={usuario}
                    onAtualizarUsuario={setUsuario}
                  />
                : <Navigate to={rotaInicial} replace />
            }
          />

          {/* REGRAS */}

          <Route
            path="/regras"
            element={<RegrasPage />}
          />

          {/* ADMINISTRADOR */}

          <Route
            path="/admin"
            element={
              podeAdministrar
                ? <AdminPage />
                : <Navigate to="/vitrine" replace />
            }
          />

          {/* RESUMO DO VENDEDOR */}

          <Route
            path="/vendedor/resumo"
            element={
              podeVender
                ? <ResumoVendedorPage />
                : <Navigate to="/vitrine" replace />
            }
          />

          {/* PEDIDOS RECEBIDOS */}

          <Route
            path="/vendedor/pedidos"
            element={
              podeVender
                ? <PedidosVendedorPage />
                : <Navigate to="/vitrine" replace />
            }
          />

          {/* PRODUTOS DO VENDEDOR */}

          <Route
            path="/vendedor/produtos"
            element={
              podeVender
                ? <ProdutosVendedorPage />
                : <Navigate to="/vitrine" replace />
            }
          />

          {/* PERFIL COMERCIAL */}

          <Route
            path="/vendedor/perfil"
            element={
              podeVender
                ? (
                  <PerfilVendedorPage
                    usuario={usuario}
                    onAtualizarUsuario={(atualizado) =>
                      setUsuario(atualizado)
                    }
                  />
                )
                : <Navigate to="/vitrine" replace />
            }
          />

          {/* ROTA PADRÃO */}

          <Route
            path="*"
            element={
              <Navigate
                to={rotaInicial}
                replace
              />
            }
          />

        </Routes>

      </main>

      {/* BARRA INFERIOR PARA PERFIL DUPLO */}

      {podeComprar && podeVender && (
        <nav
          aria-label="Alternar visão entre comprador e vendedor"
          className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#D5DDD8] shadow-lg"
        >

          <div className="max-w-3xl mx-auto px-4 py-2 grid grid-cols-2 gap-2">

            <Link
              to="/vitrine"
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                !naAreaVendedor && !naSacola
                  ? 'bg-[#E8F5EC] text-[#1B6B38]'
                  : 'text-[#4A5550] hover:bg-[#F4F6F5]'
              }`}
            >

              <ShoppingBag size={17} />

              <span>
                Vitrine do Campus
              </span>

            </Link>

            <Link
              to="/vendedor/produtos"
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                naAreaVendedor
                  ? 'bg-[#E8F5EC] text-[#1B6B38]'
                  : 'text-[#4A5550] hover:bg-[#F4F6F5]'
              }`}
            >

              <Store size={17} />

              <span>
                Painel Vendedor
              </span>

            </Link>

          </div>
        </nav>
      )}

    </div>
  );
}