/* =========================================================
   CONTA E NUVEM (Supabase)
   O app continua salvando tudo no celular (funciona sem internet).
   Com a conta conectada, cada alteração vai também para a nuvem:
   - dados (treinos, cargas, medidas): tabela app_state, um registro por conta
   - fotos: pasta privada "fotos/<id da conta>/<chave>.jpg"
   Sem internet, fica tudo na fila e é enviado quando a conexão voltar.
   Em outro aparelho, ao entrar na conta, os dados vêm da nuvem e as
   fotos são baixadas na hora de aparecer.
   Configuração: js/config.js · banco: supabase/schema.sql
   ========================================================= */

const NUVEM_TS = 'meusTreinos.atualizado';     // quando os dados deste aparelho mudaram (ms)
const NUVEM_SYNC = 'meusTreinos.sincronizado'; // versão que este aparelho já tem igual à nuvem (ms)
const NUVEM_FILA = 'meusTreinos.filaFotos';    // fotos a enviar/apagar: { chave: 'up' | 'del' }
const SUPABASE_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';

let sb = null;          // cliente do Supabase (carregado só quando a nuvem está configurada)
let nuvemUser = null;   // conta conectada
let nuvemSt = { tipo: 'off', texto: 'Só neste celular' };
let nuvemIniciada = false;

const nuvemConfigurada = () => /^https:\/\//.test(SUPABASE_URL) && !!SUPABASE_ANON_KEY;

// Login guardado pelo Supabase neste aparelho. Lido direto do armazenamento, sem internet
// e antes de a biblioteca carregar: assim o app abre na hora na academia, mesmo sem sinal.
function sessaoLocal() {
  try {
    const ref = new URL(SUPABASE_URL).hostname.split('.')[0];
    const s = JSON.parse(localStorage.getItem(`sb-${ref}-auth-token`));
    return !!(s && (s.user || s.access_token));
  } catch (e) { return false; }
}
// Tela de entrada: sem conta conectada, o app inteiro (treinos, relatório, medidas, menu) fica escondido
function bloquear(sim) {
  document.body.classList.toggle('bloqueado', !!sim);
  if (sim && typeof abrirMenu === 'function') abrirMenu(false);
}
const avisoLogin = t => { const a = $('loginAviso'); if (a) a.textContent = t; };
const lerNum = k => +localStorage.getItem(k) || 0;
const horaAgora = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

// ---------- status (menu + tela) ----------
function estadoNuvem(tipo, texto) { nuvemSt = { tipo, texto }; desenharStatusNuvem(); }
function desenharStatusNuvem() {
  const m = $('menuNuvemTxt'); if (m) m.textContent = nuvemSt.texto;
  const b = $('menuNuvem'); if (b) b.dataset.st = nuvemSt.tipo;
  if (store.view === 'nuvem') renderNuvem();
}

// ---------- marcar alterações (chamado pelo save() do app.js) ----------
let nuvemTimer = null;
function nuvemAlterado() {
  try { localStorage.setItem(NUVEM_TS, Date.now()); } catch (e) {}
  agendarSinc();
}
function agendarSinc() {
  if (!sb || !nuvemUser) return;
  clearTimeout(nuvemTimer); nuvemTimer = setTimeout(() => sincronizar(false), 2500);
  if (navigator.onLine) estadoNuvem('pendente', 'Salvando na nuvem…');
}

// fila de fotos (sobrevive a fechar o app)
function filaFotos() { try { return JSON.parse(localStorage.getItem(NUVEM_FILA)) || {}; } catch (e) { return {}; } }
function gravarFila(f) { try { localStorage.setItem(NUVEM_FILA, JSON.stringify(f)); } catch (e) {} }
function nuvemFoto(chave, op) { const f = filaFotos(); f[chave] = op; gravarFila(f); agendarSinc(); }

// ---------- iniciar ----------
async function iniciarNuvem() {
  desenharStatusNuvem();
  if (!nuvemConfigurada()) { estadoNuvem('off', 'Só neste celular'); return; }
  try {
    if (!sb) { const { createClient } = await import(SUPABASE_JS); sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY); }
  } catch (e) {
    estadoNuvem('pendente', 'Sem internet: salvando no celular');
    avisoLogin('Sem internet. Conecte-se para entrar na conta.');
    window.addEventListener('online', iniciarNuvem, { once: true });
    return;
  }
  const { data } = await sb.auth.getSession();
  nuvemUser = data.session ? data.session.user : null;
  bloquear(!nuvemUser);
  if (!nuvemUser) avisoLogin('');
  if (!nuvemIniciada) {
    nuvemIniciada = true;
    sb.auth.onAuthStateChange((ev, sessao) => {
      const antes = nuvemUser && nuvemUser.id;
      nuvemUser = sessao ? sessao.user : null;
      bloquear(!nuvemUser);
      if (nuvemUser && !antes) render(); // acabou de entrar: mostra o app
      if (!nuvemUser) estadoNuvem('off', ev === 'SIGNED_OUT' ? 'Conta desconectada: só neste celular' : 'Entre na conta para salvar na nuvem');
      // fora do callback: o Supabase recomenda não chamar a API dentro dele
      else if (nuvemUser.id !== antes) setTimeout(() => sincronizar(true), 0);
    });
    window.addEventListener('online', () => sincronizar(true));
    window.addEventListener('offline', () => { if (nuvemUser) estadoNuvem('pendente', 'Sem internet: será enviado depois'); });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') sincronizar(true);
      else if (lerNum(NUVEM_TS) > lerNum(NUVEM_SYNC)) sincronizar(false); // ao sair do app, envia o que faltou
    });
  }
  if (nuvemUser) await sincronizar(true);
  else estadoNuvem('off', 'Entre na conta para salvar na nuvem');
}

// ---------- sincronizar ----------
let sincronizando = null;
function sincronizar(puxar) {
  if (!sb || !nuvemUser) return Promise.resolve();
  return (sincronizando ||= sincronizarAgora(puxar).finally(() => { sincronizando = null; }));
}
async function sincronizarAgora(puxar) {
  if (!navigator.onLine) { estadoNuvem('pendente', 'Sem internet: será enviado depois'); return; }
  estadoNuvem('sinc', 'Sincronizando…');
  try {
    if (puxar) {
      const { data, error } = await sb.from('app_state').select('dados, atualizado').maybeSingle();
      if (error) throw error;
      if (!data) await primeiraVez();
      else if (!lerNum(NUVEM_SYNC)) {
        // primeira sincronização DESTE aparelho com uma conta que já tem dados na nuvem:
        // nunca sobrescreve nada sem perguntar
        const local = JSON.parse(localStorage.getItem(KEY) || '{}');
        if (!temDados(local)) { aplicarRemoto(data.dados, Date.parse(data.atualizado)); return; }
        if (temDados(data.dados)) {
          const quando = new Date(data.atualizado).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
          const usarNuvem = confirm(`Esta conta já tem dados na nuvem (última alteração em ${quando}) e este aparelho também tem dados.\n\n` +
            `OK → usar os dados da NUVEM neste aparelho (os deste aparelho serão substituídos).\n` +
            `Cancelar → manter os dados DESTE APARELHO e enviá-los para a nuvem.`);
          if (usarNuvem) { aplicarRemoto(data.dados, Date.parse(data.atualizado)); return; }
        }
        await primeiraVez(true); // manda tudo deste aparelho, fotos incluídas
      } else {
        const remoto = Date.parse(data.atualizado), base = lerNum(NUVEM_SYNC), local = lerNum(NUVEM_TS);
        // a nuvem tem algo mais novo do que este aparelho já viu:
        // se aqui não mudou nada desde então, ou se a mudança da nuvem é mais recente, fica a da nuvem
        if (remoto > base && (local <= base || remoto > local)) { aplicarRemoto(data.dados, remoto); return; }
      }
    }
    if (lerNum(NUVEM_TS) > lerNum(NUVEM_SYNC)) await enviarDados();
    await enviarFotos();
    const fila = Object.keys(filaFotos()).length;
    estadoNuvem('ok', fila ? `Salvo · ${fila} foto(s) na fila` : 'Salvo na nuvem às ' + horaAgora());
  } catch (e) {
    console.warn('nuvem:', e);
    estadoNuvem('erro', 'Não foi possível sincronizar agora: os dados estão seguros no celular');
  }
}
async function enviarDados() {
  const ts = lerNum(NUVEM_TS) || Date.now();
  const { error } = await sb.from('app_state').upsert({
    user_id: nuvemUser.id, dados: JSON.parse(localStorage.getItem(KEY) || '{}'), atualizado: new Date(ts).toISOString(),
  });
  if (error) throw error;
  localStorage.setItem(NUVEM_SYNC, ts);
}
async function enviarFotos() {
  for (const [chave, op] of Object.entries(filaFotos())) {
    const caminho = `${nuvemUser.id}/${chave}.jpg`;
    if (op === 'up') {
      const blob = await fotoLer(chave);
      if (blob) { const { error } = await sb.storage.from('fotos').upload(caminho, blob, { upsert: true, contentType: 'image/jpeg' }); if (error) throw error; }
    } else {
      const { error } = await sb.storage.from('fotos').remove([caminho]); if (error) throw error;
    }
    const f = filaFotos(); if (f[chave] === op) { delete f[chave]; gravarFila(f); }
  }
}
// primeira vez nesta conta: manda tudo o que está no celular, fotos incluídas
async function primeiraVez(forcar) {
  if (forcar || !lerNum(NUVEM_TS)) localStorage.setItem(NUVEM_TS, Date.now());
  const chaves = await fotosOp('readonly', s => s.getAllKeys());
  const f = filaFotos(); (chaves || []).forEach(k => { f[k] = 'up'; }); gravarFila(f);
}
// apaga deste aparelho tudo o que é da conta (usado ao sair)
async function apagarDadosLocais() {
  [KEY, NUVEM_TS, NUVEM_SYNC, NUVEM_FILA, BACKUP_TS].forEach(k => localStorage.removeItem(k));
  try { await fotosOp('readwrite', s => s.clear()); } catch (e) {}
}
// tem algum registro de verdade? (séries, cargas ou medidas; só navegar entre telas não conta)
function temDados(d) {
  if (!d) return false;
  if ((d.medidas || []).length || Object.keys(d.treinosEditados || {}).length || (d.treinosRemovidos || []).length || (d.treinosOcultos || []).length) return true;
  return Object.values(d.porTreino || {}).some(t => Object.values(t.semanas || {}).some(s =>
    Object.keys(s.feito || {}).length || Object.keys(s.kg || {}).length));
}
// a nuvem é mais nova: troca os dados do celular e recarrega a tela
function aplicarRemoto(dados, ts) {
  const aberta = store.view;
  localStorage.setItem(KEY, JSON.stringify({ ...dados, view: aberta }));
  localStorage.setItem(NUVEM_TS, ts); localStorage.setItem(NUVEM_SYNC, ts);
  location.reload();
}
// foto que não está neste aparelho (ex.: celular novo): baixa da nuvem
async function nuvemBaixarFoto(chave) {
  if (!sb || !nuvemUser || !navigator.onLine) return null;
  const { data, error } = await sb.storage.from('fotos').download(`${nuvemUser.id}/${chave}.jpg`);
  return error ? null : data;
}

// ---------- tela "Conta e nuvem" ----------
function renderNuvem() {
  document.title = 'SHEMOVES · Conta e nuvem';
  const st = `<p class="nuvem-st" data-st="${nuvemSt.tipo}"><i aria-hidden="true"></i>${esc(nuvemSt.texto)}</p>`;
  let html = `<div class="intro"><div class="eyebrow">Backup automático</div><h1>Conta <span>e nuvem</span></h1></div>`;
  if (!nuvemConfigurada()) {
    html += `<section class="block"><div class="ex">${st}
      <p class="nuvem-txt">A nuvem ainda não foi configurada neste app. Até lá, tudo fica salvo só neste celular — use <b>Fazer backup</b> no menu de vez em quando.</p>
      <p class="nuvem-txt muted">Para configurar: preencha <code>js/config.js</code> com os dados do projeto Supabase (passo a passo no README).</p></div></section>`;
  } else if (!nuvemUser) {
    html += `<section class="block"><div class="ex">${st}<p class="nuvem-txt">Conectando à sua conta…</p></div></section>`;
  } else {
    const fila = Object.keys(filaFotos()).length, sync = lerNum(NUVEM_SYNC);
    html += `<section class="block"><h2>Sua conta</h2><div class="ex">${st}
      <dl class="nuvem-dl">
        <div><dt>Conta</dt><dd>${esc(nuvemUser.email || '')}</dd></div>
        <div><dt>Última cópia na nuvem</dt><dd>${sync ? new Date(sync).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '–'}</dd></div>
        <div><dt>Fotos aguardando envio</dt><dd>${fila}</dd></div>
      </dl>
      <p class="nuvem-txt muted">Tudo fica salvo neste celular e funciona sem internet; as alterações vão para a nuvem sozinhas quando houver conexão. Ao sair da conta, os dados são apagados deste aparelho (continuam na nuvem).</p>
      <div class="med-botoes">
        <button type="button" class="btn-sec" id="nuvemSair">Sair da conta</button>
        <button type="button" class="btn-pri" id="nuvemSync">Sincronizar agora</button>
      </div></div></section>`;
  }
  $('nuvem').innerHTML = html;
}

const ERROS_LOGIN = [
  // o servidor de e-mail padrão do Supabase só envia 2 e-mails por hora (no projeto todo): ver README
  [/email rate limit|over_email_send_rate_limit/i, 'O limite de envio de e-mails de confirmação foi atingido. Tente de novo em cerca de 1 hora.'],
  [/invalid login credentials/i, 'E-mail ou senha incorretos.'],
  [/email not confirmed/i, 'Confirme seu e-mail: abra o link que enviamos e depois entre aqui.'],
  [/already registered|already exists/i, 'Já existe uma conta com esse e-mail. Use "Entrar".'],
  [/password should be at least|weak password/i, 'A senha precisa ter pelo menos 6 caracteres.'],
  [/signups not allowed|signup is disabled/i, 'Criação de contas desativada neste app.'],
  [/rate limit|too many/i, 'Muitas tentativas. Espere alguns minutos e tente de novo.'],
  [/fetch|network/i, 'Sem conexão com a internet.'],
];
const msgErro = e => { const t = e ? `${e.code || ''} ${e.message || ''}` : '';
  return (ERROS_LOGIN.find(([r]) => r.test(t)) || [0, 'Não foi possível entrar agora. Tente de novo.'])[1]; };
// enquanto um pedido está em andamento, os botões ficam travados (clique duplo gastava outra tentativa/e-mail)
let loginOcupado = false;
function ocupar(sim) {
  loginOcupado = sim;
  document.querySelectorAll('#loginForm button').forEach(b => { b.disabled = sim; });
}

function iniciarTelaNuvem() {
  const box = $('nuvem'), login = $('login');
  const aviso = avisoLogin;
  const credenciais = () => {
    const email = $('loginEmail').value.trim(), senha = $('loginSenha').value;
    if (!/^\S+@\S+\.\S+$/.test(email)) { aviso('Digite um e-mail válido.'); $('loginEmail').focus(); return null; }
    if (senha.length < 6) { aviso('A senha precisa ter pelo menos 6 caracteres.'); $('loginSenha').focus(); return null; }
    return { email, password: senha };
  };
  login.addEventListener('submit', async ev => {
    if (ev.target.id !== 'loginForm') return;
    ev.preventDefault();
    if (loginOcupado) return;
    if (!sb) { aviso('Conectando à nuvem… tente de novo em instantes.'); return; }
    const c = credenciais(); if (!c) return;
    aviso('Entrando…'); ocupar(true);
    let error;
    try { ({ error } = await sb.auth.signInWithPassword(c)); } catch (e) { error = e; } finally { ocupar(false); }
    if (error) { aviso(msgErro(error)); return; }
    aviso(''); $('loginSenha').value = '';
    // onAuthStateChange mostra o app e dispara a sincronização
  });
  login.addEventListener('click', async ev => {
    if (ev.target.closest('#loginCriar')) {
      if (loginOcupado) return;
      if (!sb) { aviso('Conectando à nuvem… tente de novo em instantes.'); return; }
      const c = credenciais(); if (!c) return;
      aviso('Criando conta…'); ocupar(true);
      let data, error;
      try { ({ data, error } = await sb.auth.signUp({ ...c, options: { emailRedirectTo: location.origin + location.pathname } })); }
      catch (e) { error = e; } finally { ocupar(false); }
      if (error) { aviso(msgErro(error)); return; }
      // e-mail já cadastrado e confirmado: o Supabase não dá erro, mas devolve a conta sem "identities"
      if (data.user && Array.isArray(data.user.identities) && !data.user.identities.length) {
        aviso('Já existe uma conta com esse e-mail. Use "Entrar".'); return;
      }
      aviso(data.session ? '' : 'Conta criada! Enviamos um e-mail de confirmação: abra o link e depois entre aqui.');
    }
  });
  box.addEventListener('click', async ev => {
    const t = ev.target;
    if (t.closest('#nuvemSync')) {
      await sincronizar(true);
    } else if (t.closest('#nuvemSair')) {
      if (!confirm('Sair da conta?\n\nOs treinos, medidas e fotos serão apagados DESTE APARELHO (continuam guardados na nuvem). Para ver de novo, é só entrar.')) return;
      // só sai depois que tudo estiver na nuvem, para não perder nada
      await sincronizar(false);
      if (lerNum(NUVEM_TS) > lerNum(NUVEM_SYNC) || Object.keys(filaFotos()).length) {
        alert('Ainda há alterações que não foram para a nuvem (sem internet?). Conecte-se e tente sair de novo, para não perder nada.');
        return;
      }
      await sb.auth.signOut();
      await apagarDadosLocais();
      location.reload();
    }
  });
}
