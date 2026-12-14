/* ===== util ===== */
document.getElementById('ano').textContent = new Date().getFullYear();

/* brilho que segue o cursor */
const glow = document.querySelector('.glow');
addEventListener('pointermove', e => { glow.style.transform = `translate(${e.clientX - 260}px,${e.clientY - 260}px)`; });

/* ===== galeria ===== */
const gal = document.getElementById('galeria');
const box = document.getElementById('lightbox');
const boxImg = box.querySelector('img');
box.querySelector('button').onclick = () => box.close();
box.addEventListener('click', e => { if (e.target === box) box.close(); });

function placeholders() {
  const ratios = ['1/1.25', '1/1', '1/1.5', '1/.85', '1/1.2', '1/1'];
  gal.innerHTML = ratios.map(r => `<figure class="ph" style="--ar:${r}"><span>Novas peças em breve</span></figure>`).join('');
}

function mostrar(list) {
  gal.innerHTML = '';
  list.forEach(it => {
    const f = document.createElement('figure');
    const img = new Image();
    img.src = it.url; img.alt = 'Tatuagem de afr00tatt00'; img.loading = 'lazy';
    f.appendChild(img);
    f.onclick = () => { boxImg.src = it.url; boxImg.alt = img.alt; box.showModal(); };
    gal.appendChild(f);
  });
}

// As fotos vêm do painel (guardadas no Vercel Blob).
function carregarGaleria(fresco) {
  fetch('/api/fotos' + (fresco ? '?v=' + Date.now() : '')).then(r => r.ok ? r.json() : Promise.reject())
    .then(l => l.length ? mostrar(l) : placeholders()).catch(placeholders);
}
carregarGaleria(false);

/* ===== logo em partículas de tinta ===== */
(function () {
  const c = document.getElementById('ink'), ctx = c.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(devicePixelRatio || 1, 2);
  let W, H, P = [], m = { x: -999, y: -999 };
  const img = new Image(); img.src = 'assets/logo.png';

  function build() {
    const r = c.getBoundingClientRect(); W = r.width; H = r.height;
    c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const ih = Math.min(H * .96, W * 1.1), iw = ih * img.width / img.height;
    const o = document.createElement('canvas'); o.width = Math.round(iw); o.height = Math.round(ih);
    const oc = o.getContext('2d'); oc.drawImage(img, 0, 0, o.width, o.height);
    let d;
    try { d = oc.getImageData(0, 0, o.width, o.height).data; }
    catch (e) { document.body.classList.add('no-canvas'); return false; } // abriu via file:// -> mostra logo normal
    const step = Math.max(2, Math.round(ih / 120)), ox = (W - iw) / 2, oy = (H - ih) / 2;
    P = [];
    for (let y = 0; y < o.height; y += step)
      for (let x = 0; x < o.width; x += step)
        if (d[(y * o.width + x) * 4 + 3] > 120)
          P.push({ hx: ox + x, hy: oy + y, x: still ? ox + x : Math.random() * W, y: still ? oy + y : -Math.random() * H * .6, vx: 0, vy: 0, s: step });
    return true;
  }

  function frame() {
    ctx.clearRect(0, 0, W, H);
    const calm = [], hot = [];
    for (const p of P) {
      const dx = m.x - p.x, dy = m.y - p.y, dist = Math.hypot(dx, dy);
      if (dist < 110) { const f = (110 - dist) / 110 * 5; p.vx -= dx / (dist || 1) * f; p.vy -= dy / (dist || 1) * f; }
      p.vx += (p.hx - p.x) * .035; p.vy += (p.hy - p.y) * .035;
      p.vx *= .88; p.vy *= .88; p.x += p.vx; p.y += p.vy;
      (Math.abs(p.vx) + Math.abs(p.vy) > 1.2 ? hot : calm).push(p);
    }
    ctx.fillStyle = '#ecebe7'; for (const p of calm) ctx.fillRect(p.x, p.y, p.s * .8, p.s * .8);
    ctx.fillStyle = '#a8f0ff'; for (const p of hot) ctx.fillRect(p.x, p.y, p.s * .8, p.s * .8);
    requestAnimationFrame(frame);
  }

  img.onload = () => {
    if (!build()) return;
    frame();
    addEventListener('pointermove', e => { const r = c.getBoundingClientRect(); m.x = e.clientX - r.left; m.y = e.clientY - r.top; });
    addEventListener('pointerleave', () => { m.x = m.y = -999; });
    let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(build, 200); });
  };
})();


/* ===== fundo: ficha de sessão sendo preenchida ===== */
(function () {
  const c = document.getElementById('code'); if (!c) return;
  const ctx = c.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(devicePixelRatio || 1, 2), FS = 14, LH = 22;
  const SRC = [
    'ficha da sessão', 'local do corpo: antebraço', 'tamanho: 18 cm', 'estilo: blackwork', 'desenho: aprovado',
    'stencil: aplicado', 'agulha: 7RL', 'voltagem: 7.5 V', 'linework: em andamento', 'sombreado: pontilhismo',
    'material: descartável', 'cicatrização: 14 dias', '',
    'ficha da sessão', 'local do corpo: costela', 'tamanho: 12 cm', 'estilo: traço fino', 'desenho: aprovado',
    'stencil: aplicado', 'agulha: 3RL', 'voltagem: 6.5 V', 'linework: concluído', 'pós-tattoo: explicado',
    'retoque: se precisar', ''
  ];
  const OK = /^(aprovado|aplicado|concluído|em andamento|descartável|explicado)/;
  let W, H, cols = [], tick = 0;
  function line(s, x, y) {
    const i = s.indexOf(':');
    if (i < 0) { ctx.fillStyle = '#a8f0ff'; ctx.fillText(s, x, y); return x + ctx.measureText(s).width; }
    const k = s.slice(0, i + 1), v = s.slice(i + 1);
    ctx.fillStyle = '#9aa1ad'; ctx.fillText(k, x, y);
    const vx = x + ctx.measureText(k).width;
    ctx.fillStyle = OK.test(v.trim()) ? '#8a6bff' : '#ecebe7'; ctx.fillText(v, vx, y);
    return vx + ctx.measureText(v).width;
  }
  function setup() {
    const r = c.getBoundingClientRect(); W = r.width; H = r.height;
    c.width = W * dpr; c.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = FS + 'px "JetBrains Mono",ui-monospace,monospace';
    const n = W > 900 ? 2 : 1, rows = Math.floor((H - 100) / LH);
    cols = [];
    for (let i = 0; i < n; i++) {
      const col = { x: i === 0 ? 24 : W - 330, idx: i * 13, pos: 0, rows, lines: [] };
      if (still) for (let k = 0; k < rows; k++) col.lines.push(SRC[(col.idx + k) % SRC.length]);
      cols.push(col);
    }
    draw();
  }
  function draw() {
    ctx.clearRect(0, 0, W, H);
    for (const col of cols) {
      let y = 90;
      for (const l of col.lines) { line(l, col.x, y); y += LH; }
      if (!still) {
        const ex = line(SRC[col.idx % SRC.length].slice(0, col.pos), col.x, y);
        if ((tick >> 3) % 2) { ctx.fillStyle = '#a8f0ff'; ctx.fillRect(ex + 2, y - 11, 8, 14); }
      }
    }
  }
  function step() {
    tick++;
    if (tick % 3 === 0) {
      for (const col of cols) {
        const t = SRC[col.idx % SRC.length];
        if (++col.pos > t.length + 8) { col.lines.push(t); col.idx++; col.pos = 0; if (col.lines.length >= col.rows) col.lines.shift(); }
      }
      draw();
    }
    requestAnimationFrame(step);
  }
  setup(); if (!still) step();
  let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(setup, 200); });
})();

/* ===== máquinas de tatuar desenhando ===== */
var SHAPES;
(function () {
  const NS = 'http://www.w3.org/2000/svg', still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  SHAPES = {
    dagger: ['M150 24 L170 96 L170 250 L196 264 L196 280 L160 280 L160 340 Q160 362 150 362 Q140 362 140 340 L140 280 L104 280 L104 264 L130 250 L130 96 Z', 'M150 44 L150 246'],
    star: ['M150 110 L172 178 L244 178 L186 220 L208 290 L150 247 L92 290 L114 220 L56 178 L128 178 Z', 'M150 90 A110 110 0 1 1 149.9 90', 'M150 140 A60 60 0 1 1 149.9 140'],
    rose: ['M150 230 C100 230 90 170 140 160 C190 150 210 210 165 232 C125 250 85 205 108 168 C128 136 180 140 190 176', 'M150 234 C150 290 140 330 120 372', 'M146 300 C120 290 100 296 88 312 C112 318 132 316 146 300', 'M148 330 C172 318 192 322 206 338 C182 344 160 344 148 330'],
    swirl: ['M60 340 C20 260 60 150 150 150 C240 150 260 250 200 290 C150 322 100 290 120 240 C135 205 190 215 182 252', 'M150 150 C150 110 170 80 205 70', 'M205 70 C225 64 240 74 242 92']
  };
  document.querySelectorAll('svg.draw').forEach((svg, i) => {
    const art = svg.querySelector('.art'), mach = svg.querySelector('.mach'), names = svg.dataset.shapes.split(',');
    let n = i;
    function run() {
      art.style.opacity = 1; art.innerHTML = '';
      const list = SHAPES[names[n++ % names.length]].map(d => {
        const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); art.appendChild(p);
        const L = p.getTotalLength(); p.style.strokeDasharray = L; p.style.strokeDashoffset = still ? 0 : L; return { p, L };
      });
      if (still) { mach.style.display = 'none'; return; }
      const total = list.reduce((s, o) => s + o.L, 0), dur = Math.max(3800, total * 16), t0 = performance.now();
      (function go(now) {
        const k = Math.min(1, (now - t0) / dur); let at = k * total, tip = null;
        for (const o of list) {
          const d = Math.max(0, Math.min(o.L, at)); o.p.style.strokeDashoffset = o.L - d;
          if (d > 0) tip = o.p.getPointAtLength(d); at -= o.L;
        }
        if (tip) mach.setAttribute('transform', `translate(${tip.x + (Math.random() - .5) * 1.4},${tip.y + (Math.random() - .5) * 1.4})`);
        if (k < 1) requestAnimationFrame(go);
        else setTimeout(() => { art.style.opacity = 0; mach.style.opacity = 0; setTimeout(() => { mach.style.opacity = 1; run(); }, 800); }, 1600);
      })(t0);
    }
    setTimeout(run, i * 900);
  });
})();


/* ===== folha de flash: desenhos de tatuagem e marcas de stencil no fundo ===== */
(function () {
  const f = document.getElementById('flash'); if (!f) return;
  const NS = 'http://www.w3.org/2000/svg';
  const items = [
    ['dagger', 250, 70, -10, .38, 'stencil 15 cm'], ['rose', 700, 50, 12, .36, 'agulha 7RL'],
    ['swirl', 30, 360, -6, .42, 'linework'], ['star', 790, 340, 8, .4, 'geometria 10 cm'],
    ['rose', 470, 470, -14, .3, 'sombreado'], ['dagger', 960, 150, 18, .3, 'fechamento']
  ];
  items.forEach(([name, x, y, rot, s, label]) => {
    const g = document.createElementNS(NS, 'g');
    g.setAttribute('transform', `translate(${x},${y}) rotate(${rot}) scale(${s})`);
    SHAPES[name].forEach(d => { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); g.appendChild(p); });
    const cross = document.createElementNS(NS, 'path'); cross.setAttribute('d', 'M-30 -20h20M-20 -30v20M310 420h20M320 410v20'); cross.setAttribute('class', 'reg'); g.appendChild(cross);
    const t = document.createElementNS(NS, 'text'); t.setAttribute('x', 0); t.setAttribute('y', 450); t.textContent = label; g.appendChild(t);
    f.appendChild(g);
  });
})();


/* ===== acesso ao painel: Ctrl+Alt+T (computador) ou voz "admintatoo" (celular) ===== */
(function () {
  const box = document.getElementById('adminBox'), frame = box.querySelector('iframe');
  function abrir() { frame.src = '/admin.html'; if (!box.open) box.showModal(); }
  box.querySelector('.fechar').onclick = () => box.close();
  box.addEventListener('close', () => { frame.src = 'about:blank'; sessionStorage.removeItem('adm'); carregarGaleria(true); });
  addEventListener('keydown', e => { if (e.ctrlKey && e.altKey && e.code === 'KeyT') { e.preventDefault(); abrir(); } });

  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  const mic = document.getElementById('mic'), dica = document.getElementById('micDica');
  // o microfone aparece em telas de toque (celular/tablet); em teste no PC, abra o site com ?mic na URL
  if (!SR || !(matchMedia('(pointer: coarse)').matches || location.search.includes('mic'))) return;
  mic.hidden = false;
  // o reconhecimento de voz escreve "admin tattoo", "admin tatoo", "ademin tatu"... aceita as variações
  const bate = t => { const n = t.toLowerCase().normalize('NFD').replace(/[^a-z]/g, ''); return n.includes('tat') && /ad(m|em|im)/.test(n); };
  let rec = null;
  function ouvir() {
    if (rec) { rec.stop(); return; }
    rec = new SR(); rec.lang = 'pt-BR'; rec.interimResults = true; rec.maxAlternatives = 5;
    let achou = false;
    mic.classList.add('on'); dica.textContent = 'Ouvindo...'; dica.hidden = false;
    rec.onresult = e => {
      for (const r of e.results) for (let i = 0; i < r.length; i++)
        if (bate(r[i].transcript)) { achou = true; dica.hidden = true; rec.stop(); abrir(); return; }
    };
    rec.onerror = () => { dica.textContent = 'Não consegui usar o microfone.'; };
    rec.onend = () => {
      rec = null; mic.classList.remove('on');
      if (!achou && dica.textContent === 'Ouvindo...') dica.textContent = 'Não entendi. Toque e tente de novo.';
      setTimeout(() => { dica.hidden = true; }, 2500);
    };
    try { rec.start(); } catch (e) { rec = null; mic.classList.remove('on'); }
    setTimeout(() => { if (rec) rec.stop(); }, 8000);
  }
  mic.onclick = ouvir;
})();
