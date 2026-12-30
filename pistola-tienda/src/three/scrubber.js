// El cepillo giratorio, hecho en código (sin modelos descargados). Unidades en mm, Y hacia arriba. El motor va a lo largo
// del eje Z con el cabezal mirando a +Z; el mango baja desde el motor en −Y. setExplode(ex) separa las piezas (0 armado,
// 1 por dentro) y el cabezal activo gira sobre su propio eje. Las medidas son de dibujo: no son las del producto real.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { labelTexture } from './textures.js';

export const HEADS = [
  { id: 'alambre', name: 'Alambre de acero', use: 'Sarro, óxido y grasa pegada en superficies duras.' },
  { id: 'nailon', name: 'Nailon', use: 'Azulejo, juntas y piso.' },
  { id: 'microfibra', name: 'Microfibra', use: 'Vidrio, tinas y superficies que no deben rayarse.' },
  { id: 'esponja', name: 'Esponja', use: 'Platos, cocina y superficies de todos los días.' },
  { id: 'abrasiva', name: 'Esponja abrasiva', use: 'Cocción pegada y manchas secas.' },
];

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const HEAD_BASE = V(0, 0, 64);                                  // cara de acople, en el anillo frontal
const rowPos = (i) => V((i - 2) * 66, 0, 128);                  // vista por dentro: los cinco en fila
const SPIN = 5;                                                 // rad/s del cabezal activo

// rótulos de la vista explosionada: [punto armado, punto por dentro]
const ANCHORS = {
  cabezal: [V(0, 22, 72), V(0, 40, 128)],
  motor: [V(0, 31, 10), V(0, 21, -10)],
  bateria: [V(-18, -100, -10), V(-76, -104, -10)],
  usb: [V(0, -161, -10), V(0, -206, -10)],
};

const M = {
  white: new THREE.MeshPhysicalMaterial({ color: '#ecebe6', roughness: 0.34, clearcoat: 0.5, clearcoatRoughness: 0.3 }),
  grey: new THREE.MeshStandardMaterial({ color: '#7b8088', roughness: 0.42, metalness: 0.55 }),
  dark: new THREE.MeshStandardMaterial({ color: '#25272b', roughness: 0.5, metalness: 0.2 }),
  copper: new THREE.MeshStandardMaterial({ color: '#b5784a', roughness: 0.38, metalness: 0.85 }),
  cell: new THREE.MeshStandardMaterial({ color: '#34506f', roughness: 0.4, metalness: 0.5 }),
  pcb: new THREE.MeshStandardMaterial({ color: '#1d5538', roughness: 0.6, metalness: 0.1 }),
  nylon: new THREE.MeshStandardMaterial({ color: '#f5f2ea', roughness: 0.75 }),
  sponge: new THREE.MeshStandardMaterial({ color: '#f0c23a', roughness: 0.95 }),
  pad: new THREE.MeshStandardMaterial({ color: '#2f7d4a', roughness: 0.9 }),
  fluff: new THREE.MeshStandardMaterial({ color: '#efede7', roughness: 1 }),
  wire: new THREE.MeshStandardMaterial({ color: '#b9c0c8', roughness: 0.32, metalness: 1 }),
};

// ruido determinista por posición: los vértices coincidentes reciben el mismo desplazamiento (sin grietas)
const hash = (x, y, z) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };

function lumpy(radius, detail, amp) {
  let g = new THREE.IcosahedronGeometry(radius, detail);
  g.deleteAttribute('normal');
  g.deleteAttribute('uv');
  g = mergeVertices(g);
  const p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 1 + ((hash(Math.round(v.x * 2), Math.round(v.y * 2), Math.round(v.z * 2)) - 0.5) * amp) / radius;
    p.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  g.computeVertexNormals();
  return g;
}

// perfil de revolución con las puntas redondeadas (eje Y, de 0 a h)
function profile(r, h, rr, seg = 10) {
  const pts = [V(0, 0, 0)];
  const cx = r - rr;
  for (let i = 0; i <= seg; i++) { const a = -Math.PI / 2 + (Math.PI / 2) * (i / seg); pts.push(new THREE.Vector2(cx + rr * Math.cos(a), rr + rr * Math.sin(a))); }
  for (let i = 0; i <= seg; i++) { const a = (Math.PI / 2) * (i / seg); pts.push(new THREE.Vector2(cx + rr * Math.cos(a), h - rr + rr * Math.sin(a))); }
  pts.push(new THREE.Vector2(0, h));
  return pts;
}
const lathe = (r, h, rr, seg = 64) => new THREE.LatheGeometry(profile(r, h, rr), seg);
const mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; return m; };
const turn = (m) => { m.rotation.x = Math.PI / 2; return m; };   // eje Y → eje Z

// cerdas de nailon: anillos concéntricos de cilindros finos que salen de la base hacia +Z
function bristles() {
  const geo = new THREE.CylinderGeometry(0.55, 0.55, 12, 5);
  const pts = [];
  for (const r of [6, 11, 16, 21, 25]) {
    const n = Math.round((2 * Math.PI * r) / 2.6);
    for (let j = 0; j < n; j++) { const a = (j / n) * Math.PI * 2 + (r % 3) * 0.21; pts.push([r * Math.cos(a), r * Math.sin(a)]); }
  }
  const im = new THREE.InstancedMesh(geo, M.nylon, pts.length);
  const d = new THREE.Object3D();
  d.rotation.x = Math.PI / 2;
  pts.forEach(([x, y], k) => { d.position.set(x, y, 12); d.updateMatrix(); im.setMatrixAt(k, d.matrix); });
  im.castShadow = true;
  return im;
}

function makeHead(i) {
  const g = new THREE.Group();
  const add = (m) => { g.add(m); return m; };
  add(turn(mesh(new THREE.CylinderGeometry(8, 8, 12, 32), M.grey, 0, 0, -5)));   // vástago
  switch (HEADS[i].id) {
    case 'alambre': {
      add(turn(mesh(lathe(26, 4, 1.5), M.grey)));
      add(mesh(lumpy(22, 5, 2.4), M.wire, 0, 0, 18)).scale.z = 0.75;
      break;
    }
    case 'nailon': {
      add(turn(mesh(lathe(26, 6, 2), M.nylon)));
      add(bristles());
      break;
    }
    case 'microfibra': {
      add(turn(mesh(lathe(26, 4, 1.5), M.grey)));
      add(mesh(lumpy(24, 5, 3.4), M.fluff, 0, 0, 18)).scale.z = 0.8;
      break;
    }
    case 'esponja': {
      add(turn(mesh(lathe(26, 16, 5), M.sponge)));
      break;
    }
    default: {
      add(turn(mesh(lathe(26, 13, 5), M.sponge)));
      add(turn(mesh(lathe(25, 4, 1.5), M.pad, 0, 0, 13)));
    }
  }
  return g;
}

export function buildScrubber() {
  const root = new THREE.Group();
  root.position.y = 62;                       // el centro del producto queda en el pivote de la escena
  const parts = [];
  // cada pieza es un grupo en el origen; setExplode la desplaza por su dirección y su distancia
  const part = (name, dir, dist, kids) => {
    const g = new THREE.Group();
    g.name = name;
    g.userData = { dir, dist, drop: 300 };
    kids.forEach((k) => g.add(k));
    root.add(g);
    parts.push(g);
    return g;
  };

  // etiqueta de la marca en el costado del motor (la cara +X)
  const label = mesh(
    new THREE.PlaneGeometry(56, 14),
    new THREE.MeshStandardMaterial({ map: labelTexture('ÓRBITA°'), transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }),
    30.6, 0, -8,
  );
  label.rotation.y = Math.PI / 2;
  label.castShadow = false;

  const button = turn(mesh(new THREE.CylinderGeometry(8, 8, 4, 40), M.dark, 0, -62, 13));
  const usb = mesh(new THREE.BoxGeometry(10, 3, 5), M.dark, 0, -161, -10);
  const chips = [mesh(new THREE.BoxGeometry(6, 1.2, 6), M.dark, -5, -93.4, -14), mesh(new THREE.BoxGeometry(5, 1.2, 5), M.dark, 5, -93.4, -4)];

  part('carcasa', V(0, 1, 0), 56, [turn(mesh(lathe(30, 110, 14), M.white, 0, 0, -55)), label]);
  part('motor', V(0, 0, 0), 0, [turn(mesh(lathe(20, 90, 9), M.copper, 0, 0, -45))]);
  part('anillo', V(0, 0, 1), 34, [turn(mesh(lathe(31, 9, 3), M.grey, 0, 0, 55))]);
  part('tapa', V(0, 0, -1), 60, [turn(mesh(lathe(36, 16, 6), M.grey, 0, 0, -71))]);
  part('mango', V(1, 0, 0), 36, [mesh(lathe(22, 130, 10), M.white, 0, -150, -10), button]);
  part('base', V(0, -1, 0), 44, [mesh(lathe(24, 10, 4), M.grey, 0, -160, -10), usb]);
  part('bateria', V(-1, 0, 0), 60, [mesh(lathe(15, 100, 7), M.cell, 0, -140, -10)]);
  part('placa', V(1, 0, 0), 80, [mesh(new THREE.BoxGeometry(24, 1.6, 32), M.pcb, 0, -95, -10), ...chips]);

  // cabezales: cada uno con su propio grupo; el activo es el único visible salvo en la vista por dentro
  const headsRoot = new THREE.Group();
  root.add(headsRoot);
  const heads = HEADS.map((_, i) => { const g = makeHead(i); g.position.copy(HEAD_BASE); g.visible = i === 0; headsRoot.add(g); return g; });

  const anchors = {};
  for (const [name, [a0, a1]] of Object.entries(ANCHORS)) {
    const obj = new THREE.Object3D();
    root.add(obj);
    anchors[name] = { obj, a0, a1 };
  }

  let headIdx = 0, ex = 0;
  const model = {
    root, parts, heads,
    get headIdx() { return headIdx; },
    apply() {
      for (const g of parts) { const u = g.userData; g.position.copy(u.dir).multiplyScalar(u.dist * ex); g.position.y += u.drop; }
      heads.forEach((h, i) => { h.position.lerpVectors(HEAD_BASE, rowPos(i), ex); h.visible = i === headIdx || ex > 0.02; });
      for (const a of Object.values(anchors)) a.obj.position.lerpVectors(a.a0, a.a1, ex);
    },
    setExplode(v) { ex = v; model.apply(); },
    showHead(i) { headIdx = i; model.apply(); },
    spin(dt) { heads[headIdx].rotation.z += dt * SPIN; },
    anchorWorld(name, out) { return anchors[name].obj.getWorldPosition(out); },
  };
  model.apply();
  return model;
}
