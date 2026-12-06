/**
 * Anciens types de demande (v2, liens déjà partagés, CTA contextuels) →
 * type actuel. Un lien `?besoin=mariage` ouvre ainsi « Groupe ou événement ».
 *
 * Module séparé de `quote.ts` : le script du formulaire en a besoin dès
 * l'affichage, alors que `quote.ts` (et Zod) n'est chargé qu'à la première
 * interaction.
 */
export const legacyNeedAliases: Record<string, 'transport' | 'groupe' | 'visite' | 'guide' | 'conciergerie'> = {
  transfert: 'transport',
  disposition: 'transport',
  business: 'transport',
  evenement: 'groupe',
  mariage: 'groupe',
  excursion: 'visite',
  guides: 'guide',
};
