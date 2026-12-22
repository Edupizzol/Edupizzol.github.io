import * as THREE from 'three';
import { paradas, type Parada } from '../data/paradas';
import { calcularLuz, criarCeu, luz } from './ambiente';
import { criarCidade } from './cidade';

/** chega/sai: quando a câmera para e parte; y: rolagem em que a placa está bem enquadrada */
export type Trecho = { id: string; chega: number; sai: number; y: number };
const suave = (t: number) => t * t * (3 - 2 * t);
const rad = Math.PI / 180;
const NEVOA = 0.0023;

export class Voo {
  readonly canvas = document.createElement('canvas');
  trechos: Trecho[] = [];
  /** posição contínua no voo: 2.5 = no meio do caminho entre a 3ª e a 4ª parada */
  posicao = 0;
  quadros = { fps: 60, dpr: 1 };
  private r: THREE.WebGLRenderer;
  private cam = new THREE.PerspectiveCamera(40, 1, 0.5, 1150);
  private cena = new THREE.Scene();
  private sol = new THREE.DirectionalLight('#fff', 1);
  private hemi = new THREE.HemisphereLight('#fff', '#888', 1);
  private ceu = criarCeu();
  private cidade: ReturnType<typeof criarCidade>;
  private w = 1; private h = 1; private dpr: number;
  private rolagem = 0; private alvo = 0;
  private solUlt = new THREE.Vector3(); private focoUlt = new THREE.Vector3(1e9, 0, 0);
  private id = 0; private antes = 0; private t = 0; private rol = 0; private xUlt = 0;
  private soma = 0; private n = 0; private lentas = 0; private espera = 0; private fpsAntes = 0; private fixo = false;
  private tela: number[] = []; private telaUlt = 0; private passo = 1; private vez = 0; private meta = 60; private quadro = 0;
  private a = { p: new THREE.Vector3(), o: new THREE.Vector3(), sx: 0, sy: 0 };
  private b = { p: new THREE.Vector3(), o: new THREE.Vector3(), sx: 0, sy: 0 };
  private salto = { t: 1, dur: 1, p: new THREE.Vector3(), o: new THREE.Vector3(), sx: 0, sy: 0, hora: 0 };
  private ult = { p: new THREE.Vector3(), o: new THREE.Vector3(), sx: 0, sy: 0, hora: 0 };
  private mouse = { x: 0, y: 0, ax: 0, ay: 0 };

  constructor(leve: boolean) {
    this.canvas.id = 'ceu';
    this.canvas.setAttribute('aria-hidden', 'true');
    this.r = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.dpr = Math.min(devicePixelRatio, leve ? 1.25 : 1.5);
    this.r.shadowMap.enabled = !leve;
    this.r.shadowMap.type = THREE.PCFShadowMap;
    this.r.shadowMap.autoUpdate = false;
    this.cena.fog = new THREE.FogExp2('#fff', NEVOA);
    this.cidade = criarCidade(leve);
    this.sol.castShadow = !leve;
    const s = this.sol.shadow;
    s.mapSize.set(2048, 2048); s.bias = -0.0006; s.normalBias = 0.35;
    Object.assign(s.camera, { left: -110, right: 110, top: 110, bottom: -110, near: 1, far: 460 });
    this.cena.add(this.ceu.malha, this.cidade.raiz, this.sol, this.sol.target, this.hemi);
    this.medir();
    this.aquecer();
    addEventListener('pointermove', (e) => { this.mouse.x = e.clientX / innerWidth - 0.5; this.mouse.y = e.clientY / innerHeight - 0.5; }, { passive: true });
  }

  /** Envia tudo para a GPU antes de decolar; senão cada monumento engasga na primeira vez que aparece. */
  private aquecer() {
    const volta: [THREE.Object3D, boolean, boolean][] = [];
    this.cena.traverse((o) => { volta.push([o, o.visible, o.frustumCulled]); o.visible = true; o.frustumCulled = false; });
    calcularLuz(0.5);
    this.cam.position.set(0, 60, 80); this.cam.lookAt(0, 0, -400); this.cam.updateProjectionMatrix();
    this.r.shadowMap.needsUpdate = true;
    this.r.render(this.cena, this.cam);
    for (const [o, v, f] of volta) { o.visible = v; o.frustumCulled = f; }
    this.focoUlt.setX(1e9);
  }

  /** Voa direto de onde a câmera está até a rolagem y, sem atravessar as paradas do meio. */
  saltar(y: number) {
    const { salto, ult } = this;
    salto.p.copy(ult.p); salto.o.copy(ult.o); salto.sx = ult.sx; salto.sy = ult.sy; salto.hora = ult.hora;
    this.irPara(y, true); salto.t = 0; salto.dur = 1.7;
    return salto.dur;
  }

  medir() {
    this.w = document.documentElement.clientWidth;
    // Usa a altura grande no celular para o quadro não pular com a barra do navegador.
    this.h = Math.max(innerHeight, this.canvas.clientHeight || 0);
    // Teto de pixels: tela grande e densa não paga por nitidez que ninguém nota em movimento.
    this.dpr = Math.min(this.dpr, Math.max(1, Math.sqrt(2.7e6 / (this.w * this.h))));
    this.r.setPixelRatio(this.dpr);
    this.r.setSize(this.w, this.h, false);
    this.cam.aspect = this.w / this.h;
  }
  irPara(y: number, ja = false) { this.alvo = y; if (ja) this.rolagem = y; }

  private pose(p: Parada, avanco: number, s: { p: THREE.Vector3; o: THREE.Vector3; sx: number; sy: number }) {
    const estreita = this.w < 768, alta = this.w / this.h < 1;
    const dist = p.dist * (alta ? Math.min(1.5, 0.78 / (this.w / this.h)) : Math.max(1, 1.35 / (this.w / this.h)));
    const az = (p.az + p.giro * (avanco - 0.5)) * rad, el = p.el * rad;
    s.o.set(...p.alvo);
    s.p.set(p.alvo[0] + Math.sin(az) * Math.cos(el) * dist, Math.max(2.5, p.alvo[1] + Math.sin(el) * dist), p.alvo[2] + Math.cos(az) * Math.cos(el) * dist);
    s.sx = estreita ? 0 : p.lado * 0.2;
    s.sy = p.descer ?? (estreita ? -0.2 : 0.03);
    // Página de detalhe: a folha cobre a metade de baixo, então o monumento sobe e centraliza.
    if (this.trechos.length === 1) { s.sx = 0; s.sy = -0.17; }
  }

  private atualizar(dt: number) {
    this.rolagem += (this.alvo - this.rolagem) * (1 - Math.exp(-dt * 20));
    const T = this.trechos, y = this.rolagem;
    if (!T.length) return;
    let i = 0;
    while (i < T.length - 1 && y > T[i].sai) { if (y < T[i + 1].chega) break; i++; }
    const at = T[i], pr = T[i + 1];
    const idx = (id: string) => paradas.findIndex((p) => p.id === id);
    const pa = paradas[idx(at.id)];
    let k = 0;
    if (pr && y > at.sai) k = Math.min(1, (y - at.sai) / Math.max(1, pr.chega - at.sai));
    const dentro = Math.min(1, Math.max(0, (y - at.chega) / Math.max(1, at.sai - at.chega)));
    this.posicao = i + k;
    const m = this.mouse; m.ax += (m.x - m.ax) * 0.05; m.ay += (m.y - m.ay) * 0.05;
    this.pose(pa, y > at.sai ? 1 : dentro, this.a);
    let hora = pa.hora;
    const { a, b } = this;
    if (pr && k > 0) {
      const pb = paradas[idx(pr.id)], e = suave(k);
      this.pose(pb, 0, b);
      const passo = a.p.distanceTo(b.p), sobe = Math.sin(Math.PI * e) * Math.min(38, passo * 0.16);
      a.p.lerp(b.p, e); a.p.y += sobe;
      a.o.lerp(b.o, e); a.o.y += sobe * 0.35;
      a.sx += (b.sx - a.sx) * e; a.sy += (b.sy - a.sy) * e;
      hora += (pb.hora - pa.hora) * e;
    }
    const { salto, ult } = this;
    if (salto.t < 1) {
      salto.t = Math.min(1, salto.t + dt / salto.dur);
      const e = suave(suave(salto.t)), sobe = Math.sin(Math.PI * e) * Math.min(90, salto.p.distanceTo(a.p) * 0.2), v = 1 - e;
      a.p.lerp(salto.p, v); a.p.y += sobe; a.o.lerp(salto.o, v); a.o.y += sobe * 0.3;
      a.sx += (salto.sx - a.sx) * v; a.sy += (salto.sy - a.sy) * v; hora += (salto.hora - hora) * v;
    }
    ult.p.copy(a.p); ult.o.copy(a.o); ult.sx = a.sx; ult.sy = a.sy; ult.hora = hora;
    // A câmera respira com o mouse e inclina nas curvas, como um avião.
    a.p.x += m.ax * 5; a.p.y = Math.max(2, a.p.y - m.ay * 3);
    const vx = (a.p.x - this.xUlt) / Math.max(dt, 0.008); this.xUlt = a.p.x;
    this.rol += (Math.max(-0.09, Math.min(0.09, -vx * 0.0011)) - this.rol) * Math.min(1, dt * 3);
    this.cam.position.copy(a.p); this.cam.lookAt(a.o); this.cam.rotateZ(this.rol);
    this.cam.setViewOffset(this.w, this.h, -a.sx * this.w, -a.sy * this.h, this.w, this.h);

    calcularLuz(hora);
    this.ceu.u.noite.value = luz.noite; this.ceu.u.tempo.value = this.t;
    (this.cena.fog as THREE.FogExp2).color.copy(luz.horizonte);
    this.sol.color.copy(luz.sol); this.sol.intensity = luz.forca;
    this.hemi.color.copy(luz.ceu); this.hemi.groundColor.copy(luz.chao); this.hemi.intensity = luz.amb;
    this.cidade.noite(luz.noite); this.cidade.tempo(this.t, this.cam);
    for (const ag of this.cidade.aguas) ag.u.nevoa.value = NEVOA;

    T.forEach((t, j) => {
      const f = Math.max(0, 1 - Math.abs(this.posicao - j) * 1.1);
      // O monumento já está em ação quando a câmera chega, e termina com a placa na tela.
      const ant = T[j - 1], ini = ant ? t.chega - (t.chega - ant.sai) * 0.6 : t.chega;
      const av = Math.min(1, Math.max(0, (y - ini) / Math.max(1, t.y - ini)));
      this.cidade.vivos[t.id]?.(suave(Math.min(1, f)), T.length === 1 ? 0.85 : av, this.t, luz.noite);
    });

    this.sol.target.position.copy(a.o).setY(0);
    this.sol.position.copy(this.sol.target.position).addScaledVector(luz.direcao, 230);
    // A sombra é fixa no mundo e cobre 110 unidades: só precisa ser refeita quando o foco ou o sol andam.
    // Na obra e no HumanoBill as peças se mexem, então ela segue a 15 quadros por segundo.
    this.quadro++;
    if (this.r.shadowMap.enabled && (a.o.distanceTo(this.focoUlt) > 20 || luz.direcao.distanceTo(this.solUlt) > 0.02 || (this.quadro % 4 === 0 && ['obra', 'humanobill'].includes(at.id)))) {
      this.focoUlt.copy(a.o); this.solUlt.copy(luz.direcao); this.r.shadowMap.needsUpdate = true;
    }
  }

  /** Um único quadro, com tempo e posição escolhidos (usado nas imagens estáticas). */
  foto(y: number, t = 6.3) { this.irPara(y, true); this.t = t; this.focoUlt.setX(1e9); this.rol = 0; for (let i = 0; i < 40; i++) this.atualizar(0.016); this.rol = 0; this.atualizar(1e9); this.r.render(this.cena, this.cam); }

  /**
   * Em tela de 120 Hz ou mais, desenha uma vez a cada 2 ou 3 atualizações. Um ritmo constante de 60 a 80 quadros
   * parece mais fluido do que alternar entre 144 e 72 quando um trecho pesado estoura o tempo.
   */
  private ritmo(agora: number) {
    const d = agora - this.telaUlt; this.telaUlt = agora;
    if (d > 0 && d < 100) this.tela.push(d);
    if (this.tela.length < 60) return;
    const ms = this.tela.sort((a, b) => a - b)[6]; this.tela = [];
    this.passo = Math.max(1, Math.round(13.9 / ms)); this.meta = Math.min(60, 1000 / (ms * this.passo));
  }

  private laco = (agora: number) => {
    this.id = requestAnimationFrame(this.laco);
    this.ritmo(agora);
    if (++this.vez < this.passo) return;
    this.vez = 0;
    const bruto = (agora - this.antes) / 1000; this.antes = agora;
    const dt = Math.min(0.05, bruto); this.t += dt;
    this.atualizar(dt);
    this.r.render(this.cena, this.cam);
    // Os primeiros instantes incluem o carregamento da página e não contam.
    if (this.espera < 2.5) { this.espera += dt; return; }
    if (bruto < 0.5) { this.soma += bruto; this.n++; }
    if (this.n < 30) return;
    const fps = this.n / this.soma; this.quadros = { fps, dpr: this.dpr }; this.n = this.soma = 0;
    if (this.fixo) return;
    // Caiu mais de 10% abaixo da meta: baixa a resolução aos poucos e, se não bastar, desliga as sombras.
    this.lentas = fps < this.meta * 0.9 ? this.lentas + 1 : 0;
    if (this.lentas < 2) return;
    this.lentas = 0;
    // Se baixar não ajudou, o limite é a tela ou a bateria (30 Hz, por exemplo): não vale perder mais nitidez.
    if (this.fpsAntes && fps < this.fpsAntes * 1.03 && fps > 28) { this.fixo = true; return; }
    this.fpsAntes = fps;
    if (this.dpr > 0.75) { this.dpr = Math.max(0.75, this.dpr - 0.15); this.medir(); }
    else if (this.r.shadowMap.enabled) { this.r.shadowMap.enabled = false; this.sol.castShadow = false; this.cena.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true; }); }
  };
  ligar() { if (this.id) return; this.antes = performance.now(); this.id = requestAnimationFrame(this.laco); }
  parar() { cancelAnimationFrame(this.id); this.id = 0; }
  get ligado() { return this.id !== 0; }
}
