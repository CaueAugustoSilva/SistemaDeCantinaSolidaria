import { useEffect, useState } from 'react';
import { apiRequest, uploadProdutoFoto } from '../services/api';

const FORM_INICIAL = {
  nome: '',
  descricao: '',
  tipo: 'comida',
  categoria: '',
  preco_unitario: '',
  url_foto: '',
  disponivel: true,
  aceita_encomenda: true,
};

const NOVA_DATA_INICIAL = {
  data_disponivel: '',
  turno: 'Manhã',
  quantidade_prevista: '',
};

export default function ProdutosVendedorPage() {
  const [produtos, setProdutos] = useState([]);
  const [perfilVendedorId, setPerfilVendedorId] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);

  const [editandoId, setEditandoId] = useState(null);
  const [form, setForm] = useState(FORM_INICIAL);
  const [arquivoFoto, setArquivoFoto] = useState(null);
  const [previewFoto, setPreviewFoto] = useState('');

  const [datasOferta, setDatasOferta] = useState([]);
  const [novaData, setNovaData] = useState(NOVA_DATA_INICIAL);

  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  useEffect(() => {
    carregarDados();
  }, []);

  async function carregarDados() {
    try {
      setCarregando(true);
      const perfil = await apiRequest('/vendedores/perfil');
      setPerfilVendedorId(perfil.id);

      const lista = await apiRequest(`/produtos?vendedor_id=${perfil.id}`);
      setProdutos(lista);
    } catch (err) {
      setErro(err.message || 'Erro ao carregar seus produtos.');
    } finally {
      setCarregando(false);
    }
  }

  function handleChange(e) {
    const { name, value, type, checked } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value,
    }));
  }

  function handleSelecionarFoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setArquivoFoto(file);
    setPreviewFoto(URL.createObjectURL(file));
  }

  function adicionarDataOferta() {
    if (!novaData.data_disponivel) {
      setErro('Selecione uma data antes de adicionar.');
      return;
    }
    setErro('');
    const jaExiste = datasOferta.some(
      (d) =>
        d.data_disponivel === novaData.data_disponivel &&
        (d.turno || '') === (novaData.turno || '')
    );
    if (jaExiste) {
      setErro('Essa data e turno já foram adicionados.');
      return;
    }

    setDatasOferta((prev) => [
      ...prev,
      {
        data_disponivel: novaData.data_disponivel,
        turno: novaData.turno || null,
        quantidade_prevista:
          novaData.quantidade_prevista !== ''
            ? Number(novaData.quantidade_prevista)
            : null,
      },
    ]);
    setNovaData(NOVA_DATA_INICIAL);
  }

  function removerDataOferta(index) {
    setDatasOferta((prev) => prev.filter((_, idx) => idx !== index));
  }

  function iniciarEdicao(produto) {
    setEditandoId(produto.id);
    setForm({
      nome: produto.nome,
      descricao: produto.descricao || '',
      tipo: produto.tipo,
      categoria: produto.categoria,
      preco_unitario: String(produto.preco_unitario),
      url_foto: produto.url_foto || '',
      disponivel: produto.disponivel,
      aceita_encomenda: produto.aceita_encomenda,
    });
    setArquivoFoto(null);
    setPreviewFoto(produto.url_foto || '');
    setDatasOferta(produto.datas_oferta || []);
    setErro('');
    setSucesso('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelarEdicao() {
    setEditandoId(null);
    setForm(FORM_INICIAL);
    setArquivoFoto(null);
    setPreviewFoto('');
    setDatasOferta([]);
    setNovaData(NOVA_DATA_INICIAL);
    setErro('');
  }

  async function handleSalvar(e) {
    e.preventDefault();
    setErro('');
    setSucesso('');

    const precoNumerico = parseFloat(String(form.preco_unitario).replace(',', '.'));
    if (isNaN(precoNumerico) || precoNumerico <= 0) {
      setErro('Informe um preço válido maior que zero.');
      return;
    }

    try {
      setSalvando(true);
      let urlFotoFinal = form.url_foto || null;

      if (arquivoFoto) {
        urlFotoFinal = await uploadProdutoFoto(arquivoFoto);
      }

      if (editandoId) {
        await apiRequest(`/produtos/${editandoId}`, {
          method: 'PUT',
          body: JSON.stringify({
            nome: form.nome.trim(),
            descricao: form.descricao.trim() || null,
            tipo: form.tipo,
            categoria: form.categoria.trim(),
            preco_unitario: precoNumerico,
            url_foto: urlFotoFinal,
            disponivel: form.disponivel,
            aceita_encomenda: form.aceita_encomenda,
          }),
        });

        await apiRequest(`/produtos/${editandoId}/datas`, {
          method: 'POST',
          body: JSON.stringify({ ofertas: datasOferta }),
        });

        setSucesso('Produto atualizado com sucesso!');
      } else {
        await apiRequest('/produtos', {
          method: 'POST',
          body: JSON.stringify({
            nome: form.nome.trim(),
            descricao: form.descricao.trim() || null,
            tipo: form.tipo,
            categoria: form.categoria.trim(),
            preco_unitario: precoNumerico,
            url_foto: urlFotoFinal,
            disponivel: form.disponivel,
            aceita_encomenda: form.aceita_encomenda,
            datas_oferta: datasOferta,
          }),
        });

        setSucesso('Produto cadastrado com sucesso!');
      }

      cancelarEdicao();
      if (perfilVendedorId) {
        const lista = await apiRequest(`/produtos?vendedor_id=${perfilVendedorId}`);
        setProdutos(lista);
      }
    } catch (err) {
      setErro(err.message || 'Erro ao salvar produto.');
    } finally {
      setSalvando(false);
    }
  }

  async function handleAlternarDisponibilidade(produto) {
    try {
      setErro('');
      const atualizado = await apiRequest(`/produtos/${produto.id}/disponibilidade`, {
        method: 'PATCH',
        body: JSON.stringify({ disponivel: !produto.disponivel }),
      });
      setProdutos((prev) =>
        prev.map((item) => (item.id === produto.id ? atualizado : item))
      );
    } catch (err) {
      setErro(err.message || 'Erro ao alterar disponibilidade.');
    }
  }

  async function handleExcluir(produto) {
    const confirmar = window.confirm(
      `Deseja remover "${produto.nome}" do seu catálogo?`
    );
    if (!confirmar) return;

    try {
      setErro('');
      await apiRequest(`/produtos/${produto.id}`, { method: 'DELETE' });
      setProdutos((prev) => prev.filter((item) => item.id !== produto.id));
      if (editandoId === produto.id) cancelarEdicao();
      setSucesso('Produto removido do catálogo.');
    } catch (err) {
      setErro(err.message || 'Erro ao remover produto.');
    }
  }

  return (
    <div className="w-full max-w-[680px] mx-auto px-4 py-6 space-y-6">
      <header className="border-b border-gray-200 pb-4">
        <h1 className="text-2xl font-bold text-gray-900">
          Meus Produtos e Ofertas
        </h1>
        <p className="text-sm text-gray-600 mt-1">
          Cadastre itens do seu cardápio, configure datas de venda e controle a disponibilidade em tempo real.
        </p>
      </header>

      {erro && (
        <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {erro}
        </div>
      )}

      {sucesso && (
        <div role="status" className="p-3 rounded-lg bg-green-50 border border-green-200 text-green-800 text-sm">
          {sucesso}
        </div>
      )}

      {/* Formulário de Cadastro / Edição */}
      <form
        onSubmit={handleSalvar}
        className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-800">
            {editandoId ? 'Editar Produto' : 'Novo Produto'}
          </h2>
          {editandoId && (
            <button
              type="button"
              onClick={cancelarEdicao}
              className="text-sm text-gray-600 hover:text-gray-900 underline"
            >
              Cancelar edição
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4">
          <div>
            <label htmlFor="nome" className="block text-sm font-medium text-gray-700 mb-1">
              Nome do produto *
            </label>
            <input
              id="nome"
              name="nome"
              type="text"
              required
              value={form.nome}
              onChange={handleChange}
              placeholder="Ex: Bolo de Cenoura no Pote"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>

          <div>
            <label htmlFor="preco_unitario" className="block text-sm font-medium text-gray-700 mb-1">
              Preço unitário (R$) *
            </label>
            <input
              id="preco_unitario"
              name="preco_unitario"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={form.preco_unitario}
              onChange={handleChange}
              placeholder="8.50"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>

          <div>
            <label htmlFor="tipo" className="block text-sm font-medium text-gray-700 mb-1">
              Tipo *
            </label>
            <select
              id="tipo"
              name="tipo"
              value={form.tipo}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-600"
            >
              <option value="comida">Comida</option>
              <option value="bebida">Bebida</option>
            </select>
          </div>

          <div>
            <label htmlFor="categoria" className="block text-sm font-medium text-gray-700 mb-1">
              Categoria *
            </label>
            <input
              id="categoria"
              name="categoria"
              type="text"
              required
              value={form.categoria}
              onChange={handleChange}
              placeholder="Ex: Salgados, Doces, Sucos, Marmitas"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
            />
          </div>
        </div>

        <div>
          <label htmlFor="descricao" className="block text-sm font-medium text-gray-700 mb-1">
            Descrição e ingredientes
          </label>
          <textarea
            id="descricao"
            name="descricao"
            rows={2}
            value={form.descricao}
            onChange={handleChange}
            placeholder="Detalhes do produto, tamanho, restrições alimentares..."
            className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
          />
        </div>

        {/* Upload opcional de imagem */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div>
            <label htmlFor="foto_produto" className="block text-sm font-medium text-gray-700 mb-1">
              Foto do produto (opcional)
            </label>
            <input
              id="foto_produto"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleSelecionarFoto}
              className="block w-full text-sm text-gray-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-green-50 file:text-green-700 hover:file:bg-green-100"
            />
            <p className="text-xs text-gray-500 mt-1">JPG, PNG ou WEBP até 5 MB.</p>
          </div>

          {previewFoto && (
            <div className="flex items-center gap-3">
              <img
                src={previewFoto}
                alt={`Pré-visualização do produto ${form.nome || 'selecionado'}`}
                className="w-20 h-20 object-cover rounded-lg border border-gray-200"
              />
              <button
                type="button"
                onClick={() => {
                  setArquivoFoto(null);
                  setPreviewFoto('');
                  setForm((prev) => ({ ...prev, url_foto: '' }));
                }}
                className="text-xs text-red-600 hover:underline"
              >
                Remover foto
              </button>
            </div>
          )}
        </div>

        {/* Checkboxes de status */}
        <div className="flex flex-wrap gap-6 pt-1">
          <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              name="disponivel"
              checked={form.disponivel}
              onChange={handleChange}
              className="rounded border-gray-300 text-green-600 focus:ring-green-600"
            />
            Disponível para venda agora
          </label>

          <label className="inline-flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              name="aceita_encomenda"
              checked={form.aceita_encomenda}
              onChange={handleChange}
              className="rounded border-gray-300 text-green-600 focus:ring-green-600"
            />
            Aceita encomenda antecipada
          </label>
        </div>

        {/* Seletor de Datas de Oferta (RF03) */}
        <div className="border-t border-gray-100 pt-4 space-y-3">
          <h3 className="text-sm font-semibold text-gray-800">
            Datas de Oferta no Campus (Opcional)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
            <div>
              <label htmlFor="data_disponivel" className="block text-xs font-medium text-gray-600 mb-1">
                Data
              </label>
              <input
                id="data_disponivel"
                type="date"
                value={novaData.data_disponivel}
                onChange={(e) =>
                  setNovaData((prev) => ({ ...prev, data_disponivel: e.target.value }))
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="turno" className="block text-xs font-medium text-gray-600 mb-1">
                Turno
              </label>
              <select
                id="turno"
                value={novaData.turno}
                onChange={(e) =>
                  setNovaData((prev) => ({ ...prev, turno: e.target.value }))
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm bg-white"
              >
                <option value="Manhã">Manhã</option>
                <option value="Tarde">Tarde</option>
                <option value="Noite">Noite</option>
                <option value="Integral">Integral</option>
              </select>
            </div>

            <div>
              <label htmlFor="quantidade_prevista" className="block text-xs font-medium text-gray-600 mb-1">
                Qtd. prevista
              </label>
              <input
                id="quantidade_prevista"
                type="number"
                min="0"
                placeholder="Ex: 15"
                value={novaData.quantidade_prevista}
                onChange={(e) =>
                  setNovaData((prev) => ({ ...prev, quantidade_prevista: e.target.value }))
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="button"
              onClick={adicionarDataOferta}
              className="w-full py-2 px-3 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-800 text-sm font-medium transition"
            >
              + Adicionar data
            </button>
          </div>

          {datasOferta.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {datasOferta.map((d, index) => (
                <span
                  key={`${d.data_disponivel}-${d.turno}-${index}`}
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-green-50 border border-green-200 text-green-800 text-xs"
                >
                  <span>
                    {new Date(`${d.data_disponivel}T12:00:00`).toLocaleDateString('pt-BR')}
                    {d.turno ? ` • ${d.turno}` : ''}
                    {d.quantidade_prevista != null ? ` (${d.quantidade_prevista} un.)` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => removerDataOferta(index)}
                    aria-label={`Remover data ${d.data_disponivel}`}
                    className="text-green-700 hover:text-red-600 font-bold"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="pt-2">
          <button
            type="submit"
            disabled={salvando}
            className="w-full sm:w-auto px-6 py-2.5 rounded-lg bg-green-700 hover:bg-green-800 disabled:opacity-60 text-white font-medium text-sm transition"
          >
            {salvando
              ? 'Salvando...'
              : editandoId
              ? 'Salvar Alterações'
              : 'Cadastrar Produto'}
          </button>
        </div>
      </form>

      {/* Lista de Produtos do Vendedor */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-gray-800">
          Catálogo Cadastrado ({produtos.length})
        </h2>

        {carregando ? (
          <p className="text-sm text-gray-500">Carregando seus produtos...</p>
        ) : produtos.length === 0 ? (
          <div className="bg-white rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500">
            Você ainda não cadastrou nenhum produto. Use o formulário acima para começar.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {produtos.map((produto) => (
              <article
                key={produto.id}
                className={`bg-white rounded-xl border p-4 shadow-sm flex flex-col justify-between gap-4 ${
                  produto.disponivel ? 'border-gray-200' : 'border-amber-300 bg-amber-50/30'
                }`}
              >
                <div className="flex gap-4">
                  {produto.url_foto ? (
                    <img
                      src={produto.url_foto}
                      alt={`Foto do produto ${produto.nome}`}
                      className="w-20 h-20 rounded-lg object-cover border border-gray-200 shrink-0"
                    />
                  ) : (
                    <div
                      aria-label={`Produto ${produto.nome} sem foto`}
                      className="w-20 h-20 rounded-lg bg-gray-100 border border-gray-200 flex items-center justify-center text-xs text-gray-400 shrink-0 text-center p-1"
                    >
                      Sem foto
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-gray-900 truncate">
                        {produto.nome}
                      </h3>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full text-xs font-medium ${
                          produto.disponivel
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-700'
                        }`}
                      >
                        {produto.disponivel ? 'Disponível' : 'Esgotado'}
                      </span>
                    </div>

                    <p className="text-xs text-gray-500 mt-0.5 capitalize">
                      {produto.tipo} • {produto.categoria}
                    </p>

                    <p className="text-base font-bold text-green-700 mt-1">
                      R$ {Number(produto.preco_unitario).toFixed(2).replace('.', ',')}
                    </p>

                    {produto.descricao && (
                      <p className="text-xs text-gray-600 mt-1 line-clamp-2">
                        {produto.descricao}
                      </p>
                    )}

                    {produto.datas_oferta?.length > 0 && (
                      <div className="flex flex-wrap gap-1 mt-2">
                        {produto.datas_oferta.map((d, i) => (
                          <span
                            key={i}
                            className="text-[11px] px-2 py-0.5 rounded bg-gray-100 text-gray-700"
                          >
                            {new Date(`${d.data_disponivel}T12:00:00`).toLocaleDateString('pt-BR')}
                            {d.turno ? ` (${d.turno})` : ''}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Botões rápidos de controle */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={() => handleAlternarDisponibilidade(produto)}
                    className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-medium border transition ${
                      produto.disponivel
                        ? 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
                        : 'border-green-300 bg-green-50 text-green-800 hover:bg-green-100'
                    }`}
                  >
                    {produto.disponivel ? 'Marcar como Esgotado' : 'Marcar como Disponível'}
                  </button>

                  <button
                    type="button"
                    onClick={() => iniciarEdicao(produto)}
                    className="py-1.5 px-3 rounded-lg text-xs font-medium border border-gray-300 text-gray-700 hover:bg-gray-50 transition"
                  >
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExcluir(produto)}
                    className="py-1.5 px-3 rounded-lg text-xs font-medium border border-red-200 text-red-700 hover:bg-red-50 transition"
                  >
                    Excluir
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}