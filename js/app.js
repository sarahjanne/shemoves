/* =========================================================
   LÓGICA DO APP (normalmente não precisa mexer aqui)
   Os dados vêm de TREINOS, definido em js/treinos.js
   ========================================================= */

const KEY = 'meusTreinos.v1';

// ---------- armazenamento no navegador ----------
let store = { porTreino: {} };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.porTreino) store = s; } catch (e) {}

// ---------- lista de treinos (os "Dias") ----------
// Base: js/treinos.js. Por cima, o que foi feito em Configurações → Treinos (js/editor.js):
//   store.treinosEditados  { chave: treino }  treinos editados e dias novos criados no app
//   store.treinosRemovidos [chaves]           dias de js/treinos.js que foram removidos
//   store.ordemTreinos     [chaves]           ordem dos dias
//   store.treinosOcultos   [chaves]           dias desativados (👁): saem da barra e do relatório, mas continuam guardados
// O original de js/treinos.js fica guardado em TREINOS_ORIGINAIS para "Voltar ao treino original".
const TREINOS_ORIGINAIS = JSON.parse(JSON.stringify(TREINOS));
const CHAVES = [];       // dias ativos, na ordem (Dia 1, Dia 2…): barra do topo e relatório
const TODAS_CHAVES = []; // ativos + desativados (lista de Configurações → Treinos)
const estaOculto = k => (store.treinosOcultos || []).includes(k);
function montarTreinos() {
  const ed = store.treinosEditados || {}, rem = store.treinosRemovidos || [];
  Object.keys(TREINOS).forEach(k => { delete TREINOS[k]; });
  CHAVES.length = 0; TODAS_CHAVES.length = 0;
  [...new Set([...(store.ordemTreinos || []), ...Object.keys(TREINOS_ORIGINAIS), ...Object.keys(ed)])].forEach(k => {
    const t = ed[k] && ed[k].blocos ? ed[k] : TREINOS_ORIGINAIS[k];
    if (!t || rem.includes(k)) return;
    TREINOS[k] = JSON.parse(JSON.stringify(t)); TODAS_CHAVES.push(k);
    if (!estaOculto(k)) CHAVES.push(k);
  });
  if (!CHAVES.length && TODAS_CHAVES.length) { store.treinosOcultos = []; CHAVES.push(...TODAS_CHAVES); } // nunca fica sem nenhum dia
  if (!CHAVES.includes(store.treino)) store.treino = CHAVES[0];
  if (!CHAVES.includes(store.relTreino)) store.relTreino = store.treino;
}
montarTreinos();
// nome curto do dia (aba do topo, relatório): o "Nome na aba" do editor, ou a chave
const siglaDe = k => (TREINOS[k] && TREINOS[k].sigla) || k;
// toda alteração salva no celular também vai para a nuvem, se a conta estiver conectada (js/nuvem.js)
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} nuvemAlterado(); };

// A semana é uma só para o app inteiro: os 4 treinos da semana ficam juntos.
const TOTAL_SEMANAS = Math.max(6, ...TODAS_CHAVES.map(k => TREINOS[k].semanas || 6));
if (!store.semana) store.semana = (store.porTreino[store.treino] || {}).semana || 1; // vem da versão antiga
store.semana = Math.min(Math.max(1, store.semana), TOTAL_SEMANAS);

const estadoDe = k => (store.porTreino[k] ||= { semanas: {} });
const estadoTreino = () => estadoDe(store.treino);
const semanaDados = n => (estadoTreino().semanas[n] ||= { feito: {}, kg: {} });

// séries feitas / total de um treino numa semana (para as abas dos dias)
function contagem(k, sem) {
  const feito = ((estadoDe(k).semanas[sem] || {}).feito) || {}; let tot = 0, ok = 0;
  TREINOS[k].blocos.forEach(b => b.exercicios.forEach(e => e.series.forEach((_, i) => { tot++; if (feito[e.id + '_' + i]) ok++; })));
  return { ok, tot };
}

// Dia treinado = o dia em que TODAS as séries do treino foram marcadas.
// Fica em semanas[n].concluido, ex.: '2026-12-02'. Desmarcar uma série tira a data;
// completar de novo grava a data desse novo dia.
// (semanas[n].datas é da versão antiga, quando qualquer série marcada contava: só serve
//  para dar uma data aos treinos que já estavam completos antes desta mudança.)
const hoje = () => { const t = new Date(); return t.getFullYear() + '-' + String(t.getMonth() + 1).padStart(2, '0') + '-' + String(t.getDate()).padStart(2, '0'); };
const completo = (k, n) => { const c = contagem(k, n); return !!c.tot && c.ok === c.tot; };
function atualizarConclusao(k, n) {
  const d = (estadoDe(k).semanas[n] ||= { feito: {}, kg: {} });
  if (completo(k, n)) d.concluido ||= hoje(); else delete d.concluido;
}
// data em que o treino da semana foi completado (ou a última data antiga, para dados de antes desta mudança)
const dataConclusao = d => d.concluido || (d.datas && d.datas.length ? d.datas.slice().sort().pop() : null);

// Tela aberta: 'treino' (padrão), 'relatorio', 'medidas' (js/medidas.js), 'nuvem' (js/nuvem.js), 'config' (js/configuracoes.js) ou 'editar' (js/editor.js)
if (!['relatorio', 'medidas', 'nuvem', 'config', 'editar'].includes(store.view)) store.view = 'treino';

// ---------- helpers ----------
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ytIcon = '<svg width="22" height="16" viewBox="0 0 22 16" aria-hidden="true"><rect width="22" height="16" rx="4" fill="var(--accent)"/><path d="M9 4.5v7l6-3.5z" fill="#fff"/></svg>';
// ID do vídeo a partir do link (youtu.be/ID, youtube.com/shorts/ID ou watch?v=ID)
const ytId = u => { const m = String(u).match(/(?:youtu\.be\/|\/shorts\/|\/embed\/|[?&]v=)([\w-]{11})/); return m ? m[1] : null; };
const treinoAtual = () => TREINOS[store.treino];
const acharExercicio = id => { for (const b of treinoAtual().blocos) for (const e of b.exercicios) if (e.id === id) return e; };
// Exercícios conjugados têm uma carga para cada exercício do combo.
// Nomes curtos: e.partes, ou os rótulos dos vídeos, ou o nome dividido no "+".
// Chaves da carga: o 1º exercício usa "id_série" (a mesma de antes, para não perder o que já foi anotado),
// os seguintes usam "id_série_2", "id_série_3"…
const partesConj = e => e.partes || ((e.videos || []).length > 1 ? e.videos.map(v => v[0]) : e.nome.split(' + '));
const chaveKg = (k, j) => j ? k + '_' + (j + 1) : k;

// ---------- render ----------
function render() {
  document.body.dataset.tela = store.view;
  if (store.view === 'relatorio') { renderRelatorio(); return; }
  if (store.view === 'medidas') { renderMedidas(); return; }
  if (store.view === 'nuvem') { renderNuvem(); return; }
  if (store.view === 'config') { renderConfig(); return; }
  if (store.view === 'editar') { renderEditor(); return; }
  const T = treinoAtual(), est = estadoTreino(), sem = store.semana;
  const d = semanaDados(sem), anterior = est.semanas[sem - 1];

  document.title = 'SHEMOVES · ' + T.titulo;
  $('eyebrow').textContent = T.eyebrow || '';
  $('titulo').innerHTML = `${esc(T.titulo)} <span>${esc(T.subtitulo || '')}</span>`;
  $('orientacoes').innerHTML = (T.orientacoes || []).map(o => `<li>${esc(o)}</li>`).join('');

  $('weeks').innerHTML = '<span class="lbl">Semana</span>' + Array.from({ length: TOTAL_SEMANAS }, (_, i) => i + 1).map(n => {
    const cheia = CHAVES.every(k => { const c = contagem(k, n); return c.tot && c.ok === c.tot; });
    return `<button type="button" data-w="${n}" aria-pressed="${n === sem}" aria-label="Semana ${n}${cheia ? ', completa' : ''}"${cheia ? ' class="full"' : ''}>${n}</button>`;
  }).join('');

  desenharDias();

  let html = '';
  for (const b of T.blocos) {
    html += `<section class="block"><h2>${esc(b.nome)}${b.sub ? ` <small>${esc(b.sub)}</small>` : ''}</h2>`;
    for (const e of b.exercicios) {
      const completo = e.series.every((_, i) => d.feito[e.id + '_' + i]);
      html += `<article class="ex${completo ? ' complete' : ''}">
        <div class="row">${e.conjugado ? '<span class="tag">Conjugado</span>' : ''}<span class="eyebrow">${esc(e.volume || '')}</span></div>
        <h3>${esc(e.nome)}</h3>
        <div class="meta">
          ${e.tempo ? `<div><b>Tempo</b>${esc(e.tempo)}</div>` : ''}
          ${e.cadencia ? `<div><b>Cadência</b>${esc(e.cadencia)}</div>` : ''}
          ${e.descansoTxt ? `<div><b>Descanso</b>${esc(e.descansoTxt)}</div>` : ''}
        </div>
        ${e.obs ? `<div class="note">${esc(e.obs)}</div>` : ''}
        <div class="vids">${(e.videos || []).map(([l, u]) => { const id = ytId(u);
          return `<a class="vid" href="${u}" target="_blank" rel="noopener"${id ? ` data-yt="${id}" data-nome="${esc(e.nome + ' · ' + l)}"${/\/shorts\//.test(u) ? ' data-short' : ''}` : ''}>${ytIcon}${esc(l)}</a>`; }).join('')}</div>
        <div class="sets">${e.series.map((s, i) => {
          const k = e.id + '_' + i, on = !!d.feito[k];
          const campoKg = (kk, rotulo, nome) => {
            const ph = anterior && anterior.kg && anterior.kg[kk] ? anterior.kg[kk] : '';
            return `<label class="kg">${nome ? `<span class="kg-nome">${esc(nome)}</span>` : ''}<span class="kg-inp"><input id="kg-${kk}" inputmode="decimal" data-kg="${kk}" value="${esc(d.kg[kk] || '')}" placeholder="${esc(ph)}" aria-label="${esc(rotulo)}">kg</span></label>`;
          };
          const conj = e.conjugado && !e.semCarga;
          const carga = e.semCarga ? '<span></span>'
            : conj ? `<div class="kgs">${partesConj(e).map((p, j) => campoKg(chaveKg(k, j), `Carga ${p} série ${i + 1} em kg`, p)).join('')}</div>`
            : campoKg(k, `Carga série ${i + 1} em kg`);
          return `<div class="set${on ? ' on' : ''}${conj ? ' conj' : ''}">
            <button type="button" class="chk" data-k="${k}" data-ex="${e.id}" aria-pressed="${on}" aria-label="Série ${i + 1} feita">${on ? '✓' : i + 1}</button>
            <div class="target">${esc(s.t)}${s.s ? `<small>${esc(s.s)}</small>` : ''}</div>
            ${carga}
          </div>`;
        }).join('')}</div>
      </article>`;
    }
    html += '</section>';
  }
  $('app').innerHTML = html;
  atualizarProgresso();
}

// abas "Dia 1…4": um treino por dia, na ordem de js/treinos.js
function desenharDias() {
  $('days').innerHTML = CHAVES.map((k, i) => {
    const c = contagem(k, store.semana), on = k === store.treino, feito = c.tot && c.ok === c.tot;
    const status = feito ? '✓ feito' : c.ok ? `${c.ok}/${c.tot}` : (TREINOS[k].subtitulo || '');
    return `<button type="button" data-t="${k}" aria-pressed="${on}" class="${feito ? 'full' : c.ok ? 'part' : ''}">
      <small>Dia ${i + 1}</small><b>${esc(siglaDe(k))}</b><span>${esc(status)}</span></button>`;
  }).join('');
}

function atualizarProgresso() {
  const { ok, tot } = contagem(store.treino, store.semana);
  const dias = CHAVES.filter(k => { const c = contagem(k, store.semana); return c.tot && c.ok === c.tot; }).length;
  $('barFill').style.width = (tot ? ok / tot * 100 : 0) + '%';
  $('progTxt').textContent = `Sem ${store.semana} · ${ok}/${tot} séries · ${dias}/${CHAVES.length} treinos`;
}

// ---------- relatório de cargas ----------
// Segue o modelo do PDF: Exercício | Séries/Repetições | "Série 1 - Carga: [__] kg"…,
// com uma coluna por semana para ver a progressão.
const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? null : n; };
const fmtKg = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const fmtDelta = n => (n > 0 ? '+' : n < 0 ? '−' : '') + fmtKg(Math.abs(n)) + ' kg';
const DIAS_SEM = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
function fmtData(iso) { const [a, m, d] = iso.split('-').map(Number); return `${DIAS_SEM[new Date(a, m - 1, d).getDay()]} ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`; }

// paraPdf = true: versão para exportar (todos os treinos, sem botões)
function renderRelatorio(paraPdf) {
  document.title = paraPdf ? 'SHEMOVES - Relatorio de cargas - ' + hoje() : 'SHEMOVES · Relatório'; // no PDF, vira o nome do arquivo
  if (!CHAVES.includes(store.relTreino)) store.relTreino = store.treino;
  const k = store.relTreino, T = TREINOS[k], semanas = Array.from({ length: TOTAL_SEMANAS }, (_, i) => i + 1);
  const dadosSem = (kk, n) => estadoDe(kk).semanas[n] || {};

  // 1) Dias treinados: só conta o treino com TODAS as séries marcadas, no dia em que foi completado
  const dias = {}; let semData = [], completos = 0;
  CHAVES.forEach(kk => semanas.forEach(n => {
    if (!completo(kk, n)) return;
    completos++;
    const reg = { k: kk, n }, dt = dataConclusao(dadosSem(kk, n));
    if (dt) (dias[dt] ||= []).push(reg); else semData.push(reg);
  }));
  const datas = Object.keys(dias).sort().reverse();
  const linhaDia = r => `<span class="pill full"><b>${esc(siglaDe(r.k))}</b> Sem ${r.n} · ✓</span>`;

  let html = paraPdf
    ? `<div class="print-head"><div class="brand">SHE<b>MOVES</b></div><h1>Relatório de cargas</h1>
        <p>Gerado em ${fmtData(hoje())}/${hoje().slice(0, 4)} · Ciclo de ${TOTAL_SEMANAS} semanas · Treinos ${CHAVES.map(siglaDe).join(', ')}</p></div>`
    : '';
  html += `<section class="block"><h2>Dias treinados</h2>
    <div class="stats">
      <div><b>${datas.length}</b><span>${datas.length === 1 ? 'dia treinado' : 'dias treinados'}</span></div>
      <div><b>${completos}<small>/${CHAVES.length * TOTAL_SEMANAS}</small></b><span>treinos completos no ciclo</span></div>
    </div>`;
  if (!datas.length && !semData.length) html += '<p class="empty">Nenhum treino completo ainda. O dia aparece aqui quando você marca todas as séries de um treino.</p>';
  else html += `<ul class="daylist">${datas.map(dt => `<li><span class="dt">${fmtData(dt)}</span><span>${dias[dt].map(linhaDia).join('')}</span></li>`).join('')}
      ${semData.length ? `<li><span class="dt">sem data</span><span>${semData.map(linhaDia).join('')}</span></li>` : ''}</ul>`;
  html += '</section>';

  // 2) Progressão de carga: o treino escolhido na tela, ou todos no PDF
  if (paraPdf) CHAVES.forEach(kk => { html += `<section class="block treino-pdf"><h2>Progressão de carga · ${esc(TREINOS[kk].titulo)} <small>${esc(TREINOS[kk].subtitulo || '')}</small></h2>${tabelasCarga(kk, semanas, dadosSem)}</section>`; });
  else html += `<div class="rel-actions"><button type="button" id="pdfBtn">Exportar relatório em PDF</button></div>
    <section class="block"><h2>Progressão de carga</h2>
    <nav class="seg" aria-label="Treino do relatório">${CHAVES.map(kk =>
      `<button type="button" data-rel="${kk}" aria-pressed="${kk === k}"><b>${esc(siglaDe(kk))}</b><small>${esc(TREINOS[kk].subtitulo || '')}</small></button>`).join('')}</nav>
    ${tabelasCarga(k, semanas, dadosSem)}</section>`;
  html += `<p class="legend"><span class="up">verde</span>: subiu em relação à semana anterior · <span class="down">rosa</span>: desceu · Variação = última carga anotada − primeira.</p>`;
  $(paraPdf ? 'pdf' : 'relatorio').innerHTML = html;
}

// Um quadro por exercício, no modelo do PDF: Série 1 - Carga: [__] kg, com uma coluna por semana
function tabelasCarga(k, semanas, dadosSem) {
  let html = '';
  for (const b of TREINOS[k].blocos) for (const e of b.exercicios) {
    if (e.semCarga) continue;
    const partes = e.conjugado ? partesConj(e) : [null];
    const linhas = e.series.flatMap((s, i) => partes.map((p, j) => {
      const chave = chaveKg(e.id + '_' + i, j);
      const vals = semanas.map(n => num((dadosSem(k, n).kg || {})[chave]));
      const cheios = vals.filter(v => v !== null);
      let ant = null;
      const cells = vals.map(v => {
        if (v === null) return '<td class="vazio">–</td>';
        const cls = ant === null ? '' : v > ant ? ' up' : v < ant ? ' down' : '';
        ant = v; return `<td class="${cls.trim()}">${fmtKg(v)}</td>`;
      }).join('');
      const delta = cheios.length > 1 ? cheios[cheios.length - 1] - cheios[0] : null;
      return `<tr><th scope="row">Série ${i + 1}${p ? ` · ${esc(p)}` : ''}<small>${esc(s.t)}</small></th>${cells}
        <td class="delta${delta > 0 ? ' up' : delta < 0 ? ' down' : ''}">${delta === null ? '–' : fmtDelta(delta)}</td></tr>`;
    })).join('');
    html += `<article class="ex rel">
      <div class="row">${e.conjugado ? '<span class="tag">Conjugado</span>' : ''}<span class="eyebrow">${esc(b.nome)} · ${esc(e.volume || '')}</span></div>
      <h3>${esc(e.nome)}</h3>
      <div class="tbl"><table>
        <thead><tr><th scope="col">Carga (kg)</th>${semanas.map(n => `<th scope="col">S${n}</th>`).join('')}<th scope="col">Variação</th></tr></thead>
        <tbody>${linhas}</tbody>
      </table></div>
    </article>`;
  }
  return html;
}

// ---------- exportar PDF ----------
// Monta o relatório com os 4 treinos num bloco à parte (#pdf), que só aparece na
// impressão, e abre a janela de impressão do navegador (lá é só escolher "Salvar como PDF").
// A tela normal não é trocada: no celular a impressão é assíncrona e o evento
// 'afterprint' chega antes de a página ser capturada, então trocar e destrocar o
// conteúdo gerava um PDF errado ou em branco. window.print() é chamado direto no
// toque (sem setTimeout), porque o Safari do iPhone bloqueia a impressão fora do toque.
function exportarPdf() {
  if (typeof window.print !== 'function') {
    alert('Este navegador não permite salvar em PDF. Abra o app no Chrome ou no Safari e tente de novo.');
    return;
  }
  montarPdf();
  window.print();
}
// Na tela de medidas o PDF é o das medidas; nas outras, o relatório de cargas
const montarPdf = () => (store.view === 'medidas' ? renderMedidas(true) : renderRelatorio(true));
// Imprimir pelo menu do próprio navegador também gera o relatório completo
window.addEventListener('beforeprint', montarPdf);

// ---------- menu ----------
// Gaveta lateral: abre pelo ☰ e fecha pelo ✕, tocando no fundo escuro, com Esc
// ou ao escolher uma tela. Com ela aberta a página de trás não rola.
const menu = $('menu'), menuBtn = $('menuBtn'), menuFundo = $('menuFundo');
const menuAberto = () => menu.classList.contains('open');
function abrirMenu(abrir) {
  menu.classList.toggle('open', abrir); menuFundo.classList.toggle('open', abrir);
  document.documentElement.classList.toggle('menu-aberto', abrir);
  menuBtn.setAttribute('aria-expanded', abrir);
  menu.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-current', b.dataset.view === store.view ? 'page' : 'false'));
  if (abrir) (menu.querySelector('[aria-current="page"]') || menu.querySelector('[data-view]')).focus({ preventScroll: true });
}
menuBtn.addEventListener('click', () => abrirMenu(!menuAberto()));
$('menuClose').addEventListener('click', () => { abrirMenu(false); menuBtn.focus(); });
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && menuAberto()) { abrirMenu(false); menuBtn.focus(); } });
document.addEventListener('click', ev => { if (menuAberto() && !ev.target.closest('#menu,#menuBtn')) abrirMenu(false); });

// ---------- eventos ----------
document.addEventListener('click', ev => {
  const vl = ev.target.closest('.vid[data-yt]');
  if (vl) { ev.preventDefault(); abrirVideo(vl); return; }
  const vb = ev.target.closest('[data-view]');
  if (vb) { store.view = vb.dataset.view; if (store.view === 'relatorio') store.relTreino = store.treino; save(); abrirMenu(false); render(); window.scrollTo(0, 0); return; }
  if (ev.target.closest('#pdfBtn')) { exportarPdf(); return; }
  const rb = ev.target.closest('[data-rel]');
  if (rb) { store.relTreino = rb.dataset.rel; save(); const y = window.scrollY; render(); window.scrollTo(0, y); return; }
  const tb = ev.target.closest('[data-t]');
  if (tb) { store.treino = tb.dataset.t; save(); render(); window.scrollTo(0, 0); return; }
  const wb = ev.target.closest('[data-w]');
  if (wb) { store.semana = +wb.dataset.w; save(); render(); return; }
  const c = ev.target.closest('.chk');
  if (c) {
    const d = semanaDados(store.semana), k = c.dataset.k;
    if (d.feito[k]) delete d.feito[k]; else d.feito[k] = true;
    atualizarConclusao(store.treino, store.semana);
    save();
    const e = acharExercicio(c.dataset.ex);
    if (d.feito[k] && e.descanso) iniciarTimer(e.descanso, e.nome);
    const y = window.scrollY; render(); window.scrollTo(0, y);
  }
});

document.addEventListener('change', ev => {
  const i = ev.target.closest('[data-kg]'); if (!i) return;
  const d = semanaDados(store.semana), v = i.value.trim().replace(',', '.');
  if (v) d.kg[i.dataset.kg] = v; else delete d.kg[i.dataset.kg];
  save();
});

// zerar semana (com confirmação na própria página)
const resetBox = $('resetBox');
resetBox.addEventListener('click', ev => {
  const t = ev.target, sem = store.semana;
  if (t.id === 'resetBtn') resetBox.innerHTML = `<span>Apagar séries e cargas do ${esc(siglaDe(store.treino))} na semana ${sem}?</span><button type="button" class="danger" id="resetYes">Apagar</button><button type="button" id="resetNo">Cancelar</button>`;
  else if (t.id === 'resetYes') { estadoTreino().semanas[sem] = { feito: {}, kg: {} }; save(); render(); restaurarReset(); }
  else if (t.id === 'resetNo') restaurarReset();
});
function restaurarReset() { resetBox.innerHTML = '<button type="button" id="resetBtn">Zerar este treino</button>'; }

// ---------- vídeo flutuante ----------
// O vídeo do YouTube abre numa janelinha por cima do app, que continua aberta
// enquanto você rola a tela e marca as séries. Dá para arrastar pela barra de cima,
// aumentar/diminuir e fechar. O link original continua no ↗, caso o vídeo não
// possa ser exibido fora do YouTube.
// (O Picture-in-Picture do navegador só funciona com vídeos do próprio site, não com
// os do YouTube incorporados, por isso a janelinha é do app.)
const PL = $('player'), PF = $('playerFrame'), PB = $('playerBar'), PS = $('playerSize');
function abrirVideo(a) {
  const nome = a.dataset.nome || 'Vídeo';
  $('playerTt').textContent = nome;
  $('playerYt').href = a.href;
  PL.classList.toggle('short', a.hasAttribute('data-short'));
  PF.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${a.dataset.yt}?autoplay=1&playsinline=1&rel=0"
    title="${esc(nome)}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
    referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>`;
  PL.hidden = false; posicionar(PL.offsetLeft, PL.offsetTop);
}
function fecharVideo() { PL.hidden = true; PF.innerHTML = ''; } // tirar o iframe faz o vídeo parar
$('playerClose').addEventListener('click', fecharVideo);
PS.addEventListener('click', () => {
  const big = PL.classList.toggle('big');
  PS.setAttribute('aria-pressed', big);
  PS.setAttribute('aria-label', big ? 'Diminuir vídeo' : 'Aumentar vídeo');
  posicionar(PL.offsetLeft, PL.offsetTop);
});
document.addEventListener('keydown', ev => { if (ev.key === 'Escape' && !PL.hidden && !menuAberto()) fecharVideo(); });

// arrastar pela barra de cima; a janelinha nunca sai da tela
let arrasto = null;
function posicionar(x, y) {
  if (!PL.style.left) return; // ainda no canto padrão (definido no CSS)
  const mx = innerWidth - PL.offsetWidth - 8, my = innerHeight - PL.offsetHeight - 8;
  PL.style.left = Math.max(8, Math.min(x, mx)) + 'px';
  PL.style.top = Math.max(8, Math.min(y, my)) + 'px';
}
PB.addEventListener('pointerdown', ev => {
  if (ev.target.closest('button,a')) return;
  const r = PL.getBoundingClientRect();
  arrasto = { dx: ev.clientX - r.left, dy: ev.clientY - r.top };
  PL.style.left = r.left + 'px'; PL.style.top = r.top + 'px'; PL.style.right = PL.style.bottom = 'auto';
  PL.classList.add('drag'); PB.setPointerCapture(ev.pointerId);
});
PB.addEventListener('pointermove', ev => { if (arrasto) posicionar(ev.clientX - arrasto.dx, ev.clientY - arrasto.dy); });
['pointerup', 'pointercancel'].forEach(t => PB.addEventListener(t, () => { arrasto = null; PL.classList.remove('drag'); }));
window.addEventListener('resize', () => posicionar(PL.offsetLeft, PL.offsetTop));

// ---------- cronômetro de descanso ----------
let fim = 0, tick = null, audio = null, lock = null;
const TM = $('timer'), TV = $('tVal'), TL = $('tLbl');

function iniciarTimer(seg, nome) {
  fim = Date.now() + seg * 1000; TL.textContent = 'Descanso · ' + nome; TM.hidden = false; TM.classList.remove('zero');
  try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
  try { if (navigator.wakeLock && !lock) navigator.wakeLock.request('screen').then(l => lock = l).catch(() => {}); } catch (e) {}
  clearInterval(tick); tick = setInterval(desenhar, 250); desenhar();
}
function desenhar() {
  const resta = Math.max(0, Math.ceil((fim - Date.now()) / 1000));
  TV.textContent = Math.floor(resta / 60) + ':' + String(resta % 60).padStart(2, '0');
  if (resta === 0) { clearInterval(tick); TM.classList.add('zero'); TL.textContent = 'Bora para a próxima série'; apitar(); }
}
function apitar() {
  try { navigator.vibrate && navigator.vibrate([200, 100, 200]); } catch (e) {}
  if (!audio) return;
  try {
    [0, .25, .5].forEach(t => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = 880; o.connect(g); g.connect(audio.destination);
      g.gain.setValueAtTime(.2, audio.currentTime + t); g.gain.exponentialRampToValueAtTime(.001, audio.currentTime + t + .2);
      o.start(audio.currentTime + t); o.stop(audio.currentTime + t + .22);
    });
  } catch (e) {}
}
$('tPlus').onclick = () => { fim = Math.max(fim, Date.now()) + 15000; TM.classList.remove('zero'); clearInterval(tick); tick = setInterval(desenhar, 250); desenhar(); };
$('tStop').onclick = () => { clearInterval(tick); TM.hidden = true; try { lock && lock.release(); } catch (e) {} lock = null; };

iniciarMedidas();
iniciarTelaNuvem();
// backup (js/fotos.js): menu ☰ → Configurações → Backup (js/configuracoes.js)
iniciarConfig();
iniciarEditor();
// sem conta conectada neste aparelho, abre na tela de entrada (js/nuvem.js)
bloquear(nuvemConfigurada() && !sessaoLocal());
render();
iniciarNuvem();
