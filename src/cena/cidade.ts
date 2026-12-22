import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { criarAgua } from './ambiente';

const { PI, sin, cos, abs, max, min, floor } = Math;
let s = 20261221;
const rnd = () => ((s = (s * 48271) % 2147483647), s / 2147483647);
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export type Vivo = (foco: number, avanco: number, tempo: number, noite: number) => void;
export type Cidade = { raiz: THREE.Group; vivos: Record<string, Vivo>; aguas: ReturnType<typeof criarAgua>[]; noite: (n: number) => void; tempo: (t: number) => void };

const plana = (g: THREE.BufferGeometry) => {
  const n = g.index ? g.toNonIndexed() : g;
  for (const k of Object.keys(n.attributes)) if (!['position', 'normal', 'uv'].includes(k)) n.deleteAttribute(k);
  return n;
};
const caixa = (w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0) => plana(new THREE.BoxGeometry(w, h, d)).rotateY(ry).translate(x, y + h / 2, z);
const junta = (gs: THREE.BufferGeometry[]) => mergeGeometries(gs)!;
function haste(a: THREE.Vector3, b: THREE.Vector3, r = 0.25, lados = 6) {
  const g = new THREE.CylinderGeometry(r, r, a.distanceTo(b), lados, 1);
  const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
  return plana(g).applyQuaternion(q).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

/** Fachada de janelas: a textura tem 16×16 vãos; o UV é medido em vãos. */
function texturasFachada() {
  const n = 16, c = 32;
  const cria = (f: (g: CanvasRenderingContext2D, x: number, y: number) => void, fundo: string) => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = n * c;
    const g = cv.getContext('2d')!;
    g.fillStyle = fundo; g.fillRect(0, 0, cv.width, cv.height);
    for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) f(g, x * c, y * c);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    return t;
  };
  return {
    map: cria((g, x, y) => {
      g.fillStyle = ['#5f7fb8', '#6b8ac2', '#54739f'][floor(rnd() * 3)]; g.fillRect(x + 3, y + 8, c - 6, c - 12);
      g.fillStyle = '#c9d2e4'; g.fillRect(x, y + c - 3, c, 3);
    }, '#f4f3ef'),
    luz: cria((g, x, y) => {
      if (rnd() < 0.42) return;
      g.fillStyle = ['#ffcf70', '#ffe0a0', '#ffb648', '#ffd98a'][floor(rnd() * 4)]; g.globalAlpha = 0.45 + rnd() * 0.55;
      g.fillRect(x + 3, y + 8, c - 6, c - 12); g.globalAlpha = 1;
    }, '#000'),
  };
}
function predio(w: number, h: number, d: number, x: number, y: number, z: number, ry = 0, vao = 1.6, pe = 1.6) {
  const g = plana(new THREE.BoxGeometry(w, h, d));
  const n = g.attributes.normal, uv = g.attributes.uv, off = floor(rnd() * 16);
  for (let i = 0; i < uv.count; i++) {
    if (abs(n.getY(i)) > 0.5) { uv.setXY(i, 0.02, 0.02 / 16); continue; }
    const larg = abs(n.getX(i)) > 0.5 ? d : w;
    uv.setXY(i, (uv.getX(i) * Math.round(larg / vao) + off) / 16, (uv.getY(i) * Math.round(h / pe) + off) / 16);
  }
  return g.rotateY(ry).translate(x, y + h / 2, z);
}

export function criarCidade(leve: boolean): Cidade {
  const raiz = new THREE.Group();
  const vivos: Record<string, Vivo> = {};
  const aguas: ReturnType<typeof criarAgua>[] = [];
  const tex = texturasFachada();
  const lam = (o: THREE.MeshLambertMaterialParameters) => new THREE.MeshLambertMaterial(o);
  const concreto = lam({ color: '#f6f4ee', side: THREE.DoubleSide });
  const vidro = lam({ color: '#5d86cf', emissive: '#ffcb6b', emissiveIntensity: 0, side: THREE.DoubleSide });
  const cobalto = lam({ color: '#1746c7' });
  const terra = lam({ color: '#c04a30' });
  const fachadas: THREE.MeshLambertMaterial[] = [];
  const novaFachada = (color = '#ffffff') => { const m = lam({ color, map: tex.map, emissive: '#ffffff', emissiveMap: tex.luz, emissiveIntensity: 0 }); fachadas.push(m); return m; };
  const fachada = novaFachada();
  const poe = (g: THREE.BufferGeometry | THREE.BufferGeometry[], m: THREE.Material, pai: THREE.Object3D = raiz, sombra = true) => {
    const o = new THREE.Mesh(Array.isArray(g) ? junta(g) : g, m);
    o.castShadow = sombra; o.receiveShadow = true; pai.add(o); return o;
  };
  const grupo = (x: number, y: number, z: number, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; raiz.add(g); return g; };

  // ── Chão, com recorte para os dois lagos ──────────────────────────────
  const chao = new THREE.Shape().moveTo(-900, -250).lineTo(900, -250).lineTo(900, 1700).lineTo(-900, 1700).closePath();
  const lagoA = new THREE.Path().absellipse(-84, 318, 40, 34, 0, PI * 2, true);
  const margem = [V(-420, 1130, 0), V(-190, 1165, 0), V(-60, 1150, 0), V(80, 1168, 0), V(230, 1140, 0), V(430, 1160, 0), V(430, 1420, 0), V(160, 1400, 0), V(-120, 1425, 0), V(-430, 1400, 0)].map((v) => new THREE.Vector2(v.x, v.y));
  const lagoB = new THREE.Path().setFromPoints(new THREE.SplineCurve([...margem, margem[0]]).getPoints(90));
  chao.holes.push(lagoA, lagoB);
  const gChao = new THREE.ShapeGeometry(chao, 48).rotateX(-PI / 2);
  const matChao = lam({ color: '#c08a64' });
  // Terra vermelha com manchas de capim e caminhos, sem textura para baixar.
  matChao.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vChao;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvChao = position.xz;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vChao;
float hc(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float nc(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hc(i),hc(i+vec2(1,0)),f.x),mix(hc(i+vec2(0,1)),hc(i+vec2(1,1)),f.x),f.y);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float g1 = nc(vChao*.022)*.6 + nc(vChao*.06+9.)*.3 + nc(vChao*.4)*.1;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.33,.42,.16), smoothstep(.47,.53,g1)*.85);
diffuseColor.rgb *= .92 + .16*nc(vChao*1.3);
vec2 q = abs(fract((vChao + 14.*vec2(nc(vChao.yx*.012),nc(vChao*.012)))/vec2(74.,61.))-.5)*vec2(74.,61.);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.78,.68,.55), (1.-smoothstep(.7,1.,min(q.x,q.y)))*.8);`);
  };
  poe(gChao, matChao, raiz, false);
  const verde = lam({ color: '#8fa765' }), via = lam({ color: '#6c7690' }), calcada = lam({ color: '#e9e4d8' });
  poe([caixa(34, 0.06, 330, 0, 0, -20), caixa(26, 0.06, 90, 0, 0, -310)], verde, raiz, false);
  poe([caixa(7, 0.1, 470, 22.5 - 1.5, 0, -10), caixa(7, 0.1, 470, -21, 0, -10), caixa(7, 0.1, 830, 14, 0, -650), caixa(7, 0.1, 830, -14, 0, -650)], via, raiz, false);

  const disco = (x: number, z: number, r: number, m = calcada, y = 0.12) => poe(plana(new THREE.CylinderGeometry(r, r, 0.12, 48)).translate(x, y, z), m, raiz, false);

  // ── Esplanada: os ministérios. O MCTI acende; o lote do Eldorado está em obra ──
  const mins: THREE.BufferGeometry[] = [], tampos: THREE.BufferGeometry[] = [];
  const mcti = novaFachada();
  for (let i = 0; i < 9; i++) for (const lado of [1, -1]) {
    const z = 0 - i * 18, x = lado * 42;
    if (i > 6 || (lado === -1 && i === 6)) continue;
    const g = predio(28, 11.2, 5.5, x, 1.6, z);
    if (lado === 1 && i === 4) poe(g, mcti); else mins.push(g);
    tampos.push(caixa(28.6, 0.5, 6.1, x, 12.8, z), caixa(26, 1.6, 4, x, 0, z));
  }
  poe(mins, fachada); poe(tampos, concreto);
  poe(caixa(0.5, 14.5, 6.2, 27.7, 0, -72), cobalto);
  vivos.ministerio = (f, _p, t, n) => { mcti.emissiveIntensity = max(n, f * (0.85 + 0.1 * sin(t * 1.3))); };

  const obra = grupo(-40, 0, -126);
  const lajes: THREE.Object3D[] = [];
  for (let a = 0; a < 7; a++) {
    const andar = new THREE.Group();
    const gs = [caixa(26, 0.4, 7, 0, 2.3, 0)];
    for (let c = 0; c < 6; c++) for (const z of [-2.8, 2.8]) gs.push(caixa(0.5, 2.3, 0.5, -12 + c * 4.8, 0, z));
    poe(gs, a % 2 ? concreto : calcada, andar);
    poe([caixa(25.4, 1.1, 0.12, 0, 0, 3.3)], terra, andar);
    andar.position.y = a * 2.7; obra.add(andar); lajes.push(andar);
  }
  const grua = new THREE.Group(); grua.position.set(16, 0, -2); obra.add(grua);
  poe([caixa(1, 27, 1), caixa(2.6, 0.8, 2.6)], terra, grua);
  const braco = new THREE.Group(); braco.position.y = 26; grua.add(braco);
  poe([caixa(26, 0.8, 0.8, -9, 0, 0), caixa(3, 2, 2, 5, -1.4, 0), haste(V(0, 4, 0), V(-18, 0.8, 0), 0.1), haste(V(0, 4, 0), V(4, 0.8, 0), 0.1), caixa(0.7, 4, 0.7), haste(V(-15, 0, 0), V(-15, -9, 0), 0.07), caixa(3.4, 0.5, 1.4, -15, -9.5, 0)], terra, braco);
  vivos.obra = (_f, p, t) => {
    const nivel = 1 + p * 6.4;
    lajes.forEach((l, i) => { const k = min(1, max(0, nivel - i)); l.visible = k > 0.001; l.position.y = i * 2.7 + (1 - k) ** 2 * 9; l.scale.setScalar(max(0.001, 0.6 + 0.4 * k)); });
    braco.rotation.y = 0.5 + sin(t * 0.25) * 0.5;
  };

  // ── PMI-DF: Congresso. 160 janelas, uma por combinação testada ─────────
  const cong = grupo(0, 0, -215);
  poe([caixa(74, 5, 24, 0, 0, 0), caixa(78, 0.6, 27, 0, 5, 0), caixa(12, 0.5, 26, 0, 0, 24)], concreto, cong);
  poe([caixa(70, 3.2, 24.4, 0, 1, 0)], vidro, cong);
  poe([caixa(4.6, 42, 13, -3.5, 0, -14), caixa(4.6, 42, 13, 3.5, 0, -14), caixa(3, 3, 4, 0, 20, -14)], concreto, cong);
  const calota = plana(new THREE.SphereGeometry(8.5, 40, 14, 0, PI * 2, 0, PI / 2)).scale(1, 0.62, 1).translate(-22, 5.6, 0);
  const cuia = plana(new THREE.SphereGeometry(11.5, 44, 14, 0, PI * 2, PI * 0.56, PI * 0.44)).scale(1, 0.72, 1).translate(23, 13.8, 0);
  poe([calota, cuia], concreto, cong);
  const jan = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 1.35, 0.2), new THREE.MeshBasicMaterial(), 160);
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < 160; i++) {
    const torre = i % 2 ? 3.5 : -3.5, k = floor(i / 2);
    jan.setMatrixAt(i, m4.makeTranslation(torre + (k % 4 < 2 ? -1.05 : 1.05) , 3 + floor(k / 4) * 1.95 + (k % 2) * 0, -7.45));
    if (k % 2) jan.setMatrixAt(i, m4.makeTranslation(torre + (k % 4 < 2 ? -1.05 : 1.05), 3 + floor(k / 4) * 1.95, -20.55));
    jan.setColorAt(i, new THREE.Color('#5f7fb8'));
  }
  cong.add(jan);
  const apagada = new THREE.Color('#7f9bd0'), acesa = new THREE.Color('#ffb21f'), cx = new THREE.Color();
  const ordem = Array.from({ length: 160 }, () => rnd());
  let ultAceso = -1;
  vivos.pmi = (f, p, _t, n) => {
    const nivel = max(f * min(1, 0.12 + p * 1.25), n * 0.6);
    if (abs(nivel - ultAceso) < 0.004) return; ultAceso = nivel;
    for (let i = 0; i < 160; i++) jan.setColorAt(i, cx.lerpColors(apagada, acesa, ordem[i] < nivel ? 1 : 0));
    jan.instanceColor!.needsUpdate = true;
  };

  // ── CivicWater: palácio de arcos no espelho d'água, com 6 vazamentos ───
  const arcos: THREE.BufferGeometry[] = [];
  const arco = (larg: number, alt: number) => {
    const sh = new THREE.Shape().moveTo(0, 0).lineTo(larg, 0).lineTo(larg, alt).lineTo(0, alt).closePath();
    const e = 0.55, r = larg / 2 - e;
    const h = new THREE.Path().moveTo(e, 0).lineTo(e, alt - r - 1.2).absarc(larg / 2, alt - r - 1.2, r, PI, 0, true).lineTo(larg - e, 0).closePath();
    sh.holes.push(h);
    return plana(new THREE.ExtrudeGeometry(sh, { depth: 1.3, bevelEnabled: false, curveSegments: 14 }));
  };
  const lad = 30, nArc = 7, la = lad / nArc;
  for (let f = 0; f < 4; f++) for (let i = 0; i < nArc; i++)
    arcos.push(arco(la, 10.5).translate(-lad / 2 + i * la, 0, lad / 2 - 1.3).rotateY((f * PI) / 2));
  arcos.push(caixa(lad + 0.6, 0.9, lad + 0.6, 0, 10.5, 0), caixa(24, 0.5, 24, 0, 0.1, 0));
  const itam = grupo(-84, 0, -318, 0.5);
  const dentro = predio(21, 9, 21, 0, 0.5, 0);
  poe(arcos, concreto, itam); poe(dentro, fachada, itam);
  const espelho = itam.clone(); espelho.scale.y = -1; espelho.traverse((o) => { o.castShadow = false; }); raiz.add(espelho);
  const fontes = [[-26, 6], [-20, 22], [-3, 27], [14, 25], [28, 12], [30, -8]].map(([x, z]) => new THREE.Vector2(-84 + x, -318 + z));
  const agA = criarAgua(new THREE.ShapeGeometry(new THREE.Shape().absellipse(-84, 318, 40.3, 34.3, 0, PI * 2, false), 60).rotateX(-PI / 2).translate(0, -0.12, 0), fontes);
  raiz.add(agA.malha); aguas.push(agA);
  vivos.civicwater = (f) => { agA.u.foco.value = f; };

  // ── HumanoBill: a fatura como edifício. 24 linhas, algumas saem do lugar ─
  disco(66, -412, 24);
  const bill = grupo(66, 0, -412, 0.12);
  poe([caixa(23, 50, 4, 0, 1.5, -2.4), caixa(27, 1.5, 12, 0, 0, 0)], concreto, bill);
  poe(caixa(23.1, 3.6, 0.4, 0, 47, -0.3), cobalto, bill);
  const matLinha = lam({ color: '#8fa9dc', emissive: '#ffcf70', emissiveIntensity: 0 });
  const matErro = lam({ color: '#c8402a', emissive: '#c8402a', emissiveIntensity: 0.15 });
  const erros = new Set([4, 9, 10, 16, 21]);
  const soltas: { o: THREE.Mesh; i: number }[] = [];
  const fixas: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 24; i++) {
    const y = 3.6 + i * 1.78, w = 9 + rnd() * 5.5;
    fixas.push(caixa(3, 0.95, 0.5, 8.2, y, 0));
    if (erros.has(i)) soltas.push({ o: poe([caixa(15, 1.05, 0.7, -2.4, y, 0)], matErro, bill), i });
    else fixas.push(caixa(w, 0.95, 0.5, -10 + w / 2, y, 0));
  }
  poe(fixas, matLinha, bill);
  vivos.humanobill = (f, p, _t, n) => {
    matLinha.emissiveIntensity = n * 0.6;
    soltas.forEach(({ o }, i) => { const k = min(1, max(0, p * 2.4 - i * 0.22)) * f; o.position.z += (k * 5.5 - o.position.z) * 0.12; });
  };

  // ── Lina Responde: a Catedral. 16 colunas que convergem numa coroa ─────
  disco(-60, -510, 27);
  const cat = grupo(-60, 0, -510);
  const perfil = (y: number) => 5.2 + 11.5 * Math.pow(1 - min(1, y / 21), 1.9) + max(0, y - 19) ** 1.55 * 0.17;
  const col: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2, pts = Array.from({ length: 13 }, (_, k) => { const y = (k / 12) * 30; return V(perfil(y), y, 0); });
    const g = plana(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 22, 0.62, 5));
    g.scale(1, 1, 0.8).rotateY(a); col.push(g);
  }
  col.push(plana(new THREE.TorusGeometry(perfil(21) - 0.2, 0.45, 6, 40)).rotateX(PI / 2).translate(0, 21, 0));
  col.push(caixa(0.35, 10, 0.35, 0, 24, 0), caixa(3.4, 0.35, 0.35, 0, 31, 0));
  poe(col, concreto, cat);
  const vitral = lam({ color: '#3f74e0', emissive: '#3f8cff', emissiveIntensity: 0.1, transparent: true, opacity: 0.82, side: THREE.DoubleSide });
  const casca = new THREE.LatheGeometry(Array.from({ length: 16 }, (_, k) => { const y = (k / 15) * 22; return new THREE.Vector2(perfil(y) - 0.55, y); }), 48);
  poe(plana(casca), vitral, cat, false);
  const cita = new THREE.InstancedMesh(new THREE.BoxGeometry(0.75, 1.0, 0.08), new THREE.MeshBasicMaterial({ color: '#ffe9b0' }), 48);
  cita.frustumCulled = false; cat.add(cita);
  const dummy = new THREE.Object3D();
  vivos.lina = (f, _p, t, n) => {
    vitral.emissiveIntensity = 0.1 + f * 0.35 + n * 0.6;
    // As citações sobem pelas colunas e se encontram no topo.
    for (let i = 0; i < 48; i++) {
      const k = (i / 48 * 3 + t * 0.09) % 1, a = ((i % 16) / 16) * PI * 2, y = k * 31, r = perfil(y) + 1.1;
      dummy.position.set(cos(a) * r, y, sin(a) * r); dummy.rotation.set(0, -a + PI / 2, 0); dummy.scale.setScalar(f * sin(k * PI) + 0.0001); dummy.updateMatrix(); cita.setMatrixAt(i, dummy.matrix);
    }
    cita.instanceMatrix.needsUpdate = true;
  };

  // ── SpendProof: a Torre de TV. Cada anel é um recibo transmitido ───────
  disco(66, -612, 26);
  const torre = grupo(66, 0, -612);
  const raio = (y: number) => 11 * Math.pow(1 - y / 78, 1.7) + 0.7;
  const tre: THREE.BufferGeometry[] = [];
  const pt = (y: number, i: number) => V(cos((i / 3) * PI * 2 + 0.4) * raio(y), y, sin((i / 3) * PI * 2 + 0.4) * raio(y));
  const nv = 17;
  for (let k = 0; k < nv; k++) for (let i = 0; i < 3; i++) {
    const y0 = (k / nv) * 66, y1 = ((k + 1) / nv) * 66;
    tre.push(haste(pt(y0, i), pt(y1, i), 0.34, 5), haste(pt(y1, i), pt(y1, i + 1), 0.16, 4), haste(pt(y0, i), pt(y1, i + 1), 0.14, 4), haste(pt(y0, i + 1), pt(y1, i), 0.14, 4));
  }
  tre.push(haste(V(0, 66, 0), V(0, 84, 0), 0.22), caixa(17, 0.8, 17, 0, 22, 0), caixa(18, 0.8, 18, 0, 26, 0));
  poe(tre, concreto, torre); poe(predio(15, 3.2, 15, 0, 22.8, 0), fachada, torre);
  const aneis = Array.from({ length: 5 }, () => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 5, 56).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: '#ffc933', transparent: true, depthWrite: false }));
    m.position.y = 74; torre.add(m); return m;
  });
  vivos.spendproof = (f, _p, t) => aneis.forEach((a, i) => { const k = (t * 0.16 + i / 5) % 1; a.scale.setScalar(2 + k * 34); a.position.y = 76 - k * 16; (a.material as THREE.MeshBasicMaterial).opacity = f * (1 - k) ** 1.4; a.visible = f > 0.01; });

  // ── CounterSpec: uma haste, duas leituras. A torre digital bifurca ─────
  disco(-66, -716, 26);
  const flor = grupo(-66, 0, -716, 0.35);
  const hasteG = plana(new THREE.LatheGeometry([[7.5, 0], [4.6, 3], [3, 9], [2.2, 20], [1.9, 38], [0.9, 44], [0.35, 48], [0.25, 72], [0, 72]].map(([x, y]) => new THREE.Vector2(x, y)), 28));
  const ramo = (dir: number, y0: number, y1: number) => plana(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0, y0, 0), V(dir * 5, y0 + 1.5, 0), V(dir * 11, y0 + 5, 0), V(dir * 14, y1, 0)]), 18, 1.25, 9));
  const prato = (dir: number, y: number) => plana(new THREE.CylinderGeometry(6.2, 2, 2.2, 30)).translate(dir * 14, y + 1, 0);
  poe([hasteG, ramo(1, 20, 30), ramo(-1, 13, 22), prato(1, 30), prato(-1, 22)], concreto, flor);
  const cupulas = [1, -1].map((dir) => {
    const m = lam({ color: '#6d97e6', emissive: '#ffc933', emissiveIntensity: 0, transparent: true, opacity: 0.9 });
    poe(plana(new THREE.SphereGeometry(6, 30, 12, 0, PI * 2, 0, PI / 2)).translate(dir * 14, (dir > 0 ? 30 : 22) + 2.1, 0), m, flor); return m;
  });
  vivos.counterspec = (f, _p, t, n) => { const k = 0.5 + 0.5 * sin(t * 1.5); const e = k * k * (3 - 2 * k); cupulas[0].emissiveIntensity = f * e + n * 0.25; cupulas[1].emissiveIntensity = f * (1 - e) + n * 0.25; };

  // ── Dark Factory: quatro blocos, quatro agentes, um pulso que circula ──
  const fab = grupo(66, 0, -816, 0.2);
  poe(caixa(62, 0.3, 62), calcada, fab, false);
  const matBlocos: THREE.MeshLambertMaterial[] = [];
  const cantos = [[-18, 15], [18, 15], [18, -15], [-18, -15]];
  const pil: THREE.BufferGeometry[] = [];
  cantos.forEach(([x, z]) => {
    const m = novaFachada('#dfe5f5'); matBlocos.push(m);
    poe(predio(22, 9.6, 9, x, 2.6, z), m, fab);
    pil.push(caixa(22.6, 0.5, 9.6, x, 12.2, z)); for (let c = 0; c < 5; c++) for (const dz of [-3, 3]) pil.push(caixa(0.6, 2.6, 0.6, x - 9 + c * 4.5, 0, z + dz));
  });
  poe(pil, concreto, fab);
  const trilho = new THREE.CatmullRomCurve3([V(-18, 0.6, 7), V(18, 0.6, 7), V(18, 0.6, -7), V(-18, 0.6, -7)], true, 'catmullrom', 0.15);
  poe(plana(new THREE.TubeGeometry(trilho, 80, 0.22, 5, true)), new THREE.MeshBasicMaterial({ color: '#5b7fe0' }), fab, false);
  const pulsos = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.95 - i * 0.1, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffc933' })); fab.add(m); return m; });
  vivos.darkfactory = (f, _p, t, n) => {
    const u = (t * 0.085) % 1;
    pulsos.forEach((p, i) => { p.position.copy(trilho.getPointAt((u - i * 0.012 + 1) % 1)); p.visible = n > 0.3; });
    matBlocos.forEach((m, i) => { const d = abs(((u * 4 - i - 0.05 + 6) % 4) - 2) - 0; const perto = max(0, d - 1.15) / 0.85; m.emissiveIntensity = n * (0.1 + (1 - f) * 0.4 + perto * 1.7); });
  };

  // ── UnB: o ICC, dois arcos paralelos com jardim no meio ────────────────
  const icc: THREE.BufferGeometry[] = [], iccJan: THREE.BufferGeometry[] = [];
  const R = 190, cz = -985 - R + 6;
  for (const [r, d] of [[R, 13], [R - 26, 13]] as const) for (let i = 0; i < 76; i++) {
    const a = -0.62 + (i / 75) * 1.24, x = sin(a) * r, z = cz + cos(a) * r;
    icc.push(caixa(0.5, 9.5, d + 2.4, x, 0, z, a));
    if (i < 75) { const b = a + 0.62 / 75; const lg = (1.24 / 75) * r + 0.1; const px = sin(b) * r, pz = cz + cos(b) * r; icc.push(caixa(lg, 0.7, d, px, 8.6, pz, b)); iccJan.push(predio(lg, 7.2, d - 2, px, 1.2, pz, b, 1.3, 2.4)); }
  }
  poe(icc, concreto); poe(iccJan, fachada);

  // ── Ponte JK: três arcos que cruzam o tabuleiro em diagonal ────────────
  const ponte = grupo(0, 0, -1240);
  const alt = (x: number) => 5 + 2.6 * cos((x / 130) * PI * 0.5);
  const tab: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 52; i++) { const x = -130 + i * 5 + 2.5; tab.push(caixa(5.1, 0.9, 11, x, alt(x), 0)); }
  for (const x of [-90, -30, 30, 90]) tab.push(caixa(3.4, 7, 13, x, -1, 0));
  const arcs: THREE.BufferGeometry[] = [], cabos: number[] = [];
  [-60, 0, 60].forEach((c, k) => {
    const d = k % 2 ? -1 : 1;
    const f = (u: number) => V(c - 31 + u * 62, 1 + 4 * 31 * u * (1 - u), d * (u - 0.5) * 24);
    arcs.push(plana(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 15 }, (_, i) => f(i / 14))), 44, 1.05, 8)));
    for (let i = 3; i <= 25; i++) { const a = f(i / 28); if (a.y > alt(a.x) + 2) cabos.push(a.x, a.y, a.z, c - 25 + ((i - 3) / 22) * 50, alt(a.x) + 0.9, a.z > 0 ? -5 : 5); }
  });
  const matArco = lam({ color: '#f6f4ee', emissive: '#fff0cc', emissiveIntensity: 0 });
  poe(tab, concreto, ponte); poe(arcs, matArco, ponte);
  const gc = new THREE.BufferGeometry(); gc.setAttribute('position', new THREE.Float32BufferAttribute(cabos, 3));
  ponte.add(new THREE.LineSegments(gc, new THREE.LineBasicMaterial({ color: '#cfdcff', transparent: true, opacity: 0.55 })));
  const postes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 27 }, (_, i) => [-5, 5].flatMap((z) => { const x = -130 + i * 10; return [x, alt(x) + 2.4, z]; })).flat(), 3)), new THREE.PointsMaterial({ color: '#ffd27a', size: 1.9, transparent: true }));
  ponte.add(postes);
  const refl = ponte.clone(); refl.scale.y = -1; refl.traverse((o) => { o.castShadow = false; }); raiz.add(refl);
  const shB = new THREE.Shape(lagoB.getPoints(90));
  const agB = criarAgua(new THREE.ShapeGeometry(shB).rotateX(-PI / 2).translate(0, -0.12, 0));
  raiz.add(agB.malha); aguas.push(agB);

  // ── Superquadras ao fundo e árvores ────────────────────────────────────
  const quadras: THREE.BufferGeometry[] = [], lajesQ: THREE.BufferGeometry[] = [], recortes: [number, number, number][] = [
    [0, -215, 60], [-84, -318, 62], [66, -412, 44], [-60, -510, 44], [66, -612, 46], [-66, -716, 44], [66, -816, 56],
  ];
  const livre = (x: number, z: number, f = 0) => recortes.every(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 > (r + f) ** 2) && !(z < -940 && z > -1080 && abs(x) < 160) && !(z < -1120 && z > -1435 && abs(x) < 440);
  for (let i = 0; i < (leve ? 260 : 520); i++) {
    const lado = rnd() < 0.5 ? -1 : 1, x = lado * (88 + rnd() ** 1.4 * 330), z = 60 - rnd() * 1180;
    if (!livre(x, z, 24)) continue;
    const gira = rnd() < 0.5 ? 0 : PI / 2, comp = 18 + floor(rnd() * 3) * 6;
    quadras.push(predio(comp, 9.6, 6, x, 1.8, z, gira)); lajesQ.push(caixa(comp + 0.4, 0.4, 6.4, x, 11.4, z, gira), caixa(comp - 4, 1.8, 3.6, x, 0, z, gira));
  }
  poe(quadras, fachada); poe(lajesQ, concreto);

  const nArv = leve ? 420 : 1150;
  const copa = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), lam({ color: '#ffffff' }), nArv);
  const tronco = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.24, 1, 5), lam({ color: '#6e4a3c' }), nArv);
  const cores = ['#6f8f4e', '#5f8148', '#83a05a', '#6f8f4e', '#7b9750', '#ffc021', '#ffc021', '#e58ab4'].map((c) => new THREE.Color(c));
  let q = 0;
  for (let t = 0; q < nArv && t < nArv * 12; t++) {
    const perto = rnd() < 0.62, x = (rnd() < 0.5 ? -1 : 1) * (perto ? 26 + rnd() * 62 : 60 + rnd() * 300), z = 40 - rnd() * 1150;
    if (!livre(x, z, -14) || (z > -190 && abs(x) < 60 && abs(((-z + 9) % 18) - 9) < 4.5)) continue;
    const e = 1.5 + rnd() * 1.7;
    dummy.rotation.set(0, rnd() * 6, 0); dummy.position.set(x, e * 1.35 + 0.6, z); dummy.scale.set(e, e * 0.72, e); dummy.updateMatrix(); copa.setMatrixAt(q, dummy.matrix);
    copa.setColorAt(q, cores[floor(rnd() * cores.length)]);
    dummy.position.set(x, e * 0.55, z); dummy.scale.set(1, e * 1.4, 1); dummy.updateMatrix(); tronco.setMatrixAt(q, dummy.matrix); q++;
  }
  copa.count = tronco.count = q; copa.castShadow = true; copa.frustumCulled = tronco.frustumCulled = false; raiz.add(copa, tronco);

  // ── Faróis no Eixo ─────────────────────────────────────────────────────
  const nC = 220, pos = new Float32Array(nC * 3), dado = new Float32Array(nC * 2);
  for (let i = 0; i < nC; i++) { const ida = i % 2; pos.set([(ida ? 1 : -1) * (12.5 + rnd() * 3) , 0.9, 0], i * 3); dado.set([rnd(), ida ? 1 : -1], i * 2); }
  const gC = new THREE.BufferGeometry(); gC.setAttribute('position', new THREE.BufferAttribute(pos, 3)); gC.setAttribute('dado', new THREE.BufferAttribute(dado, 2));
  const uC = { tempo: { value: 0 }, noite: { value: 0 }, escala: { value: 700 } };
  const carros = new THREE.Points(gC, new THREE.ShaderMaterial({
    uniforms: uC, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float tempo,escala;attribute vec2 dado;varying vec3 c;void main(){vec3 p=position;float k=fract(dado.x+dado.y*tempo*.012);p.z=210.-k*1270.;if(p.z>-235.)p.x+=sign(p.x)*7.;c=dado.y>0.?vec3(1.,.22,.12):vec3(1.,.9,.7);vec4 v=modelViewMatrix*vec4(p,1.);gl_PointSize=min(26.,escala*1.7/-v.z);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `uniform float noite;varying vec3 c;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(c,smoothstep(.5,.0,d)*noite);}`,
  }));
  carros.frustumCulled = false; raiz.add(carros);

  return {
    raiz, vivos, aguas,
    noite(n) {
      for (const f of fachadas) if (f !== mcti && !matBlocos.includes(f)) f.emissiveIntensity = n * 0.95;
      vidro.emissiveIntensity = n * 0.75; matArco.emissiveIntensity = n * 0.55; (postes.material as THREE.PointsMaterial).opacity = n; uC.noite.value = n;
      for (const a of aguas) a.u.noite.value = n;
    },
    tempo(t) { uC.tempo.value = t; for (const a of aguas) a.u.tempo.value = t; },
  };
}
