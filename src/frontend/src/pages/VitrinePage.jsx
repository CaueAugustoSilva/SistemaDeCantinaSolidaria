
import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Store,
  CalendarDays,
  Filter,
  ChevronLeft,
  ChevronRight,
  ArrowLeft,
  ShoppingBag,
  Clock3,
  AlertCircle,
  Tag,
  CakeSlice,
  Coffee,
  Sandwich,
  Heart,
  Package,
  Search
} from 'lucide-react';

import { apiRequest } from '../services/api';
import DataBR from '../components/DataBR';

function obterHoje() {
  const agora = new Date();

  return [
    agora.getFullYear(),
    String(agora.getMonth() + 1).padStart(2, '0'),
    String(agora.getDate()).padStart(2, '0')
  ].join('-');
}

function formatarData(data) {
  if (!data) return '';

  return new Date(
    `${data}T12:00:00`
  ).toLocaleDateString('pt-BR');
}

function moeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function normalizar(texto) {
  return String(texto || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}

// Organiza as categorias livres já cadastradas no banco.
function grupoProduto(produto) {
  const categoria = normalizar(produto.categoria);
  const nome = normalizar(produto.nome);
  const busca = `${categoria} ${nome}`;

  if (
    produto.tipo === 'bebida' ||
    /bebida|suco|refrigerante|agua|cafe|cha|vitamina|milkshake/.test(busca)
  ) {
    return 'Bebidas';
  }

  if (
    /doce|sobremesa|bolo|cookie|brownie|brigadeiro|trufa|pudim|torta doce|chocolate|cupcake|mousse/.test(busca)
  ) {
    return 'Doces';
  }

  if (
    /salgad|coxinha|empada|pastel|esfiha|sanduiche|hamburguer|pizza|pao de queijo|quiche|lanche|marmita/.test(busca)
  ) {
    return 'Salgados';
  }

  return 'Outros';
}

const SECOES = [
  {
    nome: 'Doces',
    descricao: 'Um toque especial para adoçar seu dia.',
    icone: CakeSlice
  },
  {
    nome: 'Salgados',
    descricao: 'Opções para matar aquela fome.',
    icone: Sandwich
  },
  {
    nome: 'Bebidas',
    descricao: 'Para acompanhar seu lanche.',
    icone: Coffee
  },
  {
    nome: 'Outros',
    descricao: 'Mais opções disponíveis no campus.',
    icone: Package
  }
];

// =====================================================
// CARTÃO DE PRODUTO COM EFEITO DE HOVER
// =====================================================

function CartaoProduto({ produto, onAbrirVendedor }) {
  return (
    <button
      type="button"
      onClick={() => onAbrirVendedor(produto.vendedor_id)}
      aria-label={`Ver produtos de ${produto.vendedor_nome}: ${produto.nome}`}
      className="group relative w-44 sm:w-48 h-60 sm:h-64 shrink-0 rounded-2xl overflow-hidden text-left bg-[#0F3D20] shadow-sm border border-[#D5DDD8] transition-transform duration-300 ease-out hover:scale-[1.06] hover:z-10 hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B6B38] cursor-pointer"
    >
      {produto.url_foto ? (
        <img
          src={produto.url_foto}
          alt={produto.nome}
          loading="lazy"
          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-110 ${
            !produto.disponivel ? 'grayscale' : ''
          }`}
        />
      ) : (
        <div className="w-full h-full bg-gradient-to-br from-[#1B6B38] to-[#0F3D20] flex flex-col gap-2 items-center justify-center text-white/80">
          <ShoppingBag size={36} />
          <span className="text-xs">Sem foto</span>
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent" />

      <div className="absolute left-0 right-0 bottom-0 p-3 text-white transition-transform duration-300 group-hover:-translate-y-1">
        <span className="inline-block text-[10px] font-semibold bg-white/20 rounded-md px-2 py-1 mb-2">
          {produto.categoria}
        </span>

        <h3 className="text-sm font-extrabold leading-snug line-clamp-2">
          {produto.nome}
        </h3>

        <p className="text-[11px] text-white/80 mt-1 truncate">
          {produto.vendedor_nome}
        </p>

        <p className="font-extrabold text-sm text-emerald-200 mt-2">
          {moeda(produto.preco_unitario)}
        </p>

        <p className="text-[11px] text-white/90 mt-1 font-semibold">
          {!produto.disponivel
            ? 'Esgotado'
            : 'Ver vendedor e ofertas'}
        </p>
      </div>
    </button>
  );
}

// =====================================================
// CARROSSEL HORIZONTAL
// =====================================================

function CarrosselCategoria({
  secao,
  produtos,
  onAbrirVendedor
}) {
  const trilhoRef = useRef(null);
  const Icone = secao.icone;

  if (!produtos.length) return null;

  function movimentar(direcao) {
    trilhoRef.current?.scrollBy({
      left: direcao * 420,
      behavior: 'smooth'
    });
  }

  return (
    <section className="space-y-3">
      <div className="flex justify-between items-center gap-3">
        <div>
          <h2 className="flex items-center gap-2 font-extrabold text-lg text-[#0F3D20]">
            <Icone size={21} className="text-[#1B6B38]" />
            {secao.nome}
          </h2>

          <p className="text-xs text-[#4A5550] mt-1">
            {secao.descricao} • {produtos.length}{' '}
            {produtos.length === 1 ? 'produto' : 'produtos'}
          </p>
        </div>

        <div className="hidden sm:flex gap-2">
          <button
            type="button"
            onClick={() => movimentar(-1)}
            aria-label={`Voltar carrossel de ${secao.nome}`}
            className="ifrj-btn-secondary p-2"
          >
            <ChevronLeft size={19} />
          </button>

          <button
            type="button"
            onClick={() => movimentar(1)}
            aria-label={`Avançar carrossel de ${secao.nome}`}
            className="ifrj-btn-secondary p-2"
          >
            <ChevronRight size={19} />
          </button>
        </div>
      </div>

      <div
        ref={trilhoRef}
        className="cantina-carrossel flex gap-4 overflow-x-auto overflow-y-hidden scroll-smooth snap-x snap-mandatory py-3 px-2 -mx-2"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {produtos.map((produto) => (
          <div key={produto.id} className="snap-start shrink-0">
            <CartaoProduto
              produto={produto}
              onAbrirVendedor={onAbrirVendedor}
            />
          </div>
        ))}
      </div>
    </section>
  );
}

// =====================================================
// PÁGINA PRINCIPAL DA VITRINE
// =====================================================

export default function VitrinePage({
  usuarioAtual,
  onSelecionarProduto
}) {
  const [parametros, setParametros] = useSearchParams();
  const vendedorAbertoId = parametros.get('vendedor');

  const hoje = obterHoje();

  const [dataSelecionada, setDataSelecionada] = useState(hoje);
  const [categoriaSelecionada, setCategoriaSelecionada] =
    useState('');
  const [vendedorSelecionado, setVendedorSelecionado] =
    useState('');
  const [busca, setBusca] = useState('');

  const [favoritosIds, setFavoritosIds] = useState([]);
  const [erroFavorito, setErroFavorito] = useState('');
  const [produtos, setProdutos] = useState([]);
  const [categoriasDisponiveis, setCategoriasDisponiveis] =
    useState([]);
  const [vendedoresDisponiveis, setVendedoresDisponiveis] =
    useState([]);

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  // A página do vendedor mostra sempre suas ofertas de hoje.
  const dataConsulta = vendedorAbertoId
    ? hoje
    : (dataSelecionada || hoje);

  useEffect(() => {
    let ativo = true;

    async function carregar() {
      try {
        setCarregando(true);
        setErro('');

        const params = new URLSearchParams({
          data: dataConsulta
        });

        const resposta = await apiRequest(
          `/vitrine?${params.toString()}`
        );

        if (!ativo) return;

        setProdutos(resposta.produtos || []);
        setCategoriasDisponiveis(
          resposta.categorias_disponiveis || []
        );
        setVendedoresDisponiveis(
          resposta.vendedores_disponiveis || []
        );
      } catch (err) {
        if (ativo) {
          setErro(
            err.message || 'Erro ao carregar ofertas.'
          );
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    const inicio = setTimeout(() => {
      void carregar();
    }, 0);

    return () => {
      ativo = false;
      clearTimeout(inicio);
    };
  }, [dataConsulta]);

  useEffect(() => {
    if (!['comprador','ambos'].includes(usuarioAtual?.papel)) return;
    let ativo = true;
    apiRequest('/favoritos').then(dados => {
      if (ativo) setFavoritosIds(dados.vendedores_ids || []);
    }).catch(err => { if(ativo) setErroFavorito(err.message); });
    return () => { ativo = false; };
  }, [usuarioAtual?.id, usuarioAtual?.papel]);

  async function alternarFavorito(id) {
    const favorito = favoritosIds.includes(id);
    try {
      await apiRequest(`/favoritos/${id}`, {method: favorito ? 'DELETE' : 'POST'});
      setFavoritosIds(anteriores => favorito ? anteriores.filter(valor => valor !== id) : [...anteriores, id]);
      setErroFavorito('');
    } catch(err) {setErroFavorito(err.message || 'Não foi possível atualizar favoritos.');}
  }

  function abrirVendedor(id) {
    setParametros({ vendedor: id });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function voltarVitrine() {
    setParametros({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function adicionarProduto(produto) {
    if (!produto.disponivel) return;

    if (
      usuarioAtual?.id === produto.vendedor_usuario_id
    ) {
      return;
    }

    onSelecionarProduto?.(produto, hoje);
  }

  function limparFiltros() {
    setDataSelecionada(hoje);
    setCategoriaSelecionada('');
    setVendedorSelecionado('');
    setBusca('');
  }

  const filtrados = produtos.filter((produto) => {
    if (
      vendedorSelecionado &&
      produto.vendedor_id !== vendedorSelecionado &&
      !vendedorAbertoId
    ) {
      return false;
    }

    if (
      categoriaSelecionada &&
      normalizar(produto.categoria) !==
        normalizar(categoriaSelecionada) &&
      !vendedorAbertoId
    ) {
      return false;
    }

    if (
      busca.trim() &&
      !normalizar(
        `${produto.nome} ${produto.categoria} ${produto.vendedor_nome}`
      ).includes(normalizar(busca)) &&
      !vendedorAbertoId
    ) {
      return false;
    }

    return true;
  });

  const temFiltro =
    categoriaSelecionada ||
    vendedorSelecionado ||
    busca ||
    dataSelecionada !== hoje;

  // ===================================================
  // PERFIL/CATÁLOGO DO VENDEDOR
  // ===================================================

  if (vendedorAbertoId) {
    const ofertasVendedor = produtos.filter(
      (p) => p.vendedor_id === vendedorAbertoId
    );

    const vendedor =
      vendedoresDisponiveis.find(
        (v) => v.id === vendedorAbertoId
      );

    const nome =
      vendedor?.nome ||
      ofertasVendedor[0]?.vendedor_nome ||
      'Vendedor';

    const turnos =
      ofertasVendedor[0]?.vendedor_turnos ||
      'Consulte a disponibilidade com o vendedor.';

    return (
      <div className="space-y-5">
        <button
          type="button"
          onClick={voltarVitrine}
          className="ifrj-btn-secondary"
        >
          <ArrowLeft size={17} />
          Voltar à vitrine
        </button>

        <div className="rounded-2xl bg-gradient-to-r from-[#0F3D20] to-[#1B6B38] text-white p-5">
          <div className="flex gap-3 items-center">
            <div className="rounded-xl bg-white/15 p-3">
              <Store size={27} />
            </div>

            <div>
              <p className="text-xs text-emerald-100">
                Perfil do vendedor
              </p>

              <h1 className="font-extrabold text-xl">
                {nome}
              </h1>
              {['comprador','ambos'].includes(usuarioAtual?.papel) && (
                <button type="button" onClick={() => alternarFavorito(vendedorAbertoId)}
                  className="inline-flex items-center gap-2 bg-white/15 rounded-lg px-3 py-1.5 mt-2 text-xs font-bold">
                  <Heart size={16} fill={favoritosIds.includes(vendedorAbertoId) ? 'currentColor' : 'none'} />
                  {favoritosIds.includes(vendedorAbertoId) ? 'Desfavoritar vendedor' : 'Favoritar vendedor'}
                </button>
              )}

              <p className="text-xs text-emerald-100 mt-1">
                Cantina Solidária • IFRJ
              </p>
            </div>
          </div>
        </div>

        <div className="ifrj-card p-4 space-y-2">
          <p className="text-sm font-bold text-[#0F3D20] flex items-center gap-2">
            <Clock3 size={17} />
            Disponibilidade habitual
          </p>

          <p className="text-sm text-[#4A5550]">
            {turnos}
          </p>

          <p className="text-xs text-[#4A5550]">
            Ofertas do dia {formatarData(hoje)}
          </p>
        </div>

        {erroFavorito && <p role="alert" className="text-xs text-[#C8102E]">{erroFavorito}</p>}
        {erro && (
          <div role="alert" className="p-3 rounded-xl bg-[#FDECEC] text-[#C8102E] text-sm">
            {erro}
          </div>
        )}

        {carregando ? (
          <div className="ifrj-card p-6 text-center text-sm">
            Carregando produtos do vendedor...
          </div>
        ) : ofertasVendedor.length === 0 ? (
          <div className="ifrj-card p-6 text-center text-sm text-[#4A5550]">
            Não encontramos ofertas desse vendedor para hoje.
          </div>
        ) : (
          <section className="space-y-4">
            <h2 className="font-extrabold text-lg text-[#0F3D20]">
              Produtos ofertados hoje ({ofertasVendedor.length})
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {ofertasVendedor.map((produto) => {
                const proprio =
                  usuarioAtual?.id ===
                  produto.vendedor_usuario_id;

                return (
                  <article
                    key={produto.id}
                    className="ifrj-card overflow-hidden"
                  >
                    {produto.url_foto ? (
                      <img
                        src={produto.url_foto}
                        alt={produto.nome}
                        className="w-full h-48 object-cover"
                      />
                    ) : (
                      <div className="h-48 bg-[#E8F5EC] flex items-center justify-center text-[#1B6B38]">
                        <ShoppingBag size={36} />
                      </div>
                    )}

                    <div className="p-4 space-y-3">
                      <div className="flex justify-between gap-2">
                        <h3 className="font-extrabold text-[#0F3D20]">
                          {produto.nome}
                        </h3>

                        <span className={`text-[11px] font-bold rounded-full px-2 py-1 h-fit ${
                          produto.disponivel
                            ? 'bg-[#E8F5EC] text-[#1B6B38]'
                            : 'bg-[#FDECEC] text-[#C8102E]'
                        }`}>
                          {produto.disponivel
                            ? 'Disponível'
                            : 'Esgotado'}
                        </span>
                      </div>

                      <p className="text-xs text-[#4A5550]">
                        {produto.categoria}
                      </p>

                      {produto.descricao && (
                        <p className="text-sm text-[#4A5550]">
                          {produto.descricao}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-2">
                        {produto.ofertas_na_data?.map((of, i) => (
                          <span
                            key={i}
                            className="rounded-md bg-[#F4F6F5] px-2 py-1 text-[11px]"
                          >
                            {of.turno || 'Turno integral'}
                          </span>
                        ))}
                      </div>

                      <p className="font-extrabold text-lg text-[#1B6B38]">
                        {moeda(produto.preco_unitario)}
                      </p>

                      {proprio ? (
                        <p className="text-xs font-medium text-[#4A5550]">
                          Este produto pertence a você.
                        </p>
                      ) : (
                        <button
                          type="button"
                          disabled={!produto.disponivel}
                          onClick={() => adicionarProduto(produto)}
                          className="ifrj-btn-primary w-full disabled:opacity-50"
                        >
                          <ShoppingBag size={17} />
                          {produto.disponivel
                            ? 'Adicionar à sacola'
                            : 'Produto esgotado'}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  }

  // ===================================================
  // VITRINE COM CARROSSÉIS
  // ===================================================

  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-gradient-to-r from-[#0F3D20] to-[#1B6B38] text-white p-5">
        <div className="flex items-center gap-2">
          <Store size={21} />
          <h1 className="text-xl font-extrabold">
            Vitrine Digital do Campus
          </h1>
        </div>

        <p className="text-sm text-emerald-100 mt-2">
          Descubra o que a comunidade IFRJ está
          preparando. Explore as categorias e clique
          em um produto para conhecer o vendedor.
        </p>
      </div>

      <section className="ifrj-card p-4 space-y-3">
        <div className="flex justify-between items-center gap-2">
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#0F3D20]">
            <Filter size={16} />
            Filtrar ofertas
          </h2>

          {Boolean(temFiltro) && (
            <button
              type="button"
              onClick={limparFiltros}
              className="text-xs font-bold text-[#C8102E]"
            >
              Limpar filtros
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="ifrj-label" htmlFor="data-oferta">
              <CalendarDays size={13} className="inline mr-1" />
              Data
            </label>

            <DataBR id="data-oferta" value={dataSelecionada}
              min={hoje} onChange={setDataSelecionada} />
          </div>

          <div>
            <label className="ifrj-label" htmlFor="categoria-vitrine">
              <Tag size={13} className="inline mr-1" />
              Categoria
            </label>

            <select
              id="categoria-vitrine"
              value={categoriaSelecionada}
              onChange={(e) =>
                setCategoriaSelecionada(e.target.value)
              }
              className="ifrj-input"
            >
              <option value="">Todas</option>

              {categoriasDisponiveis.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="ifrj-label" htmlFor="vendedor-vitrine">
              <Store size={13} className="inline mr-1" />
              Vendedor
            </label>

            <select
              id="vendedor-vitrine"
              value={vendedorSelecionado}
              onChange={(e) =>
                setVendedorSelecionado(e.target.value)
              }
              className="ifrj-input"
            >
              <option value="">Todos</option>

              {vendedoresDisponiveis.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.nome}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="relative">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4A5550]"
          />

          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar produto ou vendedor..."
            className="ifrj-input pl-10"
            aria-label="Buscar ofertas"
          />
        </div>
      </section>

      <div className="flex items-center justify-between gap-3">
        <h2 className="font-bold text-sm text-[#0F3D20]">
          Ofertas para{' '}
          {dataSelecionada === hoje
            ? 'hoje'
            : formatarData(dataSelecionada)}
        </h2>

        <span className="text-xs text-[#4A5550]">
          {filtrados.length} produtos
        </span>
      </div>

      {erro && (
        <div role="alert" className="p-3 rounded-xl bg-[#FDECEC] text-[#C8102E] text-sm flex gap-2">
          <AlertCircle size={17} />
          {erro}
        </div>
      )}

      {carregando ? (
        <div className="ifrj-card p-8 text-center text-sm text-[#4A5550]">
          Carregando ofertas...
        </div>
      ) : filtrados.length === 0 ? (
        <div className="ifrj-card p-8 text-center space-y-2">
          <ShoppingBag
            size={34}
            className="text-[#1B6B38] mx-auto"
          />

          <p className="text-sm font-bold">
            Nenhuma oferta encontrada.
          </p>

          <p className="text-xs text-[#4A5550]">
            Tente outra data ou limpe os filtros.
          </p>
        </div>
      ) : (
        <div className="space-y-7">
          {favoritosIds.length > 0 && filtrados.some(p => favoritosIds.includes(p.vendedor_id)) && (
            <CarrosselCategoria
              secao={{nome:'Meus vendedores favoritos',descricao:'Ofertas dos vendedores que você acompanha',icone:Heart}}
              produtos={filtrados.filter(p => favoritosIds.includes(p.vendedor_id))}
              onAbrirVendedor={abrirVendedor}
            />
          )}
          {SECOES.map((secao) => (
            <CarrosselCategoria
              key={secao.nome}
              secao={secao}
              produtos={filtrados.filter(
                (p) => grupoProduto(p) === secao.nome
              )}
              onAbrirVendedor={abrirVendedor}
            />
          ))}
        </div>
      )}
    </div>
  );
}
