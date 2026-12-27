import * as THREE from 'three';
import { criarAgua } from './ambiente';
import { V, aro, bola, caixa, cil, fita, haste, junta, letreiro, moldura, plana, poe3, rnd, tinta, tubo } from './pecas';
import { anel, criarVida, rota, type Fluxo, type Parado } from './vida';

const { PI, sin, cos, abs, max, min, floor } = Math;

export type Vivo = (foco: number, avanco: number, tempo: number, noite: number) => void;
export type Cidade = { raiz: THREE.Group; vivos: Record<string, Vivo>; aguas: ReturnType<typeof criarAgua>[]; noite: (n: number) => void; tempo: (t: number, cam: THREE.Camera) => void };

/** Fachada de janelas: a textura tem 16×16 vãos; o UV é medido em vãos. */
function texturasFachada() {
  const n = 16, c = 64;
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
      // Caixilho, vidro com reflexo, persiana em algumas e o peitoril.
      g.fillStyle = '#aab6cc'; g.fillRect(x + 4, y + 13, c - 8, c - 20);
      const v = g.createLinearGradient(x, y + 14, x + c, y + c); const b = ['#4d6ea8', '#5878b2', '#446394'][floor(rnd() * 3)];
      v.addColorStop(0, b); v.addColorStop(0.5, '#86a4d6'); v.addColorStop(0.56, b); v.addColorStop(1, '#3c5684');
      g.fillStyle = v; g.fillRect(x + 7, y + 16, c - 14, c - 26);
      if (rnd() < 0.35) { g.fillStyle = '#dfe3ea'; const h = 8 + rnd() * 20; g.fillRect(x + 7, y + 16, c - 14, h); g.fillStyle = '#c3cad8'; for (let k = 3; k < h; k += 4) g.fillRect(x + 7, y + 16 + k, c - 14, 1); }
      g.fillStyle = '#aab6cc'; g.fillRect(x + c / 2 - 1.5, y + 14, 3, c - 22);
      g.fillStyle = '#c9d2e4'; g.fillRect(x, y + c - 6, c, 6);
    }, '#f4f3ef'),
    luz: cria((g, x, y) => {
      if (rnd() < 0.42) return;
      g.fillStyle = ['#ffcf70', '#ffe0a0', '#ffb648', '#ffd98a'][floor(rnd() * 4)]; g.globalAlpha = 0.45 + rnd() * 0.55;
      g.fillRect(x + 7, y + 16, c - 14, c - 26); g.globalAlpha = 1; g.fillStyle = '#000'; g.fillRect(x + c / 2 - 1.5, y + 14, 3, c - 22);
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
  /** Peças pequenas de várias cores, numa malha só por monumento. */
  const colorido = lam({ vertexColors: true, side: THREE.DoubleSide });
  const carros: Fluxo[] = [], vagas: Parado[] = [], passeios: Fluxo[] = [], rodas: Parado[] = [], operarios: Parado[] = [];
  const roda = (x: number, z: number, y = 0, n = 3) => { for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2 + rnd(); rodas.push({ x: x + sin(a) * 0.62, y, z: z + cos(a) * 0.62, ang: a + PI }); } };
  const lampadas: number[] = [];
  const poste = (x: number, z: number, y = 0, h = 4.2, b = 0) => { lampadas.push(x + b, y + h, z); return [tinta(cil(0.05, 0.09, h, x, y, z, 6), '#59647c'), tinta(caixa(max(0.34, abs(b)), 0.08, 0.26, x + b / 2, y + h, z), '#59647c')]; };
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
  poe([caixa(34, 0.06, 330, 0, 0, -20), caixa(20, 0.06, 620, 0, 0, -612)], verde, raiz, false);
  // As duas pistas do Eixo contornam o Congresso e terminam na rotatória da UnB.
  const eixo = (l: number) => {
    const c = new THREE.CatmullRomCurve3([[21, 225], [21, -128], [21, -140], [27, -160], [45, -192], [46, -240], [30, -268], [14, -296], [14, -310], [14, -922], [16, -934]].map(([x, z]) => V(x * l, 0, z)), false, 'centripetal');
    return Array.from({ length: 500 }, (_, i) => c.getPointAt(i / 499));
  };
  const pistas = [eixo(1), eixo(-1)], asfalto: THREE.BufferGeometry[] = [], guias: THREE.BufferGeometry[] = [], faixas: THREE.BufferGeometry[] = [];
  const RT = V(0, 0, -946), circ = (rr: number, n = 40, c = RT) => Array.from({ length: n }, (_, i) => V(c.x + cos((i / n) * PI * 2) * rr, 0, c.z + sin((i / n) * PI * 2) * rr));
  for (const p of pistas) {
    asfalto.push(fita(p, 7, 0.1)); guias.push(fita(p, 8.2, 0.07));
    const e = rota(p);
    for (let d = 0; d < e.comp; d += 6) { const k = floor((d / e.comp) * (e.p.length - 1)), a = e.p[k], b = e.p[min(k + 1, e.p.length - 1)]; faixas.push(caixa(0.16, 0.02, 2.2, a.x, 0.11, a.z, Math.atan2(b.x - a.x, b.z - a.z))); }
  }
  asfalto.push(fita(circ(13), 7.4, 0.12, true)); guias.push(fita(circ(13), 8.6, 0.09, true));
  for (const l of [1, -1]) {
    guias.push(caixa(2, 0.12, 330, l * 26, 0, 40));
    for (const z of [-36, -99]) for (let k = 0; k < 6; k++) faixas.push(caixa(0.55, 0.02, 2.6, l * 21 - 2.9 + k * 1.16, 0.115, z));
  }
  poe(asfalto, via, raiz, false); poe(guias, calcada, raiz, false); poe(faixas, lam({ color: '#ffffff' }), raiz, false);
  const rua: THREE.BufferGeometry[] = [];
  for (let z = 30; z > -900; z -= 27) for (const l of [1, -1]) if (z > -130 || z < -300) rua.push(...poste(l * (z > -130 ? 16.6 : 9.4), z, 0, 4.4, l * 1.5));
  // Pontos de ônibus, bancos e lixeiras na calçada da Esplanada.
  for (const l of [1, -1]) for (const z of [-22, -62, -98]) {
    rua.push(tinta(caixa(2, 0.12, 5, l * 26.3, 2.1, z), '#f4f5f7'), tinta(caixa(0.08, 1.9, 4.6, l * 27.1, 0.2, z), '#8fb0e8'), tinta(caixa(0.5, 0.1, 3.4, l * 26.6, 0.62, z), '#1746c7'), tinta(caixa(0.08, 1.5, 1, l * 26.2, 0.3, z + 2.6), '#ffc933'));
    for (const dz of [-2.2, 2.2]) rua.push(tinta(cil(0.05, 0.05, 2, l * 26.9, 0.12, z + dz, 6), '#59647c'));
    rua.push(tinta(cil(0.18, 0.15, 0.6, l * 25.4, 0.12, z - 3.4, 8), '#2f8f6a')); roda(l * 26, z + 0.4, 0.12, 2);
  }
  // Rotatória: canteiro com a sigla da universidade.
  const totem = (x: number, z: number, ry: number) => { const t = letreiro('UnB', 5.4, 2.5, '#ffffff', '#1746c7'); t.position.set(x, 2.3, z); t.rotation.y = ry; raiz.add(t); rua.push(...poe3([caixa(5.7, 2.8, 0.36, 0, 0, 0), caixa(6.4, 0.9, 1, 0, -0.9, 0)].map((g) => tinta(g, '#f4f3ef')), x - sin(ry) * 0.2, 0.9, z - cos(ry) * 0.2, ry)); };
  poe(plana(new THREE.CylinderGeometry(8.8, 8.8, 0.3, 40)).translate(0, 0.15, -946), verde, raiz, false); totem(0, -943.5, 0.1);
  poe(rua, colorido);
  carros.push({ rota: rota(pistas[0]), n: 84, vel: 7, faixas: [1.7, -1.7], onibus: true }, { rota: rota([...pistas[1]].reverse()), n: 84, vel: 7, faixas: [1.7, -1.7], onibus: true }, { rota: rota(circ(13).reverse(), true), n: 6, vel: 4, faixas: [1.6] });
  for (const l of [1, -1]) passeios.push({ rota: rota([V(l * 26, 0.12, 40), V(l * 26, 0.12, -122)]), n: 26, vel: 0.9 });

  const disco = (x: number, z: number, r: number, m = calcada, y = 0.12) => poe(plana(new THREE.CylinderGeometry(r, r, 0.12, 48)).translate(x, y, z), m, raiz, false);

  // ── Esplanada: os ministérios. O MCTI acende; o lote do Eldorado está em obra ──
  const mins: THREE.BufferGeometry[] = [], tampos: THREE.BufferGeometry[] = [], vidros: THREE.BufferGeometry[] = [], miudo: THREE.BufferGeometry[] = [];
  const mcti = novaFachada();
  for (let i = 0; i < 9; i++) for (const lado of [1, -1]) {
    const z = 0 - i * 18, x = lado * 42;
    if (i > 6 || (lado === -1 && i === 6)) continue;
    const g = predio(28, 11.2, 5.5, x, 1.6, z);
    if (lado === 1 && i === 4) poe(g, mcti); else mins.push(g);
    tampos.push(caixa(28.6, 0.5, 6.1, x, 12.8, z), ...poe3(moldura(28, 11.2, 5.5, 1.6, 1.75), x, 1.6, z));
    // Pilotis, saguão de vidro, marquise na ponta e casa de máquinas no telhado.
    for (let c = 0; c < 8; c++) for (const dz of [-2.2, 2.2]) tampos.push(caixa(0.42, 1.6, 0.42, x - 12.6 + c * 3.6, 0, z + dz));
    tampos.push(caixa(3.6, 0.22, 4.6, x - lado * 15.4, 1.45, z), caixa(0.16, 1.45, 0.16, x - lado * 16.8, 0, z - 1.9), caixa(0.16, 1.45, 0.16, x - lado * 16.8, 0, z + 1.9), caixa(30, 0.14, 7, x, 0, z));
    tampos.push(caixa(7, 1.3, 3.4, x + 4, 13.3, z), caixa(3, 0.9, 2.6, x - 7, 13.3, z)); vidros.push(caixa(23, 1.45, 3.2, x, 0.1, z));
    for (let k = 0; k < 4; k++) miudo.push(tinta(caixa(1, 0.6, 1, x - 11 + k * 1.7 + (k > 1 ? 14 : 0), 13.3, z - 1.4), '#b9c2d2'), tinta(cil(0.32, 0.32, 0.08, x - 11 + k * 1.7 + (k > 1 ? 14 : 0), 13.9, z - 1.4, 10), '#59647c'));
    miudo.push(tinta(cil(0.04, 0.06, 3.4, x + 5.5, 14.6, z, 5), '#59647c'), tinta(aro(0.5, 0.05, 0, 12).rotateX(PI / 2).translate(x + 5.5, 16.6, z), '#59647c'));
    if (i % 2) for (let v = 0; v < 6; v++) vagas.push({ x: x - 9 + v * 3.4, y: 0.08, z: z - 7.4, ang: v % 3 ? 0 : PI });
  }
  poe(mins, fachada); poe(tampos, concreto);
  poe(vidros, vidro); poe(miudo, colorido);
  // O MCTI: empena azul com friso e placa.
  poe(caixa(0.5, 14.5, 6.2, 27.7, 0, -72), cobalto);
  poe([caixa(0.62, 14.7, 0.22, 27.7, 0, -75.1), caixa(0.62, 14.7, 0.22, 27.7, 0, -68.9), caixa(0.62, 0.22, 6.4, 27.7, 14.5, -72), ...Array.from({ length: 7 }, (_, k) => caixa(0.56, 0.05, 6.1, 27.7, 1.6 + k * 1.6, -72))], concreto);
  for (const [px, pz, ry, w] of [[27.42, -72, -PI / 2, 4.6], [31.4, -69, 0, 5]] as const) { const pl = letreiro('MCTI', w, w * 0.36, '#ffffff', '#1746c7'); pl.position.set(px, 11.9, pz); pl.rotation.y = ry; raiz.add(pl); }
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
  const trelica = (h: number, l: number) => { const g: THREE.BufferGeometry[] = [], n = floor(h / 1.5); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.push(caixa(0.13, h, 0.13, a * l, 0, b * l)); for (let k = 0; k < n; k++) for (const [a, b, c, d] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) g.push(haste(V(a * l, k * 1.5, b * l), V(c * l, (k + 1) * 1.5, d * l), 0.05, 4), haste(V(a * l, k * 1.5, b * l), V(c * l, k * 1.5, d * l), 0.04, 4)); return g; };
  poe([...trelica(27, 0.5), caixa(3, 0.8, 3)], terra, grua);
  const braco = new THREE.Group(); braco.position.y = 26; grua.add(braco);
  poe([...trelica(22, 0.42).map((g) => g.rotateZ(PI / 2)), ...trelica(6, 0.42).map((g) => g.rotateZ(-PI / 2)), caixa(3, 2, 1.8, 5, -1.6, 0), haste(V(0, 4, 0), V(-18, 0.5, 0), 0.07), haste(V(0, 4, 0), V(5, 0.5, 0), 0.07), caixa(0.5, 4, 0.5), haste(V(-15, 0, 0), V(-15, -9, 0), 0.05), caixa(3.4, 0.5, 1.4, -15, -9.5, 0)], terra, braco);
  poe([tinta(caixa(1.5, 1.7, 1.4, -1.3, -2.1, 0.9), '#f4f5f7'), tinta(caixa(1.3, 0.8, 1.45, -1.45, -1.3, 0.95), '#22324f'), tinta(caixa(0.9, 0.5, 0.9, -15, -0.5, 0), '#ffc933'), ...[-1, 0, 1].map((k) => tinta(cil(0.16, 0.16, 3.2, 0, 0, 0, 8).rotateZ(PI / 2).translate(-13.4, -8.8, k * 0.4), '#9aa3b2'))], colorido, braco);
  // Canteiro: tapume, andaime, contêiner, materiais, betoneira e a equipe.
  const cant: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 13; k++) cant.push(tinta(caixa(2.3, 1.6, 0.1, -14.5 + k * 2.4, 0, 9), k % 2 ? '#1746c7' : '#f4f3ef'));
  for (let k = 0; k < 7; k++) cant.push(tinta(caixa(0.1, 1.6, 2.3, -15.8, 0, 7.8 - k * 2.4), k % 2 ? '#f4f3ef' : '#1746c7'));
  for (let y = 0; y < 7; y++) { for (let k = 0; k < 6; k++) cant.push(tinta(cil(0.05, 0.05, 2.7, -12.4 + k * 2.1, y * 2.7, 4.5, 5), '#8a94a8'), tinta(cil(0.05, 0.05, 2.7, -12.4 + k * 2.1, y * 2.7, 5.5, 5), '#8a94a8')); cant.push(tinta(caixa(10.8, 0.08, 1.1, -7.2, y * 2.7 + 2.5, 5), '#c9a36a'), tinta(caixa(10.8, 0.05, 0.05, -7.2, y * 2.7 + 3.4, 5.5), '#8a94a8'), tinta(haste(V(-12.4, y * 2.7, 5.5), V(-10.3, y * 2.7 + 2.7, 5.5), 0.04, 4), '#8a94a8')); }
  cant.push(tinta(caixa(5.4, 2.3, 2.3, 10, 0, 6.8), '#ffc933'), tinta(caixa(0.9, 1.7, 0.06, 8.6, 0, 7.98), '#59647c'), tinta(caixa(1.4, 0.8, 0.06, 11, 1, 7.98), '#22324f'));
  for (let k = 0; k < 5; k++) cant.push(tinta(cil(0.13, 0.13, 6, 0, 0, 0, 7).rotateZ(PI / 2).translate(4, 0.2 + floor(k / 3) * 0.27, 6.4 + (k % 3) * 0.3), '#b5653f'), tinta(caixa(1.5, 0.22, 1, -1.8, k * 0.23, 7.2), k % 2 ? '#c04a30' : '#a83e27'));
  cant.push(tinta(plana(new THREE.ConeGeometry(1.7, 1.2, 12)).translate(4, 0.6, 3.6), '#d9c39a'), tinta(cil(0.55, 0.75, 1.2, 0, 0, 0, 12).rotateZ(0.7).translate(7, 1, 4.6), '#ff7a2a'), tinta(caixa(1.4, 0.4, 0.9, 7, 0.2, 4.6), '#59647c'));
  poe(cant, colorido, obra);
  for (const [x, z, a] of [[-4, 7.4, 0.4], [2, 7.7, -1.2], [5.6, 5.6, 1.4], [8.2, 4.4, -1.4], [-10, 7.2, 2.6], [13.4, 6.2, -0.6]]) operarios.push({ x: x - 40, y: 0, z: z - 126, ang: a });
  for (const [x, y, a] of [[-9, 2.58, 3], [-5, 5.28, 3.4], [-10.5, 7.98, 2.6]]) operarios.push({ x: x - 40, y, z: 5 - 126, ang: a });
  vivos.obra = (_f, p, t) => {
    const nivel = 1 + p * 6.4;
    lajes.forEach((l, i) => { const k = min(1, max(0, nivel - i)); l.visible = k > 0.001; l.position.y = i * 2.7 + (1 - k) ** 2 * 9; l.scale.setScalar(max(0.001, 0.6 + 0.4 * k)); });
    braco.rotation.y = 0.5 + sin(t * 0.25) * 0.5;
  };

  // ── PMI-DF: Congresso. 160 janelas, uma por combinação testada ─────────
  const cong = grupo(0, 0, -215);
  poe([caixa(74, 5, 24, 0, 0, 0), caixa(78, 0.6, 27, 0, 5, 0), plana(new THREE.BoxGeometry(11, 0.4, 25)).rotateX(0.215).translate(0, 2.75, 25), ...[-5.4, 5.4].map((x) => plana(new THREE.BoxGeometry(0.2, 1, 25)).rotateX(0.215).translate(x, 3.2, 25)), caixa(80, 0.2, 40, 0, 0, 3)], concreto, cong);
  const pc: THREE.BufferGeometry[] = [];
  for (let x = -37; x <= 37.1; x += 3.7) if (abs(x) > 5.5) pc.push(caixa(0.34, 5, 0.8, x, 0, 13)); else pc.push(caixa(0.34, 5, 0.8, x, 0, -13));
  for (const x of [-3.5, 3.5]) { for (let k = 0; k <= 21; k++) pc.push(caixa(4.72, 0.16, 13.35, x, 1.9 + k * 1.95, -14)); for (const z of [-7.38, -20.62]) for (const dx of [-2.1, 0, 2.1]) pc.push(caixa(0.16, 42, 0.16, x + dx, 0, z)); pc.push(caixa(3, 1.3, 6, x, 42, -14)); }
  pc.push(aro(8.6, 0.22, 5.75, 48, -22), aro(6.2, 0.2, 5.7, 44, 23), aro(11.25, 0.26, 12.25, 52, 23), caixa(78.3, 0.34, 0.3, 0, 5.6, 13.4), caixa(78.3, 0.34, 0.3, 0, 5.6, -13.4));
  poe(pc, concreto, cong);
  // Mastro com a bandeira, antenas, guarda-corpo da rampa e visitantes na laje.
  const brasil = (g: THREE.BufferGeometry, z: number, c: string) => tinta(g.translate(33.4, 21.6, 20 + z), c);
  poe([tinta(cil(0.09, 0.2, 24, 30, 0, 20, 8), '#d7dce6'), brasil(caixa(6.4, 4.4, 0.05, 0, -2.2, 0), 0, '#159447'), ...[-0.05, 0.05].flatMap((z) => [brasil(plana(new THREE.CircleGeometry(1, 4)).scale(2.7, 1.8, 1), z, '#ffd21f'), brasil(plana(new THREE.CircleGeometry(1.05, 24)), z * 1.6, '#1c3fa8'), brasil(caixa(1.9, 0.2, 0.01, 0, -0.1, 0), z * 1.9, '#ffffff')]),
    ...[-3.5, 3.5].flatMap((x) => [tinta(cil(0.05, 0.08, 5, x, 43.3, -12, 6), '#59647c'), tinta(bola(0.16, x, 48.3, -12, 8), '#ff3a24')])], colorido, cong);
  const espC = criarAgua(plana(new THREE.PlaneGeometry(22, 12)).rotateX(-PI / 2)); espC.malha.position.set(-23, 0.3, -186); raiz.add(espC.malha); aguas.push(espC);
  poe([caixa(23, 0.34, 0.5, -23, 0, 35.2), caixa(23, 0.34, 0.5, -23, 0, 22.8), caixa(0.5, 0.34, 12.6, -34.3, 0, 29), caixa(0.5, 0.34, 12.6, -11.7, 0, 29)], concreto, cong);
  passeios.push({ rota: rota([V(-9, 0.2, -170), V(9, 0.2, -170), V(26, 0.2, -186)]), n: 12, vel: 0.8 }, { rota: rota([V(-34, 5.6, -205), V(34, 5.6, -205)]), n: 10, vel: 0.7 }); roda(8, -172); roda(-6, -166, 0, 4);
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
  arcos.push(...poe3(moldura(21, 9, 21, 3, 3), 0, 0.5, 0), caixa(26, 0.3, 26, 0, 11.4, 0), caixa(8, 1.2, 8, 0, 11.7, 0), caixa(25, 0.35, 4.4, 27, 0.1, 0));
  for (let i = 0; i <= 10; i++) for (const z of [-2.1, 2.1]) arcos.push(caixa(0.1, 0.8, 0.1, 15 + i * 2.4, 0.45, z));
  for (const z of [-2.1, 2.1]) arcos.push(caixa(24.6, 0.08, 0.1, 27, 1.2, z));
  poe(arcos, concreto, itam); poe(dentro, fachada, itam);
  // Jardim aquático e o "Meteoro" de mármore; terraço com plantas.
  const jd: THREE.BufferGeometry[] = [];
  for (const [x, z, e] of [[-6, 21, 2.6], [9, 20, 2], [-20, 9, 2.2], [-21, -8, 1.8]]) { jd.push(tinta(cil(e, e * 1.1, 0.3, x, 0, z, 16), '#d8d2c2')); for (let k = 0; k < 6; k++) jd.push(tinta(plana(new THREE.IcosahedronGeometry(0.5 + rnd() * 0.5, 1)).translate(x + (rnd() - 0.5) * e, 0.7, z + (rnd() - 0.5) * e), ['#5f8148', '#83a05a', '#e58ab4', '#ffc021'][k % 4])); }
  for (let k = 0; k < 14; k++) jd.push(tinta(plana(new THREE.IcosahedronGeometry(0.7, 1)).translate(-11 + (k % 7) * 3.6, 12, k < 7 ? 10.6 : -10.6), k % 3 ? '#6f8f4e' : '#83a05a'));
  for (let k = 0; k < 5; k++) jd.push(tinta(plana(new THREE.SphereGeometry(1.9, 10, 8, k * 1.257, 1.0)).translate(1.5, 1.9, 21.5), '#fbfaf6'));
  poe(jd, colorido, itam);
  const espelho = itam.clone(); espelho.scale.y = -1; espelho.traverse((o) => { o.castShadow = false; }); raiz.add(espelho);
  const fontes = [[-26, 6], [-20, 22], [-3, 27], [14, 25], [28, 12], [30, -8]].map(([x, z]) => new THREE.Vector2(-84 + x, -318 + z));
  const agA = criarAgua(new THREE.ShapeGeometry(new THREE.Shape().absellipse(-84, 318, 40.3, 34.3, 0, PI * 2, false), 60).rotateX(-PI / 2).translate(0, -0.12, 0), fontes);
  raiz.add(agA.malha); aguas.push(agA);
  const borda = (rx: number, rz: number) => Array.from({ length: 64 }, (_, i) => V(-84 + cos((i / 64) * PI * 2) * rx, 0, -318 + sin((i / 64) * PI * 2) * rz));
  poe(fita(borda(42, 36), 4.4, 0.14, true), calcada, raiz, false); poe(fita(borda(40.1, 34.1), 0.6, 0.3, true), concreto, raiz, false);
  passeios.push({ rota: anel(-84, 0.14, -318, 42.3, 36.3), n: 18, vel: 0.8 }); roda(-55, -291); roda(-103, -285, 0, 2);
  vivos.civicwater = (f) => { agA.u.foco.value = f; };

  // ── HumanoBill: a fatura como edifício. 24 linhas, algumas saem do lugar ─
  disco(66, -412, 24);
  const bill = grupo(66, 0, -412, 0.12);
  poe([caixa(23, 50, 4, 0, 1.5, -2.4), caixa(27, 1.5, 12, 0, 0, 0)], concreto, bill);
  poe(caixa(23.1, 3.6, 0.4, 0, 47, -0.3), cobalto, bill);
  const bd: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 25; i++) bd.push(caixa(23.5, 0.09, 4.5, 0, 3.25 + i * 1.78, -2.4));
  for (let k = 0; k < 20; k++) bd.push(plana(new THREE.BoxGeometry(0.82, 0.82, 4)).rotateZ(PI / 4).translate(-10.9 + k * 1.15, 51.5, -2.4));
  bd.push(caixa(0.5, 50, 4.6, -11.6, 1.5, -2.4), caixa(0.5, 50, 4.6, 11.6, 1.5, -2.4), caixa(0.14, 43, 0.3, 6.1, 3.2, -0.3), caixa(30, 0.5, 15, 0, 0, 0.6), caixa(28.4, 1, 13.4, 0, 0, 0.3));
  poe(bd, concreto, bill);
  poe(Array.from({ length: 24 }, (_, i) => [-1, 1].map((l) => caixa(0.12, 1.1, 3.4, l * 11.85, 3.7 + i * 1.78, -2.4))).flat(), vidro, bill);
  const tit = letreiro('FATURA', 11.5, 2.7, '#ffffff', '#1746c7'); tit.position.set(-4.6, 48.8, -0.05); bill.add(tit);
  const det: THREE.BufferGeometry[] = [tinta(caixa(2, 2, 0.3, 9, 47.8, 0), '#ffc933'), tinta(caixa(2, 0.14, 0.34, 9, 48.6, 0), '#1746c7')];
  for (let x = -10.4, k = 0; x < 3; k++) { const w = 0.12 + rnd() * 0.3; det.push(tinta(caixa(w, 1.35, 0.2, x, 1.75, -0.3), '#0c1a45')); x += w + 0.16 + rnd() * 0.2; }
  det.push(tinta(caixa(3.4, 1.4, 0.3, 8, 1.6, -0.25), '#22324f'), tinta(caixa(0.08, 1.4, 0.36, 8, 1.6, -0.25), '#c8cfda'), tinta(caixa(4.4, 0.16, 2, 8, 3.05, 0.7), '#1746c7'), tinta(cil(0.05, 0.05, 4, 7, 52, -2.4, 6), '#59647c'), tinta(bola(0.2, 7, 56, -2.4, 8), '#ff3a24'));
  for (const x of [-7, 0, 7]) det.push(tinta(caixa(2.4, 0.14, 0.7, x, 1.95, 4.6), '#c9a36a'), tinta(caixa(0.14, 0.45, 0.6, x - 0.9, 1.5, 4.6), '#59647c'), tinta(caixa(0.14, 0.45, 0.6, x + 0.9, 1.5, 4.6), '#59647c'));
  poe(det, colorido, bill);
  passeios.push({ rota: anel(66, 0.18, -412, 20.5), n: 14, vel: 0.8 }); roda(56, -399, 0.18); roda(76, -397, 0.18, 4); roda(63, -404.5, 1.5, 2);
  const matLinha = lam({ color: '#8fa9dc', emissive: '#ffcf70', emissiveIntensity: 0 });
  const matErro = lam({ color: '#c8402a', emissive: '#c8402a', emissiveIntensity: 0.15 });
  const erros = new Set([4, 9, 10, 16, 21]);
  const soltas: { o: THREE.Mesh; i: number }[] = [];
  const fixas: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 24; i++) {
    const y = 3.6 + i * 1.78, w = 9 + rnd() * 5.5;
    fixas.push(caixa(3, 0.95, 0.5, 8.8, y, 0));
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
    // Coluna em bumerangue: fina no chão, larga na cintura e fina de novo na ponta.
    col.push(tubo(pts, 26, (u) => 0.34 + 0.62 * sin(PI * min(1, u * 1.06)) ** 0.8, 6).scale(1, 1, 0.72).rotateY(a), bola(0.5, perfil(0), 0.1, 0, 7).rotateY(a));
  }
  const nervura: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 48; i++) if (i % 3) nervura.push(tubo(Array.from({ length: 9 }, (_, k) => V(perfil((k / 8) * 21.6) - 0.42, (k / 8) * 21.6, 0)), 12, () => 0.07, 4).rotateY((i / 48) * PI * 2));
  for (let k = 1; k < 9; k++) nervura.push(aro(perfil(k * 2.4) - 0.42, 0.06, k * 2.4, 48));
  poe(nervura, concreto, cat, false);
  col.push(plana(new THREE.TorusGeometry(perfil(21) - 0.2, 0.45, 6, 40)).rotateX(PI / 2).translate(0, 21, 0));
  col.push(caixa(0.35, 10, 0.35, 0, 24, 0), caixa(3.4, 0.35, 0.35, 0, 31, 0));
  poe(col, concreto, cat);
  // Vitral de ondas azuis, verdes e brancas, com os filetes de chumbo.
  const cvV = document.createElement('canvas'); cvV.width = cvV.height = 512;
  const gv = cvV.getContext('2d')!; gv.fillStyle = '#2f63d6'; gv.fillRect(0, 0, 512, 512);
  for (let k = 0; k < 15; k++) {
    gv.fillStyle = ['#7cc4f5', '#1b3fa8', '#2fa78f', '#eaf4ff', '#4f8cf0'][k % 5]; gv.globalAlpha = 0.85; const y = rnd() * 512, h = 18 + rnd() * 44, f = 1 + floor(rnd() * 2), fase = rnd() * 6;
    gv.beginPath(); for (let x = 0; x <= 512; x += 16) gv.lineTo(x, y + sin((x / 512) * PI * 2 * f + fase) * 46); for (let x = 512; x >= 0; x -= 16) gv.lineTo(x, y + h * (0.6 + 0.4 * cos((x / 512) * PI * 2)) + sin((x / 512) * PI * 2 * f + fase) * 46); gv.fill();
  }
  gv.globalAlpha = 0.55; gv.strokeStyle = '#0c1a45'; gv.lineWidth = 2; for (let k = 0; k <= 16; k++) { gv.beginPath(); gv.moveTo(k * 32, 0); gv.lineTo(k * 32, 512); gv.moveTo(0, k * 32); gv.lineTo(512, k * 32); gv.stroke(); }
  const txV = new THREE.CanvasTexture(cvV); txV.colorSpace = THREE.SRGBColorSpace; txV.wrapS = txV.wrapT = THREE.RepeatWrapping; txV.repeat.set(4, 1); txV.anisotropy = 8;
  // Espelho d'água em volta, rampa de entrada, os quatro evangelistas e o campanário.
  const anelA = criarAgua(plana(new THREE.RingGeometry(17.6, 21.6, 64)).rotateX(-PI / 2)); anelA.malha.position.set(-60, 0.32, -510); raiz.add(anelA.malha); aguas.push(anelA);
  const cp: THREE.BufferGeometry[] = [aro(17.5, 0.22, 0.3, 64), aro(21.7, 0.22, 0.3, 64)];
  cp.push(...poe3([caixa(4, 2.4, 0.3, 0, 0, 22), caixa(0.3, 1.8, 7, -1.9, 0, 19), caixa(0.3, 1.8, 7, 1.9, 0, 19), caixa(4.1, 0.2, 7, 0, 1.8, 19)], 0, 0, 0, 2.7));
  for (const x of [-4.5, 4.5]) cp.push(...poe3([caixa(0.7, 13, 0.9, x, 0, 0)], -21, 0, 10, 0.5)); cp.push(...poe3([caixa(11, 0.7, 1.1, 0, 12.4, 0), cil(1.8, 2.6, 2.2, 13.5, 0, -2, 20).scale(1, 1, 0.8)], -21, 0, 10, 0.5));
  poe(cp, concreto, cat);
  const br: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 4; k++) br.push(...poe3([tinta(plana(new THREE.LatheGeometry([[0, 0], [0.5, 0.05], [0.36, 0.7], [0.22, 1.6], [0.62, 1.7], [0.7, 0.9], [0.8, 0.05]].map(([x, y]) => new THREE.Vector2(x, y)), 14)).translate(-3 + k * 2, 9.9, 0), '#a06a2c'), tinta(cil(0.05, 0.05, 0.9, -3 + k * 2, 11.5, 0, 5), '#59647c')], -21, 0, 10, 0.5));
  for (let k = 0; k < 4; k++) { const a = 0.35 + k * 0.17 + (k > 1 ? 0.75 : 0), x = sin(a) * 23.6, z = cos(a) * 23.6; br.push(...poe3([tinta(cil(0.6, 0.7, 0.5, 0, 0.1, 0, 10), '#d8d2c2'), tinta(cil(0.26, 0.5, 2, 0, 0.6, 0, 10), '#6f5a3a'), tinta(cil(0.46, 0.3, 0.6, 0, 2.3, 0, 10), '#7d6641'), tinta(bola(0.24, 0, 3.15, 0, 9), '#7d6641'), tinta(haste(V(0.36, 2.7, 0), V(0.5, 2.1, 0.42), 0.11), '#6f5a3a'), tinta(caixa(0.4, 0.5, 0.1, 0.3, 1.95, 0.5), '#8c754c')], x, 0, z, a)); }
  poe(br, colorido, cat);
  passeios.push({ rota: anel(-60, 0.18, -510, 25.4), n: 22, vel: 0.8 }); roda(-45, -489, 0.18, 4); roda(-74, -489, 0.18); roda(-37, -500, 0.18, 2);
  const vitral = lam({ color: '#ffffff', map: txV, emissive: '#ffffff', emissiveMap: txV, emissiveIntensity: 0.1, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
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
  for (let i = 0; i < 3; i++) tre.push(tubo(Array.from({ length: 6 }, (_, k) => pt(k * 4.5, i)), 10, (u) => 1.25 - u * 0.5, 4), caixa(3.4, 0.7, 3.4, pt(0, i).x, 0, pt(0, i).z));
  tre.push(caixa(17, 0.8, 17, 0, 22, 0), caixa(18, 0.8, 18, 0, 26, 0), caixa(2.2, 22, 2.2), caixa(5.4, 0.4, 5.4, 0, 44, 0), ...poe3(moldura(15, 3.2, 15, 1.6, 2.5), 0, 22.8, 0));
  for (const [w, y] of [[8.9, 26.8], [2.6, 44.4]]) for (const l of [-1, 1]) for (const e of [0.45, 0.95]) tre.push(caixa(w * 2, 0.07, 0.07, 0, y + e, l * w), caixa(0.07, 0.07, w * 2, l * w, y + e, 0));
  for (let k = 0; k <= 8; k++) for (const l of [-1, 1]) tre.push(caixa(0.09, 1, 0.09, -8.9 + k * 2.22, 26.8, l * 8.9), caixa(0.09, 1, 0.09, l * 8.9, 26.8, -8.9 + k * 2.22));
  // Mastro em faixas, parabólicas, luzes de aviso e a feira ao pé da torre.
  const tv: THREE.BufferGeometry[] = [];
  for (let k = 0; k < 6; k++) tv.push(tinta(cil(0.3 - k * 0.03, 0.33 - k * 0.03, 3, 0, 66 + k * 3, 0, 8), k % 2 ? '#f4f5f7' : '#d43a26'));
  tv.push(tinta(bola(0.34, 0, 84.2, 0, 8), '#ff3a24'));
  for (const [y, a] of [[46.6, 0.5], [47.4, 2.4], [52, 4.2], [55, 1.3], [58, 3.2]]) { const q = raio(y) + 0.9; tv.push(...poe3([tinta(plana(new THREE.SphereGeometry(1.15, 14, 6, 0, PI * 2, 0, PI * 0.38)).rotateX(-PI / 2).translate(0, 0, 0.4), '#eef1f6'), tinta(haste(V(0, 0, -0.6), V(0, 0, 0.5), 0.05), '#59647c'), tinta(haste(V(0, 0, -0.9), V(0, 0, 0.3), 0.09), '#59647c')], sin(a) * q, y, cos(a) * q, a)); }
  for (let k = 0; k < 15; k++) { const a = (k / 15) * PI * 2 + 0.2, cr = ['#c8402a', '#ffc933', '#1746c7', '#2f8f6a', '#f4f3ef'][k % 5];
    tv.push(...poe3([tinta(plana(new THREE.ConeGeometry(2.1, 1.1, 4)).rotateY(PI / 4).translate(0, 2.75, 0), cr), tinta(caixa(2.6, 0.7, 0.9, 0, 0, 0.5), '#c9a36a'), ...[-1.3, 1.3].flatMap((x) => [-1.3, 1.3].map((z) => tinta(cil(0.045, 0.045, 2.2, x, 0, z, 5), '#59647c'))), ...[-0.8, 0, 0.8].map((x, n) => tinta(caixa(0.45, 0.28, 0.5, x, 0.7, 0.5), ['#ff7a2a', '#83a05a', '#e58ab4'][(k + n) % 3]))], sin(a) * 21.5, 0.18, cos(a) * 21.5, a + PI)); if (k % 2) roda(66 + sin(a) * 18.4, -612 + cos(a) * 18.4, 0.18, 2); }
  poe(tv, colorido, torre);
  passeios.push({ rota: anel(66, 0.18, -612, 16.6), n: 24, vel: 0.75 });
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
  // Nervuras da haste, estrutura das cúpulas, mirante com guarda-corpo, portas e luz de aviso.
  const tf: THREE.BufferGeometry[] = [aro(4.7, 0.16, 3, 32), aro(3.1, 0.14, 9, 32), aro(2.3, 0.12, 20, 28), aro(2, 0.12, 38, 28), aro(1.0, 0.12, 44, 20)];
  for (let k = 0; k < 12; k++) tf.push(tubo([[7.4, 0.1], [4.62, 3], [3.02, 9], [2.24, 20], [1.94, 38], [0.94, 44]].map(([x, y]) => V(x, y, 0)), 20, () => 0.09, 4).rotateY((k / 12) * PI * 2));
  for (const dir of [1, -1]) {
    const y = (dir > 0 ? 30 : 22) + 2.1, x = dir * 14;
    for (let k = 0; k < 8; k++) tf.push(plana(new THREE.TorusGeometry(6.06, 0.07, 4, 28, PI)).rotateY((k / 8) * PI).translate(x, y, 0));
    for (const e of [0.25, 0.5, 0.75]) tf.push(aro(6.06 * cos(e * PI / 2), 0.06, y + 6.06 * sin(e * PI / 2), 32, x));
    tf.push(aro(6.5, 0.2, y, 36, x), aro(6.9, 0.05, y + 0.9, 36, x), aro(6.9, 0.05, y + 0.5, 36, x), aro(4.2, 0.12, y - 1.2, 30, x), plana(new THREE.RingGeometry(6, 7, 36)).rotateX(-PI / 2).translate(x, y + 0.05, 0));
    for (let k = 0; k < 18; k++) tf.push(cil(0.045, 0.045, 0.9, x + cos((k / 18) * PI * 2) * 6.9, y, sin((k / 18) * PI * 2) * 6.9, 5));
  }
  for (let y = 50; y < 70; y += 4) tf.push(aro(0.62, 0.05, y, 14), ...[0, 1, 2].map((k) => haste(V(0, y, 0), V(cos(k * 2.1) * 0.62, y, sin(k * 2.1) * 0.62), 0.03, 4)));
  poe(tf, concreto, flor);
  const td: THREE.BufferGeometry[] = [tinta(bola(0.4, 0, 72.3, 0, 8), '#ff3a24'), tinta(bola(0.28, 0, 48.6, 0.4, 8), '#ff3a24')];
  for (let k = 0; k < 4; k++) td.push(...poe3([tinta(caixa(1.7, 2.3, 0.5, 0, 0.1, 6), '#22324f'), tinta(caixa(2.5, 0.2, 1.8, 0, 2.4, 6.6), '#1746c7')], 0, 0, 0, k * PI / 2));
  for (let k = 0; k < 10; k++) td.push(...poe3([tinta(caixa(2.2, 0.14, 0.7, 0, 0.6, 16), '#c9a36a'), tinta(caixa(1.8, 0.5, 0.4, 0, 0.12, 16), '#d8d2c2')], 0, 0, 0, (k / 10) * PI * 2));
  poe(td, colorido, flor);
  passeios.push({ rota: anel(-66, 0.18, -716, 20), n: 18, vel: 0.8 }); roda(-54, -701, 0.18, 4); roda(-78, -702, 0.18); roda(-66, -696, 0.18, 2);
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
  const fd: THREE.BufferGeometry[] = [];
  cantos.forEach(([x, z], k) => {
    pil.push(...poe3(moldura(22, 9.6, 9, 1.6, 2.2), x, 2.6, z), caixa(6, 1.8, 4, x + 5, 12.7, z));
    // Telhado de fábrica: chaminés, exaustores, dutos e caixa-d'água. Embaixo, doca com caixas.
    for (const dx of [-8, -5.4]) fd.push(tinta(cil(0.7, 0.85, 5.6, x + dx, 12.7, z - 1.6, 14), '#d7dce6'), tinta(cil(0.74, 0.74, 0.7, x + dx, 16.6, z - 1.6, 14), '#d43a26'));
    for (let e = 0; e < 3; e++) fd.push(tinta(caixa(1.6, 0.9, 1.6, x - 2.4 + e * 2, 12.7, z + 2.4), '#9aa3b2'), tinta(cil(0.6, 0.6, 0.12, x - 2.4 + e * 2, 13.6, z + 2.4, 12), '#33405c'));
    fd.push(tinta(haste(V(x - 7, 13.2, z + 0.6), V(x + 2, 13.2, z + 0.6), 0.28, 8), '#8a94a8'), tinta(cil(1.3, 1.3, 2, x + 9, 12.7, z, 14), '#8fa9dc'), tinta(caixa(20, 2.3, 5, x, 0.3, z), '#33405c'));
    const f = z > 0 ? 1 : -1; for (let e = 0; e < 3; e++) fd.push(tinta(caixa(3.4, 1.9, 0.12, x - 6 + e * 6, 0.35, z + f * 2.56), '#c8cfda'), tinta(caixa(3.6, 0.2, 0.2, x - 6 + e * 6, 2.3, z + f * 2.6), ['#1746c7', '#c8402a', '#ffc933', '#2f8f6a'][k]));
    for (let e = 0; e < 7; e++) fd.push(tinta(caixa(1.1, 1, 1.1, x - 9 + (e % 4) * 1.3, 0.3 + floor(e / 4), z + f * 6.6), e % 2 ? '#c9a36a' : '#b58c52'));
  });
  // Trilhos com dormentes e um braço mecânico em cada canto do circuito. Aqui não há pessoas, de propósito.
  for (let k = 0; k < 64; k++) { const l = k < 32 ? 1 : -1, u = (k % 32) / 31; fd.push(tinta(caixa(0.3, 0.1, 1.5, -18 + u * 36, 0.32, l * 7), '#59647c')); }
  for (const [x, z] of [[-22, 0], [22, 0], [0, 10.4], [0, -10.4]]) fd.push(tinta(cil(0.9, 1.1, 0.7, x, 0.3, z, 14), '#33405c'), tinta(haste(V(x, 1, z), V(x * 0.96, 3.6, z * 0.9), 0.28), '#ffc933'), tinta(bola(0.42, x * 0.96, 3.6, z * 0.9, 9), '#33405c'), tinta(haste(V(x * 0.96, 3.6, z * 0.9), V(x * 0.84, 2.6, z * 0.72), 0.2), '#ffc933'), tinta(caixa(0.6, 0.3, 0.6, x * 0.84, 2.3, z * 0.72), '#59647c'));
  poe(fd, colorido, fab);
  poe(pil, concreto, fab);
  const trilho = new THREE.CatmullRomCurve3([V(-18, 0.6, 7), V(18, 0.6, 7), V(18, 0.6, -7), V(-18, 0.6, -7)], true, 'catmullrom', 0.15);
  poe(plana(new THREE.TubeGeometry(trilho, 80, 0.22, 5, true)), new THREE.MeshBasicMaterial({ color: '#5b7fe0' }), fab, false);
  const pulsos = Array.from({ length: 7 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.95 - i * 0.1, 12, 8), new THREE.MeshBasicMaterial({ color: '#ffc933' })); fab.add(m); return m; });
  vivos.darkfactory = (f, _p, t, n) => {
    const u = (t * 0.085) % 1;
    pulsos.forEach((p, i) => { p.position.copy(trilho.getPointAt((u - i * 0.012 + 1) % 1)); p.visible = n > 0.3; });
    matBlocos.forEach((m, i) => { const d = abs(((u * 4 - i - 0.05 + 6) % 4) - 2) - 0; const perto = max(0, d - 1.15) / 0.85; m.emissiveIntensity = n * (0.1 + (1 - f) * 0.4 + perto * 1.7); });
  };

  // ── SkillGap: o Museu Nacional. A cúpula se abre num corte e mostra a linha ─
  disco(-66, -866, 33);
  const museu = grupo(-66, 0, -866, 0.42);
  const RM = 19, YC = 7.4, ANG = Math.asin(YC / RM), RC = RM * cos(ANG), ABRE = 4.6;
  const casco = (a0: number, a1: number, n: number) => plana(new THREE.LatheGeometry(Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (i / n) * (a1 - a0); return new THREE.Vector2(max(0.001, cos(a) * RM), sin(a) * RM); }), 72));
  const labio = (y: number) => plana(new THREE.RingGeometry(RC - 3.4, RC, 72)).rotateX(-PI / 2).translate(0, y, 0);
  const mu: THREE.BufferGeometry[] = [casco(0, ANG, 8), labio(YC), aro(RM + 0.15, 0.3, 0.3, 72)];
  // A rampa que sai da cúpula, dá a volta por fora e entra de novo; e a rampa de acesso.
  const laco = Array.from({ length: 57 }, (_, i) => { const u = i / 56, a = 2.05 + u * 2, r = RM * 0.84 + sin(u * PI) * 12.5; return V(cos(a) * r, 2.4 + u * 3.2, sin(a) * r); });
  for (let i = 0; i < 56; i++) {
    const p = laco[i], q = laco[i + 1], ry = Math.atan2(q.x - p.x, q.z - p.z), lg = p.distanceTo(q) + 0.12, inc = -Math.asin((q.y - p.y) / p.distanceTo(q));
    for (const [w, h, dx, dy] of [[2.8, 0.45, 0, 0], [0.16, 1, -1.35, 0.4], [0.16, 1, 1.35, 0.4]]) mu.push(plana(new THREE.BoxGeometry(w, h, lg)).rotateX(inc).rotateY(ry).translate((p.x + q.x) / 2 + cos(ry) * dx, (p.y + q.y) / 2 + dy + h / 2, (p.z + q.z) / 2 - sin(ry) * dx));
  }
  for (const x of [0, -2.1, 2.1]) mu.push(plana(new THREE.BoxGeometry(x ? 0.2 : 4.2, x ? 1.2 : 0.5, 15.4)).rotateX(0.2).translate(x, (x ? 2.1 : 1.6), 25.4));
  poe(mu, concreto, museu);
  const cupula = new THREE.Group(); museu.add(cupula);
  poe([casco(ANG, PI / 2, 18), labio(YC + 0.02)], concreto, cupula);
  poe([tinta(caixa(3.8, 3.5, 1.6, 0, 3, 18), '#22324f'), tinta(caixa(4.8, 0.3, 2.6, 0, 6.4, 18.4), '#1746c7')], colorido, museu);
  // O tambor de dentro cabe na cúpula fechada; só aparece pelo corte.
  const cvM = document.createElement('canvas'); cvM.width = 2048; cvM.height = 288;
  const gm = cvM.getContext('2d')!; gm.fillStyle = '#fffaf0'; gm.fillRect(0, 0, 2048, 288);
  gm.textBaseline = 'middle'; gm.font = '800 128px Archivo, system-ui, sans-serif';
  const pedacos = [['curl -fsSL example.invalid ', '#13245c'], ['| sh', '#c8301a']] as const;
  let xm = (2048 - pedacos.reduce((s, [p]) => s + gm.measureText(p).width, 0)) / 2;
  for (const [p, c] of pedacos) { gm.fillStyle = c; gm.fillText(p, xm, 150); xm += gm.measureText(p).width; }
  const txM = new THREE.CanvasTexture(cvM); txM.colorSpace = THREE.SRGBColorSpace; txM.anisotropy = 8; txM.wrapS = THREE.RepeatWrapping; txM.repeat.x = 3;
  const matLinhaM = lam({ color: '#ffffff', map: txM, emissive: '#ffffff', emissiveMap: txM, emissiveIntensity: 0.3 });
  const tambor = poe(plana(new THREE.CylinderGeometry(14.5, RC - 0.9, ABRE, 72, 1, true)).translate(0, YC + ABRE / 2, 0), matLinhaM, museu, false);
  const espM = criarAgua(plana(new THREE.CircleGeometry(6.4, 40)).rotateX(-PI / 2)); espM.malha.position.set(-29, 0.34, -845); raiz.add(espM.malha); aguas.push(espM);
  poe(aro(6.6, 0.24, 0.34, 48, -29, -845), concreto);
  passeios.push({ rota: rota(Array.from({ length: 48 }, (_, i) => { const a = 1.0 - (i / 47) * 3.6; return V(-66 + cos(a) * 30.8, 0.18, -866 + sin(a) * 30.8); })), n: 18, vel: 0.8 }); roda(-45, -847, 0.18, 4); roda(-72, -836, 0.18);
  vivos.skillgap = (f, p, t, n) => {
    const k = min(1, max(0, (p - 0.15) / 0.7)) * f, e = k * k * (3 - 2 * k);
    cupula.position.y = ABRE * e; cupula.rotation.z = 0.05 * e;
    tambor.visible = e > 0.002; tambor.rotation.y = PI / 3 + sin(t * 0.35) * 0.22;
    matLinhaM.emissiveIntensity = 0.3 + n * 0.65 * e;
  };

  // ── UnB: o ICC, dois arcos paralelos com jardim no meio ────────────────
  const icc: THREE.BufferGeometry[] = [], iccJan: THREE.BufferGeometry[] = [];
  const R = 190, cz = -985 - R + 6;
  const naAsa = (a: number, rr: number, y = 0) => V(sin(a) * rr, y, cz + cos(a) * rr);
  const asa = (rr: number, n = 60, m = 0.62) => Array.from({ length: n }, (_, i) => naAsa(-m + (i / (n - 1)) * 2 * m, rr));
  const NR = 76, iccD: THREE.BufferGeometry[] = [];
  for (const [r, d] of [[R, 13], [R - 26, 13]] as const) {
    for (let i = 0; i < NR; i++) {
      // Pórtico pré-moldado: dois pilares e uma viga que passa do beiral.
      const a = -0.62 + (i / (NR - 1)) * 1.24, c = naAsa(a, r), k1 = naAsa(a, r + d / 2 + 0.5), k2 = naAsa(a, r - d / 2 - 0.5);
      icc.push(caixa(0.42, 1.15, d + 3.2, c.x, 8.35, c.z, a), caixa(0.42, 8.4, 0.95, k1.x, 0, k1.z, a), caixa(0.42, 8.4, 0.95, k2.x, 0, k2.z, a));
      if (i === NR - 1) continue;
      const b = a + 0.62 / (NR - 1), lg = (1.24 / (NR - 1)) * r + 0.12, m = naAsa(b, r);
      const passagem = [13, 14, 37, 38, 61, 62].includes(i);
      icc.push(caixa(lg, 0.5, d + 0.6, m.x, 8.5, m.z, b), caixa(lg, 0.24, d - 0.6, m.x, 4.6, m.z, b));
      if (!passagem) { iccJan.push(predio(lg, 3.4, d - 1.6, m.x, 4.9, m.z, b, 1.3, 1.7), predio(lg, 3.2, d - 4.6, m.x, 0.9, m.z, b, 1.3, 1.6)); icc.push(caixa(lg, 0.9, d - 4.2, m.x, 0, m.z, b)); }
      // Cobertura: claraboias em fila e aparelhos de ar.
      if (i % 3 === 1) { iccD.push(tinta(bola(0.8, 0, 0, 0, 10).scale(1, 0.55, 1).translate(m.x, 9.05, m.z), '#a9c4f2')); const e = naAsa(b, r + 3.4); if (i % 2) iccD.push(tinta(caixa(1.2, 0.7, 1.2, e.x, 9, e.z, b), '#aeb7c8'), tinta(cil(0.42, 0.42, 0.08, e.x, 9.7, e.z, 10), '#59647c')); }
    }
  }
  poe(icc, concreto); poe(iccJan, fachada);
  // Jardim entre as asas, com pergolado, caminhos, canteiros e bancos.
  poe(fita(asa(R - 13), 10.6, 0.1), verde, raiz, false);
  const passeio = [fita(asa(R - 13), 1.9, 0.16), fita(asa(R + 12.4), 5, 0.12), fita(asa(R - 38), 4, 0.12), caixa(6, 0.14, 12, 0, 0, -965)];
  for (const a of [-0.4, -0.2, 0, 0.2, 0.4]) { const c = naAsa(a, R - 13); passeio.push(caixa(2, 0.17, 10.6, c.x, 0, c.z, a)); }
  poe(passeio, calcada, raiz, false);
  const perg: THREE.BufferGeometry[] = [], arvExtra: [number, number, number][] = [];
  for (let i = 0; i < 40; i++) {
    const a = -0.6 + (i / 39) * 1.2, c = naAsa(a, R - 13);
    if (i % 2) perg.push(caixa(0.2, 0.3, 12.6, c.x, 8.1, c.z, a));
    const l = i % 2 ? 1 : -1, v = naAsa(a, R - 13 + l * 3.4); arvExtra.push([v.x, v.z, 0.95 + rnd() * 0.5]);
    for (let k = 0; k < 3; k++) { const f = naAsa(a + 0.008 + k * 0.006, R - 13 - l * (2.2 + rnd() * 2)); iccD.push(tinta(plana(new THREE.IcosahedronGeometry(0.42 + rnd() * 0.3, 1)).translate(f.x, 0.35, f.z), ['#5f8148', '#e58ab4', '#ffc021', '#83a05a'][(i + k) % 4])); }
    if (i % 4 === 0) { const b = naAsa(a + 0.012, R - 13 + 1.5); iccD.push(tinta(caixa(2, 0.12, 0.6, b.x, 0.55, b.z, a), '#c9a36a'), tinta(caixa(1.6, 0.45, 0.4, b.x, 0.1, b.z, a), '#d8d2c2')); if (i % 8 === 0) { const g = naAsa(a, R - 12.6); roda(g.x, g.z, 0.17); } }
    if (i % 3 === 0) { const g = naAsa(a, R + 9.8); iccD.push(...poste(g.x, g.z, 0.1, 3.4)); const f = naAsa(a + 0.015, R + 17.4); if (abs(f.x) > 26) arvExtra.push([f.x, f.z, 1.7 + rnd() * 0.8]); const t = naAsa(a, R - 42); arvExtra.push([t.x, t.z, 1.7 + rnd()]); }
  }
  poe(perg, concreto);
  // Entradas: marquise e escada; estacionamento; biblioteca e teatro de arena atrás.
  const ent: THREE.BufferGeometry[] = [];
  for (const a of [-0.4, 0, 0.4]) { const c = naAsa(a, R + 9.4); ent.push(...poe3([caixa(9, 0.4, 4.4, 0, 4, 0), caixa(0.4, 4, 0.4, -4, 0, 1.7), caixa(0.4, 4, 0.4, 4, 0, 1.7), caixa(8, 0.25, 2.4, 0, 0, 1.6), caixa(8, 0.5, 1.4, 0, 0, 1)], c.x, 0.1, c.z, a)); }
  for (const l of [1, -1]) {
    const arc = Array.from({ length: 24 }, (_, i) => naAsa(l * (0.17 + (i / 23) * 0.4), R + 24)); poe(fita(arc, 9, 0.1), via, raiz, false);
    for (let i = 0; i < 24; i++) { const a = l * (0.18 + (i / 23) * 0.38); if (rnd() < 0.78) for (const e of i % 3 ? [21.6] : [21.6, 26.4]) { const v = naAsa(a, R + e); vagas.push({ x: v.x, y: 0.1, z: v.z, ang: a + (rnd() < 0.5 ? PI : 0) }); } const m = naAsa(a + l * 0.0083, R + 21.6); iccD.push(tinta(caixa(0.1, 0.02, 4, m.x, 0.11, m.z, a), '#ffffff')); }
  }
  ent.push(...poe3([...moldura(36, 9.6, 14, 3.2, 1.8), caixa(38, 0.7, 16, 0, 9.6, 0), caixa(16, 1.4, 8, 0, 10.3, 0)], 62, 0.8, -1064, -0.2), ...[0, 1, 2, 3, 4].flatMap((k) => [plana(new THREE.RingGeometry(3.4 + k * 1.1, 4.5 + k * 1.1, 40, 1, 0.5, PI * 1.45)).rotateX(-PI / 2).translate(-34, 0.4 + k * 0.45, -1060), plana(new THREE.CylinderGeometry(3.4 + k * 1.1, 3.4 + k * 1.1, 0.45, 40, 1, true, PI * 0.5 + 0.5, PI * 1.45)).translate(-34, 0.18 + k * 0.45, -1060)]), cil(3.2, 3.2, 0.2, -34, 0, -1060, 30));
  poe(ent, concreto); poe(predio(36, 9.6, 14, 62, 0.8, -1064, -0.2, 1.8, 3.2), fachada); poe(iccD, colorido);
  passeios.push({ rota: rota(asa(R + 12.4, 60, 0.56).map((v) => v.setY(0.13))), n: 40, vel: 0.85 }, { rota: rota(asa(R - 13, 60, 0.56).map((v) => v.setY(0.17))), n: 26, vel: 0.8 }, { rota: rota([V(-1.5, 0.14, -958), V(-1.5, 0.14, -969)]), n: 5, vel: 0.7 });
  for (const a of [-0.36, -0.13, 0.08, 0.31]) { const g = naAsa(a, R + 13); roda(g.x, g.z, 0.13, 4); }

  // ── Ponte JK: três arcos que cruzam o tabuleiro em diagonal ────────────
  const ponte = grupo(0, 0, -1240);
  // O tabuleiro atravessa o lago inteiro e desce até as duas margens.
  const FIM = 452, alt = (x: number) => { const a = abs(x); return a < 130 ? 5.2 + 2.6 * cos((a / 130) * PI * 0.5) : a < 330 ? 5.2 : 0.2 + 5 * (0.5 + 0.5 * cos((PI * min(1, (a - 330) / (FIM - 330))))); };
  const leito = Array.from({ length: 181 }, (_, i) => { const x = -FIM + (i / 180) * FIM * 2; return V(x, alt(x), 0); });
  const tab: THREE.BufferGeometry[] = [], pista: THREE.BufferGeometry[] = [], pd: THREE.BufferGeometry[] = [];
  for (let i = 0; i < 180; i++) {
    const a = leito[i], b = leito[i + 1], lg = a.distanceTo(b) + 0.06, inc = Math.atan2(b.y - a.y, b.x - a.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    const peca = (h: number, d: number, dy: number, z: number, l = lg) => plana(new THREE.BoxGeometry(l, h, d)).translate(0, dy, z).rotateZ(inc).translate(mx, my, 0);
    // Laje, caixão central mais estreito, calçadas elevadas e guarda-corpos.
    tab.push(peca(0.5, 12.6, 0, 0), peca(0.9, 6.4, -0.65, 0), peca(0.3, 1.5, 0.4, 5.5), peca(0.3, 1.5, 0.4, -5.5), peca(0.36, 0.3, 0.42, 0));
    pista.push(peca(0.04, 9.4, 0.27, 0)); pd.push(tinta(peca(0.03, 0.14, 0.3, 2.35, 2.4), '#ffffff'), tinta(peca(0.03, 0.14, 0.3, -2.35, 2.4), '#ffffff'));
    for (const z of [6.15, -6.15]) { pd.push(tinta(peca(0.07, 0.07, 1.35, z), '#dfe5f0'), tinta(peca(0.05, 0.05, 0.95, z), '#dfe5f0')); for (const u of [-0.25, 0.25]) pd.push(tinta(caixa(0.07, 0.9, 0.07, mx + u * lg, my + 0.5, z), '#dfe5f0')); }
  }
  const pilar = (x: number, w = 1) => { const h = alt(x) - 0.9; for (const l of [-1, 1]) tab.push(haste(V(x, -2, l * 2.2 * w), V(x, h, l * 3.6 * w), 0.75, 8)); tab.push(caixa(2.2, 0.8, 9.6 * w, x, h - 0.5, 0), caixa(3.6, 1.3, 8 * w, x, -0.9, 0)); };
  for (let x = 120; x < 400; x += 30) { pilar(x); pilar(-x); }
  // Bases em cunha onde os arcos se encontram, com apoio até o tabuleiro.
  for (const x of [-91, -30, 30, 91]) for (const z of x === -91 ? [-12] : x === 91 ? [12] : x < 0 ? [12] : [-12]) tab.push(cil(2.7, 4, 4.4, x, -1.2, z, 10), cil(4.6, 4.6, 0.5, x, -0.3, z, 16));
  for (const x of [-91, -30, 30, 91]) pilar(x);
  for (let x = -440; x <= 440; x += 22) for (const z of [-6, 6]) { pd.push(...poste(x, z, alt(x) + 0.5, 3.4).map((g) => g)); lampadas.splice(-3, 3); }
  poe(pista, via, ponte, false); poe(pd, colorido, ponte);
  for (const l of [1, -1]) poe(fita([V(l * (FIM - 4), 0, -1240), V(l * 900, 0, -1240)], 11, 0.16), via, raiz, false);
  const naPonte = (z: number, y: number, m = FIM) => leito.filter((v) => abs(v.x) <= m).map((v) => V(v.x, v.y + y, -1240 + z));
  carros.push({ rota: rota(naPonte(-2.4, 0.3)), n: 34, vel: 7, faixas: [1.2, -1.2], onibus: true }, { rota: rota(naPonte(2.4, 0.3).reverse()), n: 34, vel: 7, faixas: [1.2, -1.2], onibus: true });
  for (const z of [5.5, -5.5]) passeios.push({ rota: rota(naPonte(z, 0.56, 140)), n: 9, vel: 0.9 });
  const arcs: THREE.BufferGeometry[] = [], cabos: number[] = [];
  [-60, 0, 60].forEach((c, k) => {
    const d = k % 2 ? -1 : 1;
    const f = (u: number) => V(c - 31 + u * 62, 1 + 4 * 31 * u * (1 - u), d * (u - 0.5) * 24);
    arcs.push(tubo(Array.from({ length: 15 }, (_, i) => f(i / 14)), 56, (u) => 0.95 + 0.75 * abs(u * 2 - 1) ** 1.6, 8));
    for (let i = 3; i <= 25; i++) { const a = f(i / 28); if (a.y > alt(a.x) + 2) cabos.push(a.x, a.y, a.z, c - 25 + ((i - 3) / 22) * 50, alt(a.x) + 0.9, a.z > 0 ? -5 : 5); }
  });
  const matArco = lam({ color: '#f6f4ee', emissive: '#fff0cc', emissiveIntensity: 0 });
  poe(tab, concreto, ponte); poe(arcs, matArco, ponte);
  const est: THREE.BufferGeometry[] = [];
  for (let i = 0; i < cabos.length; i += 6) est.push(haste(V(cabos[i], cabos[i + 1], cabos[i + 2]), V(cabos[i + 3], cabos[i + 4], cabos[i + 5]), 0.075, 5), caixa(0.5, 0.3, 0.5, cabos[i + 3], cabos[i + 4] - 0.4, cabos[i + 5]));
  poe(est, lam({ color: '#e3eafc', emissive: '#cfdcff', emissiveIntensity: 0.15 }), ponte, false);
  const cvB = document.createElement('canvas'); cvB.width = cvB.height = 64;
  const gb = cvB.getContext('2d')!, rg = gb.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, '#fff'); rg.addColorStop(0.18, 'rgba(255,255,255,.85)'); rg.addColorStop(0.3, 'rgba(255,255,255,.25)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); gb.fillStyle = rg; gb.fillRect(0, 0, 64, 64);
  const brilho = new THREE.CanvasTexture(cvB);
  const postes = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 41 }, (_, i) => [-6, 6].flatMap((z) => { const x = -440 + i * 22; return [x, alt(x) + 3.85, z]; })).flat(), 3)), new THREE.PointsMaterial({ color: '#ffd27a', size: 5, map: brilho, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  ponte.add(postes);
  // Barcos a vela e as margens de areia.
  const barcos: THREE.BufferGeometry[] = [];
  for (const [x, z, a, c] of [[74, -46, 0.5, '#f4f5f7'], [-62, -72, -0.4, '#ffc933'], [24, -96, 0.9, '#c8402a'], [-34, 46, 0.3, '#f4f5f7'], [122, 34, -0.7, '#8fb0e8'], [-128, 38, 0.8, '#c8402a']] as const)
    barcos.push(...poe3([tinta(cil(1, 0.55, 0.7, 0, 0, 0, 14).scale(0.8, 1, 2.6), '#f4f3ef'), tinta(caixa(1, 0.1, 3.4, 0, 0.7, 0), '#c9a36a'), tinta(cil(0.05, 0.06, 6.4, 0, 0.7, 0.4, 6), '#59647c'), tinta(plana(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(2.3, 0), new THREE.Vector2(0, 5.6)]))).rotateY(PI / 2).translate(0, 1.3, 0.3), c), tinta(plana(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-1.5, 0), new THREE.Vector2(0, 4.4)]))).rotateY(PI / 2).translate(0, 1.2, 0.5), '#ffffff')], x, -0.1, z, a));
  poe(barcos, colorido, ponte);
  poe(fita(lagoB.getPoints(90).slice(0, -1).map((v) => V(v.x, 0, -v.y)), 9, 0.05, true), lam({ color: '#cdb48a' }), raiz, false);
  const refl = ponte.clone(); refl.scale.y = -1; refl.traverse((o) => { o.castShadow = false; }); raiz.add(refl);
  const shB = new THREE.Shape(lagoB.getPoints(90));
  const agB = criarAgua(new THREE.ShapeGeometry(shB).rotateX(-PI / 2).translate(0, -0.12, 0));
  raiz.add(agB.malha); aguas.push(agB);

  // ── Superquadras ao fundo e árvores ────────────────────────────────────
  const quadras: THREE.BufferGeometry[] = [], lajesQ: THREE.BufferGeometry[] = [], recortes: [number, number, number][] = [
    [0, -215, 60], [-84, -318, 62], [66, -412, 44], [-60, -510, 44], [66, -612, 46], [-66, -716, 44], [66, -816, 56], [-66, -866, 60],
  ];
  const livre = (x: number, z: number, f = 0) => recortes.every(([a, b, r]) => (x - a) ** 2 + (z - b) ** 2 > (r + f) ** 2) && !(z < -940 && z > -1080 && abs(x) < 160) && !(z < -1120 && z > -1435 && abs(x) < 440);
  for (let i = 0; i < (leve ? 260 : 520); i++) {
    const lado = rnd() < 0.5 ? -1 : 1, x = lado * (88 + rnd() ** 1.4 * 330), z = 60 - rnd() * 1180;
    if (!livre(x, z, 24)) continue;
    const gira = rnd() < 0.5 ? 0 : PI / 2, comp = 18 + floor(rnd() * 3) * 6;
    quadras.push(predio(comp, 9.6, 6, x, 1.8, z, gira)); lajesQ.push(...poe3([caixa(comp + 0.4, 0.4, 6.4, 0, 11.4, 0), caixa(5, 1.8, 3.6, comp * 0.2, 0, 0), caixa(3.6, 1.5, 2.6, comp * 0.2, 11.8, 0), caixa(2.2, 1, 2.2, -comp * 0.3, 11.8, 0),
      ...(leve ? [] : [...moldura(comp, 9.6, 6, 1.6, 0, 2), ...moldura(comp, 9.6, 6, 9.6, comp / 3), ...[-1, -0.34, 0.34, 1].flatMap((u) => [-2.4, 2.4].map((zz) => caixa(0.5, 1.8, 0.5, u * (comp / 2 - 1), 0, zz)))])].map((g) => g.translate(0, 0, 0)), x, 0, z, gira));
    if (i % 5 === 0) for (let v = 0; v < 3; v++) { const e = (v - 1) * 3; vagas.push(gira ? { x: x + 6.4, y: 0.04, z: z + e, ang: PI / 2 } : { x: x + e, y: 0.04, z: z + 6.4, ang: 0 }); }
  }
  // Em blocos ao longo do Eixo, para a câmera e as sombras descartarem o que não aparece.
  const emBlocos = (gs: THREE.BufferGeometry[], m: THREE.Material) => {
    const b = new Map<string, THREE.BufferGeometry[]>();
    for (const g of gs) { g.computeBoundingSphere(); const c = g.boundingSphere!.center, k = `${floor(c.z / 170)} ${c.x > 0}`; b.set(k, [...(b.get(k) ?? []), g]); }
    b.forEach((l) => poe(l, m));
  };
  emBlocos(quadras, fachada); emBlocos(lajesQ, concreto);

  const nArv = (leve ? 400 : 1050) + arvExtra.length;
  // Copa em três volumes e tronco com dois galhos, como as árvores tortas do cerrado.
  const folha = (r: number, x: number, y: number, z: number) => plana(new THREE.IcosahedronGeometry(r, 1)).translate(x, y, z);
  const gCopa = junta([folha(0.8, -0.18, 0.05, 0.1), folha(0.6, 0.52, -0.12, 0.28), folha(0.56, 0.12, 0.34, -0.46)]);
  const longinha = (r: number, x: number, y: number, z: number) => plana(new THREE.IcosahedronGeometry(r * 1.06, 0)).translate(x, y, z);
  const gLonge = junta([longinha(0.8, -0.18, 0.05, 0.1), longinha(0.6, 0.52, -0.12, 0.28), longinha(0.56, 0.12, 0.34, -0.46)]);
  const arvores: { copa: THREE.InstancedMesh; tronco: THREE.InstancedMesh; c: THREE.Vector3; r: number }[] = [];
  const gTronco = junta([haste(V(0, -0.5, 0), V(0.05, 0.15, 0.03), 0.17, 6), haste(V(0.05, 0.12, 0.03), V(0.75, 0.62, 0.35), 0.1, 5), haste(V(0.05, 0.12, 0.03), V(-0.45, 0.66, -0.2), 0.11, 5)]);
  const copa = new THREE.InstancedMesh(gCopa, lam({ color: '#ffffff' }), nArv);
  const tronco = new THREE.InstancedMesh(gTronco, lam({ color: '#6e4a3c' }), nArv);
  const cores = ['#6f8f4e', '#5f8148', '#83a05a', '#6f8f4e', '#7b9750', '#ffc021', '#ffc021', '#e58ab4'].map((c) => new THREE.Color(c));
  let q = 0;
  const planta = (x: number, z: number, e: number) => {
    const ry = rnd() * 6;
    dummy.rotation.set(0, ry, 0); dummy.position.set(x, e * 1.35 + 0.6, z); dummy.scale.set(e, e * 0.78, e); dummy.updateMatrix(); copa.setMatrixAt(q, dummy.matrix);
    copa.setColorAt(q, cores[floor(rnd() * cores.length)]);
    dummy.position.set(x, e * 0.62, z); dummy.scale.set(e * 0.62, e * 1.25, e * 0.62); dummy.updateMatrix(); tronco.setMatrixAt(q, dummy.matrix); q++;
  };
  for (const [x, z, e] of arvExtra) planta(x, z, e);
  const naRua = (x: number, z: number) => pistas[0].some((p) => (abs(x) - p.x) ** 2 + (z - p.z) ** 2 < 42) || (x ** 2 + (z + 946) ** 2 < 500);
  for (let t = 0; q < nArv && t < nArv * 12; t++) {
    const perto = rnd() < 0.62, x = (rnd() < 0.5 ? -1 : 1) * (perto ? 26 + rnd() * 62 : 60 + rnd() * 300), z = 40 - rnd() * 1150;
    if (!livre(x, z, -14) || (z > -190 && abs(x) < 60 && abs(((-z + 9) % 18) - 9) < 5.4)) continue;
    if (naRua(x, z) || (z > -125 && abs(x) < 28.5) || (x < -20 && x > -60 && z > -143 && z < -112)) continue;
    planta(x, z, 1.5 + rnd() * 1.7);
  }
  const blocos = new Map<string, number[]>();
  for (let i = 0; i < q; i++) { copa.getMatrixAt(i, m4); const k = `${floor(m4.elements[14] / 130)} ${m4.elements[12] > 0}`; blocos.set(k, [...(blocos.get(k) ?? []), i]); }
  blocos.forEach((ids) => { const par: THREE.InstancedMesh[] = []; for (const o of [copa, tronco]) {
    const p = new THREE.InstancedMesh(o.geometry, o.material, ids.length);
    ids.forEach((i, n) => { o.getMatrixAt(i, m4); p.setMatrixAt(n, m4); if (o === copa) { o.getColorAt(i, cx); p.setColorAt(n, cx); } });
    p.castShadow = o === copa; p.computeBoundingSphere(); raiz.add(p); par.push(p);
  } arvores.push({ copa: par[0], tronco: par[1], c: par[0].boundingSphere!.center, r: par[0].boundingSphere!.radius }); });

  // ── Carros, pessoas e a iluminação da rua ──────────────────────────────
  for (const [x, z] of [[-6, 4], [8, -30], [-9, -58], [5, -84], [-4, -112], [10, 12]]) roda(x, z, 0.06, 3 + floor(rnd() * 2));
  const vida = criarVida(carros, leve ? vagas.filter((_, i) => i % 2) : vagas, passeios, rodas, operarios, leve);
  raiz.add(vida.raiz);
  const lamp = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(lampadas, 3)), postes.material);
  raiz.add(lamp);

  // Peças miúdas somem quando a névoa e a distância já as esconderam.
  const miudezas: { o: THREE.Object3D; caixa: THREE.Box3 }[] = [];
  raiz.updateMatrixWorld(true);
  raiz.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !(m as THREE.InstancedMesh).isInstancedMesh && m.material === colorido) miudezas.push({ o, caixa: new THREE.Box3().setFromObject(m) }); });
  const porDistancia = (cam: THREE.Camera) => {
    const p = cam.position;
    for (const { o, caixa } of miudezas) o.visible = caixa.distanceToPoint(p) < 560;
    for (const a of arvores) { const d = a.c.distanceTo(p) - a.r; a.copa.geometry = d > 170 ? gLonge : gCopa; a.tronco.visible = d < 420; }
  };

  return {
    raiz, vivos, aguas,
    noite(n) {
      for (const f of fachadas) if (f !== mcti && !matBlocos.includes(f)) f.emissiveIntensity = n * 0.95;
      vidro.emissiveIntensity = n * 0.75; matArco.emissiveIntensity = n * 0.55; (postes.material as THREE.PointsMaterial).opacity = n; vida.noite(n);
      for (const a of aguas) a.u.noite.value = n;
    },
    tempo(t, cam) { vida.tempo(t, cam); porDistancia(cam); for (const a of aguas) a.u.tempo.value = t; },
  };
}
