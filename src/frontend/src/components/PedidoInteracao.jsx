import { numeroPedido } from './NumeroPedido';
import { useEffect, useState } from 'react';
import { MessageCircle, Send, Star, X, CheckCircle2, LockKeyhole } from 'lucide-react';
import { apiRequest } from '../services/api';

const ATIVOS = ['Aceito', 'Em Preparo', 'Pronto para Retirada'];
const FINAIS = ['Entregue', 'Recusado', 'Cancelado'];

function dataHora(data) {
  return data ? new Date(data).toLocaleString('pt-BR', {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
  }) : '';
}

// A mesma interface é utilizada nas páginas de comprador e vendedor.
export default function PedidoInteracao({ pedido }) {
  const [aberto, setAberto] = useState(false);
  const [dados, setDados] = useState(null);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [nota, setNota] = useState(0);
  const [comentario, setComentario] = useState('');
  const [salvandoAvaliacao, setSalvandoAvaliacao] = useState(false);
  const [sucesso, setSucesso] = useState('');

  const visivel = ATIVOS.includes(pedido.status) || FINAIS.includes(pedido.status);
  const base = `/interacoes/pedidos/${pedido.id}`;

  useEffect(() => {
    if (!aberto) return;
    let ativo = true;

    async function atualizar() {
      try {
        const resposta = await apiRequest(base);
        if (ativo) {
          setDados(resposta);
          setErro('');
        }
      } catch (e) {
        if (ativo) setErro(e.message || 'Erro ao atualizar a conversa.');
      }
    }

    const inicio = setTimeout(() => { void atualizar(); }, 0);
    const intervalo = setInterval(() => {
      if (!document.hidden) void atualizar();
    }, 4000);

    return () => {
      ativo = false;
      clearTimeout(inicio);
      clearInterval(intervalo);
    };
  }, [aberto, base]);

  if (!visivel) return null;

  const status = dados?.status || pedido.status;
  const chatAberto = dados?.chat_aberto ?? ATIVOS.includes(status);
  const podeAvaliar = dados?.pode_avaliar ?? status === 'Entregue';
  const minhasAvaliacoes = dados?.avaliacoes?.filter(
    (av) => av.autor_id === dados.usuario_atual_id
  ) || [];
  const minhaAvaliacao = minhasAvaliacoes[0];
  const outrasAvaliacoes = dados?.avaliacoes?.filter(
    (av) => av.autor_id !== dados.usuario_atual_id
  ) || [];

  async function enviar(e) {
    e.preventDefault();
    if (!texto.trim() || enviando || !chatAberto) return;
    setEnviando(true);
    setErro('');
    try {
      await apiRequest(`${base}/mensagens`, {
        method: 'POST', body: JSON.stringify({ texto: texto.trim() })
      });
      setTexto('');
      setDados(await apiRequest(base));
    } catch (ex) {
      setErro(ex.message || 'Não foi possível enviar.');
      try { setDados(await apiRequest(base)); } catch { /* status atualizado no próximo ciclo */ }
    } finally {
      setEnviando(false);
    }
  }

  async function salvarAvaliacao(e) {
    e.preventDefault();
    if (!nota || salvandoAvaliacao || !podeAvaliar) return;
    setSalvandoAvaliacao(true);
    setErro('');
    setSucesso('');
    try {
      await apiRequest(`${base}/avaliacao`, {
        method: 'POST',
        body: JSON.stringify({ estrelas: nota, comentario: comentario.trim() || null })
      });
      setDados(await apiRequest(base));
      setSucesso('Avaliação registrada com sucesso!');
    } catch (ex) {
      setErro(ex.message || 'Não foi possível salvar a avaliação.');
    } finally {
      setSalvandoAvaliacao(false);
    }
  }

  function abrirPainel() {
    setAberto(true);
    setErro('');
    setSucesso('');
    setDados(null);
    setNota(0);
    setComentario('');
  }

  return (
    <>
      <button type="button" onClick={abrirPainel}
        className="ifrj-btn-secondary w-full flex justify-center gap-2">
        {status === 'Entregue' ? <Star size={17} /> : <MessageCircle size={17} />}
        {status === 'Entregue' ? 'Conversa e avaliação' :
          ATIVOS.includes(status) ? 'Conversar sobre o pedido' : 'Ver conversa encerrada'}
      </button>

      {aberto && (
        <div className="fixed inset-0 z-50 bg-black/60 p-3 flex items-center justify-center"
          onMouseDown={(e) => { if (e.target === e.currentTarget) setAberto(false); }}>
          <section role="dialog" aria-modal="true" aria-label="Conversa e avaliação do pedido"
            className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
            <header className="p-4 bg-[#0F3D20] text-white flex items-center justify-between gap-3">
              <div>
                <h2 className="font-extrabold text-base">Pedido #{numeroPedido(dados || pedido)}</h2>
                <p className="text-xs text-emerald-100 mt-1">
                  {chatAberto ? `Conversa com ${dados?.outro_participante_nome || 'o participante'}` : `Conversa com ${dados?.outro_participante_nome || 'o participante'} encerrada (somente leitura)`}
                </p>
              </div>
              <button type="button" aria-label="Fechar conversa" onClick={() => setAberto(false)}
                className="rounded-lg p-2 hover:bg-white/15"><X size={20}/></button>
            </header>

            <div className="p-4 space-y-4 overflow-y-auto">
              {erro && <p role="alert" className="rounded-lg bg-[#FDECEC] text-[#C8102E] p-3 text-xs">{erro}</p>}
              {sucesso && <p role="status" className="rounded-lg bg-[#E8F5EC] text-[#1B6B38] p-3 text-xs">{sucesso}</p>}
              {!dados && !erro && <p className="text-sm text-[#4A5550]">Carregando conversa...</p>}

              {dados && (
                <>
                  <div className="flex justify-between items-center gap-2">
                    <h3 className="font-bold text-sm text-[#0F3D20] flex items-center gap-2"><MessageCircle size={17}/> Mensagens</h3>
                    <span className="text-xs text-[#4A5550]">{status}</span>
                  </div>
                  <div aria-live="polite" className="rounded-xl bg-[#F4F6F5] p-3 space-y-3 max-h-64 min-h-32 overflow-y-auto">
                    {dados.mensagens.length === 0 && (
                      <p className="text-xs text-center text-[#4A5550] py-8">
                        {chatAberto ? 'Nenhuma mensagem ainda. Comece a conversa!' : 'Nenhuma mensagem foi enviada.'}
                      </p>
                    )}
                    {dados.mensagens.map((msg) => {
                      const minha = msg.remetente_id === dados.usuario_atual_id;
                      return (
                        <div key={msg.id} className={`flex ${minha ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[85%] rounded-xl px-3 py-2 ${minha ? 'bg-[#1B6B38] text-white' : 'bg-white border border-[#D5DDD8]'}`}>
                            <p className="text-[10px] font-bold opacity-75">{msg.remetente_nome || (minha ? 'Você' : dados.outro_participante_nome || 'Participante')}</p>
                            <p className="text-sm break-words whitespace-pre-wrap">{msg.texto}</p>
                            <p className="text-[10px] opacity-75 mt-1 text-right">{dataHora(msg.criado_em)}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {chatAberto ? (
                    <form onSubmit={enviar} className="space-y-2">
                      <label htmlFor={`mensagem-${pedido.id}`} className="ifrj-label">Enviar mensagem</label>
                      <div className="flex gap-2">
                        <input id={`mensagem-${pedido.id}`} className="ifrj-input flex-1 min-w-0" maxLength={1000}
                          value={texto} onChange={e => setTexto(e.target.value)} placeholder={`Escreva para ${dados?.outro_participante_nome || 'o participante'}...`}/>
                        <button type="submit" disabled={!texto.trim() || enviando} aria-label="Enviar mensagem"
                          className="ifrj-btn-primary disabled:opacity-50"><Send size={17}/></button>
                      </div>
                      <p className="text-[11px] text-[#4A5550]">Mensagens atualizadas automaticamente a cada 4 segundos.</p>
                    </form>
                  ) : (
                    <div className="rounded-xl bg-[#F4F6F5] p-3 flex items-start gap-2 text-xs text-[#4A5550]">
                      <LockKeyhole size={17} className="shrink-0"/>
                      O pedido foi encerrado. As mensagens permanecem para consulta, mas não podem ser enviadas novas mensagens.
                    </div>
                  )}

                  {podeAvaliar && (
                    <div className="border-t border-[#D5DDD8] pt-4 space-y-3">
                      <h3 className="font-extrabold text-[#0F3D20] flex items-center gap-2"><Star size={18}/> Avaliação opcional</h3>
                      <p className="text-xs text-[#4A5550]">Avalie sua experiência com a outra pessoa. Você pode alterar sua avaliação depois.</p>
                      {minhaAvaliacao && !nota && (
                        <p className="text-xs text-[#1B6B38]">Sua avaliação registrada: {minhaAvaliacao.estrelas} de 5 estrelas.</p>
                      )}
                      <form onSubmit={salvarAvaliacao} className="space-y-3">
                        <div className="flex gap-1" role="group" aria-label="Sua nota de 1 a 5 estrelas">
                          {[1,2,3,4,5].map((n) => (
                            <button key={n} type="button" onClick={() => setNota(n)}
                              aria-label={`${n} ${n === 1 ? 'estrela' : 'estrelas'}`}
                              aria-pressed={nota === n}
                              className="p-1 rounded-md hover:bg-amber-50">
                              <Star size={28} className={n <= (nota || minhaAvaliacao?.estrelas || 0)
                                ? 'text-amber-500 fill-amber-400' : 'text-gray-300'}/>
                            </button>
                          ))}
                        </div>
                        <textarea className="ifrj-input w-full" maxLength={500} rows={2}
                          placeholder="Comentário opcional (até 500 caracteres)"
                          value={comentario} onChange={e => setComentario(e.target.value)}/>
                        <button className="ifrj-btn-primary" type="submit" disabled={!nota || salvandoAvaliacao}>
                          <CheckCircle2 size={16}/> {salvandoAvaliacao ? 'Salvando...' : 'Enviar avaliação'}
                        </button>
                      </form>
                      {outrasAvaliacoes.map(av => (
                        <div key={av.id} className="rounded-lg bg-[#E8F5EC] p-3 text-sm">
                          <p className="font-semibold text-[#0F3D20]">Avaliação recebida: {'★'.repeat(av.estrelas)}{'☆'.repeat(5-av.estrelas)}</p>
                          {av.comentario && <p className="text-xs text-[#4A5550] mt-1 whitespace-pre-wrap">{av.comentario}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
            <footer className="p-3 border-t border-[#D5DDD8] flex justify-between items-center gap-2">
              <span className="text-[11px] text-[#4A5550]">Conversa privada por pedido</span>
              <button type="button" onClick={() => setAberto(false)} className="ifrj-btn-secondary">Fechar</button>
            </footer>
          </section>
        </div>
      )}
    </>
  );
}