/**
 * Aperçus de lien (WhatsApp, LinkedIn, Facebook, X…) : une image 1200 × 630
 * par page, recadrée sur le véhicule plutôt que sur le ciel.
 *
 * Source unique : `scripts/generate-assets.mjs` génère `public/og/<page>.jpg`,
 * et `src/layouts/Base.astro` déclare l'image de la page qui en a une.
 *
 * `focus` : position verticale du centre du cadrage, de 0 (haut) à 1 (bas).
 */
export const ogDefault = {
  path: '/og-default.jpg',
  alt: 'Van haut de gamme sur les quais de Seine, face à la tour Eiffel illuminée',
  altEn: 'Luxury van on the banks of the Seine, facing the illuminated Eiffel Tower',
};

export const ogPages = {
  transport: { src: 'berline-hotel-particulier-nuit.jpg', focus: 0.62, alt: 'Berline noire haut de gamme devant un hôtel particulier éclairé la nuit', altEn: 'Black luxury sedan in front of an illuminated private mansion at night' },
  'groupes-evenements': { src: 'sprinter-vip-jour.jpg', focus: 0.68, alt: 'Minibus de type Sprinter VIP noir stationné le long d’un trottoir, un matin de ciel bleu', altEn: 'Black Sprinter VIP minibus parked along a pavement on a clear blue morning' },
  'guides-visites': { src: 'van-tour-eiffel-nuit.jpg', focus: 0.62, alt: 'Van haut de gamme sur les quais de Seine, face à la tour Eiffel illuminée', altEn: 'Luxury van on the banks of the Seine, facing the illuminated Eiffel Tower' },
  'conciergerie-privee': { src: 'berline-facade-palace.jpg', focus: 0.72, alt: 'Berline noire devant la façade d’un palace, entre des haies taillées', altEn: 'Black sedan in front of a palace hotel façade, between trimmed hedges' },
  'seminaires-congres': { src: 'minicar-interieur.jpg', focus: 0.5, alt: 'Allée centrale d’un minicar haut de gamme, sièges en cuir matelassé et éclairage d’ambiance', altEn: 'Centre aisle of a luxury minicoach, quilted leather seats and ambient lighting' },
  'transferts-aeroports': { src: 'van-porte-ouverte-arc-triomphe.jpg', focus: 0.62, alt: 'Van haut de gamme portière ouverte devant l’Arc de Triomphe la nuit', altEn: 'Luxury van with its door open in front of the Arc de Triomphe at night' },
  professionnels: { src: 'van-porte-ouverte-arc-triomphe.jpg', focus: 0.62, alt: 'Van haut de gamme portière ouverte devant l’Arc de Triomphe la nuit', altEn: 'Luxury van with its door open in front of the Arc de Triomphe at night' },
  'comment-ca-marche': { src: 'berline-chemin-verdure.jpg', focus: 0.66, alt: 'Berline noire haut de gamme sur un chemin bordé de verdure', altEn: 'Black luxury sedan on a lane lined with greenery' },
  'controle-qualite': { src: 'sprinter-vip-jour.jpg', focus: 0.68, alt: 'Minibus de type Sprinter VIP noir stationné dans une rue de Paris', altEn: 'Black Sprinter VIP minibus parked in a Paris street' },
  contact: { src: 'berline-port-plaisance.jpg', focus: 0.62, alt: 'Berline noire stationnée sur un quai, devant un grand yacht', altEn: 'Black sedan parked on a quay, in front of a large yacht' },
};
