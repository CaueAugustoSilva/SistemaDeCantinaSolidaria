
import {
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';

import {
  Plus,
  CalendarDays,
  Clock3,
  Package,
  Pencil,
  Trash2,
  CheckCircle2,
  AlertCircle,
  X,
  Search,
  Store,
  ImagePlus,
  ShoppingBag
} from 'lucide-react';

import DataBR from '../components/DataBR';
import CampoMoeda from '../components/CampoMoeda';

import {
  apiRequest,
  uploadProdutoFoto
} from '../services/api';

const CATEGORIAS = ['Doces', 'Sobremesas', 'Salgados', 'Bebidas', 'Bolos', 'Marmitas', 'Lanches'];

const FORM_INICIAL = {
  nome: '',
  descricao: '',
  tipo: 'comida',
  categoria: '',
  preco_unitario: '0,00',
  url_foto: '',
  disponivel: true,
  aceita_encomenda: true
};

const DATA_INICIAL = {
  data_disponivel: '',
  turno: 'Manhã',
  quantidade_prevista: ''
};

function moeda(valor) {
  return Number(valor || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

function formatarData(data) {
  if (!data) return '-';

  return new Date(
    `${data}T12:00:00`
  ).toLocaleDateString('pt-BR');
}

function hojeLocal() {
  const agora = new Date();

  return [
    agora.getFullYear(),
    String(agora.getMonth() + 1).padStart(2, '0'),
    String(agora.getDate()).padStart(2, '0')
  ].join('-');
}

// =====================================================
// PÁGINA MEUS PRODUTOS
// =====================================================

export default function ProdutosVendedorPage() {
  const [produtos, setProdutos] = useState([]);
  const [perfilVendedorId, setPerfilVendedorId] =
    useState(null);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [modalAberto, setModalAberto] = useState(false);

  const [editandoId, setEditandoId] = useState(null);

  const [form, setForm] = useState(FORM_INICIAL);
  const [arquivoFoto, setArquivoFoto] = useState(null);
  const [previewFoto, setPreviewFoto] = useState('');

  const [datasOferta, setDatasOferta] = useState([]);
  const [novaData, setNovaData] = useState(DATA_INICIAL);

  const [busca, setBusca] = useState('');
  const [filtro, setFiltro] = useState('todos');

  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  const urlTemporariaRef = useRef(null);

  // ===================================================
  // CARREGAR CATÁLOGO
  // ===================================================

  const carregarDados = useCallback(async () => {
    try {
      setCarregando(true);
      setErro('');

      const perfil = await apiRequest(
        '/vendedores/perfil'
      );

      const lista = await apiRequest(
        `/produtos?vendedor_id=${perfil.id}`
      );

      setPerfilVendedorId(perfil.id);
      setProdutos(Array.isArray(lista) ? lista : []);
    } catch (err) {
      setErro(
        err.message || 'Erro ao carregar seus produtos.'
      );
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    const inicio = setTimeout(() => {
      void carregarDados();
    }, 0);

    return () => clearTimeout(inicio);
  }, [carregarDados]);

  useEffect(() => {
    return () => {
      if (urlTemporariaRef.current) {
        URL.revokeObjectURL(urlTemporariaRef.current);
      }
    };
  }, []);

  // ===================================================
  // GERENCIAR O MODAL
  // ===================================================

  function limparPreviaTemporaria() {
    if (urlTemporariaRef.current) {
      URL.revokeObjectURL(urlTemporariaRef.current);
      urlTemporariaRef.current = null;
    }
  }

  function resetarFormulario() {
    limparPreviaTemporaria();

    setEditandoId(null);
    setForm({ ...FORM_INICIAL });
    setArquivoFoto(null);
    setPreviewFoto('');
    setDatasOferta([]);
    setNovaData({ ...DATA_INICIAL });
  }

  function abrirCadastro() {
    resetarFormulario();
    setErro('');
    setSucesso('');
    setModalAberto(true);
  }

  function iniciarEdicao(produto) {
    resetarFormulario();

    setEditandoId(produto.id);

    setForm({
      nome: produto.nome || '',
      descricao: produto.descricao || '',
      tipo: produto.tipo || 'comida',
      categoria: produto.categoria || '',
      preco_unitario: Number(produto.preco_unitario || 0).toFixed(2).replace('.', ','),
      url_foto: produto.url_foto || '',
      disponivel: Boolean(produto.disponivel),
      aceita_encomenda: Boolean(
        produto.aceita_encomenda
      )
    });

    setPreviewFoto(produto.url_foto || '');
    setDatasOferta(
      Array.isArray(produto.datas_oferta)
        ? produto.datas_oferta.map((d) => ({ ...d }))
        : []
    );

    setErro('');
    setSucesso('');
    setModalAberto(true);
  }

  function fecharModal() {
    if (salvando) return;

    setModalAberto(false);
    resetarFormulario();
    setErro('');
  }

  useEffect(() => {
    if (!modalAberto) return;

    function aoTeclar(evento) {
      if (evento.key === 'Escape' && !salvando) {
        fecharModal();
      }
    }

    window.addEventListener('keydown', aoTeclar);

    return () => {
      window.removeEventListener('keydown', aoTeclar);
    };
    // O fechamento usa o estado atual do modal.
  });

  // ===================================================
  // CAMPOS DO FORMULÁRIO
  // ===================================================

  function handleChange(evento) {
    const { name, value, type, checked } =
      evento.target;

    setForm((anterior) => ({
      ...anterior,
      [name]: type === 'checkbox' ? checked : value
    }));
  }

  function selecionarFoto(evento) {
    const arquivo = evento.target.files?.[0];

    if (!arquivo) return;

    const tiposPermitidos = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!tiposPermitidos.includes(arquivo.type)) {
      setErro('Escolha uma imagem JPG, PNG ou WEBP.');
      evento.target.value = '';
      return;
    }

    if (arquivo.size > 5 * 1024 * 1024) {
      setErro('A imagem deve ter no máximo 5 MB.');
      evento.target.value = '';
      return;
    }

    limparPreviaTemporaria();

    const novaUrl = URL.createObjectURL(arquivo);
    urlTemporariaRef.current = novaUrl;

    setArquivoFoto(arquivo);
    setPreviewFoto(novaUrl);
    setErro('');
  }

  function removerFoto() {
    limparPreviaTemporaria();

    setArquivoFoto(null);
    setPreviewFoto('');
    setForm((anterior) => ({
      ...anterior,
      url_foto: ''
    }));
  }

  // ===================================================
  // DATAS DE OFERTA
  // ===================================================

  function adicionarDataOferta() {
    if (!novaData.data_disponivel) {
      setErro('Selecione uma data para a oferta.');
      return;
    }

    if (novaData.data_disponivel < hojeLocal()) {
      setErro('Não é possível ofertar em uma data passada.');
      return;
    }

    const jaExiste = datasOferta.some(
      (d) =>
        d.data_disponivel ===
          novaData.data_disponivel &&
        (d.turno || '') === (novaData.turno || '')
    );

    if (jaExiste) {
      setErro('Essa data e turno já foram adicionados.');
      return;
    }

    setDatasOferta((anterior) => [
      ...anterior,
      {
        data_disponivel: novaData.data_disponivel,
        turno: novaData.turno || null,
        quantidade_prevista:
          novaData.quantidade_prevista !== ''
            ? Number(novaData.quantidade_prevista)
            : null
      }
    ]);

    setNovaData({ ...DATA_INICIAL });
    setErro('');
  }

  function removerDataOferta(index) {
    setDatasOferta((anterior) =>
      anterior.filter((_, i) => i !== index)
    );
  }

  // ===================================================
  // SALVAR CADASTRO OU EDIÇÃO
  // ===================================================

  async function salvarProduto(evento) {
    evento.preventDefault();

    setErro('');
    setSucesso('');

    const preco = Number(
      String(form.preco_unitario).replace(/\./g, '').replace(',', '.')
    );

    if (!Number.isFinite(preco) || preco <= 0) {
      setErro('Informe um preço maior que zero.');
      return;
    }

    if (!form.nome.trim() || !form.categoria.trim()) {
      setErro('Informe o nome e a categoria do produto.');
      return;
    }

    if (!CATEGORIAS.includes(form.categoria)) {
      setErro('Selecione uma categoria válida.');
      return;
    }
    if (!arquivoFoto && !form.url_foto) {
      setErro('Adicione uma foto do produto antes de publicar.');
      return;
    }
    setSalvando(true);

    try {
      let urlFoto = form.url_foto || null;

      if (arquivoFoto) {
        urlFoto = await uploadProdutoFoto(
          arquivoFoto
        );
      }

      const dados = {
        nome: form.nome.trim(),
        descricao: form.descricao.trim() || null,
        tipo: form.tipo,
        categoria: form.categoria.trim(),
        preco_unitario: preco,
        url_foto: urlFoto,
        disponivel: form.disponivel,
        aceita_encomenda: form.aceita_encomenda
      };

      if (editandoId) {
        await apiRequest(
          `/produtos/${editandoId}`,
          {
            method: 'PUT',
            body: JSON.stringify(dados)
          }
        );

        await apiRequest(
          `/produtos/${editandoId}/datas`,
          {
            method: 'POST',
            body: JSON.stringify({
              ofertas: datasOferta
            })
          }
        );
      } else {
        await apiRequest('/produtos', {
          method: 'POST',
          body: JSON.stringify({
            ...dados,
            datas_oferta: datasOferta
          })
        });
      }


      const mensagem = editandoId
        ? 'Produto atualizado com sucesso!'
        : 'Produto cadastrado com sucesso!';

      // O produto já foi salvo com sucesso no backend.
      // A atualização do catálogo é uma operação separada.
      let catalogoAtualizado = false;

      try {
        let idVendedor = perfilVendedorId;

        // Recupera o ID se o estado ainda estiver vazio.
        if (!idVendedor) {
          const perfil = await apiRequest(
            '/vendedores/perfil'
          );

          idVendedor = perfil?.id;

          if (idVendedor) {
            setPerfilVendedorId(idVendedor);
          }
        }

        if (!idVendedor) {
          throw new Error(
            'Identificador do vendedor não disponível.'
          );
        }

        const lista = await apiRequest(
          `/produtos?vendedor_id=${encodeURIComponent(idVendedor)}`
        );

        setProdutos(Array.isArray(lista) ? lista : []);
        catalogoAtualizado = true;

      } catch (erroCatalogo) {
        console.error(
          'Produto salvo, mas houve falha ao atualizar o catálogo:',
          erroCatalogo
        );
      }

      // Fecha o formulário após a confirmação do cadastro.
      setModalAberto(false);
      resetarFormulario();
      setSucesso(mensagem);

      if (!catalogoAtualizado) {
        // Tenta recarregar o catálogo em segundo plano
        // sem invalidar o cadastro realizado.
        void carregarDados();
      }

    } catch (err) {
      setErro(
        err.message || 'Não foi possível salvar o produto.'
      );

    } finally {
      setSalvando(false);
    }
  }


  // ===================================================
  // DISPONIBILIDADE E EXCLUSÃO
  // ===================================================

  async function alternarDisponibilidade(produto) {
    try {
      setErro('');
      setSucesso('');

      const atualizado = await apiRequest(
        `/produtos/${produto.id}/disponibilidade`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            disponivel: !produto.disponivel
          })
        }
      );

      setProdutos((anterior) =>
        anterior.map((item) =>
          item.id === produto.id
            ? { ...item, ...atualizado }
            : item
        )
      );
    } catch (err) {
      setErro(
        err.message ||
        'Não foi possível alterar a disponibilidade.'
      );
    }
  }

  async function excluirProduto(produto) {
    if (
      !window.confirm(
        `Deseja excluir "${produto.nome}" do catálogo?`
      )
    ) {
      return;
    }

    try {
      setErro('');
      setSucesso('');

      await apiRequest(`/produtos/${produto.id}`, {
        method: 'DELETE'
      });

      setProdutos((anterior) =>
        anterior.filter(
          (item) => item.id !== produto.id
        )
      );

      setSucesso('Produto removido do catálogo.');
    } catch (err) {
      setErro(
        err.message || 'Não foi possível excluir o produto.'
      );
    }
  }

  // ===================================================
  // FILTROS DO CATÁLOGO
  // ===================================================

  const catalogoFiltrado = produtos.filter(
    (produto) => {
      const correspondeBusca = (
        `${produto.nome} ${produto.categoria} ${produto.descricao || ''}`
      ).toLowerCase().includes(busca.toLowerCase());

      if (!correspondeBusca) return false;

      if (filtro === 'disponiveis') {
        return produto.disponivel;
      }

      if (filtro === 'esgotados') {
        return !produto.disponivel;
      }

      return true;
    }
  );

  const disponiveis = produtos.filter(
    (p) => p.disponivel
  ).length;

  const esgotados = produtos.length - disponiveis;

  // ===================================================
  // CATÁLOGO - TELA PRINCIPAL
  // ===================================================

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-r from-[#0F3D20] to-[#1B6B38] text-white p-5">
        <div className="flex flex-wrap justify-between gap-3 items-center">
          <div>
            <h1 className="text-xl font-extrabold flex items-center gap-2">
              <Package size={22} />
              Meus Produtos
            </h1>

            <p className="text-sm text-emerald-100 mt-2">
              Gerencie seu catálogo de produtos
              e suas datas de oferta no campus.
            </p>
          </div>

          <button
            type="button"
            onClick={abrirCadastro}
            className="inline-flex gap-2 items-center bg-white text-[#0F3D20] rounded-xl px-4 py-2.5 text-sm font-extrabold hover:bg-[#E8F5EC] transition"
          >
            <Plus size={18} />
            Cadastrar produto
          </button>
        </div>
      </div>

      {erro && !modalAberto && (
        <div role="alert" className="rounded-xl bg-[#FDECEC] border border-[#F5C2C9] text-[#C8102E] p-3 text-sm flex gap-2">
          <AlertCircle size={17} />
          {erro}
        </div>
      )}

      {sucesso && (
        <div role="status" className="rounded-xl bg-[#E8F5EC] text-[#1B6B38] p-3 text-sm flex gap-2">
          <CheckCircle2 size={17} />
          {sucesso}
        </div>
      )}

      {/* INDICADORES */}

      <div className="grid grid-cols-3 gap-3">
        {[
          ['Cadastrados', produtos.length],
          ['Disponíveis', disponiveis],
          ['Esgotados', esgotados]
        ].map(([titulo, valor]) => (
          <div key={titulo} className="ifrj-card p-3 text-center">
            <p className="text-2xl font-extrabold text-[#1B6B38]">
              {valor}
            </p>

            <p className="text-xs text-[#4A5550]">
              {titulo}
            </p>
          </div>
        ))}
      </div>

      {/* FILTROS */}

      <div className="ifrj-card p-4 space-y-3">
        <div className="relative">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4A5550]"
          />

          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar no meu catálogo..."
            className="ifrj-input pl-10"
            aria-label="Buscar meus produtos"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            ['todos', 'Todos'],
            ['disponiveis', 'Disponíveis'],
            ['esgotados', 'Esgotados']
          ].map(([valor, rotulo]) => (
            <button
              key={valor}
              type="button"
              onClick={() => setFiltro(valor)}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition ${
                filtro === valor
                  ? 'bg-[#1B6B38] text-white border-[#1B6B38]'
                  : 'bg-white text-[#4A5550] border-[#D5DDD8]'
              }`}
            >
              {rotulo}
            </button>
          ))}
        </div>
      </div>

      {/* PRODUTOS CADASTRADOS */}

      <section className="space-y-3">
        <h2 className="font-extrabold text-[#0F3D20] flex items-center gap-2">
          <Store size={19} />
          Meu catálogo ({catalogoFiltrado.length})
        </h2>

        {carregando ? (
          <div className="ifrj-card p-8 text-center text-sm text-[#4A5550]">
            Carregando catálogo...
          </div>
        ) : catalogoFiltrado.length === 0 ? (
          <div className="ifrj-card p-8 text-center space-y-3">
            <ShoppingBag
              size={36}
              className="mx-auto text-[#1B6B38]"
            />

            <p className="font-bold text-sm">
              {produtos.length
                ? 'Nenhum produto encontrado nos filtros.'
                : 'Você ainda não cadastrou produtos.'}
            </p>

            <p className="text-xs text-[#4A5550]">
              {produtos.length
                ? 'Experimente outra busca.'
                : 'Clique em Cadastrar produto para começar.'}
            </p>

            {!produtos.length && (
              <button
                type="button"
                onClick={abrirCadastro}
                className="ifrj-btn-primary"
              >
                <Plus size={17} />
                Cadastrar primeiro produto
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {catalogoFiltrado.map((produto) => (
              <article
                key={produto.id}
                className="ifrj-card overflow-hidden flex flex-col"
              >
                {produto.url_foto ? (
                  <img
                    src={produto.url_foto}
                    alt={produto.nome}
                    loading="lazy"
                    className={`w-full h-44 object-cover ${
                      !produto.disponivel
                        ? 'grayscale opacity-70'
                        : ''
                    }`}
                  />
                ) : (
                  <div className="h-44 bg-[#E8F5EC] flex items-center justify-center text-[#1B6B38]">
                    <ImagePlus size={36} />
                  </div>
                )}

                <div className="p-4 space-y-3 flex-1 flex flex-col">
                  <div className="flex justify-between items-start gap-2">
                    <h3 className="text-sm font-extrabold text-[#0F3D20]">
                      {produto.nome}
                    </h3>

                    <span className={`text-[11px] rounded-full px-2 py-1 font-bold shrink-0 ${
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
                    <p className="text-xs text-[#4A5550] line-clamp-2">
                      {produto.descricao}
                    </p>
                  )}

                  <p className="text-lg font-extrabold text-[#1B6B38]">
                    {moeda(produto.preco_unitario)}
                  </p>

                  {produto.datas_oferta?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {produto.datas_oferta.map((d, i) => (
                        <span
                          key={`${d.data_disponivel}-${d.turno}-${i}`}
                          className="inline-flex items-center gap-1 rounded-md bg-[#F4F6F5] text-[#4A5550] px-2 py-1 text-[11px]"
                        >
                          <CalendarDays size={12} />
                          {formatarData(d.data_disponivel)}
                          {d.turno ? ` • ${d.turno}` : ''}
                        </span>
                      ))}
                    </div>
                  )}

                  <div className="mt-auto pt-3 border-t border-[#D5DDD8] flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => alternarDisponibilidade(produto)}
                      className={`text-xs font-bold rounded-xl px-3 py-2 flex-1 ${
                        produto.disponivel
                          ? 'bg-[#FDECEC] text-[#C8102E]'
                          : 'bg-[#E8F5EC] text-[#1B6B38]'
                      }`}
                    >
                      {produto.disponivel
                        ? 'Marcar esgotado'
                        : 'Marcar disponível'}
                    </button>

                    <button
                      type="button"
                      onClick={() => iniciarEdicao(produto)}
                      className="ifrj-btn-secondary"
                      aria-label={`Editar ${produto.nome}`}
                    >
                      <Pencil size={16} />
                      Editar
                    </button>

                    <button
                      type="button"
                      onClick={() => excluirProduto(produto)}
                      className="ifrj-btn-danger"
                      aria-label={`Excluir ${produto.nome}`}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* =============================================
          MODAL DE CADASTRO E EDIÇÃO
          ============================================= */}

      {modalAberto && (
        <div
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-3 sm:p-5"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              fecharModal();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titulo-modal-produto"
            className="bg-white rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl"
          >
            <div className="sticky top-0 z-10 bg-white border-b border-[#D5DDD8] p-4 flex items-center justify-between gap-3">
              <div>
                <h2
                  id="titulo-modal-produto"
                  className="font-extrabold text-lg text-[#0F3D20]"
                >
                  {editandoId
                    ? 'Editar produto'
                    : 'Cadastrar novo produto'}
                </h2>

                <p className="text-xs text-[#4A5550]">
                  Preencha os dados do seu catálogo.
                </p>
              </div>

              <button
                type="button"
                onClick={fecharModal}
                disabled={salvando}
                aria-label="Fechar formulário"
                className="p-2 rounded-lg hover:bg-[#F4F6F5] text-[#4A5550]"
              >
                <X size={21} />
              </button>
            </div>

            <form
              onSubmit={salvarProduto}
              className="p-4 sm:p-6 space-y-5"
            >
              {erro && (
                <div role="alert" className="rounded-xl bg-[#FDECEC] p-3 text-[#C8102E] text-xs flex gap-2">
                  <AlertCircle size={17} />
                  {erro}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="ifrj-label" htmlFor="prod-nome">
                    Nome do produto *
                  </label>

                  <input
                    id="prod-nome"
                    name="nome"
                    required
                    value={form.nome}
                    onChange={handleChange}
                    placeholder="Ex.: Cookie de Nutella"
                    className="ifrj-input"
                  />
                </div>

                <div>
                  <label className="ifrj-label" htmlFor="prod-preco">
                    Preço unitário (R$) *
                  </label>

                  <CampoMoeda
                    id="prod-preco"
                    name="preco_unitario"
                    required
                    value={form.preco_unitario}
                    onChange={(valor) => setForm(anterior => ({
                      ...anterior,
                      preco_unitario: valor
                    }))}
                    className="ifrj-input"
                    aria-label="Preço unitário em reais, digitado em centavos"
                  />
                  <p className="text-[11px] text-[#4A5550] mt-1">Digite os centavos: 5 → 0,05; 50 → 0,50; 500 → 5,00.</p>
                </div>

                <div>
                  <label className="ifrj-label" htmlFor="prod-tipo">
                    Tipo *
                  </label>

                  <select
                    id="prod-tipo"
                    name="tipo"
                    value={form.tipo}
                    onChange={handleChange}
                    className="ifrj-input"
                  >
                    <option value="comida">Comida</option>
                    <option value="bebida">Bebida</option>
                  </select>
                </div>

                <div>
                  <label className="ifrj-label" htmlFor="prod-categoria">
                    Categoria *
                  </label>

                  <select id="prod-categoria" name="categoria" required
                    value={form.categoria} onChange={handleChange} className="ifrj-input">
                    <option value="">Selecione uma categoria</option>
                    {CATEGORIAS.map(categoria => <option key={categoria} value={categoria}>{categoria}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="ifrj-label" htmlFor="prod-descricao">
                  Descrição e ingredientes
                </label>

                <textarea
                  id="prod-descricao"
                  name="descricao"
                  rows={3}
                  value={form.descricao}
                  onChange={handleChange}
                  placeholder="Ingredientes, tamanho da porção, alergênicos..."
                  className="ifrj-input resize-y"
                />
              </div>

              {/* FOTO */}

              <div className="space-y-3">
                <label className="ifrj-label" htmlFor="prod-foto">
                  Foto do produto *
                </label>

                <input
                  id="prod-foto"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required={!editandoId && !form.url_foto}
                  onChange={selecionarFoto}
                  className="block w-full text-xs text-[#4A5550] file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-[#E8F5EC] file:text-[#1B6B38] file:font-bold cursor-pointer"
                />

                <p className="text-[11px] text-[#4A5550]">
                  JPG, PNG ou WEBP, até 5 MB.
                </p>

                {previewFoto && (
                  <div className="flex items-center gap-3">
                    <img
                      src={previewFoto}
                      alt="Prévia do produto"
                      className="h-24 w-24 rounded-xl object-cover border border-[#D5DDD8]"
                    />

                    <button
                      type="button"
                      onClick={removerFoto}
                      className="text-xs font-bold text-[#C8102E]"
                    >
                      Remover foto
                    </button>
                  </div>
                )}
              </div>

              {/* DISPONIBILIDADE */}

              <div className="space-y-3 rounded-xl bg-[#F4F6F5] p-4">
                <label className="inline-flex gap-2 items-center text-sm">
                  <input
                    type="checkbox"
                    name="disponivel"
                    checked={form.disponivel}
                    onChange={handleChange}
                    className="accent-[#1B6B38]"
                  />
                  Disponível para venda agora
                </label>

                <label className="inline-flex gap-2 items-center text-sm">
                  <input
                    type="checkbox"
                    name="aceita_encomenda"
                    checked={form.aceita_encomenda}
                    onChange={handleChange}
                    className="accent-[#1B6B38]"
                  />
                  Aceita encomendas futuras
                </label>
              </div>

              {/* DATAS DE OFERTA */}

              <section className="space-y-3 border-t border-[#D5DDD8] pt-4">
                <h3 className="text-sm font-extrabold text-[#0F3D20] flex items-center gap-2">
                  <CalendarDays size={17} />
                  Datas de oferta no campus
                </h3>

                <p className="text-xs text-[#4A5550]">
                  Cadastre a data para que o produto
                  apareça na vitrine daquele dia.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="ifrj-label" htmlFor="oferta-data">
                      Data
                    </label>

                    <DataBR id="oferta-data" min={hojeLocal()}
                      value={novaData.data_disponivel}
                      onChange={(valor) => setNovaData(anterior => ({...anterior,data_disponivel:valor}))} />
                  </div>

                  <div>
                    <label className="ifrj-label" htmlFor="oferta-turno">
                      Turno
                    </label>

                    <select
                      id="oferta-turno"
                      value={novaData.turno}
                      onChange={(e) =>
                        setNovaData((anterior) => ({
                          ...anterior,
                          turno: e.target.value
                        }))
                      }
                      className="ifrj-input"
                    >
                      <option value="Manhã">Manhã</option>
                      <option value="Tarde">Tarde</option>
                      <option value="Noite">Noite</option>
                      <option value="Integral">Integral</option>
                    </select>
                  </div>

                  <div>
                    <label className="ifrj-label" htmlFor="oferta-qtd">
                      Quantidade prevista
                    </label>

                    <input
                      id="oferta-qtd"
                      type="number"
                      min="0"
                      value={novaData.quantidade_prevista}
                      onChange={(e) =>
                        setNovaData((anterior) => ({
                          ...anterior,
                          quantidade_prevista: e.target.value
                        }))
                      }
                      placeholder="Ex.: 20"
                      className="ifrj-input"
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onClick={adicionarDataOferta}
                  className="ifrj-btn-secondary"
                >
                  <Plus size={16} />
                  Adicionar data
                </button>

                {datasOferta.length > 0 && (
                  <div className="space-y-2">
                    {datasOferta.map((data, index) => (
                      <div
                        key={`${data.data_disponivel}-${data.turno}-${index}`}
                        className="flex justify-between items-center gap-3 rounded-lg bg-[#E8F5EC] px-3 py-2 text-xs"
                      >
                        <span className="flex items-center gap-2">
                          <Clock3 size={14} />
                          {formatarData(data.data_disponivel)}
                          {' • '}
                          {data.turno || 'Integral'}
                          {data.quantidade_prevista != null
                            ? ` • ${data.quantidade_prevista} un.`
                            : ''}
                        </span>

                        <button
                          type="button"
                          onClick={() => removerDataOferta(index)}
                          className="text-[#C8102E]"
                          aria-label="Remover data"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* AÇÕES DO MODAL */}

              <div className="sticky bottom-0 bg-white pt-4 border-t border-[#D5DDD8] flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={fecharModal}
                  disabled={salvando}
                  className="ifrj-btn-secondary"
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  disabled={salvando}
                  className="ifrj-btn-primary"
                >
                  <CheckCircle2 size={17} />

                  {salvando
                    ? 'Salvando...'
                    : editandoId
                      ? 'Salvar alterações'
                      : 'Cadastrar produto'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
