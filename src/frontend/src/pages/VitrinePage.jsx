import { useEffect, useState } from 'react';
import { Calendar, Filter, Store, ShoppingBag, Tag, Clock, AlertCircle } from 'lucide-react';
import { apiRequest } from '../services/api';

function obterDataHojeLocal() {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export default function VitrinePage({ usuarioAtual, onSelecionarProduto }) {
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
    if (usuarioAtual && usuarioAtual.id === produto.vendedor_usuario_id) return;

    if (onSelecionarProduto) {
      onSelecionarProduto(produto, dataSelecionada);
    } else {
      alert(
        `"${produto.nome}" selecionado para retirada em ${new Date(
          `${dataSelecionada}T12:00:00`
        ).toLocaleDateString('pt-BR')}! (Módulo 3: Sacola e Encomendas)`
      );
    }
  }

  const temFiltroAtivo =
    categoriaSelecionada !== '' || vendedorSelecionado !== '' || dataSelecionada !== dataHoje;

  return (
    <div className="space-y-5">
      {/* Banner Institucional da Vitrine */}
      <div className="rounded-2xl bg-gradient-to-r from-[#0F3D20] to-[#1B6B38] text-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <Store size={20} className="text-emerald-200" />
          <h1 className="text-lg sm:text-xl font-extrabold tracking-tight">
            Vitrine Digital do Campus
          </h1>
        </div>
        <p className="text-xs sm:text-sm text-emerald-100 mt-1">
          Consulte os alimentos e bebidas ofertados pela comunidade do IFRJ para retirada presencial.
        </p>
      </div>

      {/* Barra de Filtros (RF04) */}
      <section aria-label="Filtros da vitrine" className="ifrj-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#0F3D20]">
            <Filter size={14} className="text-[#1B6B38]" />
            Filtrar Ofertas
          </span>

          {temFiltroAtivo && (
            <button
              type="button"
              onClick={limparFiltros}
              className="text-xs font-semibold text-[#C8102E] hover:underline cursor-pointer"
            >
              Limpar filtros
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label htmlFor="vitrine-data" className="ifrj-label flex items-center gap-1">
              <Calendar size={12} className="text-[#1B6B38]" />
              Data de retirada
            </label>
            <input
              id="vitrine-data"
              type="date"
              min={dataHoje}
              value={dataSelecionada}
              onChange={(e) => {
                setDataSelecionada(e.target.value || dataHoje);
                setCategoriaSelecionada('');
                setVendedorSelecionado('');
              }}
              className="ifrj-input"
            />
          </div>

          <div>
            <label htmlFor="vitrine-categoria" className="ifrj-label flex items-center gap-1">
              <Tag size={12} className="text-[#1B6B38]" />
              Categoria
            </label>
            <select
              id="vitrine-categoria"
              value={categoriaSelecionada}
              onChange={(e) => setCategoriaSelecionada(e.target.value)}
              className="ifrj-input"
            >
              <option value="">Todas as categorias</option>
              {categoriasDisponiveis.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="vitrine-vendedor" className="ifrj-label flex items-center gap-1">
              <Store size={12} className="text-[#1B6B38]" />
              Vendedor
            </label>
            <select
              id="vitrine-vendedor"
              value={vendedorSelecionado}
              onChange={(e) => setVendedorSelecionado(e.target.value)}
              className="ifrj-input"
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
        <div role="alert" className="p-3.5 rounded-xl bg-[#FDECEC] border border-[#F5C2C9] text-[#C8102E] text-xs font-medium flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      {/* Listagem de Produtos */}
      <section aria-label="Produtos ofertados" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm sm:text-base font-bold text-[#1A1D1B]">
            Ofertas para{' '}
            {dataSelecionada === dataHoje
              ? 'Hoje'
              : new Date(`${dataSelecionada}T12:00:00`).toLocaleDateString('pt-BR')}
          </h2>
          <span className="text-xs font-medium text-[#4A5550]">
            {produtos.length} {produtos.length === 1 ? 'item' : 'itens'}
          </span>
        </div>

        {carregando ? (
          <div className="ifrj-card p-8 text-center text-xs text-[#4A5550]">
            Carregando ofertas da vitrine...
          </div>
        ) : produtos.length === 0 ? (
          <div className="ifrj-card border-dashed p-8 text-center space-y-1.5">
            <p className="text-sm font-semibold text-[#1A1D1B]">
              Nenhuma oferta encontrada para os filtros selecionados.
            </p>
            <p className="text-xs text-[#4A5550]">
              Selecione outra data no calendário acima ou limpe os filtros.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {produtos.map((produto) => {
              const esgotado = !produto.disponivel;
              const proprioProduto =
                usuarioAtual && usuarioAtual.id === produto.vendedor_usuario_id;

              return (
                <article
                  key={produto.id}
                  aria-disabled={esgotado}
                  className={`ifrj-card p-4 transition flex flex-col sm:flex-row gap-4 ${
                    esgotado
                      ? 'bg-[#F4F6F5] border-[#D5DDD8] opacity-65 select-none'
                      : 'hover:border-[#1B6B38]/50'
                  }`}
                >
                  {produto.url_foto ? (
                    <img
                      src={produto.url_foto}
                      alt={`Foto de ${produto.nome}`}
                      className={`w-full sm:w-24 h-36 sm:h-24 rounded-xl object-cover border border-[#D5DDD8] shrink-0 ${
                        esgotado ? 'grayscale' : ''
                      }`}
                    />
                  ) : (
                    <div
                      aria-label={`Produto ${produto.nome} sem foto`}
                      className="w-full sm:w-24 h-24 rounded-xl bg-[#F4F6F5] border border-[#D5DDD8] flex items-center justify-center text-xs text-[#4A5550] shrink-0 text-center p-2"
                    >
                      Sem foto
                    </div>
                  )}

                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-sm sm:text-base text-[#1A1D1B] leading-snug">
                          {produto.nome}
                        </h3>

                        <span
                          className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            esgotado
                              ? 'bg-[#FDECEC] text-[#C8102E]'
                              : 'bg-[#E8F5EC] text-[#1B6B38]'
                          }`}
                        >
                          {esgotado ? 'Esgotado' : 'Disponível'}
                        </span>
                      </div>

                      <p className="text-xs text-[#4A5550] mt-1 flex flex-wrap items-center gap-1.5">
                        <span className="inline-flex items-center gap-1 font-semibold text-[#1A1D1B]">
                          <Store size={12} className="text-[#1B6B38]" />
                          {produto.vendedor_nome}
                        </span>
                        <span>•</span>
                        <span>{produto.categoria}</span>
                      </p>

                      {produto.descricao && (
                        <p className="text-xs text-[#4A5550] mt-1.5 line-clamp-2">
                          {produto.descricao}
                        </p>
                      )}

                      {produto.ofertas_na_data?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {produto.ofertas_na_data.map((of, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-[#F4F6F5] border border-[#D5DDD8] text-[#1A1D1B]"
                            >
                              <Clock size={11} className="text-[#1B6B38]" />
                              {of.turno || 'Turno integral'}
                              {of.quantidade_prevista != null ? ` • ${of.quantidade_prevista} un.` : ''}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-3 mt-3 pt-2.5 border-t border-[#F4F6F5]">
                      <span
                        className={`text-lg font-extrabold ${
                          esgotado ? 'text-[#4A5550] line-through' : 'text-[#1B6B38]'
                        }`}
                      >
                        R$ {Number(produto.preco_unitario).toFixed(2).replace('.', ',')}
                      </span>

                      {!esgotado &&
                        (proprioProduto ? (
                          <span className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-[#F4F6F5] text-[#4A5550]">
                            Seu produto (RN12)
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleAcaoProduto(produto)}
                            className="ifrj-btn-primary py-2 px-3.5 text-xs"
                          >
                            <ShoppingBag size={14} />
                            {produto.aceita_encomenda ? 'Encomendar' : 'Reservar'}
                          </button>
                        ))}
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