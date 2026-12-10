import { defineMiddleware } from 'astro:middleware';
import { langOf, localize } from './lib/i18n';

/**
 * Les composants écrivent leurs liens internes avec la clé française de la
 * page (`href="/professionnels"`). Ici, une fois la page rendue, chaque lien
 * vers une page connue reçoit l'adresse de la langue de la page :
 * `/business` en anglais, `/fr/professionnels` en français.
 *
 * Seuls `href` et `action` sont touchés, et seulement s'ils désignent une
 * page de la table `routes` : images, vidéos et fichiers restent intacts.
 * Tourne à la build (pages statiques) comme en développement.
 */
export const onRequest = defineMiddleware(async (context, next) => {
  const response = await next();
  const type = response.headers.get('content-type') ?? '';
  if (!type.includes('text/html')) return response;

  const lang = langOf(context.url.pathname);
  const html = await response.text();
  // Balise par balise : celles marquées `data-lang-link` (sélecteur de
  // langue) pointent déjà vers l'adresse finale de l'autre langue.
  const out = html.replace(/<(?:a|form|link)\s[^>]*>/g, (tag) =>
    tag.includes('data-lang-link')
      ? tag
      : tag.replace(/(\s(?:href|action)=)(["'])(\/[^"']*)\2/g, (_, attr, quote, href) => `${attr}${quote}${localize(href, lang)}${quote}`),
  );

  const headers = new Headers(response.headers);
  headers.delete('content-length');
  return new Response(out, { status: response.status, statusText: response.statusText, headers });
});
