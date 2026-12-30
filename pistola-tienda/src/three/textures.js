// Textura de la etiqueta del motor: el nombre de la marca en la fuente de la página (app.js espera las fuentes antes).
import * as THREE from 'three';

export function labelTexture(text) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 256;
  const g = c.getContext('2d');
  g.clearRect(0, 0, c.width, c.height);
  g.fillStyle = '#0a0a0b';
  g.font = '800 170px "Archivo Variable", sans-serif';
  if ('fontStretch' in g) g.fontStretch = 'expanded';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 8);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
