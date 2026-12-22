// Carros, ônibus, Kombis e pessoas. Cada tipo é uma malha instanciada; as posições mudam na CPU a cada quadro.
import * as THREE from 'three';
import { V, bola, caixa, cil, haste, junta, plana, rnd, tinta } from './pecas';

type G = THREE.BufferGeometry;
export type Rota = { p: THREE.Vector3[]; comp: number; fecha: boolean };
/** Reamostra uma lista de pontos em passos iguais. */
export function rota(pts: THREE.Vector3[], fecha = false): Rota {
  const c = fecha ? [...pts, pts[0]] : pts, ac = [0];
  for (let i = 1; i < c.length; i++) ac.push(ac[i - 1] + c[i].distanceTo(c[i - 1]));
  const comp = ac[ac.length - 1], n = Math.max(8, Math.min(900, Math.ceil(comp / 1.5))), p: THREE.Vector3[] = [];
  for (let i = 0, j = 1; i <= n; i++) { const d = (i / n) * comp; while (j < c.length - 1 && ac[j] < d) j++; p.push(c[j - 1].clone().lerp(c[j], (d - ac[j - 1]) / (ac[j] - ac[j - 1] || 1))); }
  return { p, comp, fecha };
}
export const anel = (x: number, y: number, z: number, rx: number, rz = rx) => rota(Array.from({ length: 48 }, (_, i) => V(x + Math.cos((i / 48) * Math.PI * 2) * rx, y, z + Math.sin((i / 48) * Math.PI * 2) * rz)), true);

type Movel = { rota?: Rota; k: number; v: number; faixa: number; pos?: THREE.Vector3; ang: number; esc: number };
const at = new THREE.Vector3(), aux = new THREE.Object3D();
function situa(m: Movel, t: number) {
  if (!m.rota) { aux.position.copy(m.pos!); aux.rotation.y = m.ang; aux.scale.setScalar(m.esc); aux.updateMatrix(); return aux; }
  const { p, comp, fecha } = m.rota, volta = fecha || m.faixa !== 0 ? 1 : 2;
  let k = (((m.k + (t * m.v) / comp) % volta) + volta) % volta, sent = Math.sign(m.v);
  if (k > 1) { k = 2 - k; sent = -sent; }
  const f = k * (p.length - 1), i = Math.min(p.length - 2, Math.floor(f)), a = p[i], b = p[i + 1];
  at.copy(a).lerp(b, f - i);
  const l = Math.hypot(b.x - a.x, b.z - a.z) || 1, dx = ((b.x - a.x) / l) * sent, dz = ((b.z - a.z) / l) * sent;
  aux.position.set(at.x - dz * m.faixa, at.y, at.z + dx * m.faixa); aux.rotation.y = Math.atan2(dx, dz); aux.scale.setScalar(m.esc); aux.updateMatrix();
  return aux;
}

/** Perfil lateral (z, y) extrudado na largura. */
function perfil(pts: [number, number][], larg: number, chanfro = 0) {
  const sh = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
  return plana(new THREE.ExtrudeGeometry(sh, { depth: larg - chanfro * 2, bevelEnabled: chanfro > 0, bevelSize: chanfro, bevelThickness: chanfro, bevelSegments: 2, steps: 1 }))
    .rotateY(-Math.PI / 2).translate(larg / 2 - chanfro, 0, 0);
}
const roda = (x: number, z: number, r: number) => {
  const c = (rr: number, w: number, cor: string, lados: number) => tinta(plana(new THREE.CylinderGeometry(rr, rr, w, lados)).rotateZ(Math.PI / 2).translate(x, r, z), cor);
  return [c(r, 0.2, '#1b1d24', 10), c(r * 0.58, 0.23, '#c8cfda', 6)];
};
type Modelo = { pintura: G; resto: G; comp: number; larg: number };
function carro(): Modelo {
  const vid = '#22324f', esc = '#23262f';
  return {
    comp: 3.4, larg: 1.46,
    pintura: junta([
      perfil([[-1.66, 0.3], [-1.7, 0.6], [-1.58, 0.78], [-1.05, 0.83], [0.8, 0.79], [1.45, 0.68], [1.66, 0.54], [1.66, 0.3]], 1.42, 0.06),
      perfil([[-0.8, 1.15], [-0.74, 1.23], [0.2, 1.23], [0.3, 1.15]], 1.1, 0.03), caixa(1.2, 0.38, 0.08, 0, 0.8, -0.22),
      caixa(0.16, 0.12, 0.1, 0.8, 0.84, 0.55), caixa(0.16, 0.12, 0.1, -0.8, 0.84, 0.55),
    ]),
    resto: junta([
      tinta(perfil([[-1.16, 0.82], [-0.78, 1.17], [0.27, 1.17], [0.82, 0.79]], 1.16), vid),
      ...[-0.61, 0.61].flatMap((x) => [...roda(x, 1.05, 0.31), ...roda(x, -1.05, 0.31)]),
      tinta(caixa(1.44, 0.14, 0.1, 0, 0.27, 1.7), esc), tinta(caixa(1.44, 0.14, 0.1, 0, 0.27, -1.72), esc), tinta(caixa(0.7, 0.12, 0.05, 0, 0.45, 1.73), esc),
      ...[-0.52, 0.52].flatMap((x) => [tinta(caixa(0.28, 0.12, 0.06, x, 0.52, 1.7), '#fff6d8'), tinta(caixa(0.3, 0.13, 0.06, x, 0.58, -1.74), '#e0301e')]),
      tinta(caixa(0.4, 0.11, 0.04, 0, 0.42, -1.77), '#f2f3f5'), tinta(caixa(1.45, 0.03, 0.9, 0, 0.3, -0.2), esc),
      ...[-0.62, -0.22, 0.42].map((z) => tinta(caixa(1.435, 0.38, 0.018, 0, 0.38, z), esc)),
      ...[-0.45, 0.12].map((z) => tinta(caixa(1.46, 0.035, 0.14, 0, 0.68, z), '#d7dce6')),
    ]),
  };
}
function kombi(): Modelo {
  const lado = (y: number, h: number, cor: string) => [-1.05, -0.42, 0.21, 0.84].map((z) => tinta(caixa(1.53, h, 0.5, 0, y, z), cor));
  return {
    comp: 3.7, larg: 1.56,
    pintura: junta([perfil([[-1.78, 0.32], [-1.8, 0.95], [1.76, 0.95], [1.84, 0.75], [1.8, 0.32]], 1.5, 0.07)]),
    resto: junta([
      tinta(perfil([[-1.78, 0.95], [-1.72, 1.62], [-1.55, 1.74], [1.28, 1.74], [1.45, 1.62], [1.74, 0.95]], 1.46, 0.07), '#f6f4ee'), ...lado(1.08, 0.42, '#22324f'),
      tinta(plana(new THREE.BoxGeometry(1.2, 0.48, 0.05)).rotateX(-0.4).translate(0, 1.32, 1.63), '#22324f'), tinta(caixa(1.1, 0.36, 0.05, 0, 1.12, -1.79), '#22324f'),
      ...[-0.64, 0.64].flatMap((x) => [...roda(x, 1.12, 0.32), ...roda(x, -1.12, 0.32)]),
      ...[-0.48, 0.48].map((x) => tinta(plana(new THREE.CylinderGeometry(0.13, 0.13, 0.06, 12)).rotateX(Math.PI / 2).translate(x, 0.66, 1.88), '#fff6d8')),
      tinta(plana(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 14)).rotateX(Math.PI / 2).translate(0, 0.72, 1.89), '#f6f4ee'),
      tinta(caixa(1.52, 0.13, 0.12, 0, 0.28, 1.86), '#e9ebef'), tinta(caixa(1.52, 0.13, 0.12, 0, 0.28, -1.84), '#e9ebef'),
      ...[-0.6, 0.6].map((x) => tinta(caixa(0.14, 0.26, 0.05, x, 0.6, -1.85), '#e0301e')),
    ]),
  };
}
function onibus(): Modelo {
  return {
    comp: 8, larg: 2,
    pintura: junta([perfil([[-4, 0.4], [-4, 2.5], [-3.85, 2.62], [3.8, 2.62], [3.98, 2.45], [4.02, 0.4]], 1.96, 0.07)]),
    resto: junta([
      ...Array.from({ length: 7 }, (_, i) => tinta(caixa(2, 0.78, 0.92, 0, 1.42, -3.3 + i * 1.02), '#22324f')),
      tinta(caixa(1.99, 0.16, 7.9, 0, 0.98, 0), '#ffffff'), tinta(caixa(1.7, 1.15, 0.06, 0, 1.1, 4.06), '#22324f'), tinta(caixa(1.4, 0.26, 0.07, 0, 2.3, 4.06), '#ffc933'), tinta(caixa(1.5, 0.7, 0.06, 0, 1.5, -4.06), '#22324f'),
      ...[2.75, -0.4].map((z) => tinta(caixa(0.04, 1.75, 0.8, -1.0, 0.5, z), '#2f4470')),
      ...[-0.9, 0.9].flatMap((x) => [...roda(x, 2.6, 0.43), ...roda(x, -2.5, 0.43)]),
      ...[-0.7, 0.7].flatMap((x) => [tinta(caixa(0.34, 0.16, 0.06, x, 0.66, 4.08), '#fff6d8'), tinta(caixa(0.24, 0.3, 0.06, x, 0.7, -4.08), '#e0301e'), tinta(caixa(0.12, 0.36, 0.12, x * 1.62, 1.7, 4.05), '#23262f')]),
      tinta(caixa(1.1, 0.24, 1.7, 0, 2.64, -1), '#e6e9ef'), tinta(caixa(0.8, 0.2, 1, 0, 2.64, 1.8), '#e6e9ef'),
    ]),
  };
}

// ── Pessoas: 1,4 de altura; pernas e braços balançam conforme elas avançam ──
const membro = (g: G, amp: number, eixo: number) => { const n = g.attributes.position.count, a = new Float32Array(n * 2); for (let i = 0; i < n; i++) a.set([amp, eixo], i * 2); g.setAttribute('membro', new THREE.BufferAttribute(a, 2)); return g; };
const fixo = (g: G) => membro(g, 0, 0);
type Corpo = { roupa: G; pele: G; resto: G };
function pessoa(tipo: 'mochila' | 'cabelo' | 'obra'): Corpo {
  const obra = tipo === 'obra', calca = obra ? '#2b3f66' : tipo === 'mochila' ? '#2f3c5c' : '#5a4a52', cab = tipo === 'mochila' ? '#2a1d18' : '#4a2c1c';
  const c = (g: G, cor: string) => tinta(g, cor);
  const bracos = [-1, 1].map((l) => membro(haste(V(l * 0.19, 1.04, 0), V(l * 0.24, 0.82, 0), 0.05, 6), -l * 0.8, 1.04));
  const resto = [
    ...[-1, 1].flatMap((l) => [
      membro(c(cil(0.075, 0.055, 0.58, l * 0.085, 0.07, 0, 7), calca), l, 0.64), membro(c(caixa(0.1, 0.08, 0.22, l * 0.085, 0, 0.035), '#f0ede6'), l, 0.64)]),
    fixo(c(cil(0.15, 0.14, 0.12, 0, 0.58, 0, 9).scale(1, 1, 0.75), calca)),
  ];
  if (obra) resto.push(fixo(c(plana(new THREE.SphereGeometry(0.145, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2)).translate(0, 1.27, 0), '#ffc933')), fixo(c(cil(0.18, 0.18, 0.02, 0, 1.265, 0.02, 12), '#ffc933')), fixo(c(cil(0.182, 0.18, 0.05, 0, 0.82, 0, 9).scale(1, 1, 0.68), '#f4f6fa')));
  else resto.push(fixo(c(plana(new THREE.SphereGeometry(0.135, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55)).translate(0, 1.26, -0.018), cab)));
  if (tipo === 'mochila') resto.push(fixo(c(caixa(0.24, 0.32, 0.13, 0, 0.74, -0.17), '#c04a30')), fixo(c(caixa(0.18, 0.14, 0.05, 0, 0.77, -0.25), '#8e3220')));
  if (tipo === 'cabelo') resto.push(fixo(c(caixa(0.22, 0.27, 0.09, 0, 1.0, -0.1), cab)), fixo(c(caixa(0.07, 0.18, 0.2, 0.24, 0.6, 0), '#ffc933')), fixo(c(haste(V(0.24, 0.78, 0), V(-0.12, 1.06, 0), 0.015, 4), '#8a6a20')));
  resto.push(...[-0.045, 0.045].map((x) => fixo(c(bola(0.017, x, 1.245, 0.118, 5), '#15171c'))));
  return {
    roupa: junta([fixo(cil(0.165, 0.14, 0.42, 0, 0.66, 0, 9).scale(1, 1, 0.66)), fixo(bola(0.166, 0, 1.05, 0, 9).scale(1, 1, 1)).scale(1, 0.55, 0.66).translate(0, 0.48, 0), ...bracos]),
    pele: junta([fixo(bola(0.125, 0, 1.24, 0, 10)), fixo(cil(0.05, 0.055, 0.12, 0, 1.06, 0, 7)), ...[-1, 1].flatMap((l) => [membro(haste(V(l * 0.24, 0.82, 0), V(l * 0.245, 0.64, 0.03), 0.038, 6), -l * 0.8, 1.04), membro(bola(0.045, l * 0.245, 0.62, 0.03, 6), -l * 0.8, 1.04)])]),
    resto: junta(resto),
  };
}
function andando(m: THREE.MeshLambertMaterial) {
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 membro;attribute float anda;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
float passo = sin(instanceMatrix[3].x*4.3 + instanceMatrix[3].z*5.1) * membro.x * .6 * anda; float braco = membro.y - transformed.y;
transformed.z += sin(passo)*braco; transformed.y += (1.-cos(passo))*braco;`);
  };
  return m;
}

export type Fluxo = { rota: Rota; n: number; vel: number; faixas?: number[]; onibus?: boolean };
export type Parado = { x: number; y: number; z: number; ang: number };

export function criarVida(carros: Fluxo[], vagas: Parado[], passeios: Fluxo[], rodas: Parado[], operarios: Parado[], leve: boolean) {
  const raiz = new THREE.Group(), grupos: { moveis: Movel[]; malhas: THREE.InstancedMesh[]; cores: (Float32Array | null)[]; longe: number; anda?: THREE.InstancedBufferAttribute }[] = [];
  const pint = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.DoubleSide }), resto = new THREE.MeshLambertMaterial({ vertexColors: true });
  const sombra = new THREE.MeshBasicMaterial({ color: '#0a1230', transparent: true, opacity: 0.3, depthWrite: false });
  const q = leve ? 0.5 : 1;
  /** Várias malhas com as mesmas posições: pintura, peças fixas e a sombra no chão. */
  const instancia = (moveis: Movel[], partes: [G, THREE.Material, string[]?][], base: G, longe: number, anda?: THREE.InstancedBufferAttribute) => {
    if (!moveis.length) return;
    let dona: THREE.InstancedMesh | null = null; const malhas: THREE.InstancedMesh[] = [];
    for (const [g, mat, cores] of [...partes, [base, sombra] as [G, THREE.Material]]) {
      const m = new THREE.InstancedMesh(g, mat, moveis.length); m.frustumCulled = false;
      if (dona) m.instanceMatrix = dona.instanceMatrix; else { dona = m; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
      if (cores) moveis.forEach((_, i) => m.setColorAt(i, new THREE.Color(cores[Math.floor(rnd() * cores.length)])));
      m.instanceColor?.setUsage(THREE.DynamicDrawUsage); malhas.push(m); raiz.add(m);
    }
    grupos.push({ moveis, malhas, longe, anda, cores: malhas.map((m) => (m.instanceColor ? (m.instanceColor.array as Float32Array).slice() : null)) });
  };
  const chaoDe = (w: number, c: number) => new THREE.CircleGeometry(0.5, 14).rotateX(-Math.PI / 2).scale(w, 1, c).translate(0, 0.025, 0);

  const listas: Record<'carro' | 'kombi' | 'onibus', Movel[]> = { carro: [], kombi: [], onibus: [] };
  for (const f of carros) {
    const n = Math.round(f.n * q);
    for (let i = 0; i < n; i++) {
      const tipo = f.onibus && i % 11 === 3 ? 'onibus' : i % 6 === 1 ? 'kombi' : 'carro', faixa = f.faixas![i % f.faixas!.length];
      // Mesma velocidade em cada faixa, com vagas regulares: ninguém atravessa ninguém.
      listas[tipo].push({ rota: f.rota, k: (i + rnd() * 0.35) / n, v: f.vel * (1 + (i % f.faixas!.length) * 0.22), faixa, ang: 0, esc: 1 });
    }
  }
  const andam = [...listas.carro, ...listas.kombi, ...listas.onibus], meio = [...listas.carro.map(() => 1.72), ...listas.kombi.map(() => 1.9), ...listas.onibus.map(() => 4.1)];
  vagas.forEach((v, i) => listas[i % 7 === 2 ? 'kombi' : 'carro'].push({ k: 0, v: 0, faixa: 0, pos: V(v.x, v.y, v.z), ang: v.ang, esc: 1 }));
  const cores = ['#f4f5f7', '#d5d9e0', '#8d96a6', '#2a2f3b', '#c8402a', '#1746c7', '#ffc933', '#3f7f62', '#e8e4d8'];
  for (const [nome, mod, cs] of [['carro', carro(), cores], ['kombi', kombi(), ['#3f7fae', '#c8402a', '#5d9a7a', '#e8a33a']], ['onibus', onibus(), ['#1746c7', '#ffc933', '#2f8f6a']]] as const)
    instancia(listas[nome], [[mod.pintura, pint, [...cs]], [mod.resto, resto]], chaoDe(mod.larg * 1.25, mod.comp * 1.12), 330);

  const gente: Record<'mochila' | 'cabelo' | 'obra', Movel[]> = { mochila: [], cabelo: [], obra: [] };
  let i = 0;
  const passos: [Movel, number][] = [];
  for (const f of passeios) for (let j = 0, n = Math.round(f.n * q); j < n; j++) {
    const m: Movel = { rota: f.rota, k: rnd() * (f.rota.fecha ? 1 : 2), v: f.vel * (0.75 + rnd() * 0.5) * (rnd() < 0.5 ? -1 : 1), faixa: 0, ang: 0, esc: 0.92 + rnd() * 0.2 };
    gente[i++ % 2 ? 'mochila' : 'cabelo'].push(m); passos.push([m, 1]);
  }
  for (const r of rodas) gente[i++ % 2 ? 'mochila' : 'cabelo'].push({ k: 0, v: 0, faixa: 0, pos: V(r.x, r.y, r.z), ang: r.ang, esc: 0.92 + rnd() * 0.2 });
  for (const r of operarios) gente.obra.push({ k: 0, v: 0, faixa: 0, pos: V(r.x, r.y, r.z), ang: r.ang, esc: 1.05 });
  const mR = andando(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })), mP = andando(new THREE.MeshLambertMaterial()), mC = andando(new THREE.MeshLambertMaterial({ vertexColors: true }));
  const roupas = ['#f4f5f7', '#1746c7', '#c8402a', '#ffc933', '#2f8f6a', '#e58ab4', '#7a5cc0', '#2a2f3b'], peles = ['#f1c9a5', '#d9a27a', '#b97a50', '#8a5636', '#5f3a26'];
  for (const nome of ['mochila', 'cabelo', 'obra'] as const) {
    const c = pessoa(nome), anda = new THREE.InstancedBufferAttribute(new Float32Array(gente[nome].map((m) => (m.rota ? 1 : 0))), 1);
    for (const g of [c.roupa, c.pele, c.resto]) g.setAttribute('anda', anda);
    instancia(gente[nome], [[c.roupa, mR, nome === 'obra' ? ['#ff7a2a'] : roupas], [c.pele, mP, peles], [c.resto, mC]], chaoDe(0.55, 0.5), 190, anda);
  }

  // Faróis e lanternas: só brilham de noite.
  const pos = new Float32Array(andam.length * 12), corL = new Float32Array(andam.length * 12);
  andam.forEach((_, j) => corL.set([1, 0.9, 0.7, 1, 0.9, 0.7, 1, 0.2, 0.1, 1, 0.2, 0.1], j * 12));
  const gL = new THREE.BufferGeometry(); gL.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gL.setAttribute('cor', new THREE.BufferAttribute(corL, 3));
  const uL = { noite: { value: 0 } };
  const luzes = new THREE.Points(gL, new THREE.ShaderMaterial({
    uniforms: uL, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `attribute vec3 cor;varying vec3 c;void main(){c=cor;vec4 v=modelViewMatrix*vec4(position,1.);gl_PointSize=min(22.,900./-v.z);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `uniform float noite;varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,(smoothstep(.5,0.,d)*.55+smoothstep(.16,0.,d))*noite);}`,
  }));
  luzes.frustumCulled = false; raiz.add(luzes);

  const quadro = new THREE.Frustum(), proj = new THREE.Matrix4(), esfera = new THREE.Sphere(new THREE.Vector3(), 5);
  const mover = (t: number, cam: THREE.Camera) => {
    // Só entra na lista quem está perto e dentro do quadro; perto do limite a peça encolhe em vez de sumir de repente.
    cam.updateMatrixWorld(); quadro.setFromProjectionMatrix(proj.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    for (const g of grupos) {
      let n = 0;
      g.moveis.forEach((x, j) => {
        const o = situa(x, t), d = o.position.distanceTo(cam.position); if (d > g.longe) return;
        esfera.center.copy(o.position); if (!quadro.intersectsSphere(esfera)) return;
        const k = Math.min(1, (g.longe - d) / (g.longe * 0.15)); if (k < 1) { o.scale.multiplyScalar(k); o.updateMatrix(); }
        g.malhas[0].setMatrixAt(n, o.matrix);
        g.cores.forEach((c, i) => { if (c) (g.malhas[i].instanceColor!.array as Float32Array).set(c.subarray(j * 3, j * 3 + 3), n * 3); });
        if (g.anda) g.anda.setX(n, x.rota ? 1 : 0);
        n++;
      });
      for (const m of g.malhas) { m.count = n; m.visible = n > 0; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
      g.malhas[0].instanceMatrix.needsUpdate = true; if (g.anda) g.anda.needsUpdate = true;
    }
    if (uL.noite.value > 0.02) {
      andam.forEach((x, j) => { const o = situa(x, t), sx = Math.sin(o.rotation.y), cz = Math.cos(o.rotation.y), c = meio[j];
        [[0.5, 1], [-0.5, 1], [0.5, -1], [-0.5, -1]].forEach(([l, f], n) => pos.set([o.position.x + sx * c * f + cz * l, o.position.y + 0.6, o.position.z + cz * c * f - sx * l], j * 12 + n * 3)); });
      gL.attributes.position.needsUpdate = true;
    }
  };
  return { raiz, tempo: mover, noite: (n: number) => { uL.noite.value = n; luzes.visible = n > 0.02; } };
}
