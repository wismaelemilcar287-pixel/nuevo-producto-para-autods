// El plano de la pantalla de carga acostándose hasta la pose del hero. El plano es la cara superior de los switches
// vista desde arriba; aquí una cámara de apoyo sale exactamente desde arriba (misma escala y mismo centro del plano) y
// orbita hasta la cámara del hero, y cada punto del plano se proyecta con ella. En t = 1 las líneas caen sobre los
// switches del 3D.
import * as THREE from 'three';
import { aim } from './scene.js';
import { SWITCH_TOP } from './layout.js';

const KEYS = ['az', 'el', 'dist', 'tx', 'ty', 'tz', 'fov', 'sx', 'sy'];

/** plan: { cx, cy, s } del plano (centro en px y px por mm). Devuelve project(t, x, z, out) → out = [x, y] en px */
export function blueprint(stage, plan) {
  const { W, H } = stage.size();
  stage.scene.updateMatrixWorld(true);
  const M = stage.kb.root.matrixWorld.clone();
  const c = new THREE.Vector3(0, SWITCH_TOP, 0).applyMatrix4(M);
  const B = stage.view();
  // desde arriba: el centro del plano cae en (cx, cy) y 1 mm del plano mide s px
  const A = {
    az: 0, el: 89.98, fov: B.fov, tx: c.x, ty: c.y, tz: c.z,
    dist: H / 2 / (Math.tan(THREE.MathUtils.degToRad(B.fov / 2)) * plan.s),
    sx: (plan.cx - W / 2) / W, sy: (H / 2 - plan.cy) / H,
  };
  const cam = new THREE.PerspectiveCamera(B.fov, W / H, 5, 8000);
  const p = {};
  const v = new THREE.Vector3();
  let at = -1;
  return function project(t, x, z, out) {
    if (t !== at) {
      at = t;
      for (const k of KEYS) p[k] = A[k] + (B[k] - A[k]) * t;
      aim(cam, p, p.dist, W, H);
    }
    v.set(x, SWITCH_TOP, z).applyMatrix4(M).project(cam);
    out[0] = (v.x * 0.5 + 0.5) * W;
    out[1] = (-v.y * 0.5 + 0.5) * H;
    return out;
  };
}
