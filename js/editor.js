/* =========================================================
   EDITOR DE TREINO (botão "Editar treino" na tela do treino)
   Muda o treino do dia direto no app, sem mexer no código:
   categorias (Mobilidade, Ativação…), exercícios, séries, tempo,
   descanso, observações e vídeos do YouTube.
   O treino editado fica em store.treinosEditados[chave]: vai para a
   nuvem e para o backup junto com o resto. O original de js/treinos.js
   continua guardado e pode ser restaurado a qualquer momento.
   As cargas anotadas ficam ligadas ao id do exercício, que não muda ao editar.
   ========================================================= */

const CATEGORIAS = ['Mobilidade', 'Aquecimento', 'Ativação', 'Treino principal', 'Abdome', 'Cardio', 'Alongamento'];
const clonar = o => JSON.parse(JSON.stringify(o));
const novoId = () => 'e' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const fmtSeg = s => s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`;

let rasc = null, rascK = null, rascMudou = false; // rascunho em edição (só é gravado ao salvar)

const icCima = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 10l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const icBaixo = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const icLixo = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';

function abrirEditor(k) {
  if (!rasc || rascK !== k) { rascK = k; rasc = clonar(TREINOS[k]); rascMudou = false; }
  store.editTreino = k; store.view = 'editar'; save(); render(); window.scrollTo(0, 0);
}

const botaoMover = (acao, tot, i, nome) => `<div class="ed-mover">
  <button type="button" data-acao="${acao}Cima" aria-label="Subir ${nome}"${i === 0 ? ' disabled' : ''}>${icCima}</button>
  <button type="button" data-acao="${acao}Baixo" aria-label="Descer ${nome}"${i === tot - 1 ? ' disabled' : ''}>${icBaixo}</button>
  <button type="button" data-acao="${acao}Apagar" class="ed-apagar" aria-label="Remover ${nome}">${icLixo}</button></div>`;

function renderEditor() {
  if (!TREINOS[store.editTreino]) store.editTreino = store.treino;
  if (!rasc || rascK !== store.editTreino) { rascK = store.editTreino; rasc = clonar(TREINOS[rascK]); rascMudou = false; }
  document.title = 'SHEMOVES · Editar ' + rasc.titulo;
  const editado = !!(store.treinosEditados || {})[rascK];

  let h = `<div class="intro"><div class="eyebrow">Editando o treino ${esc(rascK)}${editado ? ' · já editado' : ''}</div>
      <h1>${esc(rasc.titulo)} <span>${esc(rasc.subtitulo || '')}</span></h1></div>
    <section class="block"><h2>Informações</h2><div class="ex ed">
      <label class="campo"><span>Nome do treino</span><input data-f="subtitulo" value="${esc(rasc.subtitulo || '')}" placeholder="ex.: Glúteos e Posterior"></label>
      <label class="campo"><span>Linha de cima</span><input data-f="eyebrow" value="${esc(rasc.eyebrow || '')}" placeholder="ex.: Hipertrofia · Ciclo de 6 semanas"></label>
      <label class="campo"><span>Orientações gerais (uma por linha)</span><textarea data-f="orientacoes" rows="4">${esc((rasc.orientacoes || []).join('\n'))}</textarea></label>
    </div></section>`;

  rasc.blocos.forEach((b, bi) => {
    h += `<section class="block ed-bloco" data-b="${bi}">
      <div class="ed-bloco-top">
        <label class="campo"><span>Categoria</span><input list="edCategorias" data-f="nome" value="${esc(b.nome || '')}" placeholder="ex.: Mobilidade"></label>
        <label class="campo"><span>Detalhe (opcional)</span><input data-f="sub" value="${esc(b.sub || '')}" placeholder="ex.: pré-treino"></label>
        ${botaoMover('bloco', rasc.blocos.length, bi, 'categoria ' + esc(b.nome || ''))}
      </div>
      ${b.exercicios.map((e, ei) => cartaoEx(e, ei, b.exercicios.length)).join('')}
      <button type="button" class="ed-add" data-acao="addEx">+ Adicionar exercício${b.nome ? ` em ${esc(b.nome)}` : ''}</button>
    </section>`;
  });

  h += `<button type="button" class="ed-add ed-add-bloco" data-acao="addBloco">+ Adicionar categoria</button>
    <datalist id="edCategorias">${CATEGORIAS.map(c => `<option value="${c}">`).join('')}</datalist>
    ${editado ? `<button type="button" class="ed-restaurar" data-acao="restaurar">Voltar ao treino original (desfaz todas as edições deste treino)</button>` : ''}
    <div class="ed-barra"><div class="in">
      <button type="button" class="btn-sec" data-acao="cancelar">Cancelar</button>
      <button type="button" class="btn-pri" data-acao="salvar">Salvar treino</button>
    </div></div>`;
  $('editor').innerHTML = h;
}

function cartaoEx(e, ei, tot) {
  const vids = e.videos || [];
  return `<article class="ex ed ed-ex" data-e="${ei}">
    <div class="ed-ex-top">
      <span class="ed-num">${ei + 1}</span>
      <input class="ed-nome" data-f="nome" value="${esc(e.nome || '')}" placeholder="Nome do exercício" aria-label="Nome do exercício">
      ${botaoMover('ex', tot, ei, esc(e.nome || 'exercício'))}
    </div>
    <div class="ed-grid">
      <label class="campo"><span>Séries</span><input type="number" inputmode="numeric" min="1" max="20" data-f="nseries" value="${e.series.length}"></label>
      <label class="campo"><span>Descanso (seg.)</span><input type="number" inputmode="numeric" min="0" step="5" data-f="descanso" value="${e.descanso || 0}"></label>
      <label class="campo"><span>Tempo</span><input data-f="tempo" value="${esc(e.tempo || '')}" placeholder="ex.: 5 a 8 min"></label>
      <label class="campo"><span>Cadência</span><input data-f="cadencia" value="${esc(e.cadencia || '')}" placeholder="ex.: descer em 3 s"></label>
    </div>
    <div class="ed-sub">
      <span class="ed-lbl">Repetições de cada série</span>
      ${e.series.map((s, si) => `<div class="ed-serie" data-s="${si}"><span class="ed-sn">${si + 1}</span>
        <input data-f="t" value="${esc(s.t || '')}" placeholder="ex.: 10–12 repetições" aria-label="Repetições da série ${si + 1}">
        <input data-f="s" value="${esc(s.s || '')}" placeholder="observação (opcional)" aria-label="Observação da série ${si + 1}"></div>`).join('')}
    </div>
    <label class="campo"><span>Observações</span><textarea data-f="obs" rows="2" placeholder="Dicas de execução">${esc(e.obs || '')}</textarea></label>
    <div class="ed-sub">
      <span class="ed-lbl">Vídeos do YouTube</span>
      ${vids.map(([l, u], vi) => `<div class="ed-video${u && !ytId(u) ? ' erro' : ''}" data-v="${vi}">
        <input data-f="rotulo" value="${esc(l || '')}" placeholder="Nome do botão" aria-label="Nome do vídeo">
        <input data-f="link" type="url" inputmode="url" value="${esc(u || '')}" placeholder="Cole o link do YouTube" aria-label="Link do YouTube">
        <button type="button" data-acao="delVideo" class="ed-x" aria-label="Remover vídeo">${icLixo}</button>
        <small>Link inválido: use um link do YouTube (youtu.be/…, youtube.com/watch?v=… ou /shorts/…).</small></div>`).join('')}
      <button type="button" class="ed-add mini" data-acao="addVideo">+ Adicionar vídeo</button>
    </div>
    <div class="ed-checks">
      <label><input type="checkbox" data-f="semCarga"${e.semCarga ? ' checked' : ''}> Sem carga <small>(não mostra o campo de kg)</small></label>
      <label><input type="checkbox" data-f="conjugado"${e.conjugado ? ' checked' : ''}> Conjugado <small>(uma carga por vídeo/exercício)</small></label>
    </div>
  </article>`;
}

// onde está o campo: categoria, exercício, série, vídeo
function alvoEditor(el) {
  const fb = el.closest('[data-b]'), fe = el.closest('[data-e]'), fs = el.closest('[data-s]'), fv = el.closest('[data-v]');
  const b = fb ? rasc.blocos[+fb.dataset.b] : null, e = b && fe ? b.exercicios[+fe.dataset.e] : null;
  return { b, e, s: e && fs ? e.series[+fs.dataset.s] : null, vi: e && fv ? +fv.dataset.v : null };
}

function editarCampo(el) {
  const f = el.dataset.f; if (!f || f === 'nseries') return;
  const a = alvoEditor(el), v = el.type === 'checkbox' ? el.checked : el.value;
  if (a.s) a.s[f] = v;
  else if (a.vi !== null) {
    a.e.videos[a.vi][f === 'rotulo' ? 0 : 1] = v.trim();
    if (f === 'link') el.closest('.ed-video').classList.toggle('erro', !!v.trim() && !ytId(v));
  }
  else if (a.e) a.e[f] = f === 'descanso' ? Math.max(0, parseInt(v, 10) || 0) : v;
  else if (a.b) a.b[f] = v;
  else if (f === 'orientacoes') rasc.orientacoes = v.split('\n').map(x => x.trim()).filter(Boolean);
  else rasc[f] = v;
  rascMudou = true;
}

function redesenharEditor(focar) {
  const y = window.scrollY; renderEditor(); window.scrollTo(0, y);
  if (focar) { const el = $('editor').querySelector(focar); if (el) { el.focus({ preventScroll: true }); el.scrollIntoView({ block: 'center', behavior: 'smooth' }); } }
}

function acaoEditor(acao, el) {
  const a = alvoEditor(el), bi = a.b ? rasc.blocos.indexOf(a.b) : -1, lista = a.b && a.b.exercicios, ei = a.e ? lista.indexOf(a.e) : -1;
  const trocar = (arr, i, j) => { [arr[i], arr[j]] = [arr[j], arr[i]]; };
  let focar = null;
  switch (acao) {
    case 'addEx':
      lista.push({ id: novoId(), nome: '', descanso: 60, series: repetir(3, '10–12 repetições'), videos: [['', '']] });
      focar = `[data-b="${bi}"] [data-e="${lista.length - 1}"] .ed-nome`; break;
    case 'exCima': trocar(lista, ei, ei - 1); break;
    case 'exBaixo': trocar(lista, ei, ei + 1); break;
    case 'exApagar':
      if (!confirm(`Remover o exercício "${a.e.nome || 'sem nome'}"?`)) return;
      lista.splice(ei, 1); break;
    case 'addBloco':
      rasc.blocos.push({ nome: '', exercicios: [] });
      focar = `[data-b="${rasc.blocos.length - 1}"] [data-f="nome"]`; break;
    case 'blocoCima': trocar(rasc.blocos, bi, bi - 1); break;
    case 'blocoBaixo': trocar(rasc.blocos, bi, bi + 1); break;
    case 'blocoApagar':
      if (a.b.exercicios.length && !confirm(`Remover a categoria "${a.b.nome || 'sem nome'}" e os ${a.b.exercicios.length} exercício(s) dela?`)) return;
      rasc.blocos.splice(bi, 1); break;
    case 'addVideo':
      (a.e.videos ||= []).push(['', '']);
      focar = `[data-b="${bi}"] [data-e="${ei}"] [data-v="${a.e.videos.length - 1}"] [data-f="link"]`; break;
    case 'delVideo': a.e.videos.splice(a.vi, 1); break;
    case 'cancelar':
      if (rascMudou && !confirm('Descartar as alterações deste treino?')) return;
      fecharEditor(); return;
    case 'restaurar':
      if (!confirm(`Voltar o ${rascK} para o treino original? Todas as edições dele serão desfeitas (as cargas anotadas continuam).`)) return;
      delete store.treinosEditados[rascK]; TREINOS[rascK] = clonar(TREINOS_ORIGINAIS[rascK]);
      fecharEditor(); return;
    case 'salvar': salvarEditor(); return;
    default: return;
  }
  rascMudou = true; redesenharEditor(focar);
}

function fecharEditor() {
  rasc = null; store.view = 'treino'; store.treino = rascK; save(); render(); window.scrollTo(0, 0);
}

function salvarEditor() {
  const t = clonar(rasc), origEx = {};
  TREINOS[rascK].blocos.forEach(b => b.exercicios.forEach(e => { origEx[e.id] = e; }));
  const erro = (msg, sel) => { alert(msg); redesenharEditor(sel); };

  t.blocos = t.blocos.filter(b => b.exercicios.length);
  if (!t.blocos.length) return erro('O treino precisa ter pelo menos um exercício.');
  for (const [bi, b] of t.blocos.entries()) {
    b.nome = (b.nome || '').trim() || 'Treino';
    if (!(b.sub || '').trim()) delete b.sub; else b.sub = b.sub.trim();
    for (const [ei, e] of b.exercicios.entries()) {
      const bOrig = rasc.blocos.indexOf(rasc.blocos.find(x => x.exercicios.some(y => y.id === e.id)));
      const sel = `[data-b="${bOrig}"] [data-e="${ei}"]`;
      e.nome = (e.nome || '').trim();
      if (!e.nome) return erro(`Falta o nome de um exercício em "${b.nome}".`, sel + ' .ed-nome');
      e.videos = (e.videos || []).filter(([, u]) => u);
      const ruim = e.videos.findIndex(([, u]) => !ytId(u));
      if (ruim >= 0) return erro(`O link do vídeo de "${e.nome}" não é um link do YouTube válido.`, sel + ` [data-v="${ruim}"] [data-f="link"]`);
      e.videos = e.videos.map(([l, u]) => [l || e.nome, u]);
      e.series = e.series.map(s => ({ t: (s.t || '').trim() || '–', s: (s.s || '').trim() }));
      ['tempo', 'cadencia', 'obs'].forEach(c => { e[c] = (e[c] || '').trim(); if (!e[c]) delete e[c]; });
      // textos automáticos: só refaz quando o número mudou (preserva textos como "1 a 2 voltas")
      const o = origEx[e.id], n = e.series.length;
      if (!o || o.series.length !== n || !e.volume) e.volume = n + (n === 1 ? ' série' : ' séries');
      if (!o || o.descanso !== e.descanso || !e.descansoTxt) e.descansoTxt = e.descanso ? fmtSeg(e.descanso) : '';
      if (!e.descansoTxt) delete e.descansoTxt;
      if (!e.semCarga) delete e.semCarga;
      if (!e.conjugado) delete e.conjugado;
    }
  }
  (store.treinosEditados ||= {})[rascK] = t;
  TREINOS[rascK] = clonar(t);
  fecharEditor();
}

function iniciarEditor() {
  const ed = $('editor');
  ed.addEventListener('input', ev => editarCampo(ev.target));
  ed.addEventListener('change', ev => {
    const el = ev.target;
    if (el.dataset.f === 'nseries') {
      const { e } = alvoEditor(el), n = Math.min(20, Math.max(1, parseInt(el.value, 10) || 1));
      while (e.series.length < n) e.series.push({ ...(e.series[e.series.length - 1] || { t: '', s: '' }) });
      e.series.length = n; rascMudou = true; redesenharEditor();
    } else if (el.type === 'checkbox') editarCampo(el);
  });
  ed.addEventListener('click', ev => {
    const b = ev.target.closest('[data-acao]');
    if (b && !b.disabled) acaoEditor(b.dataset.acao, b);
  });
  $('editarBtn').addEventListener('click', () => abrirEditor(store.treino));
}
