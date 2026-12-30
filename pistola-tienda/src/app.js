// Orquesta la página: carga → 3D → guion de scroll (track) → textos por tiempo (beats) → rótulos (callouts) → cabezales.
import { gsap } from 'gsap';
import Lenis from 'lenis';
import { carga } from './motion/loader.js';
import { createStage, POSE_KEYS } from './three/scene.js';
import { HEADS } from './three/scrubber.js';
import { createTrack } from './motion/track.js';
import { beats } from './motion/beats.js';
import { callouts } from './motion/callouts.js';
import { showLines } from './motion/split.js';
import { dropParts } from './motion/intro.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = () => innerWidth < 760 || innerWidth / innerHeight < 0.8;
const root = document.documentElement;
const SECTIONS = ['hero', 'giro', 'dentro', 'cabezal', 'prueba', 'base', 'ficha', 'dudas'];

carga.step('app');
await Promise.all([
  document.fonts.load('800 100px "Archivo Variable"'),
  document.fonts.load('400 11px "Geist Mono Variable"'),
]);
carga.step('fontes');

const hd = new URLSearchParams(location.search).has('hd');
const canvas = $('#stage');
const stage = createStage({ canvas, quality: mobile() ? 'low' : 'high', hd });
const model = stage.kb;
carga.step('cena');
await stage.compile();
carga.step('shaders');
stage.frame(1);
carga.step('quadro');

const sections = Object.fromEntries(SECTIONS.map((n) => [n, document.getElementById(n)]));
const track = createTrack({ sections, mobile, reduced });
track.resolve();

// textos por tiempo: cada bloque tiene su ventana [a, b) en el progreso de su sección
const beatsBy = {};
for (const sec of ['giro', 'dentro', 'cabezal', 'prueba', 'base']) {
  beatsBy[sec] = beats(
    $$(`[data-beat][data-sec="${sec}"]`).map((el) => ({ el, a: +el.dataset.a, b: +el.dataset.b })),
    { reduced },
  );
}

// rótulos de la vista explosionada (orden del DOM: cabezal, motor, batería, USB)
const cal = callouts({ root: sections.dentro, svg: $('#callouts'), stage, reduced });
const CAL_WIN = [[0.45, 0.66], [0.52, 0.74], [0.6, 0.8], [0.7, 0.92]];

// ---------- cabezales: por scroll en la sección 04 y por toque en la 05
const headLis = $$('.heads li'), picks = $$('.pick button'), useEl = $('#head-use'), nEl = $('#head-n');
let headNow = -1, lastPick = -1e9, lastAuto = 0;
function setHead(i, { animate = true } = {}) {
  if (i === headNow) return;
  headNow = i;
  model.showHead(i);
  if (animate && !reduced) {
    gsap.fromTo(model.heads[i].scale, { x: 0.8, y: 0.8, z: 0.8 }, {
      x: 1, y: 1, z: 1, duration: 0.8, ease: 'expo.out', overwrite: true, onUpdate: () => stage.invalidate(),
    });
  }
  headLis.forEach((li, k) => li.classList.toggle('is-on', k === i));
  picks.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
  nEl.textContent = String(i + 1).padStart(2, '0');
  useEl.textContent = HEADS[i].use;
  stage.invalidate();
}
setHead(0, { animate: false });
const inView = (name) => { const p = track.progress(name); return p > 0 && p < 1; };
picks.forEach((b, i) => b.addEventListener('click', () => { lastPick = performance.now(); setHead(i); }));
addEventListener('keydown', (e) => {
  if (/^[1-5]$/.test(e.key) && inView('prueba')) { lastPick = performance.now(); setHead(+e.key - 1); }
});

// ---------- nav, contador, reloj, hero
const heroInner = $('#hero .hero__inner');
const counterN = $('#counter-n'), counterBox = $('.counter'), nav = $('#nav');
let lastY = scrollY, navY = scrollY, lastCounter = '', heroOut = false;
const clockEl = $('#clock');
const clockFmt = new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', hour: '2-digit', minute: '2-digit', hour12: false });
const clock = () => { clockEl.textContent = `${clockFmt.format(new Date())} CDMX | UTC−6`; };
clock();
setInterval(clock, 20000);

let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.1 });
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
for (const a of $$('a[href^="#"]')) {
  a.addEventListener('click', (e) => {
    const t = document.querySelector(a.getAttribute('href'));
    if (!t) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(t, { offset: 0 });
    else t.scrollIntoView({ behavior: 'smooth' });
  });
}

// ---------- bucle: una sola pasada por cuadro
let introDone = false;
function update(dt) {
  const y = scrollY;
  const out = track.evaluate(y);
  for (const k of POSE_KEYS) stage.pose[k] = out[k];
  const dir = y >= lastY ? 1 : -1;
  lastY = y;

  if (introDone) {
    for (const sec in beatsBy) beatsBy[sec].update(track.progress(sec, y), dir);
    cal.set(track.progress('dentro', y), dir, CAL_WIN);
    cal.update();
    // la sección 04 cambia de cabezal con el scroll; fuera de ella (en la 05) manda el toque
    const pc = track.progress('cabezal', y);
    if (pc > 0 && pc < 1) setHead(Math.min(HEADS.length - 1, Math.floor(pc * HEADS.length)));
    // la 05 se muestra sola si nadie toca durante 6 s
    const now = performance.now();
    if (!reduced && inView('prueba') && now - lastPick > 6000 && now - lastAuto > 2200) {
      lastAuto = now;
      setHead((headNow + 1) % HEADS.length);
    }
  }

  // el texto del hero sale al primer desplazamiento y vuelve arriba del todo
  if ((y > 8) !== heroOut) {
    heroOut = y > 8;
    gsap.to(heroInner, { autoAlpha: heroOut ? 0 : 1, yPercent: heroOut ? -12 : 0, duration: 0.4, ease: heroOut ? 'power3.in' : 'expo.out', overwrite: true });
  }
  // nav: se oculta al bajar y vuelve al subir
  if (Math.abs(y - navY) > 6) {
    nav.classList.toggle('is-hidden', y > navY && y > innerHeight * 0.8);
    navY = y;
  }
  // contador de sección (01 a 08); desaparece en el pie
  let idx = 0;
  SECTIONS.forEach((n, i) => { if (track.ranges[n] && y + innerHeight * 0.5 >= track.ranges[n][0]) idx = i; });
  const num = String(idx + 1).padStart(2, '0');
  if (num !== lastCounter) { counterN.textContent = num; lastCounter = num; }
  counterBox.style.display = idx === SECTIONS.length - 1 ? 'none' : '';
  // el 3D se apaga cuando las dudas ya lo cubren
  stage.setVisible(y < track.ranges.dudas[0]);
  stage.frame(dt);
}
gsap.ticker.add((t, dtMs) => update(Math.min(dtMs / 1000, 1 / 30)));

addEventListener('resize', () => { stage.resize(); track.resolve(); });
addEventListener('pointermove', (e) => {
  if (introDone && !reduced) stage.setTilt((e.clientX / innerWidth - 0.5) * 0.5, (e.clientY / innerHeight - 0.5) * 0.35);
});

// ---------- apertura: la carga se va y las piezas caen a su sitio
await carga.ready;
const skip = reduced || root.classList.contains('no-intro');
if (reduced) carga.dissolve(0.5);
else { carga.handoff(); carga.fade(0.6); }
gsap.to(canvas, { opacity: 1, duration: skip ? 0 : 0.9, ease: 'power2.out' });
await dropParts(model, {
  skip,
  invalidate: () => stage.invalidate(),
  count: (n) => { $('.intro__n').textContent = String(n).padStart(2, '0'); },
});
document.querySelector('.intro')?.remove();
introDone = true;

// el título y el texto del hero suben por su máscara
$$('#hero [data-split]').forEach((el, i) => showLines(el, { delay: 0.15 + i * 0.12, instant: reduced }));
