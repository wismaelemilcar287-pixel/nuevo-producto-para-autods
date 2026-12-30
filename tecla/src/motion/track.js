// El plano continuo: una lista de poses del escenario 3D fijas a puntos del scroll. Entre dos poses, la cámara,
// la separación de las capas, la tecla suelta y el giro del teclado se interpolan por la posición de la página
// (Lenis ya suaviza el scroll; aquí no entra ningún resorte). Desplazarse hacia arriba deshace exactamente el camino.
import { BASE_POSE, POSE_KEYS } from '../three/scene.js';
import { KEYS } from '../three/layout.js';

const T = KEYS.find((k) => k.label === 'T');
// objetivo del primer plano en el switch de la T (coordenadas del pivote: la parte de arriba de las keycaps queda en ~y 16)
const TX = T.x, TZ = T.z;

const io = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // cúbica de entrada y salida
const outQ = (t) => 1 - Math.pow(1 - t, 3);
const inQ = (t) => t * t * t;
const lin = (t) => t;
const EASES = { io, out: outQ, in: inQ, lin };

// [sección, progreso, pose, pose en el celular, curva hasta aquí]
// progreso: sección fija → 0 cuando su borde superior llega al borde superior de la pantalla, 1 cuando su final llega
// al final; hero → 0..1 por su propia altura; ficha → 0 cuando su borde superior entra por abajo, 1 cuando llega arriba.
const FRAMES = [
  ['hero', 0, { az: 31, el: 33, dist: 640, tx: 4, ty: 0, tz: 6, fov: 26, sx: 0.115, sy: 0.085, tilt: 1 },
    { az: 24, el: 56, dist: 430, sx: -0.035, sy: 0.02 }],
  ['hero', 0.5, { tilt: 0.6 }, {}],
  // 02 el toque: la cámara baja hasta rozar las teclas (mitad de abajo); la frase entra en el negro de arriba
  ['mergulho', 0.12, { az: 16, el: 11, dist: 215, tx: -70, ty: 4, tz: 34, fov: 24, sx: -0.1, sy: -0.25, tilt: 0 },
    { az: 20, el: 14, dist: 120, tx: -40, ty: 6, tz: 30, sx: 0, sy: -0.3 }, 'io'],
  ['mergulho', 0.27, { az: 24, el: 10, dist: 205, tx: -20, ty: 4, tz: 30 },
    { az: 26, el: 13, dist: 116, tx: -10, ty: 6, tz: 28, sy: -0.3 }, 'lin'],
  // 03 por dentro: abre el plano mientras las capas ya se sueltan
  ['mergulho', 0.37, { az: 29, el: 24, dist: 900, tx: 0, ty: 46, tz: 0, fov: 26, sx: 0.05, sy: -0.06, ex: 0.42 },
    { az: 33, el: 27, dist: 820, ty: 60, sx: 0.08, sy: -0.03 }, 'io'],
  ['mergulho', 0.5, { az: 34, el: 24, dist: 940, ty: 78, ex: 1, sx: 0.05, sy: -0.07 },
    { az: 36, el: 26, dist: 820, ty: 92, sx: 0.08, sy: -0.04 }, 'io'],
  // lectura de los rótulos: el modelo nunca se detiene — órbita lenta de ~9°, se acerca 6% y las capas todavía se separan 14%
  ['mergulho', 0.86, { az: 43, el: 26, dist: 885, ty: 86, ex: 1.14 },
    { az: 45, el: 28, dist: 775, ty: 100, ex: 1.14 }, 'lin'],
  // 04 el switch: se recompone sumergiéndose directo en la T; las vecinas se apagan, la keycap sube, el vástago baja
  ['switch', 0.16, { az: 32, el: 34, dist: 140, tx: TX, ty: 12, tz: TZ, fov: 22, sx: -0.19, sy: -0.02, ex: 0, focus: 1, glow: 0 },
    { az: 32, el: 36, dist: 140, sx: 0, sy: 0.03 }, 'io'],
  ['switch', 0.34, { az: 36, el: 27, dist: 170, ty: 28, lift: 1 },
    { az: 36, el: 28, dist: 160, ty: 28, sy: 0.03 }, 'io'],
  ['switch', 0.44, { az: 37 }, {}, 'lin'],
  ['switch', 0.66, { az: 41, el: 28, press: 1 }, {}, 'lin'],
  ['switch', 0.9, { az: 45, el: 27 }, {}, 'lin'],
  ['switch', 1, { az: 30, el: 32, dist: 560, tx: 0, ty: 0, tz: 0, fov: 26, sx: 0, sy: 0, lift: 0, press: 0, focus: 0, glow: 0.6 },
    { az: 30, el: 34, dist: 520, sy: 0 }, 'io'],
  // 05 pruébalo: desde arriba, plano
  ['digite', 0.24, { az: 0, el: 89, dist: 590, sy: -0.17, fov: 24, glow: 0.42 },
    { az: 0, el: 89, dist: 740, sy: -0.02 }, 'io'],
  ['digite', 1, { dist: 640 }, { dist: 790 }, 'lin'],
  // 06 el lote: se voltea panza arriba
  ['lote', 0.3, { az: 20, el: 46, dist: 760, sx: 0.17, sy: 0.03, flip: 180, spin: -12, fov: 26, glow: 0 },
    { az: 22, el: 46, dist: 620, sx: 0, sy: -0.06, flip: 180, spin: -10 }, 'io'],
  ['lote', 1, { spin: 8, az: 30 }, { spin: 6 }, 'lin'],
  // 07 ficha: se endereza (completa la vuelta), se encoge y queda arriba a la derecha del título
  ['ficha', 1, { az: 30, el: 40, dist: 1000, sx: 0.2, sy: 0.04, flip: 360, spin: 0, fov: 26, glow: 1 },
    { az: 32, el: 42, dist: 700, sx: 0, sy: 0.22, flip: 360, spin: 0 }, 'io'],
];

export function createTrack({ sections, mobile, reduced }) {
  // poses completas (cada una hereda lo que la anterior no dijo)
  const desk = [], mob = [];
  let pd = { ...BASE_POSE }, pm = { ...BASE_POSE };
  for (const [, , p, m] of FRAMES) {
    pd = { ...pd, ...p };
    pm = { ...pm, ...p, ...m };
    desk.push(pd); mob.push(pm);
  }
  let ys = FRAMES.map(() => 0);
  const ranges = {};

  function resolve() {
    const vh = innerHeight;
    for (const [name, el] of Object.entries(sections)) {
      const top = el.getBoundingClientRect().top + scrollY;
      const h = el.offsetHeight;
      if (name === 'hero') ranges[name] = [0, h];
      else if (name === 'ficha') ranges[name] = [top - vh, top];
      else ranges[name] = [top, top + h - vh];
    }
    ys = FRAMES.map(([name, p]) => { const [a, b] = ranges[name]; return a + (b - a) * p; });
  }

  const out = { ...BASE_POSE };
  /** pose del scroll y; devuelve también cuánto pasó del último cuadro (la ficha desplaza el teclado con ella) */
  function evaluate(y) {
    const P = mobile() ? mob : desk;
    let i = 0;
    while (i < ys.length - 1 && y >= ys[i + 1]) i++;
    let a = P[i], b = P[Math.min(i + 1, P.length - 1)], t = 0;
    if (y <= ys[0]) { a = b = P[0]; }
    else if (i >= ys.length - 1) { a = b = P[P.length - 1]; }
    else {
      t = (y - ys[i]) / Math.max(1, ys[i + 1] - ys[i]);
      t = EASES[FRAMES[i + 1][4] ?? 'io'](Math.min(1, Math.max(0, t)));
      if (reduced) t = t < 0.5 ? 0 : 1;
    }
    for (const k of POSE_KEYS) out[k] = a[k] + (b[k] - a[k]) * t;
    out.shift = Math.max(0, y - ys[ys.length - 1]);
    return out;
  }

  /** progreso 0..1 de una sección */
  const progress = (name, y = scrollY) => {
    const [a, b] = ranges[name];
    return Math.min(1, Math.max(0, (y - a) / Math.max(1, b - a)));
  };
  /** posición de scroll de un progreso de sección (anclas del menú) */
  const at = (name, p) => { const [a, b] = ranges[name]; return a + (b - a) * p; };

  return { resolve, evaluate, progress, at, ranges };
}
