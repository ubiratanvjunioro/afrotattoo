if (self !== top) document.body.classList.add('embed');
const $ = s => document.querySelector(s);
let senha = sessionStorage.getItem('adm') || '';
let selecionadas = []; // { file, url }

const cab = () => ({ 'x-admin-password': encodeURIComponent(senha) });
const msg = (el, texto, cls = '') => { el.textContent = texto; el.className = 'msg ' + cls; };

async function entrar(tentativa) {
  try {
    const r = await fetch('/api/login', { method: 'POST', headers: cab() });
    const d = await r.json().catch(() => ({}));
    if ([404, 405, 501].includes(r.status)) throw new Error('O envio de fotos só funciona no site publicado na Vercel (ou rodando "vercel dev"). Aqui no Live Server ele não existe.');
    if (!r.ok) throw new Error(d.erro || 'Não foi possível entrar.');
    sessionStorage.setItem('adm', senha);
    $('#login').hidden = true; $('#painel').hidden = false; $('#sair').hidden = false;
    carregar();
  } catch (e) {
    sessionStorage.removeItem('adm');
    if (tentativa) msg($('#erroLogin'), e.message, 'erro');
  }
}
$('#entrar').onclick = () => { senha = $('#senha').value; entrar(true); };
$('#senha').addEventListener('keydown', e => { if (e.key === 'Enter') $('#entrar').click(); });
$('#sair').onclick = () => { sessionStorage.removeItem('adm'); location.reload(); };
if (senha) entrar(false);

/* ----- fotos que já estão no site ----- */
async function carregar() {
  const box = $('#noSite');
  try {
    const r = await fetch('/api/fotos?v=' + Date.now());
    const lista = await r.json();
    box.innerHTML = '';
    lista.forEach(f => {
      const d = document.createElement('div'); d.className = 'item';
      d.innerHTML = '<img loading="lazy" alt="Foto da galeria"><button type="button">Apagar</button>';
      d.querySelector('img').src = f.url;
      d.querySelector('button').onclick = () => apagar(f.url, d);
      box.appendChild(d);
    });
    $('#total').textContent = lista.length ? '(' + lista.length + ')' : '';
    $('#vazio').hidden = lista.length > 0;
  } catch (e) { box.innerHTML = ''; msg($('#vazio'), 'Não foi possível carregar as fotos.', 'erro'); $('#vazio').hidden = false; }
}

async function apagar(url, el) {
  if (!confirm('Apagar esta foto do site?')) return;
  el.classList.add('fila');
  const r = await fetch('/api/apagar', { method: 'POST', headers: { ...cab(), 'Content-Type': 'application/json' }, body: JSON.stringify({ url }) });
  if (r.ok) { el.remove(); carregar(); } else { el.classList.remove('fila'); alert('Não foi possível apagar a foto.'); }
}

/* ----- seleção e envio ----- */
function atualizar() {
  const box = $('#previas'); box.innerHTML = '';
  selecionadas.forEach(s => {
    const d = document.createElement('div'); d.className = 'item'; s.el = d;
    d.innerHTML = '<img alt="Prévia">'; d.querySelector('img').src = s.url; box.appendChild(d);
  });
  const n = selecionadas.length;
  $('#enviar').disabled = !n; $('#limpar').hidden = !n;
  $('#enviar').textContent = n ? 'Enviar ' + n + (n > 1 ? ' fotos' : ' foto') : 'Enviar fotos';
}
function adicionar(files) {
  [...files].filter(f => f.type.startsWith('image/')).forEach(f => selecionadas.push({ file: f, url: URL.createObjectURL(f) }));
  atualizar(); msg($('#status'), '');
}
$('#arquivos').onchange = e => { adicionar(e.target.files); e.target.value = ''; };
$('#limpar').onclick = () => { selecionadas.forEach(s => URL.revokeObjectURL(s.url)); selecionadas = []; atualizar(); };
const drop = $('#drop');
['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('on'); }));
['dragleave', 'drop'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.remove('on'); }));
drop.addEventListener('drop', e => adicionar(e.dataTransfer.files));

// Reduz a foto para até 1800 px (fica leve para o site e cabe no limite de envio da Vercel).
async function reduzir(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const s = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise((ok, erro) => c.toBlob(b => b ? ok(b) : erro(new Error('falha')), 'image/jpeg', 0.86));
}

$('#enviar').onclick = async () => {
  const fila = selecionadas.filter(s => !s.ok);
  $('#enviar').disabled = true; $('#limpar').hidden = true;
  let feitas = 0, falhas = 0;
  fila.forEach(s => s.el.classList.add('fila'));
  // envia de trás para frente: a primeira foto escolhida fica como a mais recente no site
  for (const s of [...fila].reverse()) {
    msg($('#status'), 'Enviando ' + (feitas + falhas + 1) + ' de ' + fila.length + '...');
    try {
      const blob = await reduzir(s.file);
      const r = await fetch('/api/upload', { method: 'POST', headers: { ...cab(), 'Content-Type': 'application/octet-stream', 'x-tipo': 'image/jpeg' }, body: blob });
      if (!r.ok) throw new Error();
      s.ok = true; s.el.classList.replace('fila', 'ok'); feitas++;
    } catch (e) { s.el.classList.replace('fila', 'falhou'); falhas++; }
  }
  if (falhas) {
    msg($('#status'), feitas + ' enviada(s), ' + falhas + ' falharam. Toque em "Enviar" para tentar de novo as que falharam.', 'erro');
    selecionadas = selecionadas.filter(s => !s.ok); $('#enviar').disabled = false; $('#limpar').hidden = false;
    setTimeout(atualizar, 1500);
  } else {
    msg($('#status'), 'Pronto! ' + feitas + (feitas > 1 ? ' fotos enviadas' : ' foto enviada') + '. Já aparecem na seção Trabalhos do site.', 'certo');
    setTimeout(() => { selecionadas = []; atualizar(); }, 1500);
  }
  carregar();
};
