
import { useEffect, useRef, useState } from 'react';

import {
  Store,
  CheckCircle2,
  AlertCircle,
  Clock3,
  Wallet,
  Info,
  Eye,
  Lightbulb,
  MapPin,
  UserRound,
  ShieldCheck,
  ShoppingBag,
  ClipboardList,
  Camera,
  ImagePlus
} from 'lucide-react';

import {
  apiRequest,
  obterToken
} from '../services/api';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL ||
  'http://127.0.0.1:8000';

const LIMITE_FOTO = 3 * 1024 * 1024;

const TIPOS_ACEITOS = [
  'image/jpeg',
  'image/png',
  'image/webp'
];

async function enviarFotoPerfil(arquivo) {
  // Verifica a sessão e permite que apiRequest
  // renove o token antes do upload.
  await apiRequest('/usuarios/me');

  const token = obterToken();

  if (!token) {
    throw new Error(
      'Sua sessão expirou. Faça login novamente.'
    );
  }

  const formData = new FormData();
  formData.append('arquivo', arquivo);

  const resposta = await fetch(
    `${API_BASE_URL}/vendedores/perfil/foto`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`
      },
      body: formData
    }
  );

  const dados = await resposta.json().catch(() => null);

  if (!resposta.ok) {
    throw new Error(
      typeof dados?.detail === 'string'
        ? dados.detail
        : 'Não foi possível enviar a foto de perfil.'
    );
  }

  return dados;
}

export default function PerfilVendedorPage({
  usuario,
  onAtualizarUsuario
}) {
  const [apresentacao, setApresentacao] = useState('');
  const [turnosHabituais, setTurnosHabituais] = useState('');
  const [chavePix, setChavePix] = useState('');

  const [fotoUrl, setFotoUrl] = useState(null);
  const [arquivoFoto, setArquivoFoto] = useState(null);

  const inputFotoRef = useRef(null);

  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState('');
  const [sucesso, setSucesso] = useState('');

  const [mostrarPix, setMostrarPix] = useState(false);
  const [mostrarPrevia, setMostrarPrevia] = useState(true);

  // ===================================================
  // CARREGAR DADOS DO PERFIL
  // ===================================================

  useEffect(() => {
    let ativo = true;

    async function carregarPerfil() {
      try {
        const dados = await apiRequest('/vendedores/perfil');

        if (!ativo) return;

        setApresentacao(dados.apresentacao || '');
        setTurnosHabituais(dados.turnos_habituais || '');
        setChavePix(dados.chave_pix || '');
        setFotoUrl(dados.url_foto || null);
        setErro('');

      } catch (err) {
        if (!ativo) return;

        setErro(
          err.message ||
          'Não foi possível carregar o perfil comercial.'
        );

      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    carregarPerfil();

    return () => {
      ativo = false;
    };
  }, []);

  // ===================================================
  // SELECIONAR FOTO
  // ===================================================

  function selecionarFoto(evento) {
    const arquivo = evento.target.files?.[0];

    if (!arquivo) return;

    setErro('');
    setSucesso('');

    if (!TIPOS_ACEITOS.includes(arquivo.type)) {
      setErro(
        'Formato inválido. Escolha JPG, PNG ou WEBP.'
      );

      evento.target.value = '';
      setArquivoFoto(null);
      return;
    }

    if (arquivo.size > LIMITE_FOTO) {
      setErro(
        'A foto deve ter no máximo 3 MB.'
      );

      evento.target.value = '';
      setArquivoFoto(null);
      return;
    }

    if (arquivo.size === 0) {
      setErro('A imagem selecionada está vazia.');

      evento.target.value = '';
      setArquivoFoto(null);
      return;
    }

    setArquivoFoto(arquivo);
  }

  // ===================================================
  // SALVAR PERFIL E FOTO
  // ===================================================

  async function handleSalvar(evento) {
    evento.preventDefault();

    setErro('');
    setSucesso('');
    if (!fotoUrl && !arquivoFoto) {
      setErro('Para completar o perfil de vendedor, adicione uma foto.');
      return;
    }
    setSalvando(true);

    try {
      // Mantém o salvamento original dos
      // dados comerciais no Supabase.
      await apiRequest('/vendedores/perfil', {
        method: 'PUT',
        body: JSON.stringify({
          apresentacao: apresentacao.trim(),
          turnos_habituais: turnosHabituais.trim(),
          chave_pix: chavePix.trim() || null
        })
      });

      // Envia a imagem apenas se uma nova foto
      // tiver sido selecionada.
      if (arquivoFoto) {
        const perfilAtualizado =
          await enviarFotoPerfil(arquivoFoto);

        // Somente foto efetivamente salva
        // conta para a barra de progresso.
        setFotoUrl(perfilAtualizado.url_foto || null);

        setArquivoFoto(null);

        if (inputFotoRef.current) {
          inputFotoRef.current.value = '';
        }
      }

      setSucesso(
        'Perfil comercial salvo com sucesso!'
      );

      if (onAtualizarUsuario) {
        onAtualizarUsuario({ ...usuario });
      }

    } catch (err) {
      setErro(
        err.message ||
        'Não foi possível salvar o perfil comercial.'
      );

    } finally {
      setSalvando(false);
    }
  }

  // ===================================================
  // PROGRESSO DO PERFIL
  // ===================================================

  const verificacoes = [
    {
      nome: 'Apresentação',
      preenchido: Boolean(apresentacao.trim())
    },
    {
      nome: 'Disponibilidade',
      preenchido: Boolean(turnosHabituais.trim())
    },
    {
      nome: 'Chave PIX',
      preenchido: Boolean(chavePix.trim())
    },
    {
      nome: 'Foto de perfil',
      preenchido: Boolean(fotoUrl)
    }
  ];

  const camposPreenchidos = verificacoes.filter(
    (campo) => campo.preenchido
  ).length;

  const percentual = camposPreenchidos * 25;

  const pixMascarado = chavePix.trim()
    ? chavePix.length > 8
      ? `${chavePix.slice(0, 3)}••••${chavePix.slice(-3)}`
      : '••••••••'
    : 'Não informado';

  return (
    <div className="space-y-5">

      {/* CABEÇALHO */}

      <div className="rounded-2xl bg-gradient-to-r from-[#0F3D20] to-[#1B6B38] text-white p-5">
        <h1 className="text-xl font-extrabold flex items-center gap-2">
          <Store size={22} />
          Perfil Comercial
        </h1>

        <p className="text-sm text-emerald-100 mt-2">
          Apresente sua produção, informe sua
          disponibilidade e personalize seu perfil
          com uma foto.
        </p>

        <p className="text-xs text-emerald-100 mt-2">
          Um perfil completo ajuda os compradores
          a reconhecerem melhor seu trabalho.
        </p>
      </div>

      {/* IDENTIFICAÇÃO DO VENDEDOR */}

      <div className="ifrj-card p-5 space-y-4">
        <div className="flex items-center gap-3">

          <div className="h-16 w-16 rounded-full bg-[#E8F5EC] flex items-center justify-center overflow-hidden shrink-0 border-2 border-[#D5DDD8]">
            {fotoUrl ? (
              <img
                src={fotoUrl}
                alt={`Foto de ${usuario?.nome || 'vendedor'}`}
                className="h-full w-full object-cover"
              />
            ) : (
              <UserRound
                size={32}
                className="text-[#1B6B38]"
              />
            )}
          </div>

          <div className="min-w-0">
            <h2 className="font-extrabold text-[#0F3D20]">
              {usuario?.nome || 'Vendedor'}
            </h2>

            <p className="text-xs text-[#4A5550] mt-1">
              Perfil de vendedor da Cantina Solidária
            </p>

            <p className="text-xs text-[#4A5550] mt-1 flex items-center gap-1">
              <MapPin size={13} />
              Campus {usuario?.campus || 'IFRJ'}
            </p>
          </div>
        </div>

        {/* BARRA DE PREENCHIMENTO */}

        <div className="rounded-xl bg-[#F4F6F5] p-4 space-y-3">
          <div className="flex justify-between items-center gap-2">
            <span className="text-sm font-bold text-[#0F3D20]">
              Preenchimento do perfil
            </span>

            <span className="text-sm font-extrabold text-[#1B6B38]">
              {percentual}%
            </span>
          </div>

          <div className="h-3 rounded-full bg-[#D5DDD8] overflow-hidden">
            <div
              className="h-full bg-[#1B6B38] rounded-full transition-all duration-300"
              style={{ width: `${percentual}%` }}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {verificacoes.map((campo) => (
              <div
                key={campo.nome}
                className="flex items-center gap-2 text-xs"
              >
                {campo.preenchido ? (
                  <CheckCircle2
                    size={15}
                    className="text-[#1B6B38]"
                  />
                ) : (
                  <AlertCircle
                    size={15}
                    className="text-[#B7791F]"
                  />
                )}

                <span className={
                  campo.preenchido
                    ? 'text-[#0F3D20]'
                    : 'text-[#4A5550]'
                }>
                  {campo.nome}
                </span>
              </div>
            ))}
          </div>

          {percentual === 100 ? (
            <div className="rounded-lg bg-[#E8F5EC] p-3">
              <p className="text-xs font-bold text-[#1B6B38] flex items-center gap-2">
                <CheckCircle2 size={16} />
                Seu perfil está 100% preenchido!
              </p>
            </div>
          ) : (
            <p className="text-xs text-[#4A5550]">
              Complete os itens pendentes e salve
              suas informações para alcançar 100%.
              A foto só é contabilizada depois
              de ser enviada com sucesso.
            </p>
          )}
        </div>
      </div>

      {/* MENSAGENS */}

      {erro && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-[#FDECEC] border border-[#F5C2C9] text-[#C8102E] text-xs font-medium flex items-center gap-2"
        >
          <AlertCircle size={17} className="shrink-0" />
          <span>{erro}</span>
        </div>
      )}

      {sucesso && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-[#E8F5EC] border border-[#1B6B38]/30 text-[#1B6B38] text-xs font-medium flex items-center gap-2"
        >
          <CheckCircle2 size={17} className="shrink-0" />
          <span>{sucesso}</span>
        </div>
      )}

      {carregando ? (
        <div className="ifrj-card p-6 text-center text-sm text-[#4A5550]">
          Carregando perfil comercial...
        </div>
      ) : (
        <>

          {/* FORMULÁRIO COM FOTO */}

          <form
            onSubmit={handleSalvar}
            className="ifrj-card p-4 sm:p-6 space-y-6"
          >

            <div>
              <h2 className="font-extrabold text-[#0F3D20]">
                Personalize seu perfil
              </h2>

              <p className="text-xs text-[#4A5550] mt-1">
                Adicione uma foto e mantenha suas
                informações comerciais atualizadas.
              </p>
            </div>

            {/* FOTO DE PERFIL */}

            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Camera
                  size={19}
                  className="text-[#1B6B38]"
                />

                <h3 className="font-bold text-sm">
                  Foto de perfil obrigatória
                </h3>
              </div>

              <div className="rounded-xl border border-[#D5DDD8] bg-[#FAFCFB] p-4">
                <div className="flex flex-wrap items-center gap-4">

                  <div className="w-24 h-24 rounded-full overflow-hidden bg-[#E8F5EC] flex items-center justify-center border-2 border-[#D5DDD8]">
                    {fotoUrl ? (
                      <img
                        src={fotoUrl}
                        alt="Foto atual do perfil"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <UserRound
                        size={42}
                        className="text-[#1B6B38]"
                      />
                    )}
                  </div>

                  <div className="flex-1 space-y-2">
                    <p className="text-sm font-bold text-[#0F3D20]">
                      {fotoUrl
                        ? 'Sua foto atual'
                        : 'Adicione sua primeira foto'}
                    </p>

                    <p className="text-xs text-[#4A5550]">
                      Escolha uma foto que ajude
                      os compradores a identificar você.
                    </p>

                    <input
                      ref={inputFotoRef}
                      id="foto-perfil"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={selecionarFoto}
                      className="hidden"
                    />

                    <label
                      htmlFor="foto-perfil"
                      className="ifrj-btn-secondary inline-flex cursor-pointer"
                    >
                      <ImagePlus size={16} />
                      {fotoUrl
                        ? 'Trocar foto'
                        : 'Selecionar foto'}
                    </label>
                  </div>
                </div>

                {arquivoFoto && (
                  <div className="rounded-lg bg-[#E8F5EC] p-3 mt-4">
                    <p className="text-xs font-semibold text-[#0F3D20]">
                      Imagem selecionada:
                    </p>

                    <p className="text-xs text-[#4A5550] mt-1 break-all">
                      {arquivoFoto.name}
                    </p>

                    <p className="text-xs text-[#1B6B38] mt-2">
                      Clique em Salvar Perfil Comercial
                      para enviar a nova foto.
                    </p>
                  </div>
                )}

                <p className="text-[11px] text-[#4A5550] mt-3">
                  Formatos aceitos: JPG, PNG e WEBP.
                  Tamanho máximo: 3 MB.
                </p>
              </div>
            </section>

            <div className="border-t border-[#D5DDD8]" />

            {/* APRESENTAÇÃO */}

            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Store
                  size={19}
                  className="text-[#1B6B38]"
                />

                <h3 className="font-bold text-sm">
                  Sobre sua banca
                </h3>
              </div>

              <label
                htmlFor="perf-apresentacao"
                className="ifrj-label"
              >
                Apresentação da sua banca / produção *
              </label>

              <textarea
                id="perf-apresentacao"
                rows={5}
                required
                maxLength={1000}
                value={apresentacao}
                onChange={(e) => {
                  setApresentacao(e.target.value);
                  setSucesso('');
                }}
                placeholder="Conte quais alimentos você prepara, seus diferenciais e como costuma atender os compradores."
                className="ifrj-input resize-y"
              />

              <div className="flex justify-between gap-2">
                <p className="text-[11px] text-[#4A5550]">
                  Conte um pouco sobre sua produção.
                </p>

                <span className="text-[11px] text-[#4A5550]">
                  {apresentacao.length}/1000
                </span>
              </div>

              <div className="rounded-xl bg-[#E8F5EC] p-3">
                <p className="text-xs font-bold text-[#0F3D20] flex items-center gap-2">
                  <Lightbulb size={15} />
                  Exemplo de apresentação
                </p>

                <p className="text-xs text-[#4A5550] mt-2 leading-relaxed">
                  Produzo bolos caseiros, cookies e
                  brownies artesanais. Trabalho com
                  encomendas antecipadas e entregas
                  presenciais no campus. Procuro oferecer
                  produtos frescos, preparados com cuidado.
                </p>
              </div>
            </section>

            <div className="border-t border-[#D5DDD8]" />

            {/* DISPONIBILIDADE */}

            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Clock3
                  size={19}
                  className="text-[#1B6B38]"
                />

                <h3 className="font-bold text-sm">
                  Disponibilidade no campus
                </h3>
              </div>

              <p className="text-xs text-[#4A5550]">
                Informe os dias e turnos em que
                costuma estar disponível para
                atender e entregar encomendas.
              </p>

              <label
                htmlFor="perf-turnos"
                className="ifrj-label"
              >
                Turnos habituais no Campus {usuario?.campus} *
              </label>

              <input
                id="perf-turnos"
                type="text"
                required
                maxLength={120}
                value={turnosHabituais}
                onChange={(e) => {
                  setTurnosHabituais(e.target.value);
                  setSucesso('');
                }}
                placeholder="Ex.: Segunda a sexta, manhã e tarde"
                className="ifrj-input"
              />

              <div className="rounded-xl bg-[#F4F6F5] p-3">
                <p className="text-xs font-bold text-[#0F3D20]">
                  Dica para organizar as retiradas
                </p>

                <p className="text-xs text-[#4A5550] mt-1 leading-relaxed">
                  Combine o horário e o ponto de encontro
                  com o comprador. Mantenha seus produtos
                  e ofertas atualizados na vitrine.
                </p>
              </div>
            </section>

            <div className="border-t border-[#D5DDD8]" />

            {/* PIX */}

            <section className="space-y-3">
              <div className="flex items-center gap-2">
                <Wallet
                  size={19}
                  className="text-[#1B6B38]"
                />

                <h3 className="font-bold text-sm">
                  Informações de pagamento
                </h3>
              </div>

              <p className="text-xs text-[#4A5550]">
                Você pode cadastrar uma chave PIX
                para facilitar o pagamento direto
                entre comprador e vendedor.
              </p>

              <label
                htmlFor="perf-pix"
                className="ifrj-label"
              >
                Chave PIX (opcional)
              </label>

              <input
                id="perf-pix"
                type="text"
                maxLength={140}
                value={chavePix}
                onChange={(e) => {
                  setChavePix(e.target.value);
                  setSucesso('');
                }}
                placeholder="CPF, telefone, e-mail ou chave aleatória"
                className="ifrj-input"
              />

              <div className="flex flex-wrap gap-2 text-[11px]">
                {[
                  'CPF',
                  'Telefone',
                  'E-mail',
                  'Chave aleatória'
                ].map((tipo) => (
                  <span
                    key={tipo}
                    className="px-2.5 py-1 rounded-full bg-[#E8F5EC] text-[#1B6B38] font-semibold"
                  >
                    {tipo}
                  </span>
                ))}
              </div>

              <div className="rounded-xl border border-[#D5DDD8] p-3 flex gap-3">
                <ShieldCheck
                  size={19}
                  className="text-[#1B6B38] shrink-0"
                />

                <div>
                  <p className="text-xs font-bold">
                    Pagamento direto ao vendedor
                  </p>

                  <p className="text-xs text-[#4A5550] mt-1 leading-relaxed">
                    A Cantina Solidária não realiza
                    transferências automáticas. O cadastro
                    da chave PIX não significa que um
                    pagamento foi recebido ou confirmado.
                  </p>
                </div>
              </div>

              <p className="text-[11px] text-[#4A5550]">
                Não informe senha bancária ou códigos
                de segurança.
              </p>
            </section>

            {/* SALVAR */}

            <button
              type="submit"
              disabled={salvando}
              className="ifrj-btn-primary w-full sm:w-auto"
            >
              <CheckCircle2 size={17} />

              {salvando
                ? 'Salvando perfil e foto...'
                : 'Salvar Perfil Comercial'}
            </button>
          </form>

          {/* PRÉVIA DO PERFIL */}

          <section className="ifrj-card p-4 sm:p-6 space-y-4">
            <div className="flex justify-between items-center gap-3">
              <div className="flex items-center gap-2">
                <Eye
                  size={19}
                  className="text-[#1B6B38]"
                />

                <h2 className="font-extrabold text-[#0F3D20]">
                  Prévia do perfil
                </h2>
              </div>

              <button
                type="button"
                onClick={() =>
                  setMostrarPrevia((anterior) => !anterior)
                }
                className="text-xs font-bold text-[#1B6B38] hover:underline"
              >
                {mostrarPrevia ? 'Ocultar' : 'Visualizar'}
              </button>
            </div>

            <p className="text-xs text-[#4A5550]">
              Veja uma simulação de como suas informações
              podem ser apresentadas aos compradores.
              Esta prévia não altera a vitrine.
            </p>

            {mostrarPrevia && (
              <div className="rounded-2xl border border-[#D5DDD8] bg-[#FAFCFB] p-4 space-y-4">

                <div className="flex items-center gap-3">
                  <div className="h-14 w-14 rounded-full bg-[#E8F5EC] overflow-hidden flex items-center justify-center shrink-0 border border-[#D5DDD8]">
                    {fotoUrl ? (
                      <img
                        src={fotoUrl}
                        alt="Foto do vendedor"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <UserRound
                        size={25}
                        className="text-[#1B6B38]"
                      />
                    )}
                  </div>

                  <div>
                    <p className="font-bold text-[#0F3D20]">
                      {usuario?.nome || 'Vendedor'}
                    </p>

                    <p className="text-xs text-[#4A5550]">
                      Campus {usuario?.campus || 'IFRJ'}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-bold text-[#0F3D20]">
                    Sobre a produção
                  </p>

                  <p className="text-sm text-[#4A5550] mt-1 whitespace-pre-wrap">
                    {apresentacao.trim() ||
                      'Sua apresentação aparecerá aqui.'}
                  </p>
                </div>

                <div className="flex gap-2">
                  <Clock3
                    size={16}
                    className="text-[#1B6B38] shrink-0"
                  />

                  <div>
                    <p className="text-xs font-bold">
                      Disponibilidade habitual
                    </p>

                    <p className="text-xs text-[#4A5550] mt-1">
                      {turnosHabituais.trim() ||
                        'Ainda não informada.'}
                    </p>
                  </div>
                </div>

                <div className="rounded-xl bg-[#E8F5EC] p-3">
                  <div className="flex justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-[#0F3D20]">
                        Chave PIX cadastrada
                      </p>

                      <p className="text-xs text-[#4A5550] mt-1 break-all">
                        {chavePix.trim()
                          ? mostrarPix
                            ? chavePix
                            : pixMascarado
                          : 'Não cadastrada'}
                      </p>
                    </div>

                    {chavePix.trim() && (
                      <button
                        type="button"
                        className="text-xs font-bold text-[#1B6B38] shrink-0"
                        onClick={() =>
                          setMostrarPix((atual) => !atual)
                        }
                      >
                        {mostrarPix ? 'Ocultar' : 'Mostrar'}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>

          {/* BOAS PRÁTICAS */}

          <section className="ifrj-card p-4 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Info
                size={19}
                className="text-[#1B6B38]"
              />

              <h2 className="font-extrabold text-[#0F3D20]">
                Boas práticas para vender
              </h2>
            </div>

            <div className="space-y-4">
              <div className="flex gap-3">
                <ShoppingBag
                  size={18}
                  className="text-[#1B6B38] shrink-0"
                />

                <div>
                  <p className="text-sm font-bold">
                    Mantenha seus produtos atualizados
                  </p>

                  <p className="text-xs text-[#4A5550] mt-1">
                    Confira preços, fotos, disponibilidade
                    e informações dos alimentos anunciados.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <ClipboardList
                  size={18}
                  className="text-[#1B6B38] shrink-0"
                />

                <div>
                  <p className="text-sm font-bold">
                    Acompanhe os pedidos recebidos
                  </p>

                  <p className="text-xs text-[#4A5550] mt-1">
                    Aceite ou recuse solicitações conforme
                    sua capacidade de atendimento e mantenha
                    os status dos pedidos atualizados.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <Clock3
                  size={18}
                  className="text-[#1B6B38] shrink-0"
                />

                <div>
                  <p className="text-sm font-bold">
                    Organize horários e retiradas
                  </p>

                  <p className="text-xs text-[#4A5550] mt-1">
                    Combine local e horário de entrega
                    presencial no campus com antecedência.
                  </p>
                </div>
              </div>

              <div className="flex gap-3">
                <ShieldCheck
                  size={18}
                  className="text-[#1B6B38] shrink-0"
                />

                <div>
                  <p className="text-sm font-bold">
                    Priorize higiene e transparência
                  </p>

                  <p className="text-xs text-[#4A5550] mt-1">
                    Informe ingredientes importantes,
                    possíveis alergênicos e conserve
                    os alimentos adequadamente.
                  </p>
                </div>
              </div>
            </div>
          </section>

        </>
      )}
    </div>
  );
}
