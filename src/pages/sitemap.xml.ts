import { slugs } from '../data/projetos';
import { url } from '../i18n';
export function GET() {
  const caminhos = (['pt', 'en'] as const).flatMap((l) => ['', ...slugs].map((s) => url(l, s)));
  const urls = caminhos.map((c) => `  <url><loc>https://edupizzol.github.io${c}</loc></url>`).join('\n');
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
}
