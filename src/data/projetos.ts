import { hackathons } from './hackathons';

/** Slugs de todas as páginas de detalhe. */
export const slugs = ['mcti', ...hackathons('pt').map((h) => h.slug), 'artigos'];
