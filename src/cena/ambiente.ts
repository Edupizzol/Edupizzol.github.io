import * as THREE from 'three';

type Chave = { h: number; zenite: string; horizonte: string; sol: string; forca: number; ceu: string; chao: string; amb: number; noite: number };
// O dia inteiro, da madrugada (0) à noite fechada (1).
const chaves: Chave[] = [
  { h: 0.0, zenite: '#0f2570', horizonte: '#f59a6a', sol: '#ff9a5e', forca: 1.7, ceu: '#6f86d8', chao: '#6b4560', amb: 1.5, noite: 0.55 },
  { h: 0.1, zenite: '#2c5cc4', horizonte: '#ffc592', sol: '#ffbe84', forca: 2.6, ceu: '#a3b8ee', chao: '#9a6a5c', amb: 1.6, noite: 0.1 },
  { h: 0.28, zenite: '#1c5ad2', horizonte: '#cfe2f8', sol: '#fff0d8', forca: 3.1, ceu: '#c3d7ff', chao: '#a97f68', amb: 1.7, noite: 0 },
  { h: 0.55, zenite: '#1250c8', horizonte: '#c4dcf8', sol: '#fff6e6', forca: 3.2, ceu: '#c3d7ff', chao: '#a97f68', amb: 1.7, noite: 0 },
  { h: 0.7, zenite: '#2459c0', horizonte: '#ffe0ae', sol: '#ffd59a', forca: 3.0, ceu: '#b4c6f4', chao: '#a5715a', amb: 1.5, noite: 0.05 },
  { h: 0.8, zenite: '#2a3f9c', horizonte: '#ff9a62', sol: '#ff965a', forca: 2.5, ceu: '#8f9fe0', chao: '#85505a', amb: 1.35, noite: 0.45 },
  { h: 0.88, zenite: '#122668', horizonte: '#c8687a', sol: '#8f86d8', forca: 0.9, ceu: '#5a70c8', chao: '#3f3a66', amb: 1.25, noite: 0.9 },
  { h: 1.0, zenite: '#050d30', horizonte: '#24439c', sol: '#9db4ff', forca: 0.8, ceu: '#4460bd', chao: '#1d2857', amb: 1.15, noite: 1 },
];
const cor = (s: string) => new THREE.Color(s);
const lista = chaves.map((c) => ({ ...c, zenite: cor(c.zenite), horizonte: cor(c.horizonte), sol: cor(c.sol), ceu: cor(c.ceu), chao: cor(c.chao) }));

export const luz = {
  zenite: new THREE.Color(), horizonte: new THREE.Color(), sol: new THREE.Color(), ceu: new THREE.Color(), chao: new THREE.Color(),
  forca: 1, amb: 1, noite: 0, direcao: new THREE.Vector3(),
};
export function calcularLuz(h: number) {
  let i = 0;
  while (i < lista.length - 2 && h > lista[i + 1].h) i++;
  const a = lista[i], b = lista[i + 1];
  const t = Math.min(1, Math.max(0, (h - a.h) / (b.h - a.h)));
  for (const k of ['zenite', 'horizonte', 'sol', 'ceu', 'chao'] as const) luz[k].lerpColors(a[k], b[k], t);
  for (const k of ['forca', 'amb', 'noite'] as const) luz[k] = a[k] + (b[k] - a[k]) * t;
  // Nasce a leste (−z, atrás do Congresso), passa alto e se põe a oeste; depois a lua assume.
  const ang = Math.PI * Math.min(1, 0.022 + h / 0.86);
  luz.direcao.set(0.42, Math.max(0.045, Math.sin(ang)), -Math.cos(ang));
  if (h > 0.84) luz.direcao.lerp(new THREE.Vector3(-0.5, 0.75, 0.5), Math.min(1, (h - 0.84) / 0.06));
  luz.direcao.normalize();
}

const ruido = /* glsl */ `
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}`;

export function criarCeu() {
  const u = {
    zenite: { value: luz.zenite }, horizonte: { value: luz.horizonte }, corSol: { value: luz.sol }, dirSol: { value: luz.direcao },
    noite: { value: 0 }, tempo: { value: 0 },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 d;void main(){d=normalize(position);vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
    fragmentShader: /* glsl */ `
uniform vec3 zenite,horizonte,corSol,dirSol;uniform float noite,tempo;varying vec3 d;${ruido}
void main(){
  vec3 n=normalize(d);float y=max(n.y,0.);
  float g=1.-exp(-y*3.6);
  vec3 c=mix(horizonte,zenite,smoothstep(0.,1.,g));
  float s=max(dot(n,dirSol),0.);
  float dia=1.-smoothstep(.6,1.,noite);
  c+=corSol*(pow(s,7.)*.2+pow(s,90.)*.5)*dia;
  c=mix(c,vec3(1.,.95,.84),smoothstep(.9986,.9990,s)*step(0.,n.y)*dia);
  if(n.y>.015){
    vec2 p=n.xz/(n.y+.12);
    float nuvem=smoothstep(.52,.86,fbm(p*1.15+vec2(tempo*.006,0.)))*smoothstep(.015,.2,n.y);
    c=mix(c,mix(horizonte,vec3(1.),.45*dia),nuvem*mix(.55,.16,noite));
    vec2 q=n.xz/(1.+n.y)*150.;vec2 iq=floor(q);float e=hash(iq);
    float estrela=step(.975,e)*smoothstep(.42,.0,length(fract(q)-.5))*(.55+.45*sin(tempo*1.4+e*400.));
    c+=estrela*smoothstep(.5,1.,noite)*smoothstep(.06,.4,n.y);
  }
  c+=(hash(gl_FragCoord.xy)-.5)/200.;
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
}`,
  });
  const malha = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), m);
  malha.frustumCulled = false;
  // Por último entre os opacos: só calcula o céu nos pixels que nenhum prédio cobriu.
  malha.renderOrder = 10;
  return { malha, u };
}

/** Água com reflexo do céu e, quando em foco, uma onda saindo de cada um dos 6 vazamentos. */
export function criarAgua(geo: THREE.BufferGeometry, fontes: THREE.Vector2[] = []) {
  const u = {
    zenite: { value: luz.zenite }, horizonte: { value: luz.horizonte }, corSol: { value: luz.sol }, dirSol: { value: luz.direcao },
    tempo: { value: 0 }, foco: { value: 0 }, nevoa: { value: 0 }, noite: { value: 0 },
    fontes: { value: Array.from({ length: 6 }, (_, i) => fontes[i] ?? new THREE.Vector2(9999, 9999)) },
  };
  const m = new THREE.ShaderMaterial({
    uniforms: u, transparent: true,
    vertexShader: `varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: /* glsl */ `
uniform vec3 zenite,horizonte,corSol,dirSol;uniform float tempo,foco,nevoa,noite;uniform vec2 fontes[6];varying vec3 w;${ruido}
void main(){
  vec3 v=normalize(cameraPosition-w);float dist=length(cameraPosition-w);
  // Ondas em seis direções. Cada uma some quando fica menor que um pixel, então a água não chuvisca ao longe.
  vec2 g=vec2(0.);
  vec2 q=w.xz+vec2(vn(w.xz*.07),vn(w.zx*.07+3.))*5.;
  for(int i=0;i<6;i++){
    float k=float(i),an=k*1.9+.4,f=.42*pow(1.62,k);vec2 dir=vec2(cos(an),sin(an));
    float fase=dot(q,dir)*f+tempo*(.55+.33*k);
    g+=dir*cos(fase)*.034*(1.-smoothstep(.6,2.2,fwidth(fase)));
  }
  vec3 n=normalize(vec3(-g.x,1.,-g.y));
  float aneis=0.;
  for(int i=0;i<6;i++){float r=length(w.xz-fontes[i]);float f=fract(tempo*.22+float(i)*.17);float raio=f*15.;
    aneis+=smoothstep(.55,0.,abs(r-raio))*(1.-f)+smoothstep(.7,.3,r);}
  float fr=.03+.97*pow(1.-max(dot(v,n),0.),5.);
  vec3 r=reflect(-v,n);
  vec3 ceu=mix(horizonte,zenite,1.-exp(-max(r.y,0.)*3.6));
  vec3 fundo=mix(vec3(.006,.045,.085),zenite*.16,.45)*(1.-.45*noite);
  vec3 c=mix(fundo,ceu*.55,min(fr,.5));
  float br=pow(max(dot(r,dirSol),0.),420.);
  c+=corSol*br*mix(.9,.35,noite);
  c=mix(c,vec3(1.,.79,.2),clamp(aneis*foco,0.,1.)*.95);
  float fg=1.-exp(-nevoa*nevoa*dist*dist);
  c=mix(c,mix(fundo,horizonte,.42),fg*.85);
  gl_FragColor=vec4(c,mix(.84,1.,fg));
  #include <colorspace_fragment>
}`,
  });
  return { malha: new THREE.Mesh(geo, m), u };
}
