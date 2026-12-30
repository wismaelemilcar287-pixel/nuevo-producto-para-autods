// Texturas dibujadas en canvas: leyendas, PCB, grabado del fondo, placa, tapa de la perilla,
// granallado del aluminio y sombra de contacto. Nada de imagen externa.
import * as THREE from 'three';
import { KEYS, U, W_MM, D_MM } from './layout.js';

const FONT = '"Archivo Variable", "Archivo", system-ui, sans-serif';
const MONO = '"Geist Mono Variable", "Geist Mono", ui-monospace, monospace';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}
function tex(c, { srgb = true, repeat = false, aniso = 4 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  return t;
}

// ---------- leyendas: una celda por tecla, glifo blanco (el color viene de la instancia)
export const ATLAS = { cols: 10, rows: 8, cell: 128 };

function arrow(ctx, dir, cx, cy, s) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate({ '↑': 0, '→': Math.PI / 2, '↓': Math.PI, '←': -Math.PI / 2 }[dir]);
  ctx.lineWidth = s * 0.11; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(0, s * 0.42); ctx.lineTo(0, -s * 0.4);
  ctx.moveTo(-s * 0.28, -s * 0.12); ctx.lineTo(0, -s * 0.42); ctx.lineTo(s * 0.28, -s * 0.12);
  ctx.stroke();
  ctx.restore();
}

export function legendAtlas() {
  const { cols, rows, cell } = ATLAS;
  const [c, ctx] = canvas(cols * cell, rows * cell);
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  KEYS.forEach((k, i) => {
    const cx = (i % cols) * cell + cell / 2;
    const cy = Math.floor(i / cols) * cell + cell / 2;
    const l = k.label;
    if (!l) return;
    if ('↑↓←→'.includes(l)) return arrow(ctx, l, cx, cy, cell * 0.36);
    if (k.top) {
      ctx.font = `500 ${cell * 0.25}px ${FONT}`;
      ctx.fillText(k.top, cx, cy - cell * 0.17);
      ctx.fillText(l, cx, cy + cell * 0.17);
      return;
    }
    const word = l.length > 2;
    ctx.font = word ? `500 ${cell * 0.2}px ${FONT}` : `500 ${cell * 0.34}px ${FONT}`;
    if (l.startsWith('F') && l.length > 1) ctx.font = `500 ${cell * 0.22}px ${FONT}`;
    ctx.fillText(l, cx, cy + (word ? 0 : cell * 0.01));
    // relieve de posición en la F y en la J
    if (l === 'F' || l === 'J') ctx.fillRect(cx - cell * 0.09, cy + cell * 0.24, cell * 0.18, cell * 0.03);
  });
  return tex(c, { aniso: 8 });
}

// ---------- PCB: verde oscuro, pistas, serigrafía y pads dorados
export function pcbTexture(w, d) {
  const S = 6; // px por mm
  const [c, ctx] = canvas(Math.round(w * S), Math.round(d * S));
  const X = (mm) => (mm + w / 2) * S, Z = (mm) => (mm + d / 2) * S;
  ctx.fillStyle = '#0b2b1d'; ctx.fillRect(0, 0, c.width, c.height);
  // pistas: líneas en L entre puntos vecinos
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  ctx.strokeStyle = '#174a32'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const a = KEYS[Math.floor(rnd() * KEYS.length)], b = KEYS[Math.floor(rnd() * KEYS.length)];
    const ox = (rnd() - 0.5) * 8, oz = (rnd() - 0.5) * 8;
    ctx.beginPath();
    ctx.moveTo(X(a.x + ox), Z(a.z + oz));
    ctx.lineTo(X(b.x + ox), Z(a.z + oz));
    ctx.lineTo(X(b.x + ox), Z(b.z + oz));
    ctx.stroke();
  }
  ctx.strokeStyle = '#1d5a3d'; ctx.lineWidth = 2.4;
  for (let i = 0; i < 40; i++) {
    const z = Z((rnd() - 0.5) * d * 0.9);
    ctx.beginPath(); ctx.moveTo(X(-w / 2 + 6), z); ctx.lineTo(X(w / 2 - 6), z + (rnd() - 0.5) * 30); ctx.stroke();
  }
  // footprints de los switches: contorno de serigrafía, pads y orificios
  for (const k of KEYS) {
    const x = X(k.x), z = Z(k.z);
    ctx.strokeStyle = 'rgba(230,236,226,0.55)'; ctx.lineWidth = 1.4;
    ctx.strokeRect(x - 7 * S, z - 7 * S, 14 * S, 14 * S);
    ctx.fillStyle = '#c9a45a';
    for (const [px, pz] of [[-3.8, -2.5], [2.5, -5]]) {
      ctx.beginPath(); ctx.arc(x + px * S, z + pz * S, 1.6 * S, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = '#071a11';
    ctx.beginPath(); ctx.arc(x, z, 2 * S, 0, Math.PI * 2); ctx.fill();
  }
  // vías
  ctx.fillStyle = '#b89650';
  for (let i = 0; i < 500; i++) { ctx.beginPath(); ctx.arc(rnd() * c.width, rnd() * c.height, 1.4, 0, Math.PI * 2); ctx.fill(); }
  // serigrafía
  ctx.fillStyle = 'rgba(232,238,228,0.75)';
  ctx.font = `500 ${4.2 * S}px ${MONO}`;
  ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  ctx.fillText('TECLA° 75 · REV 3 · 2026', X(-w / 2 + 8), Z(d / 2 - 4));
  ctx.textAlign = 'right';
  ctx.fillText('HOT-SWAP · USB-C · BT 5.3', X(w / 2 - 8), Z(d / 2 - 4));
  return tex(c, { aniso: 8 });
}

// ---------- fondo del case: grabado láser
export function engravingTexture(w, d) {
  const S = 5;
  const [c, ctx] = canvas(Math.round(w * S), Math.round(d * S));
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#fff';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `500 ${4.2 * S}px ${MONO}`;
  ctx.save();
  ctx.translate(c.width / 2, c.height / 2);
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${0.6 * S}px`;
  ctx.fillText('TECLA° · LOTE 03 · Nº 128/300 · MAQUINADO EN MONTERREY, NL', 0, 0);
  ctx.font = `500 ${2.4 * S}px ${MONO}`;
  ctx.fillText('MODELO T75 · 5 V ⎓ 1 A · HECHO EN MÉXICO', 0, 7 * S);
  ctx.restore();
  return tex(c, { srgb: false, aniso: 8 });
}

// ---------- placa de la columna de la derecha: nombre grabado en vertical
export function badgeTexture() {
  const [c, ctx] = canvas(128, 512);
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, 128, 512);
  ctx.save();
  ctx.translate(64, 256); ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `800 54px ${FONT}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = '2px';
  ctx.fillText('TECLA°', 0, 2);
  ctx.restore();
  return tex(c, { srgb: false, aniso: 8 });
}

// ---------- tapa de la perilla: cepillado concéntrico
export function knobTopTexture() {
  const [c, ctx] = canvas(256, 256);
  ctx.fillStyle = '#7a7d82'; ctx.fillRect(0, 0, 256, 256);
  for (let r = 2; r < 128; r += 1) {
    const v = 110 + Math.floor(Math.random() * 40);
    ctx.strokeStyle = `rgb(${v},${v},${v + 4})`;
    ctx.beginPath(); ctx.arc(128, 128, r, 0, Math.PI * 2); ctx.stroke();
  }
  return tex(c, { srgb: false });
}

// ---------- granallado: ruido fino para la rugosidad del aluminio y del PBT
export function noiseTexture(size = 256, lo = 0.75, hi = 1) {
  const [c, ctx] = canvas(size, size);
  const img = ctx.createImageData(size, size);
  for (let i = 0; i < size * size; i++) {
    const v = Math.round((lo + Math.random() * (hi - lo)) * 255);
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return tex(c, { srgb: false, repeat: true });
}

// ---------- sombra de contacto: rectángulo redondeado desenfocado (sirve en el celular sin shadow map)
export function contactShadow(w, d) {
  const pad = 60, S = 2;
  const [c, ctx] = canvas(Math.round((w + pad * 2) * S), Math.round((d + pad * 2) * S));
  ctx.filter = `blur(${14 * S}px)`;
  ctx.fillStyle = 'rgba(0,0,0,0.9)';
  const r = 10 * S;
  const x = pad * S, y = pad * S, ww = w * S, hh = d * S;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x, y, ww, hh, r) : ctx.rect(x, y, ww, hh);
  ctx.fill();
  ctx.filter = `blur(${3 * S}px)`;
  ctx.beginPath();
  ctx.roundRect ? ctx.roundRect(x + 6 * S, y + 6 * S, ww - 12 * S, hh - 12 * S, r) : ctx.rect(x, y, ww, hh);
  ctx.fill();
  const t = tex(c, { srgb: false });
  t.userData = { w: w + pad * 2, d: d + pad * 2 };
  return t;
}

// ---------- brillo bajo las teclas: huecos claros entre las keycaps, más fuertes cerca de los bordes
export function glowTexture() {
  const S = 2;
  const w = W_MM + 8, d = D_MM + 8;
  const [c, ctx] = canvas(Math.round(w * S), Math.round(d * S));
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.filter = `blur(${2.2 * S}px)`;
  ctx.fillStyle = '#fff';
  for (const k of KEYS) {
    const x = (k.x + w / 2) * S, z = (k.z + d / 2) * S;
    const kw = (k.w * U - 2) * S, kd = (U - 2) * S;
    ctx.globalAlpha = 0.9;
    ctx.fillRect(x - kw / 2, z - kd / 2, kw, kd);
  }
  ctx.globalAlpha = 1;
  return tex(c, { srgb: false });
}
