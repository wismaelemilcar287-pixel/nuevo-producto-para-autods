// La página: el teclado 3D, el scroll (Lenis) y el texto por tiempo. main.js descarga este fragmento contando los bytes
// y lo importa al terminar; aquí corre en el nivel superior: primero monta la escena y después abre la página.
import { gsap } from 'gsap';
import Lenis from 'lenis';
import { carga } from './motion/loader.js';
import { createStage, POSE_KEYS } from './three/scene.js';
import { blueprint } from './three/blueprint.js';
import { createTrack } from './motion/track.js';
import { beats } from './motion/beats.js';
import { split, showLines, hideLines } from './motion/split.js';
import { callouts } from './motion/callouts.js';
import { switchHud } from './motion/hud.js';
import { intro, prepareIntro } from './motion/intro.js';
import { digite } from './motion/digite.js';
import { lote } from './motion/lote.js';
import { clock } from './motion/nav.js';

carga.step('app');

const root = document.documentElement;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const hd = new URLSearchParams(location.search).has('hd');
const touch = matchMedia('(pointer: coarse)').matches;
const mobile = () => innerWidth < 760 || innerWidth / innerHeight < 0.8;

// sin scroll mientras la apertura corre (se quita al terminar)
root.classList.add('intro-run');

// ---------- 1. fuentes: la red lenta no las retiene (pasados 6 s, carga.soft)
await Promise.race([
  Promise.all([
    document.fonts.load('800 125% 1em "Archivo Variable"'),
    document.fonts.load('400 11px "Geist Mono Variable"'),
  ]).catch(() => {}),
  carga.soft,
]);
carga.step('fontes');

// ---------- 2. escena (el atlas de leyendas ya necesita la fuente)
const canvas = $('canvas.scene');
const stage = createStage({ canvas, quality: mobile() ? 'low' : 'high', hd, focusKey: 'T' });
const kb = stage.kb;
carga.step('cena');
await stage.compile();
carga.step('shaders');

// ---------- 3. el guion de poses: una pose por punto del scroll
const track = createTrack({
  sections: {
    hero: $('#hero'), mergulho: $('#mergulho'), switch: $('#switch'),
    digite: $('#digite'), lote: $('#lote'), ficha: $('#ficha'),
  },
  mobile,
  reduced,
});
const dudas = $('#dudas');
const nav = $('#nav');
const curtain = $('.curtain');
const countEl = $('.count');
const countStrip = $('.count__strip');
const menu = $('#menu');
const pos = { ficha: 0, dudas: 0 };

function measure() {
  track.resolve();
  pos.ficha = track.ranges.ficha[1];                       // el borde de arriba de la ficha
  pos.dudas = dudas.getBoundingClientRect().top + scrollY; // el negro de las dudas
}
measure();

function applyScroll(y) {
  const p = track.evaluate(y);
  for (const k of POSE_KEYS) stage.pose[k] = p[k];
  stage.setScrollShift(p.shift);
}

// primer cuadro, oculto: las teclas ya están arriba (la apertura las deja caer)
applyScroll(scrollY);
if (!reduced) prepareIntro(stage);
stage.frame(1 / 60);
carga.step('quadro');

// ---------- 4. texto, rótulos y escritura
const one = (el, a = 0, b = 1) => beats([{ el, a, b }]);
const bHeroT = one($('.hero__title-wrap'));
const bHeroS = one($('.hero__sub'));
const bHeroF = one($('.hero__foot'));
const bHeroB = one($('.hero-back__t'));
const bM = beats([
  { el: $('.l02'), a: 0.03, b: 0.34 },   // 02 El toque
  { el: $('.l03'), a: 0.4, b: 0.97 },    // 03 Por dentro
]);
// los cuatro rótulos entran uno a uno (ventanas en el progreso de la sección 02-03)
const CALLOUT_WINDOWS = [[0.5, 0.97], [0.56, 0.97], [0.62, 0.97], [0.68, 0.97]];
const co = callouts({ root: $('.callouts'), svg: $('.callouts__svg'), stage, reduced });
const bSw = one($('.lsw'), 0.3, 0.97);
const hud = switchHud($('.lsw'));
const bDg = one($('.ldg'));
const dg = digite({ root: $('.ldg'), stage, touch });
const bLt = one($('.llo'), 0.28, 0.97);
const setLote = lote($('.llo'));
const bFi = one($('.ficha__t'), 0.5, Infinity);

const footMark = $('.foot__mark');
split(footMark);

clock($$('[data-time]'));

// progreso de una sección sin recortar: <0 antes, >1 después (las ventanas de texto lo necesitan)
const rawP = (name, y) => {
  const [a, b] = track.ranges[name];
  return (y - a) / Math.max(1, b - a);
};

// ---------- 5. Lenis (solo sin movimiento reducido) y el ticker de GSAP
let lenis = null;
if (!reduced) {
  lenis = new Lenis({ lerp: 0.1 });
  gsap.ticker.add((t) => lenis.raf(t * 1000));
}
gsap.ticker.lagSmoothing(0);

// ---------- 6. nav, contador y pie
let navHidden = false;
function updateNav(y, dir) {
  const pill = y > innerHeight * 0.5;
  nav.classList.toggle('is-pill', pill);
  navHidden = pill && dir > 0;   // la píldora se esconde al bajar y vuelve al subir
  nav.classList.toggle('is-hidden', navHidden);
}

let curIdx = -1;
function sectionIndex(y) {
  if (y >= pos.dudas - innerHeight * 0.5) return 7;
  if (y >= pos.ficha) return 6;
  if (y >= track.ranges.lote[0]) return 5;
  if (y >= track.ranges.digite[0]) return 4;
  if (y >= track.ranges.switch[0]) return 3;
  if (y >= track.ranges.mergulho[0]) return rawP('mergulho', y) >= 0.37 ? 2 : 1;
  return 0;
}
function setCount(i) {
  if (i === curIdx) return;
  curIdx = i;
  gsap.to(countStrip, { yPercent: -i * 12.5, duration: 0.7, ease: 'expo.out', overwrite: true });
}

// la línea grande del pie sube desde detrás del borde al entrar; el contador se va
new IntersectionObserver(([e]) => {
  if (e.isIntersecting) showLines(footMark, { dir: 1 });
  else hideLines(footMark, { dir: 1 });
  gsap.to(countEl, { opacity: e.isIntersecting ? 0 : 1, duration: 0.4, overwrite: true });
}, { threshold: 0.01 }).observe($('.foot'));

// ---------- 7. el ciclo de cada cuadro
let lastY = scrollY, dir = 1, revealed = false, tiltOn = false;
let hover = -1;
let lastCurtain = NaN;

gsap.ticker.add((_t, ms) => {
  const y = scrollY;
  if (y !== lastY) { dir = y > lastY ? 1 : -1; lastY = y; }

  applyScroll(y);
  stage.setVisible(pos.dudas - y > 0);         // deja de dibujar cuando las dudas cubren la pantalla
  stage.frame(ms / 1000);

  // la cortina crema sube con el borde de la ficha y se queda cubriéndola hasta su final (la última pantalla de la ficha
  // está toda sobre crema); cuando las dudas llegan, la cortina sale con ellas
  const cy = y < pos.ficha ? pos.ficha - y : y > pos.dudas - innerHeight ? pos.dudas - innerHeight - y : 0;
  if (cy !== lastCurtain) { lastCurtain = cy; curtain.style.transform = `translate3d(0, ${cy}px, 0)`; }

  if (revealed) {
    const yh = y < 4 ? 0 : -1;                 // el hero sale al primer píxel de scroll
    bHeroT.update(yh, dir); bHeroS.update(yh, dir); bHeroF.update(yh, dir); bHeroB.update(yh, dir);

    const pM = rawP('mergulho', y);
    bM.update(pM, dir);
    co.set(pM, dir, CALLOUT_WINDOWS);

    bSw.update(rawP('switch', y), dir);
    hud(stage.pose.press);

    const pD = rawP('digite', y);
    bDg.update(pD, dir);
    dg.setActive(pD >= 0 && pD < 1);

    const pL = rawP('lote', y);
    bLt.update(pL, dir);
    setLote(pL);

    bFi.update(rawP('ficha', y), dir);

    updateNav(y, dir);
    setCount(sectionIndex(y));
  }
  co.update();
});

// ---------- 8. interacción: el cursor inclina el teclado y, en el hero, la tecla bajo el cursor se hunde
addEventListener('pointermove', (e) => {
  if (!tiltOn) return;
  const nx = (e.clientX / innerWidth) * 2 - 1;
  const ny = -(e.clientY / innerHeight) * 2 + 1;
  stage.setTilt(-ny * 0.05, nx * 0.08);
  if (touch || scrollY > innerHeight * 0.3) return;
  const i = stage.pick(nx, ny);
  if (i !== hover) {
    if (hover >= 0) kb.press(hover, 0);
    hover = i;
    if (i >= 0) kb.press(i, 1.5);
  }
});

// ---------- 9. menú y ancla de cada botón (data-go="sección:progreso")
function menuOpen(v) {
  menu.classList.toggle('is-open', v);
  menu.setAttribute('aria-hidden', String(!v));
  $('[data-menu-open]').setAttribute('aria-expanded', String(v));
  if (lenis) (v ? lenis.stop() : lenis.start());
}
function yOf(target) {
  const [name, p] = target.split(':');
  if (name === 'dudas') return dudas.getBoundingClientRect().top + scrollY;
  return track.at(name, Number(p ?? 0));
}
function goTo(target) {
  const y = yOf(target);
  if (lenis) lenis.scrollTo(y, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
  else scrollTo({ top: y, behavior: 'auto' });
}
document.addEventListener('click', (e) => {
  const open = e.target.closest('[data-menu-open]');
  if (open) { menuOpen(true); return; }
  if (e.target.closest('[data-menu-close]')) { menuOpen(false); return; }
  const a = e.target.closest('[data-go]');
  if (!a) return;
  e.preventDefault();
  menuOpen(false);
  goTo(a.dataset.go);
});
addEventListener('keydown', (e) => { if (e.key === 'Escape') menuOpen(false); });

addEventListener('resize', () => { stage.resize(); measure(); });

// ---------- 10. la carga, la apertura y el paso al hero
function reveal() {
  revealed = true;
  tiltOn = !touch;
  root.classList.remove('intro-run');
  nav.classList.add('is-on');
  // la última pose de la apertura se dibuja de nuevo: que no quede el cuadro con las teclas todavía arriba
  stage.kb.markDirty();
  stage.invalidate();
}

const introEl = $('.intro');
await carga.ready;

if (reduced) {
  // sin apertura: el plano se enciende, la pantalla de carga sale por fundido y la página ya está montada
  canvas.style.opacity = '1';
  reveal();
  carga.dissolve(0.5);
} else if (root.classList.contains('no-intro')) {
  // failsafe de 20 s: la página abre sin la apertura
  canvas.style.opacity = '1';
  reveal();
} else {
  // el plano se acuesta hasta el hero y se posa sobre los switches; después caen las teclas
  await carga.handoff(blueprint(stage, carga.plan));
  carga.fade(0.5);
  intro({ el: introEl, stage, reduced: false, onReveal: reveal, delay: 0, lead: 0.05, fade: 0.6 });
}
