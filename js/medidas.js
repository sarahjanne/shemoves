/* =========================================================
   MEDIDAS DO CORPO (avaliação mensal)
   Formulário para registrar peso e medidas, comparação com a
   avaliação anterior ou com a primeira, gráfico de evolução e histórico.
   Usa os helpers de js/app.js ($, esc, store, save, num, hoje…),
   por isso só define funções aqui: quem chama é o app.js.
   ========================================================= */

// Campos da avaliação. Para incluir uma medida nova, acrescente aqui e no GRUPOS abaixo.
const CAMPOS = {
  peso:    { nome: 'Peso', un: 'kg' },
  pescoco: { nome: 'Pescoço', un: 'cm' },
  busto:   { nome: 'Busto', un: 'cm' },
  cintura: { nome: 'Cintura', un: 'cm' },
  abdomen: { nome: 'Abdômen', un: 'cm' },
  quadril: { nome: 'Quadril', un: 'cm' },
  coxaD:   { nome: 'Coxa direita', un: 'cm' },
  coxaE:   { nome: 'Coxa esquerda', un: 'cm' },
  pantD:   { nome: 'Panturrilha direita', un: 'cm' },
  pantE:   { nome: 'Panturrilha esquerda', un: 'cm' },
  bicD:    { nome: 'Bíceps direito', un: 'cm' },
  bicE:    { nome: 'Bíceps esquerdo', un: 'cm' },
  antD:    { nome: 'Antebraço direito', un: 'cm' },
  antE:    { nome: 'Antebraço esquerdo', un: 'cm' },
};
// Como os campos aparecem: o tronco em lista; pernas e braços em pares direita/esquerda
const GRUPOS = [
  { nome: 'Tronco', itens: ['pescoco', 'busto', 'cintura', 'abdomen', 'quadril'] },
  { nome: 'Pernas', pares: [['Coxa', 'coxaD', 'coxaE'], ['Panturrilha', 'pantD', 'pantE']] },
  { nome: 'Braços', pares: [['Bíceps', 'bicD', 'bicE'], ['Antebraço', 'antD', 'antE']] },
];
const ORDEM = ['peso', ...GRUPOS.flatMap(g => g.itens || g.pares.flatMap(p => [p[1], p[2]]))];
const DESTAQUES = ['peso', 'cintura', 'abdomen', 'quadril']; // os quadrinhos do resumo

let medEditando = null; // id da avaliação aberta no formulário (null = nova)
let medAviso = '';      // mensagem depois de salvar/excluir
let medPontos = [];     // pontos do gráfico, para a dica ao tocar
let medFormNovo = true; // true = o formulário recomeça (depois de salvar, editar ou cancelar)
let fotosRascunho = {}; // fotos escolhidas e ainda não salvas: { frente: Blob, lado: null (= remover) }
const rascunhoUrls = {};

const medLista = () => (store.medidas ||= []).slice().sort((a, b) => a.data.localeCompare(b.data));
const fmtDia = iso => { const [a, m, d] = iso.split('-'); return `${d}/${m}/${a.slice(2)}`; };
const fmtNum = n => n.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const fmtVar = (n, un) => (n > 0 ? '+' : n < 0 ? '−' : '') + fmtNum(Math.abs(n)) + ' ' + un;
const valor = (av, k) => (av && typeof av[k] === 'number' ? av[k] : null);
// diferença arredondada a 0,1 (evita 0,30000000004)
const dif = (a, b) => (a === null || b === null ? null : Math.round((a - b) * 10) / 10);
// seta neutra: medida subir ou descer não é bom nem ruim por si só
function seta(d) {
  if (d === null) return '';
  if (d === 0) return '<span class="seta" aria-hidden="true">=</span>';
  return `<span class="seta" aria-hidden="true">${d > 0 ? '▲' : '▼'}</span><span class="sr">${d > 0 ? 'aumentou' : 'diminuiu'}</span>`;
}
function celVar(d, un) { return d === null ? '<td class="vazio">–</td>' : `<td class="delta">${seta(d)} ${fmtVar(d, un)}</td>`; }

// ---------- tela ----------
// paraPdf = true: versão para exportar (sem formulário nem botões)
function renderMedidas(paraPdf) {
  if (paraPdf) { $('pdf').innerHTML = htmlMedidas(true); return; }
  // o que já foi digitado no formulário não se perde ao trocar a comparação ou o gráfico
  const form = $('medFormEl'), guardado = !medFormNovo && form
    ? { data: $('medData').value, vals: [...form.querySelectorAll('[data-m]')].map(i => [i.id, i.value]) } : null;
  if (medFormNovo) limparRascunhoFotos();
  const box = $('medidas');
  box.innerHTML = htmlMedidas(false);
  if (guardado) { $('medData').value = guardado.data; guardado.vals.forEach(([id, v]) => { const i = $(id); if (i) i.value = v; }); }
  medFormNovo = false;
  preencherFotos(box);
}
function limparRascunhoFotos() {
  fotosRascunho = {};
  for (const p in rascunhoUrls) { URL.revokeObjectURL(rascunhoUrls[p]); delete rascunhoUrls[p]; }
}

function htmlMedidas(paraPdf) {
  document.title = paraPdf ? 'SHEMOVES - Medidas - ' + hoje() : 'SHEMOVES · Medidas';
  const lista = medLista(), n = lista.length;
  const atual = lista[n - 1];
  const modo = store.medComp === 'primeira' ? 'primeira' : 'anterior';
  const base = n > 1 ? (modo === 'primeira' ? lista[0] : lista[n - 2]) : null;
  let html = '';

  if (paraPdf) {
    html += `<div class="print-head"><div class="brand">SHE<b>MOVES</b></div><h1>Avaliação de medidas</h1>
      <p>Gerado em ${fmtDia(hoje())} · ${n} ${n === 1 ? 'avaliação' : 'avaliações'}${n ? ` · de ${fmtDia(lista[0].data)} a ${fmtDia(atual.data)}` : ''}</p></div>`;
  } else {
    html += `<div class="intro"><div class="eyebrow">Avaliação mensal</div><h1>Medidas <span>do corpo</span></h1></div>`;
    html += formulario(lista);
  }

  // 1) Comparação
  html += `<section class="block" id="medComp"><h2>Comparação${base ? ` <small>${fmtDia(base.data)} → ${fmtDia(atual.data)}</small>` : ''}</h2>`;
  if (!paraPdf && medAviso) html += `<p class="med-ok" role="status">✓ ${esc(medAviso)}</p>`;
  if (!paraPdf) medAviso = ''; // a mensagem aparece uma vez só
  if (!n) {
    html += '<p class="empty">Nenhuma avaliação registrada ainda. Preencha o formulário acima com suas medidas e salve.</p></section>';
    return html;
  }
  if (!paraPdf && n > 1) html += `<div class="rel-actions"><button type="button" id="medPdfBtn">Exportar medidas em PDF</button></div>
    <nav class="seg dois" aria-label="Comparar a última avaliação com">
      <button type="button" data-medcomp="anterior" aria-pressed="${modo === 'anterior'}"><b>× Anterior</b><small>${fmtDia(lista[n - 2].data)}</small></button>
      <button type="button" data-medcomp="primeira" aria-pressed="${modo === 'primeira'}"><b>× Primeira</b><small>${fmtDia(lista[0].data)}</small></button>
    </nav>`;
  if (n === 1) html += `<p class="empty">Esta é sua primeira avaliação (${fmtDia(atual.data)}). Registre a próxima para ver a comparação.</p>`;

  html += `<div class="stats med-stats">${DESTAQUES.map(k => {
    const v = valor(atual, k), d = dif(v, valor(base, k)), c = CAMPOS[k];
    return `<div><span>${c.nome}</span><b>${v === null ? '–' : fmtNum(v)}<small> ${c.un}</small></b>
      <em>${d === null ? (base ? 'sem comparação' : '&nbsp;') : `${seta(d)} ${fmtVar(d, c.un)}`}</em></div>`;
  }).join('')}</div>`;

  html += `<article class="ex rel med-tab"><div class="tbl"><table>
    <thead><tr><th scope="col">Medida</th>${base ? `<th scope="col">${fmtDia(base.data)}</th>` : ''}<th scope="col">${fmtDia(atual.data)}</th>${base ? '<th scope="col">Variação</th>' : ''}</tr></thead>
    <tbody>${linhasGrupos(k => {
      const v = valor(atual, k), b = valor(base, k), un = CAMPOS[k].un;
      const cel = x => x === null ? '<td class="vazio">–</td>' : `<td>${fmtNum(x)}</td>`;
      return `${base ? cel(b) : ''}${cel(v)}${base ? celVar(dif(v, b), un) : ''}`;
    }, base ? 4 : 2)}</tbody></table></div></article>`;
  if (!paraPdf) html += blocoFotos(base, atual);
  html += '</section>';

  // 2) Evolução (gráfico)
  if (n > 1) {
    const kg = CAMPOS[store.medGrafico] ? store.medGrafico : 'peso';
    html += `<section class="block"><h2>Evolução</h2>
      ${paraPdf ? `<p class="chart-tt">${CAMPOS[kg].nome} (${CAMPOS[kg].un})</p>` : `<label class="med-sel"><span>Medida</span>
        <select id="medGraf">${ORDEM.map(k => `<option value="${k}"${k === kg ? ' selected' : ''}>${CAMPOS[k].nome} (${CAMPOS[k].un})</option>`).join('')}</select></label>`}
      ${grafico(lista, kg)}</section>`;
  }

  // 3) Histórico: todas as avaliações, uma coluna por data
  html += `<section class="block"><h2>Histórico <small>${n} ${n === 1 ? 'avaliação' : 'avaliações'}</small></h2>
    <article class="ex rel med-hist"><div class="tbl"><table>
      <thead><tr><th scope="col">Medida</th>${lista.map(a => `<th scope="col">${fmtDia(a.data)}</th>`).join('')}${n > 1 ? '<th scope="col">Total</th>' : ''}</tr></thead>
      <tbody>${linhasGrupos(k => {
        const vals = lista.map(a => valor(a, k)), cheios = vals.filter(v => v !== null);
        return vals.map(v => v === null ? '<td class="vazio">–</td>' : `<td>${fmtNum(v)}</td>`).join('') +
          (n > 1 ? celVar(cheios.length > 1 ? dif(cheios[cheios.length - 1], cheios[0]) : null, CAMPOS[k].un) : '');
      }, n + 1 + (n > 1 ? 1 : 0))}</tbody></table></div></article>`;
  if (!paraPdf) html += `<ul class="daylist med-lista">${lista.slice().reverse().map(a => {
    const qtd = ORDEM.filter(k => valor(a, k) !== null).length, nf = (a.fotos || []).length;
    return `<li><span><span class="dt">${fmtDia(a.data)}</span><small>${valor(a, 'peso') !== null ? fmtNum(a.peso) + ' kg · ' : ''}${qtd} ${qtd === 1 ? 'medida' : 'medidas'}${nf ? ` · ${nf} ${nf === 1 ? 'foto' : 'fotos'}` : ''}</small></span>
      <span class="med-acoes"><button type="button" data-med-edit="${a.id}">Editar</button><button type="button" class="danger" data-med-del="${a.id}">Excluir</button></span></li>`;
  }).join('')}</ul>`;
  html += `<p class="legend">▲ aumentou · ▼ diminuiu · Variação = avaliação mais recente − a comparada. Total = última medida anotada − primeira.</p></section>`;
  return html;
}

// ---------- fotos na comparação ----------
// Lado a lado, por pose: a avaliação comparada e a mais recente. Não vão para o PDF (são fotos pessoais).
const temFoto = (av, p) => !!(av && av.fotos && av.fotos.includes(p));
function blocoFotos(base, atual) {
  const poses = POSES.filter(([p]) => temFoto(atual, p) || temFoto(base, p));
  if (!poses.length) return '';
  const fig = (av, p, rot) => temFoto(av, p)
    ? `<button type="button" class="foto" data-zoom data-legenda="${rot} · ${fmtDia(av.data)}"><img data-foto="${fotoChave(av.id, p)}" alt="${rot}, ${fmtDia(av.data)}"></button>`
    : '<div class="foto vazia"><span>sem foto</span></div>';
  if (!base) return `<div class="fotos-comp"><h3 class="sub">Fotos <small>${fmtDia(atual.data)}</small></h3>
    <div class="fotos-linha">${poses.map(([p, rot]) => `<figure>${fig(atual, p, rot)}<figcaption>${rot}</figcaption></figure>`).join('')}</div></div>`;
  return `<div class="fotos-comp"><h3 class="sub">Fotos</h3>
    <div class="fotos-par cab"><span></span><span>${fmtDia(base.data)}</span><span>${fmtDia(atual.data)}</span></div>
    ${poses.map(([p, rot]) => `<div class="fotos-par"><span class="pose">${rot}</span>${fig(base, p, rot)}${fig(atual, p, rot)}</div>`).join('')}
    <p class="legend">Toque numa foto para ampliar.</p></div>`;
}

// ---------- fotos no formulário ----------
function slotsFotos(ed) {
  return POSES.map(([p, rot]) => {
    const r = fotosRascunho[p];
    let img = '';
    if (r) img = `<img src="${rascunhoUrls[p]}" alt="${rot} (nova)">`;
    else if (r !== null && temFoto(ed, p)) img = `<img data-foto="${fotoChave(ed.id, p)}" alt="${rot}">`;
    return img
      ? `<div class="foto-slot"><button type="button" class="foto" data-zoom data-legenda="${rot}">${img}</button>
          <button type="button" class="foto-x" data-foto-del="${p}" aria-label="Remover foto: ${rot}">✕</button>
          <button type="button" class="foto-troca" data-foto-add="${p}">${rot} · trocar</button></div>`
      : `<div class="foto-slot"><button type="button" class="foto-add" data-foto-add="${p}">${CAM_SVG}<span>${rot}</span></button></div>`;
  }).join('');
}
const CAM_SVG = '<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-2.5h6L17 8h3v11H4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="12" cy="13.2" r="3.4" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>';
function redesenharSlots() {
  const ed = medEditando && (store.medidas || []).find(a => a.id === medEditando);
  const box = $('medFotos'); box.innerHTML = slotsFotos(ed); preencherFotos(box);
}
async function fotoEscolhida(input) {
  const arq = input.files && input.files[0], p = input.dataset.pose; input.value = '';
  if (!arq || !p) return;
  const aviso = $('medAviso');
  try {
    const blob = await reduzirFoto(arq);
    if (rascunhoUrls[p]) URL.revokeObjectURL(rascunhoUrls[p]);
    fotosRascunho[p] = blob; rascunhoUrls[p] = URL.createObjectURL(blob);
    redesenharSlots();
  } catch (e) { aviso.textContent = 'Não foi possível abrir essa imagem. Tente outra foto.'; aviso.classList.add('erro'); }
}

// ---------- ampliar foto ----------
function abrirZoom(btn) {
  const img = btn.querySelector('img'); if (!img || !img.src) return;
  const z = $('fotoZoom');
  $('fotoZoomImg').src = img.src; $('fotoZoomImg').alt = img.alt; $('fotoZoomTt').textContent = btn.dataset.legenda || '';
  z.hidden = false; $('fotoZoomX').focus();
}
function fecharZoom() { const z = $('fotoZoom'); if (z.hidden) return; z.hidden = true; $('fotoZoomImg').removeAttribute('src'); }

// linhas da tabela, com uma linha-título por grupo (Peso, Tronco, Pernas, Braços)
function linhasGrupos(celulas, colunas) {
  const linha = k => `<tr><th scope="row">${CAMPOS[k].nome}<small>${CAMPOS[k].un}</small></th>${celulas(k)}</tr>`;
  return linha('peso') + GRUPOS.map(g => `<tr class="grp"><th colspan="${colunas}" scope="colgroup">${g.nome}</th></tr>` +
    (g.itens || g.pares.flatMap(p => [p[1], p[2]])).map(linha).join('')).join('');
}

// ---------- formulário ----------
function formulario(lista) {
  const ed = medEditando && lista.find(a => a.id === medEditando);
  if (medEditando && !ed) medEditando = null;
  const ultima = lista[lista.length - 1];
  const inp = (k, rotulo) => {
    const v = ed ? valor(ed, k) : null, ph = !ed && valor(ultima, k) !== null ? fmtNum(ultima[k]) : '';
    return `<input id="m-${k}" data-m="${k}" inputmode="decimal" autocomplete="off" value="${v === null ? '' : fmtNum(v)}" placeholder="${ph}" aria-label="${esc(rotulo)} em ${CAMPOS[k].un}">`;
  };
  return `<section class="block" id="medForm"><h2>${ed ? 'Editar avaliação' : 'Nova avaliação'}${!ed && ultima ? ' <small>em cinza: a medida anterior</small>' : ''}</h2>
    <form class="ex med-form" id="medFormEl" novalidate>
      <div class="med-top">
        <label class="campo"><span>Data</span><input type="date" id="medData" value="${ed ? ed.data : hoje()}" max="${hoje()}" required></label>
        <label class="campo destaque"><span>Peso</span><span class="inp">${inp('peso', 'Peso')}<i>kg</i></span></label>
      </div>
      ${GRUPOS.map(g => `<fieldset class="med-grupo"><legend>${g.nome} <small>cm</small></legend>
        ${g.itens ? `<div class="med-itens">${g.itens.map(k => `<label class="campo"><span>${CAMPOS[k].nome}</span><span class="inp">${inp(k, CAMPOS[k].nome)}</span></label>`).join('')}</div>`
        : `<div class="med-pares"><span></span><span class="col">Direita</span><span class="col">Esquerda</span>
          ${g.pares.map(([r, d, e]) => `<span class="par-nome">${r}</span><span class="inp">${inp(d, CAMPOS[d].nome)}</span><span class="inp">${inp(e, CAMPOS[e].nome)}</span>`).join('')}</div>`}
      </fieldset>`).join('')}
      <fieldset class="med-grupo"><legend>Fotos <small>opcional · frente, lado e costas</small></legend>
        <div class="fotos-form" id="medFotos">${slotsFotos(ed)}</div>
        <input type="file" accept="image/*" id="fotoInput" hidden>
      </fieldset>
      <p class="med-aviso" id="medAviso" role="alert"></p>
      <div class="med-botoes">
        ${ed ? '<button type="button" class="btn-sec" data-med-cancel>Cancelar</button>' : ''}
        <button type="submit" class="btn-pri">${ed ? 'Salvar alterações' : 'Salvar avaliação'}</button>
      </div>
    </form></section>`;
}

async function salvarMedidas(form) {
  const aviso = t => { const el = $('medAviso'); el.textContent = t; el.classList.add('erro'); };
  const data = $('medData').value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) { aviso('Escolha a data da avaliação.'); $('medData').focus(); return; }
  const av = { id: medEditando || Date.now().toString(36), data };
  let algum = false;
  for (const i of form.querySelectorAll('[data-m]')) {
    const txt = i.value.trim(); if (!txt) continue;
    const v = num(txt), lim = i.dataset.m === 'peso' ? 400 : 250;
    if (v === null || v <= 0 || v > lim) { aviso(`Confira o valor de ${CAMPOS[i.dataset.m].nome}: use só números, ex.: 72,5.`); i.focus(); return; }
    av[i.dataset.m] = Math.round(v * 10) / 10; algum = true;
  }
  // fotos: as que já existiam, mais as novas, menos as removidas
  const antes = (store.medidas.find(a => a.id === av.id) || {}).fotos || [];
  const fotos = POSES.map(([p]) => p).filter(p => fotosRascunho[p] || (fotosRascunho[p] !== null && antes.includes(p)));
  if (!algum && !fotos.length) { aviso('Preencha pelo menos uma medida ou foto antes de salvar.'); form.querySelector('[data-m]').focus(); return; }
  const outra = store.medidas.find(a => a.data === data && a.id !== av.id);
  if (outra && !confirm(`Já existe uma avaliação em ${fmtDia(data)}. Substituir pelos valores novos?`)) return;
  const botao = form.querySelector('[type="submit"]'); botao.disabled = true;
  try {
    for (const [p, blob] of Object.entries(fotosRascunho)) {
      const k = fotoChave(av.id, p); fotoEsquecer(k);
      if (blob) await fotoGravar(k, blob); else await fotoApagar(k);
      nuvemFoto(k, blob ? 'up' : 'del');
    }
    if (outra) for (const p of outra.fotos || []) { const k = fotoChave(outra.id, p); fotoEsquecer(k); await fotoApagar(k); nuvemFoto(k, 'del'); }
  } catch (e) {
    botao.disabled = false;
    aviso('Não foi possível salvar as fotos (o espaço do aparelho pode estar cheio). As medidas não foram salvas; tente de novo.');
    return;
  }
  if (Object.values(fotosRascunho).some(Boolean)) pedirArmazenamentoFixo();
  if (fotos.length) av.fotos = fotos;
  store.medidas = store.medidas.filter(a => a.id !== av.id && a !== outra).concat(av);
  save();
  medAviso = (medEditando ? 'Alterações salvas' : 'Avaliação salva') + ` (${fmtDia(data)}).`;
  medEditando = null; medFormNovo = true;
  renderMedidas();
  rolarPara('medComp');
}

const rolarPara = id => { const el = $(id); if (el) el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }); };

// ---------- gráfico de evolução ----------
// Uma linha só (a medida escolhida), eixo de tempo proporcional às datas,
// rótulo no primeiro e no último ponto; tocar/passar o mouse mostra a data e o valor.
const GW = 340, GH = 170, GP = { l: 38, r: 16, t: 22, b: 26 };
function grafico(lista, k) {
  const c = CAMPOS[k];
  const pts = lista.filter(a => valor(a, k) !== null).map(a => ({ data: a.data, v: a[k], t: Date.parse(a.data) }));
  medPontos = [];
  if (pts.length < 2) return `<p class="empty">${c.nome}: anote em pelo menos duas avaliações para ver a evolução.</p>`;
  const t0 = pts[0].t, t1 = pts[pts.length - 1].t;
  let lo = Math.min(...pts.map(p => p.v)), hi = Math.max(...pts.map(p => p.v));
  const folga = Math.max((hi - lo) * 0.2, 1); lo -= folga; hi += folga;
  const X = t => GP.l + (t1 === t0 ? 0.5 : (t - t0) / (t1 - t0)) * (GW - GP.l - GP.r);
  const Y = v => GP.t + (1 - (v - lo) / (hi - lo)) * (GH - GP.t - GP.b);
  medPontos = pts.map(p => ({ x: X(p.t), y: Y(p.v), data: p.data, v: p.v, un: c.un }));
  const ticks = [lo, (lo + hi) / 2, hi];
  const d = medPontos.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('');
  const prim = medPontos[0], ult = medPontos[medPontos.length - 1], tot = dif(ult.v, prim.v);
  return `<div class="chart" id="medChart">
    <svg viewBox="0 0 ${GW} ${GH}" role="img" aria-label="${c.nome}: de ${fmtNum(prim.v)} ${c.un} em ${fmtDia(prim.data)} para ${fmtNum(ult.v)} ${c.un} em ${fmtDia(ult.data)} (${fmtVar(tot, c.un)}). Valores completos na tabela Histórico.">
      <g class="grade">${ticks.map(v => `<line x1="${GP.l}" x2="${GW - GP.r}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/>
        <text x="${GP.l - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${fmtNum(Math.round(v * 10) / 10)}</text>`).join('')}</g>
      <text class="eixo" x="${prim.x.toFixed(1)}" y="${GH - 6}" text-anchor="start">${fmtDia(prim.data)}</text>
      <text class="eixo" x="${ult.x.toFixed(1)}" y="${GH - 6}" text-anchor="end">${fmtDia(ult.data)}</text>
      <line class="cruz" id="medCruz" y1="${GP.t}" y2="${GH - GP.b}" x1="0" x2="0" visibility="hidden"/>
      <path class="linha" d="${d}"/>
      ${medPontos.map(p => `<circle class="pt" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4"/>`).join('')}
      <text class="rot" x="${prim.x.toFixed(1)}" y="${(prim.y - 10).toFixed(1)}" text-anchor="start">${fmtNum(prim.v)}</text>
      <text class="rot" x="${ult.x.toFixed(1)}" y="${(ult.y - 10).toFixed(1)}" text-anchor="end">${fmtNum(ult.v)}</text>
    </svg>
    <div class="tip" id="medTip" hidden></div>
    <p class="chart-sub">${c.nome}: ${fmtVar(tot, c.un)} desde ${fmtDia(prim.data)}</p>
  </div>`;
}
function dicaGrafico(ev) {
  const box = $('medChart'); if (!box || !medPontos.length) return;
  const svg = box.querySelector('svg'), r = svg.getBoundingClientRect(), esc_ = r.width / GW;
  const x = (ev.clientX - r.left) / esc_;
  const p = medPontos.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a));
  const cruz = $('medCruz'); cruz.setAttribute('x1', p.x); cruz.setAttribute('x2', p.x); cruz.setAttribute('visibility', 'visible');
  const tip = $('medTip');
  tip.innerHTML = `<b>${fmtNum(p.v)} ${p.un}</b> · ${fmtDia(p.data)}`;
  tip.hidden = false;
  // fica dentro do quadro, mesmo nos pontos das pontas
  const px = Math.min(Math.max(p.x * esc_, tip.offsetWidth / 2), r.width - tip.offsetWidth / 2);
  tip.style.left = px + 'px'; tip.style.top = p.y * esc_ + 'px';
}
function esconderDica() { const t = $('medTip'), c = $('medCruz'); if (t) t.hidden = true; if (c) c.setAttribute('visibility', 'hidden'); }

// ---------- eventos (chamado uma vez pelo app.js) ----------
function iniciarMedidas() {
  const box = $('medidas');
  box.addEventListener('submit', ev => { if (ev.target.id === 'medFormEl') { ev.preventDefault(); salvarMedidas(ev.target); } });
  box.addEventListener('click', ev => {
    const t = ev.target;
    const cmp = t.closest('[data-medcomp]');
    if (cmp) { store.medComp = cmp.dataset.medcomp; save(); const y = scrollY; renderMedidas(); scrollTo(0, y); return; }
    const ed = t.closest('[data-med-edit]');
    if (ed) { medEditando = ed.dataset.medEdit; medAviso = ''; medFormNovo = true; renderMedidas(); rolarPara('medForm'); $('m-peso').focus({ preventScroll: true }); return; }
    if (t.closest('[data-med-cancel]')) { medEditando = null; medAviso = ''; medFormNovo = true; renderMedidas(); return; }
    const fa = t.closest('[data-foto-add]');
    if (fa) { const i = $('fotoInput'); i.dataset.pose = fa.dataset.fotoAdd; i.click(); return; }
    const fd = t.closest('[data-foto-del]');
    if (fd) { const p = fd.dataset.fotoDel; if (rascunhoUrls[p]) { URL.revokeObjectURL(rascunhoUrls[p]); delete rascunhoUrls[p]; } fotosRascunho[p] = null; redesenharSlots(); return; }
    const zb = t.closest('[data-zoom]');
    if (zb) { abrirZoom(zb); return; }
    const del = t.closest('[data-med-del]');
    if (del) {
      const av = store.medidas.find(a => a.id === del.dataset.medDel); if (!av) return;
      if (!confirm(`Excluir a avaliação de ${fmtDia(av.data)}? Isso não pode ser desfeito.`)) return;
      store.medidas = store.medidas.filter(a => a !== av); save();
      (av.fotos || []).forEach(p => { const k = fotoChave(av.id, p); fotoEsquecer(k); fotoApagar(k).catch(() => {}); nuvemFoto(k, 'del'); });
      if (medEditando === av.id) { medEditando = null; medFormNovo = true; }
      medAviso = `Avaliação de ${fmtDia(av.data)} excluída.`;
      const y = scrollY; renderMedidas(); scrollTo(0, y); return;
    }
    if (t.closest('#medPdfBtn')) { exportarPdf(); return; }
    if (!t.closest('#medChart')) esconderDica();
  });
  box.addEventListener('change', ev => {
    if (ev.target.id === 'fotoInput') { fotoEscolhida(ev.target); return; }
    if (ev.target.id === 'medGraf') { store.medGrafico = ev.target.value; save(); const y = scrollY; renderMedidas(); scrollTo(0, y); }
  });
  // apagar a mensagem de erro assim que a pessoa corrige
  box.addEventListener('input', ev => { if (ev.target.closest('#medFormEl')) { const a = $('medAviso'); if (a && a.classList.contains('erro')) { a.textContent = ''; a.classList.remove('erro'); } } });
  // foto ampliada: fecha no ✕, tocando fora da foto ou com Esc
  $('fotoZoom').addEventListener('click', ev => { if (ev.target.id !== 'fotoZoomImg') fecharZoom(); });
  document.addEventListener('keydown', ev => { if (ev.key === 'Escape') fecharZoom(); });
  box.addEventListener('pointermove', ev => { if (ev.target.closest('#medChart svg')) dicaGrafico(ev); });
  box.addEventListener('pointerdown', ev => { if (ev.target.closest('#medChart svg')) dicaGrafico(ev); });
  box.addEventListener('pointerleave', esconderDica);
  box.addEventListener('pointerout', ev => { if (ev.pointerType === 'mouse' && ev.target.closest('#medChart svg') && !ev.relatedTarget?.closest?.('#medChart svg')) esconderDica(); });
}
