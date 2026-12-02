/* =========================================================
   LÓGICA DO APP (normalmente não precisa mexer aqui)
   Os dados vêm de TREINOS, definido em js/treinos.js
   ========================================================= */

const CHAVES = Object.keys(TREINOS);
const KEY = 'meusTreinos.v1';

// ---------- armazenamento no navegador ----------
let store = { treino: CHAVES[0], porTreino: {} };
try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.porTreino) store = s; } catch (e) {}
if (!TREINOS[store.treino]) store.treino = CHAVES[0];
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) {} };

// A semana é uma só para o app inteiro: os 4 treinos da semana ficam juntos.
const TOTAL_SEMANAS = Math.max(...CHAVES.map(k => TREINOS[k].semanas || 6));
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

// ---------- helpers ----------
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ytIcon = '<svg width="22" height="16" viewBox="0 0 22 16" aria-hidden="true"><rect width="22" height="16" rx="4" fill="var(--accent)"/><path d="M9 4.5v7l6-3.5z" fill="#fff"/></svg>';
const treinoAtual = () => TREINOS[store.treino];
const acharExercicio = id => { for (const b of treinoAtual().blocos) for (const e of b.exercicios) if (e.id === id) return e; };

// ---------- render ----------
function render() {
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
        <div class="vids">${(e.videos || []).map(([l, u]) => `<a class="vid" href="${u}" target="_blank" rel="noopener">${ytIcon}${esc(l)}</a>`).join('')}</div>
        <div class="sets">${e.series.map((s, i) => {
          const k = e.id + '_' + i, on = !!d.feito[k], ph = anterior && anterior.kg[k] ? anterior.kg[k] : '';
          return `<div class="set${on ? ' on' : ''}">
            <button type="button" class="chk" data-k="${k}" data-ex="${e.id}" aria-pressed="${on}" aria-label="Série ${i + 1} feita">${on ? '✓' : i + 1}</button>
            <div class="target">${esc(s.t)}${s.s ? `<small>${esc(s.s)}</small>` : ''}</div>
            ${e.semCarga ? '<span></span>' : `<label class="kg"><input id="kg-${k}" inputmode="decimal" data-kg="${k}" value="${esc(d.kg[k] || '')}" placeholder="${esc(ph)}" aria-label="Carga série ${i + 1} em kg">kg</label>`}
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
      <small>Dia ${i + 1}</small><b>${esc(k)}</b><span>${esc(status)}</span></button>`;
  }).join('');
}

function atualizarProgresso() {
  const { ok, tot } = contagem(store.treino, store.semana);
  const dias = CHAVES.filter(k => { const c = contagem(k, store.semana); return c.tot && c.ok === c.tot; }).length;
  $('barFill').style.width = (tot ? ok / tot * 100 : 0) + '%';
  $('progTxt').textContent = `Sem ${store.semana} · ${ok}/${tot} séries · ${dias}/${CHAVES.length} treinos`;
}

// ---------- eventos ----------
document.addEventListener('click', ev => {
  const tb = ev.target.closest('[data-t]');
  if (tb) { store.treino = tb.dataset.t; save(); render(); window.scrollTo(0, 0); return; }
  const wb = ev.target.closest('[data-w]');
  if (wb) { store.semana = +wb.dataset.w; save(); render(); return; }
  const c = ev.target.closest('.chk');
  if (c) {
    const d = semanaDados(store.semana), k = c.dataset.k;
    if (d.feito[k]) delete d.feito[k]; else d.feito[k] = true;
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
  if (t.id === 'resetBtn') resetBox.innerHTML = `<span>Apagar séries e cargas do ${esc(store.treino)} na semana ${sem}?</span><button type="button" class="danger" id="resetYes">Apagar</button><button type="button" id="resetNo">Cancelar</button>`;
  else if (t.id === 'resetYes') { estadoTreino().semanas[sem] = { feito: {}, kg: {} }; save(); render(); restaurarReset(); }
  else if (t.id === 'resetNo') restaurarReset();
});
function restaurarReset() { resetBox.innerHTML = '<button type="button" id="resetBtn">Zerar este treino</button>'; }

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

render();
