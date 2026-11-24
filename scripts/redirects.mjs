/**
 * Table unique des redirections : ancienne URL → nouvelle URL.
 *
 * Elle alimente trois choses, pour qu'elles ne divergent jamais :
 *  1. `public/_redirects` (301 côté hébergeur, chaîne de requête conservée) ;
 *  2. les pages de secours HTML, pour les hébergeurs qui ignorent `_redirects`
 *     (et pour `astro preview`) : elles conservent `?besoin=…` via un script ;
 *  3. le test « Anciennes URL » de `scripts/qa.mjs`, qui vérifie la destination.
 *
 * Chaque entrée pointe directement vers la destination finale : jamais de
 * redirection en chaîne.
 */
export const redirects = [
  // ─── Site v1 (fichiers .html à plat) ───
  ['/index.html', '/'],
  ['/paristigious-site.html', '/'],
  ['/service-transferts-aeroport.html', '/transport'],
  ['/service-accueil-vip.html', '/transport'],
  ['/service-longue-duree.html', '/transport'],
  ['/service-evenementiel-vip.html', '/groupes-evenements'],
  ['/service-mariage.html', '/groupes-evenements'],
  ['/service-excursions-privees.html', '/guides-visites'],
  ['/service-ambassades.html', '/professionnels'],
  ['/partenaires.html', '/professionnels'],
  ['/mentions-legales.html', '/mentions-legales'],
  ['/confidentialite.html', '/confidentialite'],

  // ─── Site v2 → nouveau positionnement ───
  ['/partenaires', '/professionnels'],
  ['/demande-de-devis', '/demande-sur-mesure'],
  ['/services', '/'],
  ['/services/transferts', '/transport'],
  ['/services/mise-a-disposition', '/transport'],
  ['/services/evenements', '/groupes-evenements'],
  ['/services/mariage', '/groupes-evenements'],
  ['/services/excursions', '/guides-visites'],
  ['/services/business', '/professionnels'],
];

/**
 * Une page de secours n'est générée que si elle ne peut pas masquer une
 * vraie page : jamais pour `/index.html`, ni quand l'ancienne URL ne diffère
 * de la cible que par l'extension (`/confidentialite.html` → `/confidentialite`),
 * ce qui risquerait une boucle selon la résolution des extensions de l'hôte.
 */
export function needsStub([from, to]) {
  if (from === '/index.html') return false;
  return from.replace(/\.html$/, '') !== to;
}
