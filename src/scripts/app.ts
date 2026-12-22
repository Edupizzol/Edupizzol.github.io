import gsap from 'gsap';
import Lenis from 'lenis';
import type { Voo, Trecho } from '../cena/motor';

const raiz = document.documentElement;
const calmo = matchMedia('(prefers-reduced-motion: reduce)');
const $$ = <T extends Element>(s: string, p: ParentNode = document) => [...p.querySelectorAll<T>(s)];
const foto = new URLSearchParams(location.search).has('foto');
let voo: Voo | null = null;
let lenis: Lenis | null = null;

/* ── menu ─────────────────────────────────────────────────────────────── */
const movel = document.querySelector<HTMLDetailsElement>('.menu-movel');
movel?.addEventListener('click', (e) => { if ((e.target as Element).closest('a')) movel.open = false; });
addEventListener('keydown', (e) => { if (e.key === 'Escape' && movel?.open) { movel.open = false; movel.querySelector('summary')?.focus(); } });
addEventListener('pointerdown', (e) => { if (movel?.open && !movel.contains(e.target as Node)) movel.open = false; });
const elos = $$<HTMLAnchorElement>('.menu a[href^="#"]');
if (elos.length) {
  const obs = new IntersectionObserver((es) => es.forEach((e) => { const a = elos.find((l) => l.hash === `#${e.target.id}`); if (e.isIntersecting) a?.setAttribute('aria-current', 'true'); else a?.removeAttribute('aria-current'); }), { rootMargin: '-50% 0px -50% 0px' });
  elos.forEach((l) => { const s = document.querySelector(l.hash); if (s) obs.observe(s); });
}

/* ── layout do voo: onde cada placa chega ao centro e quando ela sai ───── */
const cenas = $$<HTMLElement>('[data-parada]');
const topoDe = (el: HTMLElement) => el.getBoundingClientRect().top + scrollY;
const barra = () => (innerWidth < 768 ? 56 : 64);
// Onde a placa para: no centro; no celular, encostada na base, com o monumento acima.
const paradaTopo = (h: number, vh: number) => (innerWidth < 768 ? vh - h - 16 - barra() : vh / 2 - h / 2 - 4);
function medir() {
  const vh = innerHeight, trechos: Trecho[] = [];
  for (const c of cenas) {
    const placa = c.querySelector<HTMLElement>(':scope > .placa');
    if (placa) {
      const h = placa.offsetHeight, cabe = h < vh - 56 - barra() - 24;
      c.classList.toggle('presa', cabe);
      c.style.setProperty('--h', `${h}px`);
    }
  }
  const fim = document.documentElement.scrollHeight - vh;
  for (const c of cenas) {
    const id = c.dataset.parada!, topo = topoDe(c), H = c.offsetHeight;
    const placa = c.querySelector<HTMLElement>(':scope > .placa');
    if (id === 'eixo' || c.hasAttribute('data-unica')) trechos.push({ id, chega: 0, sai: c.hasAttribute('data-unica') ? vh * 0.6 : 4, y: 0 });
    else if (!placa) trechos.push({ id, chega: topo - vh * 0.35, sai: topo + H * 0.3, y: topo + vh * 0.04 });
    else {
      const h = placa.offsetHeight, presa = c.classList.contains('presa');
      const inicio = presa ? topo + vh * 0.7 - paradaTopo(h, vh) : topo + vh * 0.7 - 76;
      const final = presa ? topo + H - h - paradaTopo(h, vh) : topo + H - vh * 0.7 - vh * 0.65;
      // A câmera chega meia tela antes da placa: primeiro o monumento, depois o texto.
      const y0 = Math.min(inicio, fim - 2), y1 = Math.min(Math.max(final, inicio + 10), fim);
      trechos.push({ id, chega: y0 - vh * 0.5, sai: y1, y: y0 + (y1 - y0) * (presa ? 0.45 : 0) });
    }
  }
  if (voo) { voo.trechos = trechos; voo.medir(); }
  return trechos;
}

/* ── âncoras: levam ao ponto em que a placa está parada no centro ──────── */
function destino(alvo: HTMLElement) {
  const c = alvo.matches('[data-parada]') ? alvo : alvo.closest<HTMLElement>('[data-parada]') ?? alvo.querySelector<HTMLElement>('[data-parada]');
  const t = c && voo?.trechos.find((x) => x.id === c.dataset.parada);
  if (!t) return topoDe(alvo) - 72;
  return t.y;
}
let pouso = 0;
function ir(hash: string, ja = false) {
  const alvo = hash.length > 1 && document.getElementById(decodeURIComponent(hash.slice(1)));
  if (!alvo) return false;
  const y = hash === '#topo' || hash === '#p-eixo' ? 0 : destino(alvo);
  if (lenis && voo && !ja) {
    // Voo direto: as placas somem, a câmera cruza a cidade e a placa de destino aparece na chegada.
    const dur = voo.saltar(y);
    raiz.classList.add('saltando'); clearTimeout(pouso);
    lenis.scrollTo(y, { immediate: true, force: true });
    pouso = window.setTimeout(() => raiz.classList.remove('saltando'), dur * 620);
  }
  else { lenis?.scrollTo(y, { immediate: true, force: true }); scrollTo(0, y); voo?.irPara(y, true); }
  return true;
}
function ligarAncoras() {
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a || a.classList.contains('pular') || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const alvo = document.getElementById(a.hash.slice(1));
    if (!alvo || !ir(a.hash)) return;
    e.preventDefault();
    // Na barra o foco fica no botão, para dar para apertar Próximo várias vezes.
    if (a.closest('.voo')) { history.replaceState(null, '', a.hash); return; }
    history.pushState(null, '', a.hash);
    alvo.tabIndex = -1; alvo.focus({ preventScroll: true });
  });
  addEventListener('keydown', (e) => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    const b = document.querySelector<HTMLAnchorElement>(e.key === 'ArrowRight' ? '.voo .proximo' : '.voo .anterior');
    if (b && !b.hidden) { e.preventDefault(); b.click(); }
  });
  // Trocar de idioma mantém a parada em que a pessoa está.
  document.querySelector<HTMLAnchorElement>('.inicio .idioma')?.addEventListener('click', (e) => {
    const i = Math.round(voo?.posicao ?? 0); if (i > 0) (e.currentTarget as HTMLAnchorElement).hash = `p-${voo!.trechos[i].id}`;
  });
  addEventListener('popstate', () => { if (location.hash) ir(location.hash, true); });
  // Foco por teclado: o voo acompanha a placa que recebeu o foco.
  document.addEventListener('focusin', (e) => {
    const el = e.target as HTMLElement; if (!el.matches(':focus-visible') || el.hasAttribute('data-parada')) return;
    const c = el.closest<HTMLElement>('.presa'); const t = c && voo?.trechos.find((x) => x.id === c.dataset.parada);
    if (t && (scrollY < t.y - innerHeight * 0.4 || scrollY > t.sai)) { lenis?.scrollTo(t.y, { immediate: true, force: true }); }
  });
}

/* ── barra do voo ─────────────────────────────────────────────────────── */
function ligarBarra(v: Voo) {
  const nav = document.querySelector<HTMLElement>('.voo'); if (!nav) return;
  const lista: [string, string][] = JSON.parse(nav.dataset.paradas!);
  const [ant, prox] = [nav.querySelector<HTMLAnchorElement>('.anterior')!, nav.querySelector<HTMLAnchorElement>('.proximo')!];
  const nome = nav.querySelector('strong')!, seta = prox.querySelector('b')!, aviao = nav.querySelector<SVGElement>('.aviao')!;
  let atual = -1;
  gsap.ticker.add(() => {
    aviao.style.transform = `translateX(${(v.posicao / (lista.length - 1)) * (nav.clientWidth - 24)}px) rotate(90deg)`;
    const i = Math.round(v.posicao); if (i === atual) return; atual = i;
    nome.textContent = lista[i][1];
    ant.hidden = i === 0; prox.hidden = i === lista.length - 1;
    if (i > 0) ant.href = `#p-${lista[i - 1][0]}`;
    if (!prox.hidden) { prox.href = `#p-${lista[i + 1][0]}`; seta.textContent = `: ${lista[i + 1][1]}`; }
  });
}

/* ── entrada das placas: os azulejos giram até encaixar ────────────────── */
function animarPlacas() {
  const obs = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; obs.unobserve(e.target);
    gsap.from($$('.peca', e.target), { rotation: () => gsap.utils.random([-180, -90, 90, 180]), scale: 0.2, duration: 0.9, ease: 'expo.out', stagger: { each: 0.035, from: 'random' } });
  }), { threshold: 0.2 });
  $$('.azulejos').forEach((a) => obs.observe(a));
}
function abrir() {
  if (scrollY < 40 && document.querySelector('.heroi')) gsap.from('.linha > span', { yPercent: 108, duration: 1.3, ease: 'expo.out', stagger: 0.11, clearProps: 'transform' });
}

/* ── passagem entre páginas ───────────────────────────────────────────── */
function painel() {
  document.querySelector('.passagem')?.remove();
  const p = document.createElement('div'); p.className = 'passagem'; p.setAttribute('aria-hidden', 'true');
  const lado = innerWidth < 768 ? 4 : 10, lin = Math.ceil(innerHeight / (innerWidth / lado));
  p.style.gridTemplate = `repeat(${lin},1fr)/repeat(${lado},1fr)`;
  p.innerHTML = Array.from({ length: lado * lin }, () => `<i style="--g:${Math.floor(Math.random() * 4) * 90}deg"></i>`).join('');
  document.body.append(p);
  return { p, pecas: $$('i', p), ordem: { grid: [lin, lado] as [number, number], from: 'end' as const, amount: 0.38 } };
}
function ligarPassagem() {
  if (sessionStorage.getItem('passagem')) {
    sessionStorage.removeItem('passagem');
    const { p, pecas, ordem } = painel();
    gsap.fromTo(pecas, { scale: 1, rotation: 0 }, { scale: 0, rotation: 90, duration: 0.55, ease: 'expo.in', stagger: { ...ordem, from: 'start' }, onComplete: () => p.remove() });
  }
  document.addEventListener('click', (e) => {
    const a = (e.target as Element).closest<HTMLAnchorElement>('a[href]');
    if (!a || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || a.target || a.origin !== location.origin || a.pathname === location.pathname || !/(\/|\.html)$/.test(a.pathname)) return;
    e.preventDefault();
    const { pecas, ordem } = painel();
    const segue = () => { sessionStorage.setItem('passagem', '1'); location.href = a.href; };
    gsap.fromTo(pecas, { scale: 0, rotation: -90 }, { scale: 1, rotation: 0, duration: 0.5, ease: 'expo.out', stagger: ordem, onComplete: segue });
  });
  addEventListener('pageshow', (e) => { if (e.persisted) { document.querySelector('.passagem')?.remove(); sessionStorage.removeItem('passagem'); } });
}

/* ── início ───────────────────────────────────────────────────────────── */
async function decolar() {
  const { Voo } = await import('../cena/motor');
  const mem = (navigator as { deviceMemory?: number }).deviceMemory ?? 8;
  const v = new Voo(innerWidth < 768 || matchMedia('(pointer: coarse)').matches || mem < 4);
  document.body.prepend(v.canvas);
  // Quem já está lendo não perde o lugar quando o layout do voo entra.
  const lendo = scrollY > 40 ? cenas.find((c) => c.getBoundingClientRect().bottom > innerHeight * 0.5) : undefined;
  voo = v; raiz.classList.add('cena-ativa');
  medir();
  if (location.hash && !foto) ir(location.hash, true); else if (lendo) { const y = destino(lendo); scrollTo(0, y); }
  v.irPara(scrollY, true);
  if (foto) { (window as unknown as { voo: Voo }).voo = v; return; }

  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 0.9 });
  gsap.ticker.add((t) => lenis!.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
  addEventListener('scroll', () => v.irPara(scrollY), { passive: true });
  let espera = 0;
  const refaz = () => { clearTimeout(espera); espera = window.setTimeout(medir, 120); };
  addEventListener('resize', refaz); document.fonts.ready.then(refaz);
  const ro = new ResizeObserver(refaz); $$('.placa').forEach((p) => ro.observe(p));

  // Pausa fora de vista: aba oculta ou, nas páginas de detalhe, abertura fora da tela.
  const unica = document.querySelector('[data-unica]'); let visivel = true;
  const decide = () => (visivel && !document.hidden ? v.ligar() : v.parar());
  if (unica) new IntersectionObserver(([e]) => { visivel = e.isIntersecting; decide(); }).observe(unica);
  document.addEventListener('visibilitychange', decide);
  v.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); v.parar(); lenis?.destroy(); lenis = null; raiz.classList.remove('cena-ativa'); $$('.presa').forEach((p) => p.classList.remove('presa')); });
  decide(); ligarBarra(v); ligarAncoras(); animarPlacas();
  (window as unknown as { __voo: Voo }).__voo = v;
}

if (!calmo.matches || foto) {
  if (!foto) { ligarPassagem(); abrir(); }
  if (cenas.length && document.createElement('canvas').getContext('webgl2')) {
    // A imagem estática pinta primeiro; o 3D carrega logo em seguida, sem esperar o resto da página.
    const vai = () => decolar().catch((e) => { console.warn('Cena 3D indisponível:', e); raiz.classList.remove('cena-ativa'); });
    requestAnimationFrame(() => requestAnimationFrame(vai));
  }
  calmo.addEventListener('change', () => location.reload());
}
