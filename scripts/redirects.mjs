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
  // ─── Site v1 (fichiers .html à plat, en français) ───
  ['/index.html', '/'],
  ['/paristigious-site.html', '/fr'],
  ['/service-transferts-aeroport.html', '/fr/transport'],
  ['/service-accueil-vip.html', '/fr/transport'],
  ['/service-longue-duree.html', '/fr/transport'],
  ['/service-evenementiel-vip.html', '/fr/groupes-evenements'],
  ['/service-mariage.html', '/fr/groupes-evenements'],
  ['/service-excursions-privees.html', '/fr/guides-visites'],
  ['/service-ambassades.html', '/fr/professionnels'],
  ['/partenaires.html', '/fr/professionnels'],
  ['/mentions-legales.html', '/fr/mentions-legales'],
  ['/confidentialite.html', '/fr/confidentialite'],

  // ─── Site v2 → nouveau positionnement ───
  ['/partenaires', '/fr/professionnels'],
  ['/demande-de-devis', '/fr/demande-sur-mesure'],
  ['/services', '/fr'],
  ['/services/transferts', '/fr/transport'],
  ['/services/mise-a-disposition', '/fr/transport'],
  ['/services/evenements', '/fr/groupes-evenements'],
  ['/services/mariage', '/fr/groupes-evenements'],
  ['/services/excursions', '/fr/guides-visites'],
  ['/services/business', '/fr/professionnels'],

  // ─── Site bilingue (décembre 2026) : l'anglais prend la racine, les
  // adresses françaises passent sous /fr. `/transport`, `/contact` et
  // `/cookies` gardent le même nom en anglais : elles restent à la racine.
  ['/groupes-evenements', '/fr/groupes-evenements'],
  ['/guides-visites', '/fr/guides-visites'],
  ['/conciergerie-privee', '/fr/conciergerie-privee'],
  ['/transferts-aeroports', '/fr/transferts-aeroports'],
  ['/seminaires-congres', '/fr/seminaires-congres'],
  ['/professionnels', '/fr/professionnels'],
  ['/comment-ca-marche', '/fr/comment-ca-marche'],
  ['/controle-qualite', '/fr/controle-qualite'],
  ['/demande-sur-mesure', '/fr/demande-sur-mesure'],
  ['/merci', '/fr/merci'],
  ['/mentions-legales', '/fr/mentions-legales'],
  ['/conditions-generales', '/fr/conditions-generales'],
  ['/confidentialite', '/fr/confidentialite'],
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
