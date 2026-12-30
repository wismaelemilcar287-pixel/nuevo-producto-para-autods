// Escenario: renderer transparente (el fondo es el CSS, que cambia de negro a crema en la ficha), cámara en órbita
// por pose, estudio del RoomEnvironment, luz de contorno fría y sombra. Solo dibuja cuando algo cambió.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildKeyboard, FOCUS } from './keyboard.js';
import { KEYS } from './layout.js';

export const POSE_KEYS = ['az', 'el', 'dist', 'tx', 'ty', 'tz', 'fov', 'sx', 'sy', 'ex', 'lift', 'press', 'flip', 'spin', 'focus', 'tilt', 'scale', 'glow'];
export const BASE_POSE = { az: 32, el: 34, dist: 760, tx: 0, ty: 10, tz: 0, fov: 26, sx: 0, sy: 0, ex: 0, lift: 0, press: 0, flip: 0, spin: 0, focus: 0, tilt: 0, scale: 1, glow: 1 };

export function createStage({ canvas, quality, hd, focusKey }) {
  const low = quality === 'low';
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  const dpr = hd ? Math.min(devicePixelRatio, 2) : low ? 1 : Math.min(devicePixelRatio, 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !low;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.5;
  scene.environmentRotation.set(0, Math.PI * 0.85, 0);

  const camera = new THREE.PerspectiveCamera(26, 1, 5, 6000);

  // luz principal (sombra), contorno frío por detrás y un relleno bajo de contraluz
  const key = new THREE.DirectionalLight('#fff3e6', 1.5);
  key.position.set(-220, 420, 260);
  key.castShadow = !low;
  const sm = hd ? 4096 : 2048;
  key.shadow.mapSize.set(sm, sm);
  Object.assign(key.shadow.camera, { left: -260, right: 260, top: 260, bottom: -260, near: 10, far: 1400 });
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.6;
  key.shadow.radius = 4;
  const rim = new THREE.DirectionalLight('#dce7ff', 3.2);
  rim.position.set(80, 260, -460);
  const fill = new THREE.DirectionalLight('#9fb6ff', 0.35);
  fill.position.set(300, 60, 200);
  scene.add(key, key.target, rim, fill);

  // pivote en el centro del teclado: el giro (lote) y la inclinación por el cursor giran alrededor de él
  const pivot = new THREE.Group();
  scene.add(pivot);
  const kb = buildKeyboard({ quality, renderer });
  kb.root.position.y = -15;
  pivot.add(kb.root);
  kb.root.add(kb.contact);
  key.target = pivot;

  // piso que solo recibe sombra
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 2400), new THREE.ShadowMaterial({ opacity: 0.38 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -15 - 2.6;
  ground.receiveShadow = true;
  ground.visible = !low;
  scene.add(ground);

  // ---------- pose
  const pose = { ...BASE_POSE };
  const last = {};
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  let W = 1, Hh = 1, needs = 2, scrollShift = 0, lastPress = 0;
  const focusIdx = KEYS.findIndex((k) => k.label === focusKey);

  function resize() {
    W = canvas.clientWidth || innerWidth; Hh = canvas.clientHeight || innerHeight;
    renderer.setSize(W, Hh, false);
    camera.aspect = W / Hh;
    needs = 2;
  }
  resize();

  // celular vertical: aleja la cámara para que el teclado quepa a lo ancho
  const fit = () => { const a = W / Hh; return a < 1 ? Math.pow(1.45 / a, 0.92) : a < 1.3 ? 1.3 / a : 1; };

  function applyPose() {
    const p = pose;
    aim(camera, p, p.dist * fit() / p.scale, W, Hh, scrollShift);

    pivot.rotation.set(THREE.MathUtils.degToRad(p.flip) + tilt.x * p.tilt, THREE.MathUtils.degToRad(p.spin) + tilt.y * p.tilt, 0);
    kb.setExplode(p.ex);
    kb.contact.material.opacity = 0.85 * Math.max(0, 1 - p.ex * 4) * Math.max(0, Math.cos(THREE.MathUtils.degToRad(p.flip)));
    ground.material.opacity = 0.38 * Math.max(0, Math.cos(THREE.MathUtils.degToRad(p.flip)) * 0.8 + 0.2);
    kb.glow.material.opacity *= p.glow;
    if (focusIdx >= 0) {
      const st = kb.state[focusIdx];
      if (st.lift !== p.lift * 26) { st.lift = p.lift * 26; kb.markDirty(); }
      if (p.press !== lastPress) { st.target = p.press * 4; lastPress = p.press; }
    }
    FOCUS.uFocus.value = p.focus;
  }

  function changed() {
    let c = false;
    for (const k of POSE_KEYS) if (last[k] !== pose[k]) { last[k] = pose[k]; c = true; }
    return c;
  }

  let visible = true;
  function frame(dt) {
    if (!visible) return;
    // inclinación por el cursor (resorte suave)
    const dx = tilt.tx - tilt.x, dy = tilt.ty - tilt.y;
    const tiltMoving = Math.abs(dx) + Math.abs(dy) > 0.00005;
    if (tiltMoving) { const k = 1 - Math.exp(-dt * 4); tilt.x += dx * k; tilt.y += dy * k; }
    const keysMoving = kb.tick(Math.min(dt, 1 / 30));
    if (changed() || tiltMoving || keysMoving || needs > 0) {
      applyPose();
      if (focusIdx >= 0) kb.switchWorld(focusIdx, FOCUS.uFocusPos.value);
      renderer.render(scene, camera);
      needs = Math.max(0, needs - 1);
    }
  }

  return {
    renderer, scene, camera, kb, pose, pivot,
    frame, resize,
    // precompila los shaders durante la pantalla de carga (evita un tirón en el primer cuadro de la apertura)
    compile: () => (renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve(renderer.compile(scene, camera))),
    size: () => ({ W, H: Hh }),
    /** la cámara de la pose actual, con la distancia ya ajustada al aspecto (el plano de la carga se acuesta hasta ella) */
    view: () => ({ ...pose, dist: pose.dist * fit() / pose.scale }),
    invalidate: () => { needs = 2; },
    setTilt: (x, y) => { tilt.tx = x; tilt.ty = y; },
    setScrollShift: (px) => { if (px !== scrollShift) { scrollShift = px; needs = 2; } },
    setVisible: (v) => { visible = v; if (v) needs = 2; },
    focusIdx,
    project(v3, out) {
      const v = v3.clone().project(camera);
      out.x = (v.x * 0.5 + 0.5) * W;
      out.y = (-v.y * 0.5 + 0.5) * Hh;
      out.z = v.z;
      return out;
    },
    pick(nx, ny) {
      raycaster.setFromCamera({ x: nx, y: ny }, camera);
      const hits = raycaster.intersectObjects(kb.capMeshes, false);
      if (!hits.length) return -1;
      const h = hits[0];
      return h.object.userData.keys[h.instanceId].i;
    },
  };
}

const raycaster = new THREE.Raycaster();
const sph = new THREE.Spherical();
const tgt = new THREE.Vector3();

/** cámara en órbita alrededor del objetivo; el encuadre se desplaza con setViewOffset sin cambiar la perspectiva
 * (el producto queda a la derecha del título, por ejemplo) */
export function aim(camera, p, dist, W, H, shift = 0) {
  camera.fov = p.fov;
  camera.aspect = W / H;
  tgt.set(p.tx, p.ty, p.tz);
  sph.set(dist, THREE.MathUtils.degToRad(90 - p.el), THREE.MathUtils.degToRad(p.az));
  camera.position.setFromSpherical(sph).add(tgt);
  camera.lookAt(tgt);
  camera.setViewOffset(W, H, -p.sx * W, p.sy * H + shift, W, H);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
}
