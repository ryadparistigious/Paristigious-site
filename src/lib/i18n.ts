/**
 * Deux langues : l'anglais à la racine (langue par défaut), le français sous
 * `/fr`. Le code continue de désigner chaque page par son chemin français
 * historique (`/comment-ca-marche`, `/demande-sur-mesure`…) : c'est la « clé »
 * de la page. `src/middleware.ts` transforme ces clés en vraies adresses dans
 * le HTML rendu, selon la langue de la page.
 */

export type Lang = 'en' | 'fr';

export const defaultLang: Lang = 'en';

/** Clé (chemin français historique) → adresse publique dans chaque langue. */
export const routes: Record<string, Record<Lang, string>> = {
  '/': { en: '/', fr: '/fr' },
  '/transport': { en: '/transport', fr: '/fr/transport' },
  '/groupes-evenements': { en: '/groups-events', fr: '/fr/groupes-evenements' },
  '/guides-visites': { en: '/guides-tours', fr: '/fr/guides-visites' },
  '/conciergerie-privee': { en: '/private-concierge', fr: '/fr/conciergerie-privee' },
  '/transferts-aeroports': { en: '/airport-transfers', fr: '/fr/transferts-aeroports' },
  '/seminaires-congres': { en: '/seminars-conferences', fr: '/fr/seminaires-congres' },
  '/professionnels': { en: '/business', fr: '/fr/professionnels' },
  '/comment-ca-marche': { en: '/how-it-works', fr: '/fr/comment-ca-marche' },
  '/controle-qualite': { en: '/quality-control', fr: '/fr/controle-qualite' },
  '/contact': { en: '/contact', fr: '/fr/contact' },
  '/demande-sur-mesure': { en: '/request', fr: '/fr/demande-sur-mesure' },
  '/merci': { en: '/thank-you', fr: '/fr/merci' },
  '/mentions-legales': { en: '/legal-notice', fr: '/fr/mentions-legales' },
  '/conditions-generales': { en: '/terms', fr: '/fr/conditions-generales' },
  '/confidentialite': { en: '/privacy', fr: '/fr/confidentialite' },
  '/cookies': { en: '/cookies', fr: '/fr/cookies' },
  '/404': { en: '/404', fr: '/fr/404' },
};

/** Chemin public sans extension ni slash final (`/fr/transport.html` → `/fr/transport`). */
export function cleanPath(pathname: string): string {
  return pathname.replace(/(\/index)?\.html$/, '').replace(/\/$/, '') || '/';
}

export function langOf(pathname: string): Lang {
  const p = cleanPath(pathname);
  return p === '/fr' || p.startsWith('/fr/') ? 'fr' : 'en';
}

/** Adresse publique → clé de la page (inverse de `routes`). */
const byPath = new Map<string, string>();
for (const [key, paths] of Object.entries(routes)) {
  byPath.set(paths.en, key);
  byPath.set(paths.fr, key);
}

export function routeKey(pathname: string): string {
  const p = cleanPath(pathname);
  return byPath.get(p) ?? p;
}

/**
 * Traduit un lien interne écrit avec une clé (`/professionnels`,
 * `/demande-sur-mesure?besoin=groupe`, `/#services`) vers l'adresse de la
 * langue voulue. Tout ce qui n'est pas une page connue reste intact.
 */
export function localize(href: string, lang: Lang): string {
  const match = /^(\/[^?#]*)([?#].*)?$/.exec(href);
  if (!match) return href;
  const [, path = '/', rest = ''] = match;
  const target = routes[path]?.[lang];
  if (!target) return href;
  // `/fr` + `#services` : pas de slash parasite entre les deux.
  return `${target}${rest}`;
}

/** Adresse de la même page dans l'autre langue. */
export function alternate(pathname: string, lang: Lang): string {
  return localize(routeKey(pathname), lang);
}

/**
 * Sélecteur de texte : `t('Texte français', 'English text')`. Les deux
 * versions restent côte à côte dans le code, pour qu'une phrase ne soit
 * jamais modifiée dans une langue en oubliant l'autre.
 */
export function translator(lang: Lang) {
  return <T>(fr: T, en: T): T => (lang === 'fr' ? fr : en);
}

/** Raccourci pour un composant Astro : `const { lang, t } = useLang(Astro.url)`. */
export function useLang(url: URL) {
  const lang = langOf(url.pathname);
  return { lang, t: translator(lang) };
}

/** Langue du document, côté navigateur. */
export function pageLang(): Lang {
  return document.documentElement.lang === 'fr' ? 'fr' : 'en';
}
