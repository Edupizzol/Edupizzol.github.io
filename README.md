# Edupizzol.github.io

Meu portfólio: um voo de um dia inteiro sobre uma Brasília abstrata em 3D, em que cada projeto é um monumento. Publicado em [edupizzol.github.io](https://edupizzol.github.io).

Astro (HTML estático), Three.js, GSAP e Lenis. Sem JavaScript, sem WebGL ou com movimento reduzido, o site mostra o mesmo conteúdo com imagens estáticas da cena.

```bash
npm install
npm run dev        # desenvolvimento
npm run build      # gera dist/
npm run check      # tipos
npm run test:e2e   # Playwright + axe (precisa do build e de um Chromium em /usr/bin/chromium ou PW_CHROMIUM)
```

| O que mudar | Onde |
|---|---|
| Hackathons (página inicial, páginas de detalhe e sitemap) | `src/data/hackathons.ts` e a tradução em `hackathons.en.ts` |
| MCTI | `src/data/mcti.ts` |
| Artigos | `src/paginas/Artigos.astro` |
| Currículos em português e inglês | `tools/curriculo.mjs`, depois `npm run curriculo` |
| Demais seções, nos dois idiomas | `src/paginas/Inicio.astro` |
| Paradas da câmera e hora do dia | `src/data/paradas.ts` |
| Monumentos e suas animações | `src/cena/cidade.ts` |
| Céu, luz e água | `src/cena/ambiente.ts` |
| Carros, ônibus e pessoas | `src/cena/vida.ts` |
| Peças usadas nos modelos (caixas, tubos, ruas, letreiros) | `src/cena/pecas.ts` |

Mudou a cena? Com o build servido em `127.0.0.1:4321` (`npm run preview`), rode `npm run posters` e `npm run identidade` para refazer as imagens estáticas, o OG e os ícones.

A publicação é feita por `.github/workflows/deploy.yml` a cada push na `main`. Em Settings → Pages, a origem precisa ser "GitHub Actions".
