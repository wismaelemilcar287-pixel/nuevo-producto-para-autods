// El plano continuo: una lista de poses del escenario 3D fijas a puntos del scroll. Entre dos poses, la cámara, la
// separación de las piezas, el volteo y el giro se interpolan por la posición de la página (Lenis ya suaviza el scroll;
// aquí no entra ningún resorte). Desplazarse hacia arriba deshace exactamente el camino.
import { BASE_POSE, POSE_KEYS } from '../three/scene.js';

const io = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2); // cúbica de entrada y salida
const outQ = (t) => 1 - Math.pow(1 - t, 3);
const inQ = (t) => t * t * t;
const lin = (t) => t;
const EASES = { io, out: outQ, in: inQ, lin };

// [sección, progreso, pose de escritorio, pose de celular, curva hasta aquí]
// progreso: sección fija → 0 cuando su borde superior llega arriba, 1 cuando su final llega al final de la pantalla;
// hero → 0..1 por su propia altura; ficha → 0 cuando su borde superior entra por abajo, 1 cuando llega arriba.
const FRAMES = [
  // 01 hero: tres cuartos a la derecha del título
  ['hero', 0, { az: 34, el: 30, dist: 690, tx: 0, ty: -6, tz: 0, fov: 26, sx: 0.13, sy: 0.0, tilt: 1 },
    { az: 26, el: 36, dist: 500, ty: -4, sx: 0, sy: 0.21, tilt: 1 }],
  ['hero', 0.5, { tilt: 0.6 }, { tilt: 0.6 }],
  // 02 el giro: la cámara baja hasta el cabezal; el producto a la izquierda, el texto a la derecha
  ['giro', 0, { az: 10, el: 8, dist: 400, tx: 0, ty: 50, tz: 62, fov: 24, sx: -0.14, sy: 0.03, tilt: 0 },
    { az: 12, el: 10, dist: 380, ty: 100, tz: 62, sx: 0, sy: 0.16 }, 'io'],
  ['giro', 0.55, { az: 40, el: 14, dist: 380, tx: 0, ty: 36, tz: 20 },
    { az: 40, el: 16, dist: 400, ty: 70, tz: 20, sx: 0, sy: 0.12 }, 'io'],
  ['giro', 1, { az: 75, el: 20, dist: 470, tx: 0, ty: 22, tz: 0, sx: -0.14 },
    { az: 75, el: 20, dist: 500, ty: 50, tz: 0, sx: 0, sy: 0.12 }, 'io'],
  // 03 por dentro: las piezas se separan mientras la cámara se abre
  ['dentro', 0.25, { az: 28, el: 20, dist: 600, tx: 0, ty: -10, tz: 0, fov: 26, sx: 0.12, sy: 0, ex: 0 },
    { az: 28, el: 20, dist: 700, ty: -10, tz: 0, sx: 0, sy: 0.1, ex: 0 }, 'io'],
  ['dentro', 0.55, { az: 34, el: 22, dist: 780, ty: -14, ex: 1 },
    { az: 34, el: 22, dist: 820, ty: -12, ex: 1, sx: 0, sy: 0.04 }, 'io'],
  // lectura de los rótulos: la órbita nunca se detiene
  ['dentro', 1, { az: 46, el: 26, dist: 800, ex: 1.1 }, { az: 46, el: 26, dist: 880, ex: 1.1 }, 'lin'],
  // 04 cabezales: de frente, el cabezal a la derecha; gira
  ['cabezal', 0, { az: 0, el: 8, dist: 400, tx: 0, ty: 56, tz: 66, fov: 24, sx: 0.2, sy: 0.0, ex: 0 },
    { az: 0, el: 8, dist: 420, tx: 0, ty: 56, tz: 66, sx: 0, sy: 0.12, ex: 0 }, 'io'],
  ['cabezal', 1, { az: 24, el: 14, dist: 400, ty: 56, tz: 66, spin: 40 }, { az: 24, el: 14, dist: 440, ty: 56, tz: 66, spin: 40, sx: 0, sy: 0.1 }, 'lin'],
  // 05 pruébalo: desde arriba, plano
  ['prueba', 0, { az: 0, el: 89, dist: 520, tx: 0, ty: 0, tz: 0, fov: 24, sx: 0.2, sy: -0.02, spin: 0, flip: 0 },
    { az: 0, el: 89, dist: 560, sx: 0, sy: -0.1, spin: 0 }, 'io'],
  ['prueba', 1, { spin: 40 }, { spin: 40 }, 'lin'],
  // 06 la base: panza arriba
  ['base', 0.4, { az: 18, el: 36, dist: 520, tx: 0, ty: 0, tz: 0, fov: 26, flip: 180, spin: -10, sx: 0.18, sy: 0 },
    { az: 18, el: 36, dist: 560, flip: 180, spin: -10, sx: 0, sy: 0.1 }, 'io'],
  ['base', 1, { spin: 12, az: 26 }, { spin: 12, az: 26 }, 'lin'],
  // 07 ficha: se endereza (completa la vuelta), se encoge y queda arriba a la derecha
  ['ficha', 1, { az: 30, el: 24, dist: 780, flip: 360, spin: 0, sx: 0.22, sy: 0.12, scale: 0.8 },
    { az: 30, el: 24, dist: 900, flip: 360, spin: 0, sx: 0, sy: 0.36, scale: 0.55 }, 'io'],
];

export function createTrack({ sections, mobile, reduced }) {
  // poses completas (cada una hereda lo que la anterior no dijo)
  const desk = [], mob = [];
  let pd = { ...BASE_POSE }, pm = { ...BASE_POSE };
  for (const [, , p, m] of FRAMES) {
    pd = { ...pd, ...p };
    pm = { ...pm, ...p, ...m };
    desk.push(pd);
    mob.push(pm);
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
  /** pose del scroll y */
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
    return out;
  }

  /** progreso 0..1 de una sección */
  const progress = (name, y = scrollY) => {
    const [a, b] = ranges[name];
    return Math.min(1, Math.max(0, (y - a) / Math.max(1, b - a)));
  };

  return { resolve, evaluate, progress, ranges };
}
