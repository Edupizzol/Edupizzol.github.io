export type Lang = 'pt' | 'en';

/** Endereço de uma página no idioma pedido; sem slug, a página inicial. */
export const url = (lang: Lang, slug = '') =>
  lang === 'en' ? (slug ? `/en/projects/${slug === 'artigos' ? 'papers' : slug}.html` : '/en/') : slug ? `/projetos/${slug}.html` : '/';

export const curriculo = (lang: Lang) => (lang === 'en' ? '/resume.pdf' : '/curriculo.pdf');

/** Escolhe o texto do idioma: t(lang)('português', 'english'). */
export const t = (lang: Lang) => <T,>(pt: T, en: T): T => (lang === 'en' ? en : pt);
