/**
 * Source de vérité unique pour les coordonnées, la navigation et les
 * libellés partagés. Un seul endroit à modifier le jour où le téléphone
 * et le WhatsApp réels sont communiqués.
 */

export const site = {
  name: 'Paristigious',
  url: 'https://paristigious.com',
  /** Label affiché en petites capitales au-dessus du titre de l'accueil. */
  label: 'Conciergerie de mobilité privée · Paris',
  /** Signature de marque : pied de page, brochure, signature d'e-mail. */
  signature: 'L’élégance en mouvement.',
  description:
    'Paristigious, votre relais de confiance à Paris : pour chaque demande, nous sélectionnons le transporteur partenaire adapté et coordonnons la prestation.',
  email: 'concierge@paristigious.com',
  emailPartners: 'partenaires@paristigious.com',
  /**
   * Téléphone / WhatsApp : non communiqués à ce jour.
   * Renseigner `phone` au format E.164 (ex. '+33612345678') active
   * automatiquement le bouton d'appel, le lien WhatsApp contextuel
   * et la deuxième action de la barre mobile. Aucun autre fichier à toucher.
   */
  phone: null as string | null,
  whatsapp: null as string | null,
  /** Délai de réponse réellement tenu, ex. « sous 24 heures ouvrées ». [À CONFIRMER] — non affiché tant qu'il vaut null. */
  responseTime: null as string | null,
  /** Horaires de disponibilité réels. [À CONFIRMER] — non affichés tant qu'ils valent null. */
  hours: null as string | null,
  areaServed: ['Paris', 'Île-de-France'],
  /**
   * Informations société, affichées dans les mentions légales et la page
   * Contact. [À CONFIRMER] — rien n'est inventé : tant qu'une valeur vaut
   * null, le site affiche « [À CONFIRMER] » (pages légales) ou n'affiche
   * rien (page Contact).
   */
  company: {
    legalName: null as string | null,
    legalForm: null as string | null,
    capital: null as string | null,
    address: null as string | null,
    siren: null as string | null,
    rcs: null as string | null,
    vatNumber: null as string | null,
    publicationDirector: null as string | null,
    /** Hébergeur du site : raison sociale, adresse, téléphone. */
    host: null as string | null,
  },
  /**
   * Références clients affichées sur l'accueil. Vide tant qu'aucun client n'a
   * donné son accord ÉCRIT : la section n'est alors pas rendue du tout.
   * [À CONFIRMER] — ne jamais ajouter un nom ou un logo sans cet accord.
   */
  references: [] as Array<{ name: string; quote?: string }>,
} as const;

/** Numéro affichable, ou mention explicite tant qu'il n'est pas confirmé. */
export function phoneDisplay(): string {
  if (!site.phone) return 'Communiqué à la confirmation';
  return site.phone.replace(/^\+33(\d)/, '0$1').replace(/(\d{2})(?=\d)/g, '$1 ');
}

/**
 * Lien WhatsApp contextuel : le message donne le contexte de la page
 * d'où part le visiteur, sans rédiger sa demande à sa place. (règle 18)
 */
export function whatsappHref(context?: string): string | null {
  const number = site.whatsapp ?? site.phone;
  if (!number) return null;
  const message = context
    ? `Bonjour Paristigious, je souhaite ${context}.`
    : 'Bonjour Paristigious, je souhaite organiser un déplacement.';
  return `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
}

export type NavItem = {
  label: string;
  href: string;
  description?: string;
};

/** Pages de l'offre, dans l'ordre du plan du site. */
export const offerNav: NavItem[] = [
  { label: 'Transport', href: '/transport', description: 'Transferts, mises à disposition, de la berline à l’autocar' },
  { label: 'Groupes & événements', href: '/groupes-evenements', description: 'Séminaires, délégations, mariages, événements' },
  { label: 'Guides & visites', href: '/guides-visites', description: 'Mise en relation avec des guides et des visites' },
  { label: 'Conciergerie privée', href: '/conciergerie-privee', description: 'Mise en relation avec des services de conciergerie' },
];

/** Sous-menu « Services » : les services complémentaires au transport. */
export const servicesNav: NavItem[] = offerNav.slice(2);

/**
 * Menu principal. L'entrée `submenu` ouvre `servicesNav` ; son lien de repli
 * (sans JavaScript) mène à la section de l'accueil qui présente toute l'offre.
 */
export const mainNav: Array<NavItem & { submenu?: boolean }> = [
  { label: 'Transport', href: '/transport' },
  { label: 'Groupes & événements', href: '/groupes-evenements' },
  { label: 'Services', href: '/#services', submenu: true },
  { label: 'Professionnels', href: '/professionnels' },
  { label: 'Comment ça marche', href: '/comment-ca-marche' },
  { label: 'Contact', href: '/contact' },
];

/** Liens du pied de page qui ne sont pas dans le menu principal. */
export const maisonNav: NavItem[] = [
  { label: 'Espace professionnels', href: '/professionnels' },
  { label: 'Comment ça marche', href: '/comment-ca-marche' },
  { label: 'Contrôle qualité', href: '/controle-qualite' },
  { label: 'Contact', href: '/contact' },
];

export const legalNav: NavItem[] = [
  { label: 'Mentions légales', href: '/mentions-legales' },
  { label: 'Conditions générales', href: '/conditions-generales' },
  { label: 'Confidentialité', href: '/confidentialite' },
  { label: 'Cookies', href: '/cookies' },
];

/** Page du formulaire unique : ses liens sont retirés quand on s'y trouve déjà. */
export const requestPath = '/demande-sur-mesure';

/**
 * Types de prestation du formulaire de devis.
 * `slug` sert au préremplissage via ?besoin= depuis n'importe quel CTA. (règle 17)
 */
export const needs = [
  { slug: 'transfert', label: 'Transfert', hint: 'Aéroport, gare, adresse à adresse' },
  { slug: 'disposition', label: 'Chauffeur à disposition', hint: 'Quelques heures, une journée, un séjour' },
  { slug: 'evenement', label: 'Événement', hint: 'Gala, congrès, délégation, groupe' },
  { slug: 'mariage', label: 'Mariage', hint: 'Cortège, mariés, navettes invités' },
  { slug: 'excursion', label: 'Excursion', hint: 'Journée privée, itinéraire sur mesure' },
  { slug: 'business', label: 'Business', hint: 'Roadshow, dirigeants, comptes entreprise' },
] as const;

export type NeedSlug = (typeof needs)[number]['slug'];

/**
 * Chemin public d'une page, sans slash final ni extension. Avec
 * `build.format: 'file'`, `Astro.url.pathname` vaut `/transport.html` au
 * moment du build : c'est cette forme qu'il faut normaliser pour le
 * canonical et la navigation active.
 */
export function publicPath(pathname: string): string {
  return pathname.replace(/(\/index)?\.html$/, '').replace(/\/$/, '') || '/';
}

/** Valeur à afficher sur une page légale : la donnée, ou le marqueur à compléter. */
export function orTbc(value: string | null | undefined): string {
  return value ?? '[À CONFIRMER]';
}
