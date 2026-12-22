// Peças de geometria usadas por todos os monumentos. Tudo sai sem índice, com position, normal e uv, para poder juntar.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

type G = THREE.BufferGeometry;
let s = 20261221;
export const rnd = () => ((s = (s * 48271) % 2147483647), s / 2147483647);
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export const plana = (g: G) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
  return n;
};
export const junta = (gs: G[]) => mergeGeometries(gs)!;
/** Caixa apoiada em y. */
export const caixa = (w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0) => plana(new THREE.BoxGeometry(w, h, d)).rotateY(ry).translate(x, y + h / 2, z);
export const cil = (r1: number, r2: number, h: number, x = 0, y = 0, z = 0, lados = 12) => plana(new THREE.CylinderGeometry(r1, r2, h, lados)).translate(x, y + h / 2, z);
export const bola = (r: number, x = 0, y = 0, z = 0, d = 10) => plana(new THREE.SphereGeometry(r, d, Math.ceil(d * 0.7))).translate(x, y, z);
export const aro = (r: number, t: number, y: number, seg = 40, x = 0, z = 0) => plana(new THREE.TorusGeometry(r, t, 5, seg)).rotateX(Math.PI / 2).translate(x, y, z);
export function haste(a: THREE.Vector3, b: THREE.Vector3, r = 0.25, lados = 6) {
  const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), lados, 1);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  return plana(g).applyQuaternion(q).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}
/** Tubo cuja espessura muda ao longo da curva: raio(0..1). */
export function tubo(pts: THREE.Vector3[], seg: number, raio: (u: number) => number, lados = 6) {
  const c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, seg, 1, lados), p = g.attributes.position, v = V(0, 0, 0);
  for (let i = 0; i <= seg; i++) {
    const o = c.getPointAt(i / seg), r = raio(i / seg);
    for (let j = 0; j <= lados; j++) { const k = i * (lados + 1) + j; v.fromBufferAttribute(p, k).sub(o).multiplyScalar(r).add(o); p.setXYZ(k, v.x, v.y, v.z); }
  }
  return plana(g);
}
/** Faixa plana que acompanha uma lista de pontos: ruas, calçadas, margens. */
export function fita(pts: THREE.Vector3[], larg: number, y: number, fecha = false) {
  const n = pts.length, esq: THREE.Vector3[] = [], dir: THREE.Vector3[] = [];
  pts.forEach((p, i) => {
    const a = pts[fecha ? (i - 1 + n) % n : Math.max(0, i - 1)], b = pts[fecha ? (i + 1) % n : Math.min(n - 1, i + 1)];
    const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, nx = (b.z - a.z) / l, nz = -(b.x - a.x) / l;
    esq.push(V(p.x + nx * larg / 2, p.y + y, p.z + nz * larg / 2)); dir.push(V(p.x - nx * larg / 2, p.y + y, p.z - nz * larg / 2));
  });
  const pos: number[] = [];
  for (let i = 0; i < (fecha ? n : n - 1); i++) { const j = (i + 1) % n; for (const v of [esq[i], dir[i], esq[j], dir[i], dir[j], esq[j]]) pos.push(v.x, v.y, v.z); }
  // Garante a face para cima, seja qual for o sentido da lista.
  const [ax, , az, bx, , bz, cx, , cz] = pos;
  if ((bz - az) * (cx - ax) - (bx - ax) * (cz - az) < 0) for (let i = 0; i < pos.length; i += 9) for (let k = 0; k < 3; k++) [pos[i + 3 + k], pos[i + 6 + k]] = [pos[i + 6 + k], pos[i + 3 + k]];
  const g = new THREE.BufferGeometry(), m = pos.length / 3;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(Array.from({ length: m }, () => [0, 1, 0]).flat(), 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(m * 2), 2));
  return g;
}
export const poe3 = (gs: G[], x: number, y: number, z: number, ry = 0) => gs.map((g) => g.rotateY(ry).translate(x, y, z));

/** Pinta a peça; use com um material de vertexColors. */
export function tinta(g: G, hex: string) {
  const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
/** Lajes e montantes em relevo sobre uma fachada de w×h×d. */
export function moldura(w: number, h: number, d: number, pe: number, vao: number, passo = 1) {
  const gs: G[] = [], nf = Math.round(h / pe), nv = Math.round(w / vao);
  for (let k = 0; k <= nf; k += passo) gs.push(caixa(w + 0.36, 0.14, d + 0.36, 0, k * pe - 0.07, 0));
  if (vao > 0) for (let i = 0; i <= nv; i++) for (const z of [-1, 1]) gs.push(caixa(0.12, h, 0.24, -w / 2 + (i * w) / nv, 0, z * (d / 2 + 0.06)));
  return gs;
}
/** Texto pintado numa placa. */
export function letreiro(texto: string, w: number, h: number, frente: string, fundo: string) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = Math.round((512 * h) / w);
  const g = cv.getContext('2d')!; g.fillStyle = fundo; g.fillRect(0, 0, cv.width, cv.height);
  g.fillStyle = frente; g.textAlign = 'center'; g.textBaseline = 'middle';
  let t = cv.height * 0.72; do { g.font = `800 ${t}px Archivo, system-ui, sans-serif`; t -= 4; } while (g.measureText(texto).width > cv.width * 0.88 && t > 10);
  g.fillText(texto, cv.width / 2, cv.height * 0.54);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: tex, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.25 }));
}
