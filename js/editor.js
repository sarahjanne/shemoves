/* =========================================================
   TREINOS: EDITAR, CRIAR E REMOVER DIAS
   Menu ☰ → Configurações → aba "Treinos".
   - Lista dos dias: editar, desativar/ativar (olho), duplicar, mudar a ordem, remover e criar um dia novo
   - Editor de um dia: título, subtítulo, nome na aba, orientações, categorias
     (Mobilidade, Ativação…), exercícios, séries, tempo, descanso e vídeos do YouTube
   Tudo fica em store (treinosEditados, treinosRemovidos, ordemTreinos; ver montarTreinos
   em js/app.js): vai para a nuvem e para o backup junto com o resto.
   O original de js/treinos.js continua guardado e pode ser restaurado.
   As cargas anotadas ficam ligadas ao id do exercício, que não muda ao editar.
   ========================================================= */

const CATEGORIAS = ['Mobilidade', 'Aquecimento', 'Ativação', 'Treino principal', 'Abdome', 'Cardio', 'Alongamento'];
const clonar = o => JSON.parse(JSON.stringify(o));
const novoId = p => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
const fmtSeg = s => s < 60 ? `${s} s` : `${Math.floor(s / 60)} min${s % 60 ? ` ${s % 60} s` : ''}`;
const novoExercicio = () => ({ id: novoId('e'), nome: '', descanso: 60, series: repetir(3, '10–12 repetições'), videos: [['', '']] });

// rascunho em edição: só é gravado ao tocar em "Salvar treino"
let rasc = null, rascK = null, rascNovo = false, rascMudou = false;

const icCima = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 10l4-4 4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const icBaixo = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const icLixo = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 4.5h10M6.5 4.5V3h3v1.5M4.5 4.5l.6 8.5h5.8l.6-8.5" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const icCopiar = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="5.5" y="5.5" width="8" height="8" rx="1.5" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M10.5 3.5V3A1.5 1.5 0 0 0 9 1.5H3.5A1.5 1.5 0 0 0 2 3v5.5A1.5 1.5 0 0 0 3.5 10H4" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
const icOlho = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="8" cy="8" r="2" fill="none" stroke="currentColor" stroke-width="1.5"/></svg>';
const icOlhoFechado = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 5.5C4 7.5 6 8.5 8 8.5s4-1 5.5-3M4.5 7.6 3.3 9.4M8 8.5v2.1M11.5 7.6l1.2 1.8" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const icLapis = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10.5 2.5l3 3L6 13H3v-3z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';

// ================= aba "Treinos" (lista dos dias) =================
function abaTreinos() {
  const rem = (store.treinosRemovidos || []).filter(k => TREINOS_ORIGINAIS[k]);
  return `<p class="cfg-txt">Quando o professor atualizar o treino, faça as mudanças por aqui. Cada treino é um "Dia" na barra do topo, nesta ordem.</p>
    <ol class="dias-lista">${TODAS_CHAVES.map((k, i) => {
      const T = TREINOS[k], nEx = T.blocos.reduce((a, b) => a + b.exercicios.length, 0);
      const editado = !!(store.treinosEditados || {})[k] && !!TREINOS_ORIGINAIS[k];
      const oculto = estaOculto(k), nome = esc(T.titulo || siglaDe(k));
      const ultimoAtivo = !oculto && CHAVES.length === 1; // sempre fica pelo menos um dia ativo
      return `<li class="dia-item${oculto ? ' oculto' : ''}" data-dia="${esc(k)}">
        <span class="dia-n">${oculto ? icOlhoFechado : `<small>Dia</small>${CHAVES.indexOf(k) + 1}`}</span>
        <div class="dia-tx">
          <b>${nome}${T.subtitulo ? ` <span>${esc(T.subtitulo)}</span>` : ''}</b>
          <small>${oculto ? '<em class="dia-off">Desativado</em> · ' : ''}Aba: ${esc(siglaDe(k))} · ${T.blocos.length} ${T.blocos.length === 1 ? 'categoria' : 'categorias'} · ${nEx} ${nEx === 1 ? 'exercício' : 'exercícios'}${editado ? ' · editado no app' : ''}</small>
        </div>
        <div class="dia-acoes">
          <button type="button" class="dia-editar" data-dia-acao="editar">${icLapis} Editar</button>
          <div class="ed-mover">
            <button type="button" data-dia-acao="olho" class="dia-olho" aria-pressed="${!oculto}"
              aria-label="${oculto ? 'Ativar' : 'Desativar'} ${nome}" title="${oculto ? 'Ativar: volta para a barra do topo' : 'Desativar: some da barra do topo, sem apagar'}"${ultimoAtivo ? ' disabled' : ''}>${oculto ? icOlhoFechado : icOlho}</button>
            <button type="button" data-dia-acao="cima" aria-label="Subir ${nome}"${i === 0 ? ' disabled' : ''}>${icCima}</button>
            <button type="button" data-dia-acao="baixo" aria-label="Descer ${nome}"${i === TODAS_CHAVES.length - 1 ? ' disabled' : ''}>${icBaixo}</button>
            <button type="button" data-dia-acao="duplicar" aria-label="Duplicar ${nome}" title="Duplicar">${icCopiar}</button>
            <button type="button" data-dia-acao="remover" class="ed-apagar" aria-label="Remover ${nome}" title="Remover"${ultimoAtivo ? ' disabled' : ''}>${icLixo}</button>
          </div>
        </div>
      </li>`;
    }).join('')}</ol>
    <p class="cfg-legenda">${icOlho} ativo · ${icOlhoFechado} desativado: some da barra do topo e do relatório, mas fica guardado aqui com as cargas.</p>
    <button type="button" class="ed-add ed-add-bloco" data-dia-acao="novo">+ Novo dia de treino</button>
    ${rem.length ? `<button type="button" class="ed-restaurar" data-dia-acao="voltarRemovidos">Trazer de volta os dias removidos (${rem.map(k => esc(TREINOS_ORIGINAIS[k].sigla || k)).join(', ')})</button>` : ''}`;
}

function gravarLista() { montarTreinos(); save(); renderConfig(); }

function acaoDia(acao, k) {
  const i = TODAS_CHAVES.indexOf(k), ordem = TODAS_CHAVES.slice();
  switch (acao) {
    case 'editar': abrirEditor(k); return;
    case 'olho': {
      const oc = store.treinosOcultos ||= [];
      if (estaOculto(k)) oc.splice(oc.indexOf(k), 1);
      else { if (CHAVES.length === 1) return; oc.push(k); }
      gravarLista(); return;
    }
    case 'cima': case 'baixo': {
      const j = acao === 'cima' ? i - 1 : i + 1;
      [ordem[i], ordem[j]] = [ordem[j], ordem[i]];
      store.ordemTreinos = ordem; gravarLista(); return;
    }
    case 'duplicar': {
      const t = clonar(TREINOS[k]);
      t.titulo = (t.titulo || siglaDe(k)) + ' (cópia)'; t.sigla = '';
      abrirNovo(t); return;
    }
    case 'novo':
      abrirNovo({ titulo: '', subtitulo: '', sigla: '', eyebrow: (TREINOS[CHAVES[0]] || {}).eyebrow || '', semanas: TOTAL_SEMANAS,
        orientacoes: [], blocos: [{ nome: 'Treino principal', exercicios: [novoExercicio()] }] });
      return;
    case 'remover': {
      if (!estaOculto(k) && CHAVES.length === 1) return;
      const T = TREINOS[k];
      if (!confirm(`Remover o treino "${T.titulo || siglaDe(k)}"?\n\nSe for só uma pausa, use o olho para desativar: assim ele continua guardado.\nAo remover, as cargas já anotadas ficam guardadas, mas o treino sai desta lista.`)) return;
      if (TREINOS_ORIGINAIS[k]) (store.treinosRemovidos ||= []).push(k);
      if (store.treinosEditados) delete store.treinosEditados[k];
      if (store.treinosOcultos) store.treinosOcultos = store.treinosOcultos.filter(x => x !== k);
      store.ordemTreinos = ordem.filter(x => x !== k); gravarLista(); return;
    }
    case 'voltarRemovidos':
      store.treinosRemovidos = []; gravarLista(); return;
  }
}

// ================= editor de um dia =================
function abrirEditor(k) {
  if (!rasc || rascK !== k) { rascK = k; rasc = clonar(TREINOS[k]); rasc.sigla = siglaDe(k); rascNovo = false; rascMudou = false; }
  irParaEditor();
}
function abrirNovo(t) {
  rascK = novoId('d'); rasc = t; rascNovo = true; rascMudou = true;
  irParaEditor();
}
function irParaEditor() { store.editTreino = rascK; store.view = 'editar'; save(); render(); window.scrollTo(0, 0); }
// volta para Configurações → Treinos
function fecharEditor() { rasc = null; rascNovo = false; store.view = 'config'; store.cfgAba = 'treinos'; save(); render(); window.scrollTo(0, 0); }

const botaoMover = (acao, tot, i, nome) => `<div class="ed-mover">
  <button type="button" data-acao="${acao}Cima" aria-label="Subir ${nome}"${i === 0 ? ' disabled' : ''}>${icCima}</button>
  <button type="button" data-acao="${acao}Baixo" aria-label="Descer ${nome}"${i === tot - 1 ? ' disabled' : ''}>${icBaixo}</button>
  <button type="button" data-acao="${acao}Apagar" class="ed-apagar" aria-label="Remover ${nome}">${icLixo}</button></div>`;

function renderEditor() {
  if (!rasc || rascK !== store.editTreino) {
    // recarregou a página no meio da edição: retoma o treino salvo, ou volta para a lista se era um dia novo
    if (!TREINOS[store.editTreino]) { fecharEditor(); return; }
    rascK = store.editTreino; rasc = clonar(TREINOS[rascK]); rasc.sigla = siglaDe(rascK); rascNovo = false; rascMudou = false;
  }
  document.title = 'SHEMOVES · Editar treino';
  const editado = !rascNovo && !!(store.treinosEditados || {})[rascK] && !!TREINOS_ORIGINAIS[rascK];
  const dia = rascNovo ? 'Novo dia de treino' : estaOculto(rascK) ? 'Treino desativado' : `Dia ${CHAVES.indexOf(rascK) + 1}`;

  let h = `<button type="button" class="ed-voltar" data-acao="cancelar">${icCima.replace('M4 10l4-4 4 4', 'M10 4 6 8l4 4')} Treinos</button>
    <div class="intro"><div class="eyebrow">${dia}${editado ? ' · editado no app' : ''}</div>
      <h1>${esc(rasc.titulo || 'Treino novo')} <span>${esc(rasc.subtitulo || '')}</span></h1></div>
    <section class="block"><h2>Informações</h2><div class="ex ed">
      <div class="ed-grid">
        <label class="campo"><span>Título</span><input data-f="titulo" value="${esc(rasc.titulo || '')}" placeholder="ex.: Treino C2"></label>
        <label class="campo"><span>Nome na aba do dia</span><input data-f="sigla" value="${esc(rasc.sigla || '')}" maxlength="8" placeholder="ex.: C2"></label>
      </div>
      <label class="campo"><span>Subtítulo</span><input data-f="subtitulo" value="${esc(rasc.subtitulo || '')}" placeholder="ex.: Glúteos"></label>
      <label class="campo"><span>Linha de cima (opcional)</span><input data-f="eyebrow" value="${esc(rasc.eyebrow || '')}" placeholder="ex.: Hipertrofia · Ciclo de 6 semanas"></label>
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
    ${editado ? `<button type="button" class="ed-restaurar" data-acao="restaurar">Voltar ao treino original (desfaz todas as edições deste dia)</button>` : ''}
    <div class="ed-barra"><div class="in">
      <button type="button" class="btn-sec" data-acao="cancelar">Cancelar</button>
      <button type="button" class="btn-pri" data-acao="salvar">${rascNovo ? 'Criar dia de treino' : 'Salvar treino'}</button>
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
  const f = el.dataset.f; if (!f || f === 'nseries' || !rasc) return;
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
      lista.push(novoExercicio());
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
      if (rascMudou && !confirm(rascNovo ? 'Descartar este dia novo?' : 'Descartar as alterações deste treino?')) return;
      fecharEditor(); return;
    case 'restaurar':
      if (!confirm('Voltar este dia para o treino original? Todas as edições dele serão desfeitas (as cargas anotadas continuam).')) return;
      delete store.treinosEditados[rascK]; montarTreinos();
      fecharEditor(); return;
    case 'salvar': salvarEditor(); return;
    default: return;
  }
  rascMudou = true; redesenharEditor(focar);
}

function salvarEditor() {
  const t = clonar(rasc), origEx = {};
  (TREINOS[rascK] || { blocos: [] }).blocos.forEach(b => b.exercicios.forEach(e => { origEx[e.id] = e; }));
  const erro = (msg, sel) => { alert(msg); redesenharEditor(sel); };

  t.titulo = (t.titulo || '').trim();
  t.sigla = (t.sigla || '').trim();
  t.subtitulo = (t.subtitulo || '').trim();
  t.eyebrow = (t.eyebrow || '').trim();
  if (!t.titulo) return erro('Dê um título ao treino (ex.: Treino C2).', '[data-f="titulo"]');
  if (!t.sigla) return erro('Preencha o nome que aparece na aba do dia (ex.: C2).', '[data-f="sigla"]');

  t.blocos = t.blocos.filter(b => b.exercicios.length);
  if (!t.blocos.length) return erro('O treino precisa ter pelo menos um exercício.');
  for (const b of t.blocos) {
    b.nome = (b.nome || '').trim() || 'Treino';
    if (!(b.sub || '').trim()) delete b.sub; else b.sub = b.sub.trim();
    const bOrig = rasc.blocos.findIndex(x => x.exercicios.some(y => b.exercicios[0] && y.id === b.exercicios[0].id));
    for (const [ei, e] of b.exercicios.entries()) {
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
  if (rascNovo) store.ordemTreinos = [...TODAS_CHAVES, rascK];
  montarTreinos();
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
}
