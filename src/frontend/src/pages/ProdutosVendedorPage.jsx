import { useEffect, useState } from 'react';
import { Plus, Calendar, Clock, Package, Pencil, Trash2, CheckCircle2, AlertCircle } from 'lucide-react';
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
          novaData.quantidade_prevista !== '' ? Number(novaData.quantidade_prevista) : null,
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

        setSucesso('Produto cadastrado no catálogo!');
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
      setProdutos((prev) => prev.map((item) => (item.id === produto.id ? atualizado : item)));
    } catch (err) {
      setErro(err.message || 'Erro ao alterar disponibilidade.');
    }
  }

  async function handleExcluir(produto) {
    if (!window.confirm(`Deseja remover "${produto.nome}" da sua vitrine?`)) return;

    try {
      setErro('');
      await apiRequest(`/produtos/${produto.id}`, { method: 'DELETE' });
      setProdutos((prev) => prev.filter((item) => item.id !== produto.id));
      if (editandoId === produto.id) cancelarEdicao();
      setSucesso('Produto removido da vitrine (histórico preservado).');
    } catch (err) {
      setErro(err.message || 'Erro ao remover produto.');
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-[#0F3D20]">Meus Produtos e Ofertas</h1>
        <p className="text-xs sm:text-sm text-[#4A5550] mt-1">
          Gerencie os itens do seu cardápio, agende datas de oferta e sinalize disponibilidade.
        </p>
      </div>

      {erro && (
        <div role="alert" className="p-3.5 rounded-xl bg-[#FDECEC] border border-[#F5C2C9] text-[#C8102E] text-xs font-medium flex items-center gap-2">
          <AlertCircle size={16} className="shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      {sucesso && (
        <div role="status" className="p-3.5 rounded-xl bg-[#E8F5EC] border border-[#1B6B38]/30 text-[#1B6B38] text-xs font-medium flex items-center gap-2">
          <CheckCircle2 size={16} className="shrink-0" />
          <span>{sucesso}</span>
        </div>
      )}

      {/* Formulário de Cadastro / Edição */}
      <form onSubmit={handleSalvar} className="ifrj-card p-4 sm:p-6 space-y-5">
        <div className="flex items-center justify-between border-b border-[#F4F6F5] pb-3">
          <h2 className="text-base font-bold text-[#1A1D1B]">
            {editandoId ? 'Editar Produto' : 'Cadastrar Novo Produto'}
          </h2>
          {editandoId && (
            <button
              type="button"
              onClick={cancelarEdicao}
              className="text-xs font-semibold text-[#C8102E] hover:underline cursor-pointer"
            >
              Cancelar edição
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prod-nome" className="ifrj-label">
              Nome do produto *
            </label>
            <input
              id="prod-nome"
              name="nome"
              type="text"
              required
              value={form.nome}
              onChange={handleChange}
              placeholder="Ex: Bolo de Cenoura no Pote"
              className="ifrj-input"
            />
          </div>

          <div>
            <label htmlFor="prod-preco" className="ifrj-label">
              Preço unitário (R$) *
            </label>
            <input
              id="prod-preco"
              name="preco_unitario"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={form.preco_unitario}
              onChange={handleChange}
              placeholder="8.50"
              className="ifrj-input"
            />
          </div>

          <div>
            <label htmlFor="prod-tipo" className="ifrj-label">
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
            <label htmlFor="prod-categoria" className="ifrj-label">
              Categoria *
            </label>
            <input
              id="prod-categoria"
              name="categoria"
              type="text"
              required
              value={form.categoria}
              onChange={handleChange}
              placeholder="Ex: Salgados, Doces, Sucos, Marmitas"
              className="ifrj-input"
            />
          </div>
        </div>

        <div>
          <label htmlFor="prod-descricao" className="ifrj-label">
            Descrição e ingredientes
          </label>
          <textarea
            id="prod-descricao"
            name="descricao"
            rows={2}
            value={form.descricao}
            onChange={handleChange}
            placeholder="Tamanho da porção, ingredientes principais ou restrições..."
            className="ifrj-input resize-y"
          />
        </div>

        {/* Upload Opcional de Foto */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div>
            <label htmlFor="prod-foto" className="ifrj-label">
              Foto do produto (opcional)
            </label>
            <input
              id="prod-foto"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleSelecionarFoto}
              className="block w-full text-xs text-[#4A5550] file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#E8F5EC] file:text-[#1B6B38] hover:file:bg-[#D4EDDC] cursor-pointer"
            />
            <p className="text-[11px] text-[#4A5550] mt-1">JPG, PNG ou WEBP até 5 MB.</p>
          </div>

          {previewFoto && (
            <div className="flex items-center gap-3">
              <img
                src={previewFoto}
                alt={`Pré-visualização de ${form.nome || 'produto selecionado'}`}
                className="w-16 h-16 rounded-xl object-cover border border-[#D5DDD8]"
              />
              <button
                type="button"
                onClick={() => {
                  setArquivoFoto(null);
                  setPreviewFoto('');
                  setForm((prev) => ({ ...prev, url_foto: '' }));
                }}
                className="text-xs font-semibold text-[#C8102E] hover:underline cursor-pointer"
              >
                Remover foto
              </button>
            </div>
          )}
        </div>

        {/* Opções de Disponibilidade e Encomenda */}
        <div className="flex flex-wrap gap-5 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1A1D1B] cursor-pointer">
            <input
              type="checkbox"
              name="disponivel"
              checked={form.disponivel}
              onChange={handleChange}
              className="w-4 h-4 rounded accent-[#1B6B38]"
            />
            Disponível para venda agora
          </label>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1A1D1B] cursor-pointer">
            <input
              type="checkbox"
              name="aceita_encomenda"
              checked={form.aceita_encomenda}
              onChange={handleChange}
              className="w-4 h-4 rounded accent-[#1B6B38]"
            />
            Aceita encomenda para datas futuras (RN10)
          </label>
        </div>

        {/* Agendamento de Datas de Oferta (RF03) */}
        <div className="border-t border-[#F4F6F5] pt-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#0F3D20]">
            Datas de Oferta no Campus (Opcional)
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
            <div>
              <label htmlFor="oferta-data" className="ifrj-label">
                Data
              </label>
              <input
                id="oferta-data"
                type="date"
                value={novaData.data_disponivel}
                onChange={(e) => setNovaData((prev) => ({ ...prev, data_disponivel: e.target.value }))}
                className="ifrj-input"
              />
            </div>

            <div>
              <label htmlFor="oferta-turno" className="ifrj-label">
                Turno
              </label>
              <select
                id="oferta-turno"
                value={novaData.turno}
                onChange={(e) => setNovaData((prev) => ({ ...prev, turno: e.target.value }))}
                className="ifrj-input"
              >
                <option value="Manhã">Manhã</option>
                <option value="Tarde">Tarde</option>
                <option value="Noite">Noite</option>
                <option value="Integral">Integral</option>
              </select>
            </div>

            <div>
              <label htmlFor="oferta-qtd" className="ifrj-label">
                Qtd. prevista
              </label>
              <input
                id="oferta-qtd"
                type="number"
                min="0"
                placeholder="Ex: 15"
                value={novaData.quantidade_prevista}
                onChange={(e) => setNovaData((prev) => ({ ...prev, quantidade_prevista: e.target.value }))}
                className="ifrj-input"
              />
            </div>

            <button type="button" onClick={adicionarDataOferta} className="ifrj-btn-secondary w-full">
              <Plus size={15} />
              Adicionar
            </button>
          </div>

          {datasOferta.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {datasOferta.map((d, index) => (
                <span
                  key={`${d.data_disponivel}-${d.turno}-${index}`}
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#E8F5EC] border border-[#1B6B38]/25 text-[#0F3D20] text-xs font-medium"
                >
                  <span>
                    {new Date(`${d.data_disponivel}T12:00:00`).toLocaleDateString('pt-BR')}
                    {d.turno ? ` • ${d.turno}` : ''}
                    {d.quantidade_prevista != null ? ` (${d.quantidade_prevista} un.)` : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => removerDataOferta(index)}
                    aria-label={`Remover oferta de ${d.data_disponivel}`}
                    className="text-[#C8102E] font-bold hover:opacity-75 cursor-pointer"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <button type="submit" disabled={salvando} className="ifrj-btn-primary w-full sm:w-auto">
          {salvando ? 'Salvando...' : editandoId ? 'Salvar Alterações' : 'Cadastrar Produto'}
        </button>
      </form>

      {/* Catálogo Cadastrado */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#1A1D1B] flex items-center gap-2">
            <Package size={18} className="text-[#1B6B38]" />
            Catálogo Cadastrado ({produtos.length})
          </h2>
        </div>

        {carregando ? (
          <div className="ifrj-card p-6 text-center text-xs text-[#4A5550]">
            Carregando seu catálogo...
          </div>
        ) : produtos.length === 0 ? (
          <div className="ifrj-card border-dashed p-8 text-center text-xs text-[#4A5550]">
            Nenhum produto cadastrado ainda. Utilize o formulário acima para publicar seu primeiro item.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3.5">
            {produtos.map((produto) => (
              <article
                key={produto.id}
                className={`ifrj-card p-4 transition flex flex-col gap-3.5 ${
                  !produto.disponivel ? 'bg-[#FDECEC]/25 border-[#F5C2C9]' : ''
                }`}
              >
                <div className="flex gap-3.5 items-start">
                  {produto.url_foto ? (
                    <img
                      src={produto.url_foto}
                      alt={`Foto do produto ${produto.nome}`}
                      className={`w-20 h-20 rounded-xl object-cover border border-[#D5DDD8] shrink-0 ${
                        !produto.disponivel ? 'grayscale opacity-75' : ''
                      }`}
                    />
                  ) : (
                    <div
                      aria-label={`Produto ${produto.nome} sem foto`}
                      className="w-20 h-20 rounded-xl bg-[#F4F6F5] border border-[#D5DDD8] flex items-center justify-center text-[11px] text-[#4A5550] text-center p-2 shrink-0"
                    >
                      Sem foto
                    </div>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-sm sm:text-base text-[#1A1D1B] truncate">
                        {produto.nome}
                      </h3>
                      <span
                        className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          produto.disponivel
                            ? 'bg-[#E8F5EC] text-[#1B6B38]'
                            : 'bg-[#FDECEC] text-[#C8102E]'
                        }`}
                      >
                        {produto.disponivel ? 'Disponível' : 'Esgotado'}
                      </span>
                    </div>

                    <p className="text-xs text-[#4A5550] mt-0.5 capitalize">
                      {produto.tipo} • {produto.categoria}
                    </p>

                    <p className="text-base font-extrabold text-[#1B6B38] mt-1">
                      R$ {Number(produto.preco_unitario).toFixed(2).replace('.', ',')}
                    </p>

                    {produto.descricao && (
                      <p className="text-xs text-[#4A5550] mt-1 line-clamp-2">{produto.descricao}</p>
                    )}

                    {produto.datas_oferta?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {produto.datas_oferta.map((d, i) => (
                          <span
                            key={i}
                            className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-md bg-[#F4F6F5] text-[#1A1D1B]"
                          >
                            <Calendar size={11} className="text-[#1B6B38]" />
                            {new Date(`${d.data_disponivel}T12:00:00`).toLocaleDateString('pt-BR')}
                            {d.turno && (
                              <>
                                <Clock size={11} className="text-[#4A5550] ml-1" />
                                {d.turno}
                              </>
                            )}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Ações Rápidas */}
                <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-[#F4F6F5]">
                  <button
                    type="button"
                    onClick={() => handleAlternarDisponibilidade(produto)}
                    className={`flex-1 min-w-[150px] py-2 px-3 rounded-xl text-xs font-bold border transition cursor-pointer ${
                      produto.disponivel
                        ? 'border-[#F5C2C9] bg-[#FDECEC] text-[#C8102E] hover:bg-[#FAD6DB]'
                        : 'border-[#1B6B38]/30 bg-[#E8F5EC] text-[#1B6B38] hover:bg-[#D4EDDC]'
                    }`}
                  >
                    {produto.disponivel ? 'Marcar como Esgotado' : 'Marcar como Disponível'}
                  </button>

                  <button
                    type="button"
                    onClick={() => iniciarEdicao(produto)}
                    className="ifrj-btn-secondary py-2 px-3 text-xs"
                  >
                    <Pencil size={13} />
                    Editar
                  </button>

                  <button
                    type="button"
                    onClick={() => handleExcluir(produto)}
                    className="ifrj-btn-danger"
                  >
                    <Trash2 size={13} />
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