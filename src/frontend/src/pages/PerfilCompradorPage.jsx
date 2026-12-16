import { useEffect, useState } from 'react';
import {
  UserRound, Mail, Phone, LockKeyhole, CheckCircle2,
  AlertCircle, ShieldCheck, Eye, EyeOff, Info
} from 'lucide-react';
import { apiRequest, obterToken } from '../services/api';
import PerfilVendedorPage from './PerfilVendedorPage';

export default function PerfilCompradorPage({ usuario, onAtualizarUsuario }) {
  const [fotoUrl, setFotoUrl] = useState(usuario?.foto_url || '');
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const [telefone, setTelefone] = useState(usuario?.telefone || '');
  const [email, setEmail] = useState(usuario?.email || '');
  const [emailNovo, setEmailNovo] = useState('');
  const [senhaParaEmail, setSenhaParaEmail] = useState('');
  const [senhaAtual, setSenhaAtual] = useState('');
  const [senhaNova, setSenhaNova] = useState('');
  const [senhaConfirmacao, setSenhaConfirmacao] = useState('');
  const [mostrarSenhas, setMostrarSenhas] = useState(false);
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true;
    const inicio = setTimeout(async () => {
      try {
        const dados = await apiRequest('/usuarios/perfil');
        if (!ativo) return;
        setEmail(dados.email || '');
        setFotoUrl(dados.foto_url || '');
        setTelefone(dados.telefone || '');
        onAtualizarUsuario?.(dados);
      } catch (e) {
        if (ativo) setErro(e.message || 'Não foi possível carregar seu perfil.');
      } finally {
        if (ativo) setCarregando(false);
      }
    }, 0);
    return () => { ativo = false; clearTimeout(inicio); };
  // Carrega ao abrir a página, sem provocar recarregamento contínuo.
  }, [onAtualizarUsuario]);

  async function executar(nome, callback) {
    setMensagem('');
    setErro('');
    setSalvando(nome);
    try { await callback(); }
    catch (e) { setErro(e.message || 'Não foi possível salvar as alterações.'); }
    finally { setSalvando(''); }
  }

  function salvarTelefone(evento) {
    evento.preventDefault();
    void executar('telefone', async () => {
      const dados = await apiRequest('/usuarios/perfil/telefone', {
        method: 'PUT',
        body: JSON.stringify({ telefone: telefone.trim() })
      });
      setTelefone(dados.telefone);
      onAtualizarUsuario?.({ ...usuario, ...dados });
      setMensagem('Telefone atualizado com sucesso!');
    });
  }

  function solicitarEmail(evento) {
    evento.preventDefault();
    void executar('email', async () => {
      const resposta = await apiRequest('/usuarios/perfil/email', {
        method: 'POST',
        body: JSON.stringify({ novo_email: emailNovo.trim(), senha_atual: senhaParaEmail })
      });
      setMensagem(resposta.mensagem || 'Confira seu e-mail para concluir a alteração.');
      setEmailNovo('');
      setSenhaParaEmail('');
    });
  }

  function alterarSenha(evento) {
    evento.preventDefault();
    if (senhaNova !== senhaConfirmacao) {
      setErro('A confirmação da nova senha não confere.');
      setMensagem('');
      return;
    }
    void executar('senha', async () => {
      const resposta = await apiRequest('/usuarios/perfil/senha', {
        method: 'POST',
        body: JSON.stringify({ senha_atual: senhaAtual, nova_senha: senhaNova })
      });
      setSenhaAtual('');
      setSenhaNova('');
      setSenhaConfirmacao('');
      setMensagem(resposta.mensagem || 'Senha alterada com sucesso.');
    });
  }

  async function alterarFoto(e) {
    const arquivo = e.target.files?.[0];
    if (!arquivo) return;
    setErro('');
    if (!['image/jpeg','image/png','image/webp'].includes(arquivo.type) || arquivo.size > 3*1024*1024) {
      setErro('Selecione JPG, PNG ou WEBP, até 3 MB.'); return;
    }
    setEnviandoFoto(true);
    try {
      await apiRequest('/usuarios/perfil');
      const formulario = new FormData();
      formulario.append('arquivo', arquivo);
      const resposta = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000'}/usuarios/perfil/foto`, {
        method: 'POST', headers: {Authorization: `Bearer ${obterToken()}`}, body: formulario
      });
      const dados = await resposta.json();
      if (!resposta.ok) throw new Error(dados.detail || 'Erro ao enviar foto.');
      setFotoUrl(dados.foto_url);
      onAtualizarUsuario?.({...usuario,foto_url:dados.foto_url});
      setMensagem('Foto de perfil atualizada!');
    } catch (err) {setErro(err.message);} finally {setEnviandoFoto(false);}
  }

  const podeVender = ['vendedor','ambos'].includes(usuario?.papel);

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-r from-[#0F3D20] to-[#1B6B38] text-white p-5">
        <h1 className="text-xl font-extrabold flex items-center gap-2"><UserRound size={22}/> Meu perfil</h1>
        <p className="text-sm text-emerald-100 mt-2">Gerencie seu contato e as credenciais de acesso à Cantina Solidária.</p>
      </div>

      <section className="ifrj-card p-5 space-y-3">
        <div className="flex items-center gap-3">
          <div className="rounded-full bg-[#E8F5EC] h-14 w-14 overflow-hidden flex items-center justify-center">
            {fotoUrl ? <img src={fotoUrl} alt="Foto pessoal" className="w-full h-full object-cover"/> : <UserRound size={24} className="text-[#1B6B38]"/>}
          </div>
          <div>
            <h2 className="font-extrabold text-[#0F3D20]">{usuario?.nome || 'Comprador'}</h2>
            <p className="text-xs text-[#4A5550]">Campus {usuario?.campus || 'IFRJ'} • {usuario?.papel}</p>
          </div>
        </div>
        <p className="text-xs text-[#4A5550] flex gap-2"><ShieldCheck size={16} className="text-[#1B6B38]"/> Seus dados só podem ser alterados na sua própria conta.</p>
        <div className="space-y-2">
          <label htmlFor="foto-pessoal" className="ifrj-label">Foto pessoal (opcional para comprador)</label>
          <input id="foto-pessoal" type="file" accept="image/jpeg,image/png,image/webp" onChange={alterarFoto}
            disabled={enviandoFoto} className="block text-xs w-full" />
          <p className="text-xs text-[#4A5550]">{enviandoFoto ? 'Enviando foto...' : 'JPG, PNG ou WEBP • até 3 MB.'}</p>
        </div>
      </section>

      {erro && <div role="alert" className="rounded-xl bg-[#FDECEC] p-3 text-sm text-[#C8102E] flex items-center gap-2"><AlertCircle size={17}/>{erro}</div>}
      {mensagem && <div role="status" className="rounded-xl bg-[#E8F5EC] p-3 text-sm text-[#0F3D20] flex items-center gap-2"><CheckCircle2 size={17}/>{mensagem}</div>}
      {carregando ? <div className="ifrj-card p-5 text-sm">Carregando seu perfil...</div> : <>

        <form onSubmit={salvarTelefone} className="ifrj-card p-5 space-y-3">
          <h2 className="font-bold text-[#0F3D20] flex gap-2 items-center"><Phone size={18}/> Telefone / WhatsApp</h2>
          <p className="text-xs text-[#4A5550]">Mantenha um número atualizado para facilitar o contato sobre seus pedidos.</p>
          <label htmlFor="perfil-telefone" className="ifrj-label">Telefone</label>
          <input id="perfil-telefone" type="tel" className="ifrj-input" minLength={8} maxLength={25} required value={telefone} onChange={(e) => setTelefone(e.target.value)} placeholder="(21) 99999-9999"/>
          <button type="submit" className="ifrj-btn-primary" disabled={Boolean(salvando)}><CheckCircle2 size={16}/>{salvando === 'telefone' ? 'Salvando...' : 'Salvar telefone'}</button>
        </form>

        <form onSubmit={solicitarEmail} className="ifrj-card p-5 space-y-3">
          <h2 className="font-bold text-[#0F3D20] flex gap-2 items-center"><Mail size={18}/> Alterar e-mail</h2>
          <p className="text-xs text-[#4A5550]">Seu e-mail atual: <strong>{email}</strong></p>
          <label htmlFor="perfil-email-novo" className="ifrj-label">Novo e-mail</label>
          <input id="perfil-email-novo" className="ifrj-input" type="email" autoComplete="email" required value={emailNovo} onChange={(e) => setEmailNovo(e.target.value)} placeholder="novo@email.com"/>
          <label htmlFor="perfil-senha-confirmar-email" className="ifrj-label">Senha atual para confirmar a alteração</label>
          <input id="perfil-senha-confirmar-email" className="ifrj-input" type="password" autoComplete="current-password" required value={senhaParaEmail} onChange={(e) => setSenhaParaEmail(e.target.value)}/>
          <div className="rounded-xl bg-[#E8F5EC] p-3 text-xs text-[#0F3D20] flex gap-2"><Info size={17} className="shrink-0"/><span>O Supabase poderá enviar links de confirmação para o e-mail antigo e o novo. O endereço só será atualizado após a confirmação exigida pelo serviço.</span></div>
          <button className="ifrj-btn-primary" disabled={Boolean(salvando)} type="submit"><Mail size={16}/>{salvando === 'email' ? 'Solicitando...' : 'Solicitar troca de e-mail'}</button>
        </form>

        <form onSubmit={alterarSenha} className="ifrj-card p-5 space-y-3">
          <div className="flex justify-between items-center gap-2">
            <h2 className="font-bold text-[#0F3D20] flex gap-2 items-center"><LockKeyhole size={18}/> Alterar senha</h2>
            <button type="button" onClick={() => setMostrarSenhas((v) => !v)} className="text-xs font-semibold text-[#1B6B38] flex gap-1 items-center">{mostrarSenhas ? <EyeOff size={15}/> : <Eye size={15}/>} {mostrarSenhas ? 'Ocultar' : 'Mostrar'}</button>
          </div>
          <label htmlFor="perfil-senha-antiga" className="ifrj-label">Senha atual</label>
          <input id="perfil-senha-antiga" className="ifrj-input" required type={mostrarSenhas ? 'text' : 'password'} autoComplete="current-password" value={senhaAtual} onChange={(e) => setSenhaAtual(e.target.value)}/>
          <label htmlFor="perfil-senha-nova" className="ifrj-label">Nova senha (mínimo 8 caracteres)</label>
          <input id="perfil-senha-nova" className="ifrj-input" required minLength={8} maxLength={72} type={mostrarSenhas ? 'text' : 'password'} autoComplete="new-password" value={senhaNova} onChange={(e) => setSenhaNova(e.target.value)}/>
          <label htmlFor="perfil-senha-repetir" className="ifrj-label">Confirmar nova senha</label>
          <input id="perfil-senha-repetir" className="ifrj-input" required minLength={8} type={mostrarSenhas ? 'text' : 'password'} autoComplete="new-password" value={senhaConfirmacao} onChange={(e) => setSenhaConfirmacao(e.target.value)}/>
          <button className="ifrj-btn-primary" disabled={Boolean(salvando)} type="submit"><ShieldCheck size={16}/>{salvando === 'senha' ? 'Atualizando...' : 'Atualizar senha'}</button>
        </form>
      </>}
      {podeVender && <section className="space-y-3">
        <div className="rounded-xl bg-[#E8F5EC] border border-[#D5DDD8] p-4 text-sm text-[#0F3D20]">
          <strong>Área comercial do vendedor</strong>
          <p className="text-xs mt-1">Além dos seus dados pessoais, mantenha sua apresentação, disponibilidade, foto obrigatória e PIX atualizados.</p>
        </div>
        <PerfilVendedorPage usuario={usuario} onAtualizarUsuario={onAtualizarUsuario}/>
      </section>}
    </div>
  );
}