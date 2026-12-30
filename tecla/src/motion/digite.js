// Pruébalo: con la sección en pantalla, cada tecla de tu teclado hunde la tecla del mismo lugar en el 3D y la letra
// aparece en la línea escrita. En el celular, tocar una tecla del 3D hace lo mismo; si nadie escribe, escribe solo.
import { KEYS, byCode } from '../three/layout.js';

const PHRASE = 'cada tecla en su lugar';
const charOf = (k) => (k.code === 'Space' ? ' ' : k.label.length === 1 ? k.label.toLowerCase() : null);
const byChar = new Map(KEYS.filter((k) => charOf(k)).map((k) => [charOf(k), k]));

export function digite({ root, stage, touch }) {
  const txt = root.querySelector('.typed__txt');
  const tapsEl = root.querySelector('.taps');
  const wpmEl = root.querySelector('.wpm');
  let active = false, taps = 0, text = '', lastUser = 0, typing = false;
  const stamps = [];
  const held = new Map();
  const kb = stage.kb;

  function render() {
    txt.textContent = text.slice(-26);
    tapsEl.textContent = String(taps).padStart(4, '0');
    const now = performance.now();
    while (stamps.length && now - stamps[0] > 8000) stamps.shift();
    const wpm = stamps.length > 2 ? Math.round((stamps.length / 5) / ((now - stamps[0]) / 60000)) : 0;
    wpmEl.textContent = String(Math.min(wpm, 199)).padStart(2, '0');
  }
  function hit(k, ch, down = true) {
    kb.press(k.i, down ? 4 : 0);
    if (!down) return;
    taps++;
    stamps.push(performance.now());
    if (k.code === 'Backspace') text = text.slice(0, -1);
    else if (k.code === 'Enter' || k.code === 'Escape') text = '';
    else if (ch) text += ch;
    render();
  }

  addEventListener('keydown', (e) => {
    if (!active || e.metaKey || e.ctrlKey) return;
    const k = byCode.get(e.code);
    if (!k) return;
    // el espacio y las flechas desplazan la página, a menos que la persona esté escribiendo
    const recent = performance.now() - lastUser < 4000;
    if ((e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Tab') && !recent) return;
    if (e.code === 'Space' || e.code.startsWith('Arrow') || e.code === 'Tab' || e.code === 'Backspace' || e.code === "Quote" || e.code === 'Slash') e.preventDefault();
    lastUser = performance.now();
    stopDemo();
    if (held.get(e.code)) return; // repetición del sistema
    held.set(e.code, true);
    hit(k, e.key.length === 1 ? e.key : null);
  });
  addEventListener('keyup', (e) => {
    held.delete(e.code);
    const k = byCode.get(e.code);
    if (k) kb.press(k.i, 0);
  });
  addEventListener('blur', () => { held.clear(); KEYS.forEach((k) => kb.press(k.i, 0)); });

  // toque: la tecla debajo del dedo
  addEventListener('pointerdown', (e) => {
    if (!active || e.pointerType === 'mouse') return;
    const i = stage.pick((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    if (i < 0) return;
    lastUser = performance.now();
    stopDemo();
    const k = KEYS[i];
    hit(k, charOf(k));
    setTimeout(() => kb.press(i, 0), 140);
  });
  if (!touch) {
    addEventListener('mousedown', (e) => {
      if (!active) return;
      const i = stage.pick((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
      if (i < 0) return;
      lastUser = performance.now();
      const k = KEYS[i];
      hit(k, charOf(k));
      const up = () => { kb.press(i, 0); removeEventListener('mouseup', up); };
      addEventListener('mouseup', up);
    });
  }

  // escritura automática (celular, o quien no escribió nada en algunos segundos)
  let demoTimer = null, demoIdx = 0;
  function stopDemo() { clearTimeout(demoTimer); demoTimer = null; typing = false; }
  function demoStep() {
    if (!active) return stopDemo();
    if (demoIdx >= PHRASE.length) {
      demoTimer = setTimeout(() => { text = ''; render(); demoIdx = 0; demoStep(); }, 2600);
      return;
    }
    const ch = PHRASE[demoIdx++];
    const k = byChar.get(ch);
    if (k) { hit(k, ch); setTimeout(() => kb.press(k.i, 0), 95); }
    demoTimer = setTimeout(demoStep, ch === ' ' ? 220 : 95 + Math.random() * 90);
  }
  function maybeDemo() {
    if (!active || typing || performance.now() - lastUser < 6000) return;
    typing = true;
    text = ''; demoIdx = 0; render();
    demoTimer = setTimeout(demoStep, 500);
  }
  setInterval(maybeDemo, 1000);

  return {
    setActive(v) {
      if (v === active) return;
      active = v;
      if (!v) { stopDemo(); held.clear(); KEYS.forEach((k) => kb.press(k.i, 0)); }
      else if (touch) setTimeout(maybeDemo, 900);
    },
    get active() { return active; },
  };
}
