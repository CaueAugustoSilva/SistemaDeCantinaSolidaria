import { useEffect, useState } from 'react';
import { Calendar, Filter, Store, ShoppingBag, Tag } from 'lucide-react';
import { apiRequest } from '../services/api';

function obterDataHojeLocal() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export default function VitrinePage({ onSelecionarProduto }) {
  const dataHoje = obterDataHojeLocal();

  const [dataSelecionada, setDataSelecionada] = useState(dataHoje);
  const [categoriaSelecionada, setCategoriaSelecionada] = useState('');
  const [vendedorSelecionado, setVendedorSelecionado] = useState('');

  const [produtos, setProdutos] = useState([]);
  const [categoriasDisponiveis, setCategoriasDisponiveis] = useState([]);
  const [vendedoresDisponiveis, setVendedoresDisponiveis] = useState([]);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    carregarVitrine();
  }, [dataSelecionada, categoriaSelecionada, vendedorSelecionado]);

  async function carregarVitrine() {
    try {
      setCarregando(true);
      setErro('');

      const params = new URLSearchParams();
      if (dataSelecionada) params.append('data', dataSelecionada);
      if (categoriaSelecionada) params.append('categoria', categoriaSelecionada);
      if (vendedorSelecionado) params.append('vendedor_id', vendedorSelecionado);

      const resposta = await apiRequest(`/vitrine?${params.toString()}`);
      setProdutos(resposta.produtos || []);
      setCategoriasDisponiveis(resposta.categorias_disponiveis || []);
      setVendedoresDisponiveis(resposta.vendedores_disponiveis || []);
    } catch (err) {
      setErro(err.message || 'Erro ao carregar a vitrine do campus.');
    } finally {
      setCarregando(false);
    }
  }

  function limparFiltros() {
    setDataSelecionada(dataHoje);
    setCategoriaSelecionada('');
    setVendedorSelecionado('');
  }

  function handleAcaoProduto(produto) {
    if (!produto.disponivel) return;
    if (onSelecionarProduto) {
      onSelecionarProduto(produto, dataSelecionada);
    } else {
      alert(
        `"${produto.nome}" selecionado para retirada em ${new Date(
          `${dataSelecionada}T12:00:00`
        ).toLocaleDateString('pt-BR')}! (Fluxo de sacola/pedido será conectado no Módulo 3)`
      );
    }
  }

  const temFiltroExtra = categoriaSelecionada !== '' || vendedorSelecionado !== '' || dataSelecionada !== dataHoje;

  return (
    <div style={{ maxWidth: 680, margin: '0 auto', padding: '16px 16px 36px' }}>
      {/* Banner da Vitrine */}
      <div className="store-banner" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Store size={22} />
          <h1 style={{ margin: 0, fontSize: '1.3rem', fontWeight: 800 }}>
            Vitrine do Campus
          </h1>
        </div>
        <p style={{ margin: '6px 0 0', fontSize: '0.86rem', opacity: 0.92 }}>
          Confira os lanches, refeições e bebidas disponíveis para encomenda ou retirada.
        </p>
      </div>

      {/* Barra de Filtros (RF04) */}
      <section
        aria-label="Filtros da vitrine"
        className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 mb-5 space-y-3"
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-800">
            <Filter size={15} className="text-green-700" />
            Filtrar ofertas
          </span>

          {temFiltroExtra && (
            <button
              type="button"
              onClick={limparFiltros}
              className="text-xs font-medium text-green-700 hover:underline"
            >
              Resetar filtros
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Filtro por Data (padrão = hoje) */}
          <div>
            <label
              htmlFor="filtro-data"
              className="flex items-center gap-1 text-xs font-semibold text-gray-600 mb-1"
            >
              <Calendar size={13} />
              Data de retirada
            </label>
            <input
              id="filtro-data"
              type="date"
              min={dataHoje}
              value={dataSelecionada}
              onChange={(e) => {
                setDataSelecionada(e.target.value || dataHoje);
                setCategoriaSelecionada('');
                setVendedorSelecionado('');
              }}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>

          {/* Filtro por Categoria */}
          <div>
            <label
              htmlFor="filtro-categoria"
              className="flex items-center gap-1 text-xs font-semibold text-gray-600 mb-1"
            >
              <Tag size={13} />
              Categoria
            </label>
            <select
              id="filtro-categoria"
              value={categoriaSelecionada}
              onChange={(e) => setCategoriaSelecionada(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-600"
            >
              <option value="">Todas as categorias</option>
              {categoriasDisponiveis.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Filtro por Vendedor */}
          <div>
            <label
              htmlFor="filtro-vendedor"
              className="flex items-center gap-1 text-xs font-semibold text-gray-600 mb-1"
            >
              <Store size={13} />
              Vendedor
            </label>
            <select
              id="filtro-vendedor"
              value={vendedorSelecionado}
              onChange={(e) => setVendedorSelecionado(e.target.value)}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-600"
            >
              <option value="">Todos os vendedores</option>
              {vendedoresDisponiveis.map((vend) => (
                <option key={vend.id} value={vend.id}>
                  {vend.nome}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {erro && (
        <div role="alert" className="p-3 mb-4 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {erro}
        </div>
      )}

      {/* Listagem de Produtos da Vitrine */}
      <section aria-label="Produtos ofertados" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-gray-900">
            Ofertas para{' '}
            {dataSelecionada === dataHoje
              ? 'Hoje'
              : new Date(`${dataSelecionada}T12:00:00`).toLocaleDateString('pt-BR')}
          </h2>
          <span className="text-xs text-gray-500">
            {produtos.length} {produtos.length === 1 ? 'item encontrado' : 'itens encontrados'}
          </span>
        </div>

        {carregando ? (
          <div className="bg-white rounded-xl border border-gray-200 p-8 text-center text-sm text-gray-500">
            Carregando ofertas da vitrine...
          </div>
        ) : produtos.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-gray-300 p-8 text-center space-y-2">
            <p className="text-sm font-medium text-gray-700">
              Nenhuma oferta encontrada para os filtros selecionados.
            </p>
            <p className="text-xs text-gray-500">
              Tente escolher outra data no calendário acima ou limpar os filtros.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {produtos.map((produto) => {
              const esgotado = !produto.disponivel;

              return (
                <article
                  key={produto.id}
                  aria-disabled={esgotado}
                  className={`rounded-xl border p-4 transition flex flex-col sm:flex-row gap-4 ${
                    esgotado
                      ? 'bg-gray-100/90 border-gray-200 opacity-65 select-none'
                      : 'bg-white border-gray-200 shadow-sm hover:border-green-300'
                  }`}
                >
                  {/* Foto do produto */}
                  {produto.url_foto ? (
                    <img
                      src={produto.url_foto}
                      alt={`Foto de ${produto.nome}`}
                      className={`w-full sm:w-24 h-36 sm:h-24 rounded-lg object-cover border border-gray-200 shrink-0 ${
                        esgotado ? 'grayscale' : ''
                      }`}
                    />
                  ) : (
                    <div
                      aria-label={`Produto ${produto.nome} sem foto`}
                      className="w-full sm:w-24 h-24 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center text-xs text-gray-400 shrink-0 text-center p-2"
                    >
                      Sem foto
                    </div>
                  )}

                  {/* Informações centrais */}
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-gray-900 text-base leading-snug">
                          {produto.nome}
                        </h3>

                        <span
                          className={`shrink-0 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            esgotado
                              ? 'bg-red-100 text-red-700'
                              : 'bg-green-100 text-green-800'
                          }`}
                        >
                          {esgotado ? 'Esgotado' : 'Disponível'}
                        </span>
                      </div>

                      <p className="text-xs text-gray-600 mt-1 flex items-center gap-1">
                        <Store size={12} className="text-green-700 shrink-0" />
                        <span className="font-medium text-gray-700">{produto.vendedor_nome}</span>
                        <span>•</span>
                        <span>{produto.categoria}</span>
                      </p>

                      {produto.descricao && (
                        <p className="text-xs text-gray-600 mt-1.5 line-clamp-2">
                          {produto.descricao}
                        </p>
                      )}

                      {produto.ofertas_na_data?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {produto.ofertas_na_data.map((of, idx) => (
                            <span
                              key={idx}
                              className="text-[11px] px-2 py-0.5 rounded bg-gray-100 border border-gray-200 text-gray-700"
                            >
                              {of.turno || 'Turno integral'}
                              {of.quantidade_prevista != null ? ` • ${of.quantidade_prevista} un.` : ''}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Rodapé do Card: Preço + Botão de ação (oculto se Esgotado - RF05) */}
                    <div className="flex items-center justify-between gap-3 mt-3 pt-2.5 border-t border-gray-100">
                      <span
                        className={`text-lg font-extrabold ${
                          esgotado ? 'text-gray-500 line-through' : 'text-green-700'
                        }`}
                      >
                        R$ {Number(produto.preco_unitario).toFixed(2).replace('.', ',')}
                      </span>

                      {!esgotado && (
                        <button
                          type="button"
                          onClick={() => handleAcaoProduto(produto)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-green-700 hover:bg-green-800 text-white text-xs font-bold transition cursor-pointer"
                        >
                          <ShoppingBag size={14} />
                          {produto.aceita_encomenda ? 'Encomendar' : 'Reservar'}
                        </button>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}