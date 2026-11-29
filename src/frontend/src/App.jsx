import { useEffect, useState } from 'react';
import { Routes, Route, Navigate, Link, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingBag, Store, LogOut, Package, UserCog } from 'lucide-react';
import { apiRequest } from './services/api';
import AuthPage from './pages/AuthPage';
import AreaCompradorPage from './pages/AreaCompradorPage';
import PerfilVendedorPage from './pages/PerfilVendedorPage';
import ProdutosVendedorPage from './pages/ProdutosVendedorPage';
import VitrinePage from './pages/VitrinePage';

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
      <div className="app-shell">
        <div className="store-banner">
          <h2>Carregando Cantina Solidária...</h2>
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
    <div>
      {/* Barra superior de sessão */}
      <div
        style={{
          maxWidth: 680,
          margin: '0 auto',
          background: '#1A1D1B',
          color: '#FFFFFF',
          padding: '8px 16px',
          fontSize: '0.8rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span>
          <strong>{usuario.nome}</strong> • <span style={{ textTransform: 'capitalize' }}>{usuario.papel}</span>
        </span>
        <button
          type="button"
          onClick={handleLogout}
          style={{
            background: 'transparent',
            border: 'none',
            color: '#FFA8A8',
            cursor: 'pointer',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <LogOut size={14} />
          Sair
        </button>
      </div>

      {/* Sub-navegação do Painel do Vendedor */}
      {naAreaVendedor && podeVender && (
        <div
          style={{
            maxWidth: 680,
            margin: '0 auto',
            display: 'flex',
            borderBottom: '1px solid #E2E8F0',
            background: '#FFFFFF',
          }}
        >
          <Link
            to="/vendedor/produtos"
            style={{
              flex: 1,
              padding: '12px 16px',
              textDecoration: 'none',
              borderBottom:
                location.pathname === '/vendedor/produtos'
                  ? '3px solid #15803D'
                  : '3px solid transparent',
              color: location.pathname === '/vendedor/produtos' ? '#15803D' : '#475569',
              fontWeight: location.pathname === '/vendedor/produtos' ? 700 : 500,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <Package size={16} />
            Meus Produtos
          </Link>

          <Link
            to="/vendedor/perfil"
            style={{
              flex: 1,
              padding: '12px 16px',
              textDecoration: 'none',
              borderBottom:
                location.pathname === '/vendedor/perfil'
                  ? '3px solid #15803D'
                  : '3px solid transparent',
              color: location.pathname === '/vendedor/perfil' ? '#15803D' : '#475569',
              fontWeight: location.pathname === '/vendedor/perfil' ? 700 : 500,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <UserCog size={16} />
            Perfil da Loja
          </Link>
        </div>
      )}

      {/* Rotas da Aplicação */}
      <div className={podeComprar && podeVender ? 'app-shell-with-nav' : ''}>
        <Routes>
          <Route
            path="/vitrine"
            element={
              <div>
              <VitrinePage />
              <AreaCompradorPage
                usuario={usuario}
                onAtualizarUsuario={(atualizado) => setUsuario(atualizado)}
                onIrParaPainelVendedor={() => navigate('/vendedor/produtos')}
              />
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
      </div>

      {/* Menu inferior quando o usuário possui ambos os papéis */}
      {podeComprar && podeVender && (
        <nav className="bottom-nav" aria-label="Navegação principal">
          <Link
            to="/vitrine"
            className={`nav-item ${!naAreaVendedor ? 'active' : ''}`}
            style={{ textDecoration: 'none' }}
          >
            <ShoppingBag size={20} />
            <span>Vitrine / Meus Pedidos</span>
          </Link>
          <Link
            to="/vendedor/produtos"
            className={`nav-item ${naAreaVendedor ? 'active' : ''}`}
            style={{ textDecoration: 'none' }}
          >
            <Store size={20} />
            <span>Painel do Vendedor</span>
          </Link>
        </nav>
      )}
    </div>
  );
}