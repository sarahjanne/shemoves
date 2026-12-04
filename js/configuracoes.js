/* =========================================================
   CONFIGURAÇÕES (menu ☰ → Configurações)
   Abas no topo da tela:
   - Treinos: editar, criar, duplicar, reordenar e remover os dias (js/editor.js)
   - Backup:
   - Fazer backup: gera o arquivo SHEMOVES-backup-AAAA-MM-DD.json (js/fotos.js)
     Restaurar backup: abre o seletor de arquivos e substitui os dados do aparelho
   Para criar uma aba nova: inclua em CFG_ABAS e escreva o conteúdo em abaConfig().
   ========================================================= */

const BACKUP_TS = 'meusTreinos.ultimoBackup'; // quando foi o último backup feito neste aparelho (ms)
const CFG_ABAS = [['treinos', 'Treinos'], ['backup', 'Backup']];

const icBaixar = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const icSubir = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const icSeta = '<svg class="bk-seta" width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5 10.5 8 6 12.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const icOk = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="currentColor" opacity=".18"/><path d="M6 10.2 8.6 12.8 14 7.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const icAlerta = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="currentColor" opacity=".18"/><path d="M10 5.5v5.5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="10" cy="14.2" r="1.2" fill="currentColor"/></svg>';

function renderConfig() {
  document.title = 'SHEMOVES · Configurações';
  if (!CFG_ABAS.some(([id]) => id === store.cfgAba)) store.cfgAba = CFG_ABAS[0][0];
  $('config').innerHTML = `<div class="intro"><div class="eyebrow">Ajustes do app</div><h1>Configurações</h1></div>
    <nav class="cfg-abas" role="tablist" aria-label="Configurações">${CFG_ABAS.map(([id, nome]) =>
      `<button type="button" role="tab" data-cfg="${id}" aria-selected="${id === store.cfgAba}">${esc(nome)}</button>`).join('')}</nav>
    <section class="block" role="tabpanel" aria-label="${esc(CFG_ABAS.find(([id]) => id === store.cfgAba)[1])}">${abaConfig(store.cfgAba)}</section>`;
  if (store.cfgAba === 'backup') contarFotos();
}

function abaConfig(aba) {
  if (aba === 'treinos') return abaTreinos();
  if (aba !== 'backup') return '';
  // o que vai no arquivo
  const treinos = Object.values(store.porTreino || {}).reduce((a, t) => a + Object.values(t.semanas || {})
    .filter(s => Object.keys(s.feito || {}).length || Object.keys(s.kg || {}).length).length, 0);
  const medidas = (store.medidas || []).length;
  // último backup: em dia até 30 dias
  const ult = lerNum(BACKUP_TS), dias = ult ? Math.floor((Date.now() - ult) / 864e5) : null;
  const emDia = dias !== null && dias <= 30;
  const quando = ult ? new Date(ult).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : '';
  const status = !ult
    ? ['alerta', 'Nenhum backup feito neste aparelho', 'Faça o primeiro agora: leva poucos segundos.']
    : emDia
      ? ['ok', 'Backup em dia', `Último backup em ${quando}${dias ? ` (há ${dias} ${dias === 1 ? 'dia' : 'dias'})` : ' (hoje)'}.`]
      : ['alerta', `Último backup há ${dias} dias`, `Feito em ${quando}. Que tal fazer um novo?`];

  return `<div class="bk-status" data-st="${status[0]}">${status[0] === 'ok' ? icOk : icAlerta}
      <div><b>${esc(status[1])}</b><small>${esc(status[2])}</small></div></div>

    <h2>O que vai no backup</h2>
    <div class="bk-resumo">
      <div><b>${treinos}</b><span>${treinos === 1 ? 'treino registrado' : 'treinos registrados'}</span></div>
      <div><b>${medidas}</b><span>${medidas === 1 ? 'avaliação de medidas' : 'avaliações de medidas'}</span></div>
      <div><b id="bkFotos">–</b><span>fotos de progresso</span></div>
    </div>

    <div class="bk-acoes">
      <button type="button" class="bk-acao pri" id="bkFazer">
        <span class="bk-ic">${icBaixar}</span>
        <span class="bk-tx"><b>Fazer backup</b><small>Gera um arquivo com treinos, cargas, medidas e fotos. Guarde no Google Drive, em Arquivos ou mande para você mesma.</small></span>
        ${icSeta}
      </button>
      <button type="button" class="bk-acao" id="bkRestaurar">
        <span class="bk-ic">${icSubir}</span>
        <span class="bk-tx"><b>Restaurar backup</b><small>Escolha um arquivo <i>SHEMOVES-backup-….json</i>. Ele substitui os dados deste aparelho.</small></span>
        ${icSeta}
      </button>
    </div>
    <p class="bk-dica"><b>Dica:</b> faça um backup por mês, logo depois da avaliação de medidas. Com a conta conectada, os dados também ficam na nuvem, mas o arquivo é uma cópia extra que fica com você.</p>`;
}

// as fotos ficam no IndexedDB: conta depois de desenhar a tela
function contarFotos() {
  fotosOp('readonly', s => s.count()).then(n => { const b = $('bkFotos'); if (b) b.textContent = n || 0; }).catch(() => {});
}

function iniciarConfig() {
  $('config').addEventListener('click', async ev => {
    const aba = ev.target.closest('[data-cfg]');
    if (aba) { store.cfgAba = aba.dataset.cfg; save(); renderConfig(); return; }
    const dia = ev.target.closest('[data-dia-acao]');
    if (dia) { if (!dia.disabled) acaoDia(dia.dataset.diaAcao, (dia.closest('[data-dia]') || {}).dataset?.dia); return; }
    const fazer = ev.target.closest('#bkFazer');
    if (fazer) {
      if (fazer.disabled) return;
      fazer.disabled = true; fazer.querySelector('b').textContent = 'Gerando backup…';
      try { if (await exportarBackup()) localStorage.setItem(BACKUP_TS, Date.now()); }
      catch (e) { alert('Não foi possível gerar o backup.'); }
      if (store.view === 'config') renderConfig();
      return;
    }
    if (ev.target.closest('#bkRestaurar')) $('backupInput').click();
  });
  $('backupInput').addEventListener('change', ev => { const f = ev.target.files[0]; ev.target.value = ''; if (f) importarBackup(f); });
}
