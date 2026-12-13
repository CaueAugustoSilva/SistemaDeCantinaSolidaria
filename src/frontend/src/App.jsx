import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, Link, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingBag, Store, LogOut, Package, UserCog, ShieldCheck, LayoutDashboard, BookOpen } from 'lucide-react';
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
import logoIfrj from './assets/logo-ifrj.png';

export default function App() {
  const [usuario, setUsuario] = useState(null);
  const [sacola, setSacola] = useState([]);
  const [mensagemSacola, setMensagemSacola] = useState('');
  const [carregandoSessao, setCarregandoSessao] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();


  useEffect(() => {
    function aoExpirarSessao() {
      setUsuario(null);
      setSacola([]);
      setMensagemSacola('');
      navigate('/login', { replace: true });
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


  useEffect(() => {
    const token = obterToken();

    if (!token) {
      setCarregandoSessao(false);
      return;
    }

    let ativo = true;

    async function restaurarSessao() {
      try {
        const dados = await apiRequest('/usuarios/me');

        if (ativo && obterToken()) {
          setUsuario(dados);
        }
      } catch {
        if (ativo) {
          limparSessao();
          setUsuario(null);
        }
      } finally {
        if (ativo) {
          setCarregandoSessao(false);
        }
      }
    }


    restaurarSessao();
  }, []);

  function handleAutenticado(dadosUsuario) {
    setUsuario(dadosUsuario);
    if (dadosUsuario.papel === 'admin') {
      navigate('/admin', { replace: true });
    } else if (dadosUsuario.papel === 'vendedor' || dadosUsuario.papel === 'ambos') {
      navigate('/vendedor/produtos', { replace: true });
    } else {
      navigate('/vitrine', { replace: true });
    }
  }

  function adicionarNaSacola(produto, dataRetirada) {
    const agora = new Date();
    const hojeLocal = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;
    setMensagemSacola('');
    if (sacola.length && sacola[0].data_retirada !== dataRetirada) {
      setMensagemSacola('Sua sacola contém itens para outra data. Finalize ou esvazie a sacola antes de selecionar outra data.');
      return;
    }
    if (produto.vendedor_usuario_id === usuario.id) {
      setMensagemSacola('Você não pode comprar seu próprio produto.');
      return;
    }
    if (dataRetirada > hojeLocal && !produto.aceita_encomenda) {
      setMensagemSacola('Este produto não aceita encomendas para datas futuras.');
      return;
    }
    setSacola((anterior) => {
      const jaExiste = anterior.some((item) => item.id === produto.id);
      return jaExiste
        ? anterior.map((item) => item.id === produto.id ? { ...item, quantidade: item.quantidade + 1 } : item)
        : [...anterior, { ...produto, data_retirada: dataRetirada, quantidade: 1 }];
    });
    setMensagemSacola(`“${produto.nome}” adicionado à sacola.`);
  }

  function alterarQuantidade(id, quantidade) {
    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 10000) return;
    setSacola((itens) => itens.map((i) => i.id === id ? { ...i, quantidade } : i));
  }

  function handleLogout() {
    setSacola([]);
    setMensagemSacola('');
    limparSessao();
    setUsuario(null);
    navigate('/login', { replace: true });
  }

  if (carregandoSessao) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F5] p-4">
        <div className="ifrj-card p-6 text-center max-w-sm w-full space-y-2">
            <img
            src={logoIfrj}
            alt="Instituto Federal do Rio de Janeiro"
            className="h-12 w-auto mx-auto"
          />
          <p className="text-sm font-semibold text-[#1A1D1B]">Cantina Solidária IFRJ</p>
          <p className="text-xs text-[#4A5550]">Carregando ambiente acadêmico...</p>
        </div>
      </div>
    );
  }

  if (!usuario) {
    return (
      <Routes>
        <Route path="/login" element={<AuthPage onAutenticado={handleAutenticado} />} />
        <Route path="/regras" element={<RegrasPage publico />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  const podeComprar = usuario.papel === 'comprador' || usuario.papel === 'ambos';
  const podeVender = usuario.papel === 'vendedor' || usuario.papel === 'ambos';
  const podeAdministrar = usuario.papel === 'admin';
  const naAreaVendedor = location.pathname.startsWith('/vendedor');
  const naSacola = location.pathname === '/sacola';
  const rotaInicial = podeAdministrar ? '/admin' : podeVender ? '/vendedor/produtos' : '/vitrine';

  return (
    <div className="min-h-screen bg-[#F4F6F5] text-[#1A1D1B] flex flex-col">
      {/* Cabeçalho Institucional IFRJ */}
      <header className="sticky top-0 z-30 bg-[#0F3D20] text-white shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={logoIfrj}
              alt="Instituto Federal do Rio de Janeiro"
              className="h-9 w-auto shrink-0"
            />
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
            {podeComprar && (
              <Link to="/sacola" aria-label={`Minha sacola com ${sacola.reduce((t, i) => t + i.quantidade, 0)} itens`} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold">
                <ShoppingBag size={16} /><span>{sacola.reduce((t, i) => t + i.quantidade, 0)}</span>
              </Link>
            )}

            {podeComprar && (
              <Link
                to="/meus-pedidos"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition ${location.pathname === '/meus-pedidos'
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

            {podeAdministrar && (
              <Link
                to="/admin"
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition ${location.pathname === '/admin'
                  ? 'bg-white/25 text-white'
                  : 'bg-white/10 hover:bg-white/20'
                  }`}
              >
                <ShieldCheck size={16} />
                <span className="hidden sm:inline">Administração</span>
              </Link>
            )}

            <Link
              to="/regras"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition ${location.pathname === '/regras'
                ? 'bg-white/25 text-white'
                : 'bg-white/10 hover:bg-white/20'
                }`}
            >
              <BookOpen size={16} />
              <span className="hidden sm:inline">Regras</span>
            </Link>

            <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 text-[11px] font-medium capitalize">
              <ShieldCheck size={12} className="text-emerald-300" />
              {usuario.papel === 'ambos' ? 'Comprador & Vendedor' : usuario.papel}
            </span>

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

        {/* Sub-navegação do Painel do Vendedor */}
        {naAreaVendedor && podeVender && (
          <nav
            aria-label="Seções do painel do vendedor"
            className="bg-white border-b border-[#D5DDD8] text-[#1A1D1B]"
          >
            <div className="max-w-3xl mx-auto px-4 flex">
              <Link
                to="/vendedor/resumo"
                className={`flex-1 py-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 border-b-2 transition ${location.pathname === '/vendedor/resumo'
                  ? 'border-[#1B6B38] text-[#1B6B38]'
                  : 'border-transparent text-[#4A5550] hover:text-[#1A1D1B]'
                  }`}
              >
                <LayoutDashboard size={16} />
                Resumo
              </Link>

              <Link
                to="/vendedor/produtos"
                className={`flex-1 py-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 border-b-2 transition ${location.pathname === '/vendedor/produtos'
                  ? 'border-[#1B6B38] text-[#1B6B38]'
                  : 'border-transparent text-[#4A5550] hover:text-[#1A1D1B]'
                  }`}
              >
                <Package size={16} />
                Meus Produtos
              </Link>

              <Link
                to="/vendedor/pedidos"
                className={`flex-1 py-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 border-b-2 transition ${location.pathname === '/vendedor/pedidos'
                  ? 'border-[#1B6B38] text-[#1B6B38]'
                  : 'border-transparent text-[#4A5550] hover:text-[#1A1D1B]'
                  }`}
              >
                <ShoppingBag size={16} />
                Pedidos
              </Link>

              <Link
                to="/vendedor/perfil"
                className={`flex-1 py-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 border-b-2 transition ${location.pathname === '/vendedor/perfil'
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

      {/* Conteúdo Principal */}
      <main className={`flex-1 w-full max-w-3xl mx-auto px-4 py-6 ${podeComprar && podeVender ? 'pb-24' : 'pb-10'}`}>
        {mensagemSacola && <div role="status" className="mb-4 ifrj-card p-3 text-xs font-semibold text-[#0F3D20] flex items-center justify-between gap-2"><span>{mensagemSacola}</span><button type="button" aria-label="Fechar aviso" onClick={() => setMensagemSacola('')} className="text-[#C8102E]">✕</button></div>}
        <Routes>
          <Route
            path="/vitrine"
            element={
              <div className="space-y-6">
                <VitrinePage usuarioAtual={usuario} onSelecionarProduto={adicionarNaSacola} />
                {usuario.papel === 'comprador' && (
                  <AreaCompradorPage
                    usuario={usuario}
                    onAtualizarUsuario={(atualizado) => setUsuario(atualizado)}
                    onIrParaPainelVendedor={() => navigate('/vendedor/produtos')}
                  />
                )}
              </div>
            }
          />

          <Route path="/sacola" element={podeComprar ? <SacolaPage itens={sacola} onAtualizarQuantidade={alterarQuantidade} onRemover={(id) => setSacola((itens) => itens.filter((i) => i.id !== id))} onLimpar={() => setSacola([])} onVoltar={() => navigate('/vitrine')} /> : <Navigate to="/vitrine" replace />} />

          <Route
            path="/meus-pedidos"
            element={
              podeComprar
                ? <MeusPedidosPage />
                : <Navigate to="/vitrine" replace />
            }
          />

          <Route path="/regras" element={<RegrasPage />} />

          <Route
            path="/admin"
            element={
              podeAdministrar
                ? <AdminPage />
                : <Navigate to="/vitrine" replace />
            }
          />

          <Route
            path="/vendedor/resumo"
            element={
              podeVender
                ? <ResumoVendedorPage />
                : <Navigate to="/vitrine" replace />
            }
          />

          <Route
            path="/vendedor/pedidos"
            element={
              podeVender
                ? <PedidosVendedorPage />
                : <Navigate to="/vitrine" replace />
            }
          />

          <Route
            path="/vendedor/produtos"
            element={
              podeVender ? <ProdutosVendedorPage /> : <Navigate to="/vitrine" replace />
            }
          />

          <Route
            path="/vendedor/perfil"
            element={
              podeVender ? (
                <PerfilVendedorPage
                  usuario={usuario}
                  onAtualizarUsuario={(atualizado) => setUsuario(atualizado)}
                />
              ) : (
                <Navigate to="/vitrine" replace />
              )
            }
          />

          <Route path="*" element={<Navigate to={rotaInicial} replace />} />
        </Routes>
      </main>

      {/* Barra Inferior Responsiva para Papel Duplo (RN12) */}
      {podeComprar && podeVender && (
        <nav
          aria-label="Alternar visão entre comprador e vendedor"
          className="fixed bottom-0 inset-x-0 z-30 bg-white border-t border-[#D5DDD8] shadow-lg"
        >
          <div className="max-w-3xl mx-auto px-4 py-2 grid grid-cols-2 gap-2">
            <Link
              to="/vitrine"
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${!naAreaVendedor && !naSacola
                ? 'bg-[#E8F5EC] text-[#1B6B38]'
                : 'text-[#4A5550] hover:bg-[#F4F6F5]'
                }`}
            >
              <ShoppingBag size={17} />
              <span>Vitrine do Campus</span>
            </Link>

            <Link
              to="/vendedor/produtos"
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${naAreaVendedor
                ? 'bg-[#E8F5EC] text-[#1B6B38]'
                : 'text-[#4A5550] hover:bg-[#F4F6F5]'
                }`}
            >
              <Store size={17} />
              <span>Painel Vendedor</span>
            </Link>
          </div>
        </nav>
      )}
    </div>
  );
}
