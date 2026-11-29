import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, Link, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingBag, Store, LogOut, Package, UserCog, ShieldCheck } from 'lucide-react';
import { apiRequest } from './services/api';
import AuthPage from './pages/AuthPage';
import VitrinePage from './pages/VitrinePage';
import AreaCompradorPage from './pages/AreaCompradorPage';
import PerfilVendedorPage from './pages/PerfilVendedorPage';
import ProdutosVendedorPage from './pages/ProdutosVendedorPage';

export default function App() {
  const [usuario, setUsuario] = useState(null);
  const [carregandoSessao, setCarregandoSessao] = useState(true);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('cantina_token');
    if (!token) {
      setCarregandoSessao(false);
      return;
    }

    async function restaurarSessao() {
      try {
        const dados = await apiRequest('/usuarios/me');
        setUsuario(dados);
      } catch {
        localStorage.removeItem('cantina_token');
        setUsuario(null);
      } finally {
        setCarregandoSessao(false);
      }
    }

    restaurarSessao();
  }, []);

  function handleAutenticado(dadosUsuario) {
    setUsuario(dadosUsuario);
    if (dadosUsuario.papel === 'vendedor' || dadosUsuario.papel === 'ambos') {
      navigate('/vendedor/produtos', { replace: true });
    } else {
      navigate('/vitrine', { replace: true });
    }
  }

  function handleLogout() {
    localStorage.removeItem('cantina_token');
    setUsuario(null);
    navigate('/login', { replace: true });
  }

  if (carregandoSessao) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F4F6F5] p-4">
        <div className="ifrj-card p-6 text-center max-w-sm w-full space-y-2">
          <div className="w-10 h-10 rounded-xl bg-[#1B6B38] text-white font-bold flex items-center justify-center mx-auto">
            IF
          </div>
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
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  const podeComprar = usuario.papel === 'comprador' || usuario.papel === 'ambos';
  const podeVender = usuario.papel === 'vendedor' || usuario.papel === 'ambos';
  const naAreaVendedor = location.pathname.startsWith('/vendedor');
  const rotaInicial = podeVender ? '/vendedor/produtos' : '/vitrine';

  return (
    <div className="min-h-screen bg-[#F4F6F5] text-[#1A1D1B] flex flex-col">
      {/* Cabeçalho Institucional IFRJ */}
      <header className="sticky top-0 z-30 bg-[#0F3D20] text-white shadow-sm">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#1B6B38] border border-white/15 flex items-center justify-center shrink-0 font-extrabold text-sm tracking-tight">
              IFRJ
            </div>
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

      {/* Conteúdo Principal */}
      <main className={`flex-1 w-full max-w-3xl mx-auto px-4 py-6 ${podeComprar && podeVender ? 'pb-24' : 'pb-10'}`}>
        <Routes>
          <Route
            path="/vitrine"
            element={
              <div className="space-y-6">
                <VitrinePage usuarioAtual={usuario} />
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
              className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition ${
                !naAreaVendedor
                  ? 'bg-[#E8F5EC] text-[#1B6B38]'
                  : 'text-[#4A5550] hover:bg-[#F4F6F5]'
              }`}
            >
              <ShoppingBag size={17} />
              <span>Vitrine do Campus</span>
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
              <span>Painel Vendedor</span>
            </Link>
          </div>
        </nav>
      )}
    </div>
  );
}