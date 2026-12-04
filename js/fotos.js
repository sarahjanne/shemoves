/* =========================================================
   FOTOS DE PROGRESSO + BACKUP
   As fotos ficam no próprio navegador (IndexedDB, que aguenta arquivos
   grandes), reduzidas antes de salvar. Os dados de texto continuam no
   localStorage (js/app.js). O backup junta tudo num arquivo .json.
   ========================================================= */

const POSES = [['frente', 'Frente'], ['lado', 'Lado'], ['costas', 'Costas']];
const FOTO_MAX = 1280;      // maior lado da foto salva, em px
const FOTO_QUALIDADE = 0.82; // JPEG

// ---------- banco de fotos (IndexedDB) ----------
// chave: "<id da avaliação>_<pose>", valor: a foto (Blob JPEG)
let _db = null;
function fotosDb() {
  return _db ||= new Promise((ok, erro) => {
    const req = indexedDB.open('shemoves-fotos', 1);
    req.onupgradeneeded = () => req.result.createObjectStore('fotos');
    req.onsuccess = () => ok(req.result);
    req.onerror = () => erro(req.error);
  });
}
async function fotosOp(modo, fn) {
  const db = await fotosDb();
  return new Promise((ok, erro) => {
    const tx = db.transaction('fotos', modo), req = fn(tx.objectStore('fotos'));
    tx.oncomplete = () => ok(req && req.result);
    tx.onerror = tx.onabort = () => erro(tx.error);
  });
}
const fotoLer = chave => fotosOp('readonly', s => s.get(chave));
const fotoGravar = (chave, blob) => fotosOp('readwrite', s => s.put(blob, chave));
const fotoApagar = chave => fotosOp('readwrite', s => s.delete(chave));
const fotoChave = (id, pose) => id + '_' + pose;

// Endereços temporários das fotos já abertas (para não ler o banco toda vez)
const fotoUrls = new Map();
async function fotoUrl(chave) {
  if (fotoUrls.get(chave)) return fotoUrls.get(chave);
  let blob = await fotoLer(chave);
  // não está neste aparelho (ex.: celular novo): tenta baixar da nuvem e guarda aqui
  if (!blob) { blob = await nuvemBaixarFoto(chave); if (blob) await fotoGravar(chave, blob); }
  const url = blob ? URL.createObjectURL(blob) : null;
  fotoUrls.set(chave, url);
  return url;
}
function fotoEsquecer(chave) { const u = fotoUrls.get(chave); if (u) URL.revokeObjectURL(u); fotoUrls.delete(chave); }

// Preenche todas as <img data-foto="chave"> da página com a foto do banco
function preencherFotos(raiz) {
  raiz.querySelectorAll('img[data-foto]').forEach(async img => {
    try { const u = await fotoUrl(img.dataset.foto); if (u) img.src = u; else img.closest('.foto')?.classList.add('sem'); } catch (e) {}
  });
}

// ---------- reduzir a foto antes de salvar ----------
// Foto de celular tem 3–5 MB; reduzida a 1280 px fica com ~200–300 KB e continua nítida na tela.
function reduzirFoto(arquivo) {
  return new Promise((ok, erro) => {
    const url = URL.createObjectURL(arquivo), img = new Image();
    img.onload = () => {
      const k = Math.min(1, FOTO_MAX / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); // o navegador já corrige a rotação da câmera
      URL.revokeObjectURL(url);
      c.toBlob(b => (b ? ok(b) : erro(new Error('falha ao converter'))), 'image/jpeg', FOTO_QUALIDADE);
    };
    img.onerror = () => { URL.revokeObjectURL(url); erro(new Error('arquivo não é uma imagem')); };
    img.src = url;
  });
}

// Pede ao navegador para não apagar os dados sozinho (importante no iPhone)
function pedirArmazenamentoFixo() { try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {} }

// ---------- backup ----------
const blobParaTexto = b => new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => erro(r.error); r.readAsDataURL(b); });
const textoParaBlob = async t => (await fetch(t)).blob();

// devolve true quando o arquivo foi salvo/compartilhado (false se a pessoa cancelou)
async function exportarBackup() {
  const fotos = {};
  await fotosOp('readonly', s => {
    const req = s.openCursor();
    req.onsuccess = () => { const c = req.result; if (c) { fotos[c.key] = c.value; c.continue(); } };
    return null;
  });
  const fotosTxt = {};
  for (const [k, b] of Object.entries(fotos)) fotosTxt[k] = await blobParaTexto(b);
  const dados = { app: 'shemoves', versao: 1, criado: new Date().toISOString(), dados: JSON.parse(localStorage.getItem(KEY) || '{}'), fotos: fotosTxt };
  const nome = `SHEMOVES-backup-${hoje()}.json`;
  const arquivo = new File([JSON.stringify(dados)], nome, { type: 'application/json' });
  // No celular, abre o "Compartilhar" (salvar no Drive, Arquivos, WhatsApp…); senão, baixa o arquivo
  if (navigator.canShare && navigator.canShare({ files: [arquivo] })) {
    try { await navigator.share({ files: [arquivo], title: nome }); return true; }
    catch (e) { if (e.name === 'AbortError') return false; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(arquivo); a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  return true;
}

async function importarBackup(arquivo) {
  let b;
  try { b = JSON.parse(await arquivo.text()); } catch (e) { alert('Este arquivo não é um backup do SHEMOVES.'); return; }
  if (!b || b.app !== 'shemoves' || !b.dados || !b.dados.porTreino) { alert('Este arquivo não é um backup do SHEMOVES.'); return; }
  const qtdAv = (b.dados.medidas || []).length, qtdFotos = Object.keys(b.fotos || {}).length;
  const quando = b.criado ? new Date(b.criado).toLocaleDateString('pt-BR') : 'data desconhecida';
  if (!confirm(`Restaurar o backup de ${quando}?\n\n${qtdAv} avaliações de medidas e ${qtdFotos} fotos, além dos treinos.\n\nIsso SUBSTITUI todos os dados deste aparelho.`)) return;
  try {
    await fotosOp('readwrite', s => s.clear());
    for (const [k, t] of Object.entries(b.fotos || {})) { await fotoGravar(k, await textoParaBlob(t)); nuvemFoto(k, 'up'); }
    localStorage.setItem(KEY, JSON.stringify(b.dados));
    localStorage.setItem(NUVEM_TS, Date.now()); // o backup restaurado é a versão mais nova: vai para a nuvem
    if (qtdFotos) pedirArmazenamentoFixo();
  } catch (e) {
    alert('Não foi possível restaurar o backup (espaço do aparelho cheio?). Nada foi apagado dos treinos.');
    return;
  }
  location.reload();
}
