// Pantalla de carga: el plano del cepillo visto desde arriba, en líneas (carcasa, motor, anillo, cabezal y tapa; el mango
// en trazo de puntos), con cotas de dibujo y las ocho piezas que se encienden a medida que avanza la carga. El contador
// muestra los KB que de verdad llegaron: el fragmento del 3D se descarga aquí, por stream, y luego se importa (sale del
// caché). Progreso: 85% bytes y 15% montar la escena. Sin gsap ni three: este módulo va en el fragmento de entrada.
// ?hd: espera todo, sin límite. Red lenta: pasados SOFT s, las fuentes dejan de retener (el 3D retiene siempre).
const MIN = 0.6;          // s: con el caché caliente el barrido todavía ocurre, sin parpadear
const SOFT = 6;           // s
const STEPS = ['app', 'fontes', 'cena', 'shaders', 'quadro'];
const BYTES_W = 0.85;
const PIECES = 8;         // piezas del cuerpo (carcasa, motor, anillo, tapa, mango, base, batería, placa)
const ZC = 5.5;           // centro del plano en z (mm)
const INK = '242,240,235', GLOW = '207,224,255', MUTED = '143,141,136';
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const outE = (t) => 1 - Math.pow(1 - t, 4);

const q = new URLSearchParams(location.search);
export const carga = createLoader({ hd: q.has('hd'), reduced: matchMedia('(prefers-reduced-motion: reduce)').matches });

function createLoader({ hd, reduced }) {
  const root = document.documentElement;
  const el = document.querySelector('.intro');
  const cv = el.querySelector('.intro__plate');
  const ctx = cv.getContext('2d');
  const countEl = el.querySelector('.intro__count');
  const kbEl = el.querySelector('.intro__kb'), totEl = el.querySelector('.intro__tot');
  const [lineKb, lineKeys] = el.querySelectorAll('.intro__line');
  if (hd) el.querySelector('.intro__hd').hidden = false;

  // qué medir: el manifiesto lo escribe el build (vite.config.js); en el dev no hay, y el contador suma lo que llegó
  let manifest = [];
  try { manifest = JSON.parse(document.getElementById('carga')?.textContent || '[]'); } catch {}
  const files = manifest.map((f) => ({ ...f, got: 0 }));
  const total = files.reduce((a, f) => a + f.b, 0);
  const byPath = new Map(files.filter((f) => f.k !== 'js').map((f) => [new URL(f.u, location.href).pathname, f]));
  let devBytes = 0;
  const seen = (list) => {
    for (const e of list) {
      const f = byPath.get(new URL(e.name).pathname);
      if (f) f.got = f.b;
      if (!total) devBytes += e.decodedBodySize || 0;
    }
  };
  seen(performance.getEntriesByType('resource'));
  const po = new PerformanceObserver((l) => seen(l.getEntries()));
  po.observe({ type: 'resource' });
  const loaded = () => files.reduce((a, f) => a + f.got, 0);

  async function pull(f) {
    try {
      const r = await fetch(f.u);
      if (!r.ok || !r.body) throw new Error(r.status);
      const rd = r.body.getReader();
      for (;;) {
        const { done, value } = await rd.read();
        if (done) break;
        f.got = Math.min(f.b, f.got + value.byteLength);
      }
    } catch { /* el import de abajo descarga de nuevo, sin progreso */ }
    f.got = f.b;
  }

  const steps = new Set();
  const t0 = performance.now();
  let softDone;
  const soft = hd ? new Promise(() => {}) : new Promise((r) => (softDone = r));
  if (!hd) setTimeout(softDone, SOFT * 1000);

  // plano (mm → px): x a la derecha, z hacia el frente (abajo en pantalla)
  const plan = { cx: 0, cy: 0, s: 1 };
  let VW = 1, VH = 1, dpr = 1, narrow = false;
  function layout() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    VW = cv.clientWidth || innerWidth;
    VH = cv.clientHeight || innerHeight;
    cv.width = Math.round(VW * dpr);
    cv.height = Math.round(VH * dpr);
    narrow = VW < 760 || VW / VH < 0.8;
    plan.s = Math.min((VH * 0.5) / 210, (VW * (narrow ? 0.6 : 0.26)) / 72);
    plan.cx = VW / 2;
    plan.cy = VH * (narrow ? 0.42 : 0.46);
  }
  layout();
  const P = (x, z) => [plan.cx + x * plan.s, plan.cy + (z - ZC) * plan.s];

  // contornos en mm (el centro del motor es el origen; los del cabezal y la tapa, sus posiciones en z)
  const rrect = (w, d, r, cx = 0, cz = 0, n = 6) => {
    const pts = [];
    const cs = [[w / 2 - r, d / 2 - r, 0], [-w / 2 + r, d / 2 - r, 90], [-w / 2 + r, -d / 2 + r, 180], [w / 2 - r, -d / 2 + r, 270]];
    for (const [x, z, a0] of cs) for (let i = 0; i <= n; i++) { const a = ((a0 + (90 * i) / n) * Math.PI) / 180; pts.push([cx + x + r * Math.cos(a), cz + z + r * Math.sin(a)]); }
    return pts;
  };
  const circle = (x, z, r, n = 32) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i / n) * Math.PI * 2), z + r * Math.sin((i / n) * Math.PI * 2)]);
  const shell = rrect(60, 110, 14);
  const knob = rrect(72, 16, 6, 0, -63);
  const ring = rrect(62, 9, 3, 0, 59.5);
  const heads = rrect(52, 34, 16, 0, 81);
  const handle = circle(0, -10, 22);
  const core = rrect(40, 90, 10);

  const lit = new Float32Array(PIECES);
  const pieceX = (k) => (k - (PIECES - 1) / 2) * 12;

  // ---------- dibujo
  function poly(pts, close, dash) {
    if (dash <= 0.001) return;
    ctx.beginPath();
    let len = 0, px = 0, py = 0;
    pts.forEach(([x, z], i) => {
      const [sx, sy] = P(x, z);
      if (i) { ctx.lineTo(sx, sy); len += Math.hypot(sx - px, sy - py); } else ctx.moveTo(sx, sy);
      px = sx; py = sy;
    });
    if (close) ctx.closePath();
    ctx.setLineDash(dash < 1 ? [len * dash, len * 2] : []);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  const label = (text, x, y, align, rot = 0) => {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.textAlign = align;
    ctx.fillText(text, 0, 0);
    ctx.restore();
  };
  // cotas y leyendas (desaparecen cuando el plano está completo)
  function cotas(a) {
    if (a <= 0) return;
    const fs = narrow ? 9 : 10.5;
    ctx.font = `400 ${fs}px "Geist Mono Variable", ui-monospace, monospace`;
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${fs * 0.1}px`;
    ctx.textBaseline = 'middle';
    ctx.strokeStyle = `rgba(${INK},${0.16 * a})`;
    ctx.fillStyle = `rgba(${MUTED},${a})`;
    const [hx0, hz] = P(-30, -98), [hx1] = P(30, -98);
    const [vx, vz0] = P(64, -71), [, vz1] = P(64, 98);
    const midH = (hx0 + hx1) / 2, midV = (vz0 + vz1) / 2;
    ctx.beginPath();
    ctx.moveTo(hx0, hz); ctx.lineTo(hx1, hz);
    ctx.moveTo(hx0, hz - 4); ctx.lineTo(hx0, hz + 4); ctx.moveTo(hx1, hz - 4); ctx.lineTo(hx1, hz + 4);
    ctx.moveTo(vx, vz0); ctx.lineTo(vx, vz1);
    ctx.moveTo(vx - 4, vz0); ctx.lineTo(vx + 4, vz0); ctx.moveTo(vx - 4, vz1); ctx.lineTo(vx + 4, vz1);
    ctx.stroke();
    label('173 mm', midH, hz - 12, 'center');
    label('233 mm', vx + 12, midV, 'center', -Math.PI / 2);
    ctx.textBaseline = 'top';
    const [lx, lz] = P(-30, 136), [rx] = P(30, 136);
    label(`ÓRBITA° · CEPILLO GIRATORIO · ${PIECES} PIEZAS`, lx, lz, 'left');
    if (!narrow) label('VISTA SUPERIOR', rx, lz, 'right');
  }

  function draw(a, drawIn, cot) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, VW, VH);
    if (a <= 0) return;
    ctx.globalAlpha = a;
    ctx.lineWidth = 1;
    ctx.lineJoin = 'round';
    cotas(cot * clamp(drawIn * 1.4 - 0.4));
    ctx.strokeStyle = `rgba(${INK},0.34)`;
    poly(shell, true, outE(drawIn));
    ctx.strokeStyle = `rgba(${INK},0.22)`;
    poly(knob, true, outE(clamp(drawIn * 1.3 - 0.1)));
    poly(ring, true, outE(clamp(drawIn * 1.5 - 0.2)));
    poly(heads, true, outE(clamp(drawIn * 1.6 - 0.3)));
    ctx.strokeStyle = `rgba(${INK},0.18)`;
    poly(core, true, outE(clamp(drawIn * 1.2 - 0.2)));
    ctx.strokeStyle = `rgba(${INK},0.14)`;
    ctx.setLineDash([3, 4]);
    poly(handle, true, outE(clamp(drawIn * 1.2 - 0.2)));
    ctx.setLineDash([]);
    // las ocho piezas de la fila: se encienden en orden de izquierda a derecha, como el barrido de la apertura
    for (let k = 0; k < PIECES; k++) {
      const ap = reduced ? 1 : clamp(drawIn * 1.8 - k * 0.1);
      if (ap <= 0) continue;
      const x = pieceX(k), z = 124, s = 4;
      const l = lit[k];
      ctx.beginPath();
      [[-s, -s], [s, -s], [s, s], [-s, s]].forEach(([dx, dz], j) => { const [sx, sy] = P(x + dx, z + dz); j ? ctx.lineTo(sx, sy) : ctx.moveTo(sx, sy); });
      ctx.closePath();
      if (l > 0.01) { ctx.fillStyle = `rgba(${GLOW},${0.16 * l * ap})`; ctx.fill(); }
      ctx.strokeStyle = l > 0.01 ? `rgba(${GLOW},${(0.25 + 0.5 * l) * ap})` : `rgba(${INK},${0.22 * ap})`;
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  // ---------- bucle
  let shown = 0, kbShown = 0, lastKb = '', lastTot = '', raf = 0, readyDone, fontsIn = false, fade = null;
  const ready = new Promise((r) => (readyDone = r));
  document.fonts.load('400 11px "Geist Mono Variable"').then(() => { fontsIn = true; });
  setTimeout(() => (fontsIn = true), 900);
  let countShown = false;

  function tick(now) {
    raf = requestAnimationFrame(tick);
    if (root.classList.contains('no-intro')) { stop(); readyDone(); return; }
    const t = (now - t0) / 1000;
    const cap = reduced ? 1 : clamp(t / MIN);
    const stepsP = steps.size / STEPS.length;
    const allSteps = steps.size === STEPS.length;
    const giveUp = !hd && t > SOFT && allSteps; // red lenta: las fuentes que faltan ya no retienen
    const bytes = total ? (giveUp ? 1 : loaded() / total) : 1;
    const real = total ? BYTES_W * bytes + (1 - BYTES_W) * stepsP : stepsP;
    const target = Math.min(real, cap);
    shown += (target - shown) * (reduced ? 1 : 0.25);
    if (target >= 1 && shown > 0.985) shown = 1;
    const n = shown * PIECES;
    for (let j = 0; j < PIECES; j++) {
      const want = j < Math.floor(n + 1e-6) ? 1 : 0;
      lit[j] += (want - lit[j]) * (reduced ? 1 : 0.3);
    }
    // contador: KB que llegaron (en el dev, sin manifiesto, lo que sumó el Resource Timing)
    const tot = total || devBytes;
    const kbT = total ? Math.min(loaded(), total * cap) : devBytes;
    kbShown += (kbT - kbShown) * (reduced ? 1 : 0.3);
    if (shown === 1) kbShown = kbT;
    const a = String(Math.round(kbShown / 1024)).padStart(4, '0'), b = String(Math.round(tot / 1024)).padStart(4, '0');
    if (a !== lastKb) { kbEl.textContent = a; lastKb = a; }
    if (b !== lastTot) { totEl.textContent = b; lastTot = b; }
    if (fontsIn && !countShown) { countShown = true; countEl.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? 0 : 500, easing: 'ease-out' }); countEl.style.opacity = 1; }

    const drawIn = reduced ? 1 : clamp(t / 0.55);
    let alpha = 1;
    if (fade) {
      alpha = 1 - clamp((now - fade.t0) / 1000 / fade.d);
      if (alpha <= 0) { draw(0); stop(); fade.res(); return; }
    }
    draw(alpha, drawIn, 1);
    if (shown === 1 && t >= MIN) readyDone();
  }
  raf = requestAnimationFrame(tick);
  const onResize = () => layout();
  addEventListener('resize', onResize);
  function stop() { cancelAnimationFrame(raf); po.disconnect(); removeEventListener('resize', onResize); cv.remove(); }

  return {
    plan,
    soft,
    ready,
    step(name) { steps.add(name); },
    /** descarga los fragmentos de JS del manifiesto contando los bytes y luego importa (del caché) */
    load(importer) { return Promise.all(files.filter((f) => f.k === 'js').map(pull)).then(importer); },
    /** la pantalla se va: el contador rueda de KB a piezas (la segunda línea entra desde abajo) */
    handoff() {
      root.classList.remove('is-loading');
      el.classList.remove('is-loading');
      lineKb.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-140%)' }], { duration: 420, easing: 'cubic-bezier(.32,0,.67,0)', fill: 'forwards' });
      lineKeys.animate([{ transform: 'translateY(140%)' }, { transform: 'translateY(0)' }], { duration: 950, delay: 300, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'both' });
    },
    /** las líneas del plano desaparecen mientras el 3D aparece por debajo */
    fade(d = 0.7) { return new Promise((res) => (fade = { t0: performance.now(), d, res })); },
    /** prefers-reduced-motion: la pantalla entera sale por fundido */
    dissolve(d = 0.5) {
      root.classList.remove('is-loading');
      return el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: d * 1000, easing: 'ease', fill: 'forwards' }).finished.then(() => { stop(); el.remove(); });
    },
  };
}
