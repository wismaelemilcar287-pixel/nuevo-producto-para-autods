// Geometrías hechas en código: keycap esculpida (pared inclinada, hombro redondeado, parte de arriba con una leve
// concavidad esférica), perilla moleteada y rectángulos redondeados para la placa, la PCB y el case.
import * as THREE from 'three';

/** puntos de un rectángulo redondeado (anillo), siempre con la misma cantidad: 4 esquinas × (cs + 1) */
function ring(hx, hz, r, cz, y, cs, out) {
  const corners = [[hx - r, hz - r, 0], [-(hx - r), hz - r, 90], [-(hx - r), -(hz - r), 180], [hx - r, -(hz - r), 270]];
  for (const [cx, czz, a0] of corners) {
    for (let s = 0; s <= cs; s++) {
      const a = THREE.MathUtils.degToRad(a0 + (90 * s) / cs);
      out.push(cx + Math.cos(a) * r, y, cz + czz + Math.sin(a) * r);
    }
  }
}

/**
 * Keycap con perfil propio: base w × d, altura h, parte de arriba retraída y desplazada hacia atrás,
 * hombro con radio f y concavidad esférica de profundidad dish arriba.
 */
export function keycapGeometry(w, d, { h = 8.4, inset = 2.7, back = 0.7, f = 1.3, dish = 0.55, cs = 4, capRings = 5 } = {}) {
  const pos = [];
  const levels = [];
  const hx0 = w / 2, hz0 = d / 2;
  const hxS = hx0 - inset, hzS = hz0 - inset; // tamaño al comienzo del hombro
  // pared: base → comienzo del hombro
  levels.push({ hx: hx0, hz: hz0, r: 1.5, cz: 0, y: 0 });
  levels.push({ hx: hx0 - inset * 0.12, hz: hz0 - inset * 0.12, r: 1.6, cz: -back * 0.12, y: 1.2 });
  levels.push({ hx: hxS + f * 0.15, hz: hzS + f * 0.15, r: 2.2, cz: -back, y: h - f });
  // hombro: cuarto de círculo hacia adentro
  const fs = 4;
  for (let s = 1; s <= fs; s++) {
    const t = (s / fs) * Math.PI / 2;
    levels.push({ hx: hxS - f * (1 - Math.cos(t)) + f * 0.15 * Math.cos(t), hz: hzS - f * (1 - Math.cos(t)) + f * 0.15 * Math.cos(t), r: 2.2 - 0.3 * Math.sin(t), cz: -back, y: h - f + f * Math.sin(t) });
  }
  const top = levels[levels.length - 1];
  // concavidad: anillos concéntricos hasta el centro
  for (let k = 1; k <= capRings; k++) {
    const s = 1 - k / (capRings + 0.6);
    levels.push({ hx: top.hx * s, hz: top.hz * s, r: Math.max(top.r * s, 0.25), cz: -back, y: h - dish * (1 - s * s) });
  }
  const M = 4 * (cs + 1);
  for (const l of levels) ring(l.hx, l.hz, l.r, l.cz, l.y, cs, pos);
  const idx = [];
  for (let l = 0; l < levels.length - 1; l++) {
    for (let i = 0; i < M; i++) {
      const a = l * M + i, b = l * M + ((i + 1) % M), c = (l + 1) * M + i, e = (l + 1) * M + ((i + 1) % M);
      idx.push(a, c, b, b, c, e);
    }
  }
  // centro de la parte de arriba
  const center = pos.length / 3;
  pos.push(0, h - dish, -back);
  const last = (levels.length - 1) * M;
  for (let i = 0; i < M; i++) idx.push(last + i, center, last + ((i + 1) % M));
  // fondo (anillo duplicado para que la arista quede viva)
  const b0 = pos.length / 3;
  ring(hx0, hz0, 1.5, 0, 0, cs, pos);
  const bc = pos.length / 3;
  pos.push(0, 0, 0);
  for (let i = 0; i < M; i++) idx.push(b0 + i, b0 + ((i + 1) % M), bc);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.userData = { h, dish, back, topHx: top.hx, topHz: top.hz };
  return g;
}

/** plano de la leyenda con la misma concavidad de la parte de arriba de la keycap 1u (queda 0.06 mm por encima) */
export function legendGeometry(size, keycap) {
  const g = new THREE.PlaneGeometry(size, size, 6, 6);
  g.rotateX(-Math.PI / 2);
  const { h, dish, back, topHx, topHz } = keycap.userData;
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const s = Math.min(1, Math.hypot(x / topHx, z / topHz));
    p.setY(i, h - dish * (1 - s * s) + 0.07);
    p.setZ(i, z - back);
  }
  g.computeVertexNormals();
  return g;
}

/** perilla giratoria: perfil torneado con chaflanes y moleteado en la franja del medio */
export function knobGeometry({ r = 9.5, h = 13, ridges = 72, depth = 0.32, segs = ridges * 4 } = {}) {
  const prof = [
    [0, 0], [r - 0.6, 0], [r, 0.6], [r, h - 1.6], [r - 1.0, h - 0.4], [r - 1.6, h], [0, h],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  // densifica la pared para que el moleteado tenga vértices
  const pts = [];
  for (let i = 0; i < prof.length - 1; i++) {
    const a = prof[i], b = prof[i + 1];
    const n = i === 2 ? 10 : 1;
    for (let k = 0; k < n; k++) pts.push(a.clone().lerp(b, k / n));
  }
  pts.push(prof[prof.length - 1]);
  const g = new THREE.LatheGeometry(pts, segs);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const rr = Math.hypot(x, z);
    if (rr < r - 0.05 || y < 1.2 || y > h - 2.0) continue;
    const a = Math.atan2(z, x);
    const u = (((a / (Math.PI * 2)) * ridges) % 1 + 1) % 1;
    const saw = 1 - Math.abs(u - 0.5) * 2; // 0..1 triangular
    const k = (r - depth * saw) / rr;
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  g.computeVertexNormals();
  return g;
}

/** Shape de rectángulo redondeado centrado (x, y del Shape = x, −z del mundo después del rotateX(−90°)) */
export function roundedRectShape(w, d, r, ShapeClass = THREE.Shape) {
  const s = new ShapeClass();
  const x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r);
  s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d);
  s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

/** rectángulo redondeado con arcos de verdad (absarc), para orificios y contornos que se ven de cerca */
export function arcRect(cx, cy, w, d, r, path) {
  const x0 = cx - w / 2, y0 = cy - d / 2, x1 = cx + w / 2, y1 = cy + d / 2;
  path.moveTo(x0 + r, y0);
  path.lineTo(x1 - r, y0);
  path.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0, false);
  path.lineTo(x1, y1 - r);
  path.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2, false);
  path.lineTo(x0 + r, y1);
  path.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI, false);
  path.lineTo(x0, y0 + r);
  path.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5, false);
  return path;
}

/** extrusión acostada en el plano XZ, subiendo en Y a partir de y0 */
export function extrudeFlat(shape, depth, opts = {}, y0 = 0) {
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 8, ...opts });
  g.rotateX(-Math.PI / 2);
  g.translate(0, y0, 0);
  return g;
}
