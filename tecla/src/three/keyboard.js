// El teclado entero en geometría de código, en capas que se separan (vista explosionada):
// case → batería → PCB → placa de acero → switches → keycaps (con leyendas, perilla y placa del nombre).
// Unidad: milímetro. y = 0 es el fondo del case.
import * as THREE from 'three';
import { KEYS, KNOB, BADGE, U, W_MM, D_MM, CASE, SWITCH_TOP, byLabel } from './layout.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { keycapGeometry, legendGeometry, knobGeometry, arcRect, extrudeFlat } from './geometry.js';
import { legendAtlas, ATLAS, pcbTexture, engravingTexture, badgeTexture, knobTopTexture, noiseTexture, contactShadow, glowTexture } from './textures.js';

// alturas con todo armado (mm)
export const H = {
  case: 21, slab: 3.5, battery: 4, pcb: 11, plate: 16, plateT: 1.0,
  hsgBottom: 12.6, hsgMid: 17, hsgTop: SWITCH_TOP, stemTop: 26.6, cap: 22.8, knob: 22.4,
};
// cuánto sube cada capa en la vista explosionada (ex = 1)
export const EXPLODE = { battery: 40, pcb: 40, plate: 74, switches: 112, caps: 160 };
export const TRAVEL = 4; // recorrido del switch (mm)

const COLORS = {
  cream: new THREE.Color('#ddd6c6'), dark: new THREE.Color('#1c1d20'),
  legendOnCream: new THREE.Color('#6c675d'), legendOnDark: new THREE.Color('#bdb8ad'),
};

// ---------- realce de foco: oscurece lo que está lejos de un punto (la tecla del primer plano del switch)
export const FOCUS = { uFocus: { value: 0 }, uFocusPos: { value: new THREE.Vector3() }, uFocusR: { value: new THREE.Vector2(9, 30) } };

function patch(mat, { cells = false } = {}) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, FOCUS);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vFocusW;\n${cells ? 'attribute vec2 aCell;\nuniform vec2 uCell;' : ''}`)
      .replace('#include <project_vertex>', `#include <project_vertex>
        vec4 fw = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          fw = instanceMatrix * fw;
        #endif
        vFocusW = (modelMatrix * fw).xyz;`);
    if (cells) {
      sh.uniforms.uCell = { value: new THREE.Vector2(1 / ATLAS.cols, 1 / ATLAS.rows) };
      sh.vertexShader = sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv = vMapUv * uCell + aCell;');
    }
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFocusW;\nuniform float uFocus;\nuniform vec3 uFocusPos;\nuniform vec2 uFocusR;')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>
        // distancia solo en el plano: la keycap suelta, allá arriba, sigue encendida
        float fk = smoothstep(uFocusR.y, uFocusR.x, distance(vFocusW.xz, uFocusPos.xz));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.039, 0.039, 0.043), uFocus * (1.0 - fk));`);
  };
  mat.customProgramCacheKey = () => (cells ? 'focus-cells' : 'focus');
  return mat;
}

export function buildKeyboard({ quality = 'high', renderer }) {
  const hi = quality !== 'low';
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const root = new THREE.Group();
  root.name = 'teclado';
  const layer = (name) => { const g = new THREE.Group(); g.name = name; root.add(g); return g; };
  const L = {
    case: layer('case'), battery: layer('bateria'), pcb: layer('pcb'),
    plate: layer('placa'), switches: layer('switches'), caps: layer('keycaps'),
  };
  const shadowy = (m, cast = true, receive = true) => { m.castShadow = cast; m.receiveShadow = receive; return m; };

  const noise = noiseTexture(256, 0.82, 1);
  noise.repeat.set(6, 6);
  const fine = noiseTexture(128, 0.5, 1);
  fine.repeat.set(1, 1);

  // ---------- materiales
  const M = {
    alu: patch(new THREE.MeshStandardMaterial({ color: '#5d6066', metalness: 0.88, roughness: 0.44, roughnessMap: noise, envMapIntensity: 1.1 })),
    aluDark: patch(new THREE.MeshStandardMaterial({ color: '#2a2c30', metalness: 0.85, roughness: 0.5, roughnessMap: noise })),
    steel: patch(new THREE.MeshStandardMaterial({ color: '#c6cad0', metalness: 1, roughness: 0.3, roughnessMap: noise, envMapIntensity: 1.2 })),
    pcb: patch(new THREE.MeshStandardMaterial({ map: pcbTexture(W_MM + 3, D_MM + 3), roughness: 0.55, metalness: 0.1 })),
    chip: patch(new THREE.MeshStandardMaterial({ color: '#0d0e10', roughness: 0.42, metalness: 0.2 })),
    silver: patch(new THREE.MeshStandardMaterial({ color: '#d4d7db', roughness: 0.25, metalness: 1 })),
    battery: patch(new THREE.MeshStandardMaterial({ color: '#202226', roughness: 0.55, metalness: 0.3 })),
    housing: patch(new THREE.MeshStandardMaterial({ color: '#1e2024', roughness: 0.34, metalness: 0 })),
    stem: patch(new THREE.MeshStandardMaterial({ color: '#e6e0d2', roughness: 0.5, metalness: 0 })),
    cap: patch(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.62, metalness: 0, bumpMap: hi ? fine : null, bumpScale: 0.02 })),
    legend: patch(new THREE.MeshStandardMaterial({ map: legendAtlas(), transparent: true, depthWrite: false, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { cells: true }),
    knob: patch(new THREE.MeshStandardMaterial({ color: '#17181b', metalness: 0.85, roughness: 0.32 })),
    knobTop: patch(new THREE.MeshStandardMaterial({ color: '#8d9096', metalness: 1, roughness: 0.28, roughnessMap: knobTopTexture() })),
    rubber: patch(new THREE.MeshStandardMaterial({ color: '#0b0b0c', roughness: 0.9 })),
    engrave: patch(new THREE.MeshStandardMaterial({ color: '#0c0d0e', roughness: 0.85, metalness: 0.2, alphaMap: engravingTexture(CASE.iw, CASE.id), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })),
    badgeEngrave: patch(new THREE.MeshStandardMaterial({ color: '#3a3c40', roughness: 0.7, metalness: 0.5, alphaMap: badgeTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })),
  };
  for (const m of Object.values(M)) for (const k of ['map', 'roughnessMap', 'alphaMap']) if (m[k]) m[k].anisotropy = aniso;

  // ---------- case: paredes achaflanadas + fondo, columnas internas y patas
  const b = CASE.bevel;
  const outer = arcRect(0, 0, CASE.w - 2 * b, CASE.d - 2 * b, CASE.r - b, new THREE.Shape());
  outer.holes.push(arcRect(0, 0, CASE.iw + 2 * b, CASE.id + 2 * b, CASE.ir + b, new THREE.Path()));
  const walls = extrudeFlat(outer, H.case - 2 * b, { bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: hi ? 10 : 6 }, b);
  L.case.add(shadowy(new THREE.Mesh(walls, M.alu)));
  const slab = extrudeFlat(arcRect(0, 0, CASE.iw + 2, CASE.id + 2, CASE.ir, new THREE.Shape()), H.slab, { curveSegments: 4 }, 0);
  L.case.add(shadowy(new THREE.Mesh(slab, M.alu)));
  // columnas de tornillo dentro del case
  const postG = new THREE.CylinderGeometry(2.6, 2.6, 7, 16);
  postG.translate(0, H.slab + 3.5, 0);
  const posts = [[-0.42, -0.3], [0, -0.3], [0.42, -0.3], [-0.42, 0.32], [0, 0.32], [0.42, 0.32], [-0.21, 0], [0.21, 0]];
  const postI = new THREE.InstancedMesh(postG, M.alu, posts.length);
  posts.forEach(([fx, fz], i) => postI.setMatrixAt(i, new THREE.Matrix4().makeTranslation(fx * W_MM, 0, fz * D_MM)));
  L.case.add(shadowy(postI));
  // patas de goma y grabado, abajo
  const footG = new THREE.CylinderGeometry(6, 6.4, 2.2, 24);
  footG.translate(0, -1.1, 0);
  const feet = [[-0.43, -0.36], [0.43, -0.36], [-0.43, 0.38], [0.43, 0.38]];
  const footI = new THREE.InstancedMesh(footG, M.rubber, 4);
  feet.forEach(([fx, fz], i) => footI.setMatrixAt(i, new THREE.Matrix4().makeTranslation(fx * CASE.w, 0, fz * CASE.d)));
  L.case.add(footI);
  const screwG = new THREE.CylinderGeometry(2.4, 2.4, 0.6, 20);
  screwG.translate(0, -0.3, 0);
  const screws = [[-0.47, 0], [0.47, 0], [-0.2, -0.43], [0.2, -0.43], [-0.2, 0.43], [0.2, 0.43]];
  const screwI = new THREE.InstancedMesh(screwG, M.chip, screws.length);
  screws.forEach(([fx, fz], i) => screwI.setMatrixAt(i, new THREE.Matrix4().makeTranslation(fx * CASE.w, 0, fz * CASE.d)));
  L.case.add(screwI);
  const engr = new THREE.Mesh(new THREE.PlaneGeometry(CASE.iw, CASE.id), M.engrave);
  engr.rotation.x = Math.PI / 2;
  engr.position.y = -0.02;
  L.case.add(engr);

  // ---------- batería (debajo de la PCB, a la derecha)
  // queda sobre la PCB, como en la vista explosionada del concepto (armado, todo esto desaparece dentro del case)
  const BAT_Y = H.pcb + 1.6;
  const batG = new RoundedBoxGeometry(96, 5.5, 52, 2, 1.4);
  batG.translate(0, BAT_Y + 2.75, 0);
  const battery = shadowy(new THREE.Mesh(batG, M.battery));
  battery.position.set(W_MM * 0.27, 0, 12);
  L.battery.add(battery);
  const batLabel = new THREE.Mesh(new THREE.BoxGeometry(38, 0.3, 24), M.silver);
  batLabel.position.set(W_MM * 0.27 - 22, BAT_Y + 5.6, 12);
  L.battery.add(batLabel);

  // ---------- PCB con componentes
  const pcbG = new THREE.BoxGeometry(W_MM + 3, 1.6, D_MM + 3);
  pcbG.translate(0, H.pcb + 0.8, 0);
  L.pcb.add(shadowy(new THREE.Mesh(pcbG, M.pcb)));
  const chips = [
    [0, 0.35, 9, 9, 1.4], [-0.12, 0.35, 5, 5, 1.2], [0.1, 0.36, 6, 4, 1.2], [0.3, 0.37, 4, 3, 1], [-0.3, 0.37, 4, 3, 1],
    [0.46, -0.1, 7, 7, 1.3], [0.46, 0.18, 4, 4, 1], [-0.05, -0.47, 5, 3, 1], [0.2, -0.47, 3, 2, 0.8],
  ];
  const chipI = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), M.chip, chips.length);
  chips.forEach(([fx, fz, w, d, h], i) => chipI.setMatrixAt(i, new THREE.Matrix4().compose(new THREE.Vector3(fx * W_MM, H.pcb + 1.6 + h / 2, fz * D_MM), new THREE.Quaternion(), new THREE.Vector3(w, h, d))));
  L.pcb.add(shadowy(chipI));
  const usb = new THREE.Mesh(new THREE.BoxGeometry(9, 3.2, 7.5), M.silver);
  usb.position.set(0, H.pcb + 3.2, -D_MM / 2 + 3);
  L.pcb.add(usb);

  // ---------- placa de acero con 75 orificios y el orificio de la perilla
  const plateShape = arcRect(0, 0, W_MM + 4, D_MM + 4, 2.5, new THREE.Shape());
  for (const k of KEYS) plateShape.holes.push(arcRect(k.x, -k.z, 14, 14, 0.5, new THREE.Path()));
  const kh = new THREE.Path(); kh.absarc(KNOB.x, -KNOB.z, 7.5, 0, Math.PI * 2, true);
  plateShape.holes.push(kh);
  const plateG = extrudeFlat(plateShape, H.plateT, { curveSegments: 3 }, H.plate);
  L.plate.add(shadowy(new THREE.Mesh(plateG, M.steel)));

  // ---------- switches: base, tapa y vástago en cruz (75 instancias de cada uno)
  const hb = new THREE.BoxGeometry(14, H.hsgMid - H.hsgBottom, 14); hb.translate(0, (H.hsgMid + H.hsgBottom) / 2, 0);
  const ht = new THREE.CylinderGeometry(7.6, 10.4, H.hsgTop - H.hsgMid, 4, 1); ht.rotateY(Math.PI / 4); ht.translate(0, (H.hsgTop + H.hsgMid) / 2, 0);
  const sa = new THREE.BoxGeometry(4.1, 4.4, 1.3), sb = new THREE.BoxGeometry(1.3, 4.4, 4.1), sc = new THREE.BoxGeometry(5.6, 1.4, 5.6);
  sc.translate(0, -2.2, 0);
  const stemG = mergeBoxes([sa, sb, sc]); stemG.translate(0, H.stemTop - 2.2, 0);
  const hbI = new THREE.InstancedMesh(hb, M.housing, KEYS.length);
  const htI = new THREE.InstancedMesh(ht, M.housing, KEYS.length);
  const stemI = new THREE.InstancedMesh(stemG, M.stem, KEYS.length);
  stemI.frustumCulled = false;
  KEYS.forEach((k, i) => {
    const m = new THREE.Matrix4().makeTranslation(k.x, 0, k.z);
    hbI.setMatrixAt(i, m); htI.setMatrixAt(i, m); stemI.setMatrixAt(i, m);
  });
  L.switches.add(shadowy(hbI), shadowy(htI), shadowy(stemI));
  // encoder de la perilla
  const enc = new THREE.Mesh(new THREE.BoxGeometry(13, 7, 13), M.housing);
  enc.position.set(KNOB.x, H.hsgBottom + 3.5, KNOB.z);
  L.switches.add(enc);

  // ---------- keycaps por ancho, leyendas en una sola instancia
  const widths = [...new Set(KEYS.map((k) => k.w))];
  const capMeshes = [];
  let oneU = null;
  for (const w of widths) {
    const keys = KEYS.filter((k) => k.w === w);
    const g = keycapGeometry(w * U - 1.1, U - 1.1, { cs: hi ? 5 : 3, capRings: hi ? 6 : 4 });
    if (w === 1) oneU = g;
    const mesh = shadowy(new THREE.InstancedMesh(g, M.cap, keys.length));
    mesh.frustumCulled = false; // las teclas caen desde arriba en la apertura: la esfera de recorte calculada en el 1.er cuadro mentiría
    keys.forEach((k, j) => { k.mesh = mesh; k.inst = j; mesh.setColorAt(j, k.dark ? COLORS.dark : COLORS.cream); });
    mesh.userData.keys = keys;
    capMeshes.push(mesh);
    L.caps.add(mesh);
  }
  const legG = legendGeometry(10.5, oneU);
  const cellAttr = new Float32Array(KEYS.length * 2);
  KEYS.forEach((k, i) => { cellAttr[i * 2] = (i % ATLAS.cols) / ATLAS.cols; cellAttr[i * 2 + 1] = 1 - (Math.floor(i / ATLAS.cols) + 1) / ATLAS.rows; });
  legG.setAttribute('aCell', new THREE.InstancedBufferAttribute(cellAttr, 2));
  const legI = new THREE.InstancedMesh(legG, M.legend, KEYS.length);
  legI.frustumCulled = false;
  KEYS.forEach((k, i) => legI.setColorAt(i, k.dark ? COLORS.legendOnDark : COLORS.legendOnCream));
  legI.renderOrder = 2;
  L.caps.add(legI);

  // perilla giratoria y placa del nombre
  const knob = new THREE.Group();
  const knobBody = shadowy(new THREE.Mesh(knobGeometry({ ridges: hi ? 72 : 48 }), M.knob));
  knob.add(knobBody);
  const knobTop = new THREE.Mesh(new THREE.CircleGeometry(7.7, 48), M.knobTop);
  knobTop.rotation.x = -Math.PI / 2; knobTop.position.y = 13.02;
  knob.add(knobTop);
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.7, 16), new THREE.MeshBasicMaterial({ color: '#e9eef8' }));
  dot.rotation.x = -Math.PI / 2; dot.position.set(0, 13.05, -5.3);
  knob.add(dot);
  knob.position.set(KNOB.x, H.knob, KNOB.z);
  L.caps.add(knob);
  const badgeG = new RoundedBoxGeometry(U - 3, 5, BADGE.d - 3, 3, 1.2);
  const badge = shadowy(new THREE.Mesh(badgeG, M.steel));
  badge.position.set(BADGE.x, H.cap + 1.5, BADGE.z);
  L.caps.add(badge);
  const badgeText = new THREE.Mesh(new THREE.PlaneGeometry(U - 7, BADGE.d - 14), M.badgeEngrave);
  badgeText.rotation.x = -Math.PI / 2;
  badgeText.position.set(BADGE.x, H.cap + 4.03, BADGE.z);
  L.caps.add(badgeText);

  // ---------- brillo bajo las teclas (aditivo) y sombra de contacto
  const glowMat = new THREE.MeshBasicMaterial({ map: glowTexture(), color: '#a9c4ff', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(W_MM + 8, D_MM + 8), glowMat);
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = H.cap - 0.4;
  L.switches.add(glow);
  const cs = contactShadow(CASE.w, CASE.d);
  const shadowMat = new THREE.MeshBasicMaterial({ color: '#000', alphaMap: cs, transparent: true, opacity: 0.85, depthWrite: false });
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(cs.userData.w, cs.userData.d), shadowMat);
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = -2.4;
  contact.renderOrder = -1;

  // ---------- estado por tecla: hundir (mm), soltar la tecla del foco, caída de la apertura
  const state = KEYS.map(() => ({ press: 0, target: 0, vel: 0, drop: 0, spin: 0, lift: 0 }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1);
  const legOff = new THREE.Matrix4();
  let dirty = true;

  function writeKey(i) {
    const k = KEYS[i], st = state[i];
    // la tecla suelta (primer plano del switch) no acompaña al vástago
    const y = H.cap - st.press * (1 - Math.min(1, st.lift / 10)) + st.drop + st.lift;
    e.set(st.spin * 0.6, 0, st.spin * 0.25);
    q.setFromEuler(e);
    v.set(k.x, y, k.z);
    m4.compose(v, q, s1);
    k.mesh.setMatrixAt(k.inst, m4);
    if (k.label === '') legI.setMatrixAt(i, legOff.makeScale(0, 0, 0));
    else legI.setMatrixAt(i, m4);
    v.set(k.x, -Math.min(st.press, TRAVEL), k.z);
    m4.makeTranslation(v.x, v.y, v.z);
    stemI.setMatrixAt(i, m4);
  }
  function flush() {
    for (let i = 0; i < KEYS.length; i++) writeKey(i);
    for (const m of capMeshes) { m.instanceMatrix.needsUpdate = true; m.boundingSphere = null; }
    legI.instanceMatrix.needsUpdate = true;
    stemI.instanceMatrix.needsUpdate = true;
    dirty = false;
  }
  flush();

  /** resortes de las teclas (hundirse en el hover/al escribir). true si algo se movió */
  function tick(dt) {
    let moving = dirty;
    const k = 900, c = 2 * Math.sqrt(k) * 0.82; // levemente subamortiguada: la tecla rebota un poco al volver
    // sub-pasos de 1/240 s: con un cuadro lento (1/30 s) el paso único del resorte diverge y la tecla sale volando
    const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n;
    for (const st of state) {
      if (Math.abs(st.press - st.target) < 0.002 && Math.abs(st.vel) < 0.01) { if (st.press !== st.target) { st.press = st.target; moving = true; } continue; }
      for (let s = 0; s < n; s++) {
        const x = st.press - st.target;
        st.vel += (-k * x - c * st.vel) * h;
        st.press += st.vel * h;
      }
      moving = true;
    }
    if (moving) flush();
    return moving;
  }

  // posición armada × explosionada
  function setExplode(ex) {
    L.battery.position.y = EXPLODE.battery * ex;
    L.pcb.position.y = EXPLODE.pcb * ex;
    L.plate.position.y = EXPLODE.plate * ex;
    L.switches.position.y = EXPLODE.switches * ex;
    L.caps.position.y = EXPLODE.caps * ex;
    glowMat.opacity = 0.4 * (1 - Math.min(1, ex * 3));
    glow.visible = glowMat.opacity > 0.01;
  }
  setExplode(0);

  // puntos de rótulo (en el espacio de cada capa)
  const anchors = {
    forca: { layer: L.switches, p: new THREE.Vector3(byLabel('1').x - 7, H.hsgMid + 1, byLabel('1').z + 7) },
    placa: { layer: L.plate, p: new THREE.Vector3(-W_MM / 2 + 4, H.plate + 1, D_MM / 2 - 22) },
    bateria: { layer: L.battery, p: new THREE.Vector3(W_MM * 0.27 + 30, H.pcb + 7.2, 12 + 10) },
    cnc: { layer: L.case, p: new THREE.Vector3(-CASE.w / 2 + 30, H.case, CASE.d / 2 - 1) },
  };
  const tmp = new THREE.Vector3();
  const anchorWorld = (name, out = tmp) => out.copy(anchors[name].p).applyMatrix4(anchors[name].layer.matrixWorld);

  return {
    root, layers: L, contact, state, capMeshes, legend: legI, knob, materials: M, glow,
    tick, setExplode, flush,
    markDirty: () => { dirty = true; },
    press: (i, mm) => { state[i].target = mm; },
    anchorWorld,
    keyWorld: (i, out = new THREE.Vector3()) => out.set(KEYS[i].x, H.cap + 6, KEYS[i].z).applyMatrix4(L.caps.matrixWorld),
    switchWorld: (i, out = new THREE.Vector3()) => out.set(KEYS[i].x, H.hsgTop, KEYS[i].z).applyMatrix4(L.switches.matrixWorld),
    size: { w: CASE.w, d: CASE.d, h: H.cap + 9 },
  };
}

function mergeBoxes(list) {
  const pos = [], nor = [], idx = [];
  let off = 0;
  for (const g of list) {
    const gi = g.toNonIndexed ? g : g;
    const p = gi.attributes.position, n = gi.attributes.normal;
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); }
    const ix = gi.index.array;
    for (let i = 0; i < ix.length; i++) idx.push(ix[i] + off);
    off += p.count;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  return g;
}
