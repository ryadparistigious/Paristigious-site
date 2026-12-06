/**
 * Source de vérité unique pour les coordonnées, la navigation et les
 * libellés partagés.
 */

export const site = {
  name: 'Paristigious',
  url: 'https://paristigious.com',
  /** Label affiché en petites capitales au-dessus du titre de l'accueil. */
  label: 'Maison de transport privée · Paris',
  /** Signature de marque : pied de page, brochure, signature d'e-mail. */
  signature: 'L’élégance en mouvement.',
  description:
    'Paristigious, votre relais de confiance à Paris : pour chaque demande, nous sélectionnons le transporteur partenaire adapté et coordonnons la prestation.',
  email: 'concierge@paristigious.com',
  emailPartners: 'partenaires@paristigious.com',
  /** Téléphone au format E.164 : active le bouton d'appel et le lien WhatsApp contextuel. */
  phone: '+33641937811' as string | null,
  whatsapp: '+33641937811' as string | null,
  /** Délai de réponse réellement tenu, ex. « sous 24 heures ouvrées ». [À CONFIRMER] — non affiché tant qu'il vaut null. */
  responseTime: null as string | null,
  /**
   * Disponibilité confirmée par le client. Elle porte sur le fait d'être
   * joignable, pas sur les véhicules : les prestations restent « selon
   * disponibilité de nos partenaires » (voir `availabilityNote`).
   */
  hours: '7j/7, 24h/24' as string | null,
  availability: 'Joignable 7j/7, 24h/24 — partout en France, à Monaco et à Marbella',
  availabilityNote: 'Les prestations sont confirmées selon la disponibilité de nos partenaires.',
  areaServed: ['Paris', 'Île-de-France', 'France', 'Cannes', 'Saint-Tropez', 'Monaco', 'Marbella'],
  /** Destinations mises en avant sur l'accueil (section « Présence »). */
  destinations: [
    { name: 'Paris & Île-de-France', detail: 'Roissy-CDG, Orly, Le Bourget, gares et adresses' },
    { name: 'Cannes', detail: 'Croisette, palais des festivals, aéroports de la Côte d’Azur' },
    { name: 'Monaco', detail: 'Principauté, grands prix, événements privés' },
    { name: 'Saint-Tropez', detail: 'Villas, plages, transferts depuis la Côte d’Azur' },
    { name: 'Marbella', detail: 'Costa del Sol, transferts depuis l’aéroport' },
    { name: 'Partout en France', detail: 'Longues distances et destinations sur demande' },
  ],
  /**
   * Informations société (source : registre national des entreprises).
   * Entreprise individuelle : la mention « EI » ou « entrepreneur
   * individuel » doit toujours accompagner le nom. Pas de RCS, pas de
   * capital. Une valeur à null s'affiche « [À CONFIRMER] » sur les pages légales.
   */
  company: {
    /** Nom + mention obligatoire de l'EI. */
    legalName: 'Ryad MIR EI',
    legalNameLong: 'Ryad MIR, entrepreneur individuel',
    tradeName: 'Paristigious',
    legalForm: 'Entrepreneur individuel (EI), régime micro-entreprise',
    address: {
      street: '1 rue des Écoles',
      postalCode: '94140',
      locality: 'Alfortville',
      country: 'FR',
    },
    siren: '104 530 381',
    siret: '104 530 381 00011',
    registration: 'Inscrit au Registre national des entreprises (RNE)',
    /** [À CONFIRMER par l'expert-comptable] — probablement « TVA non applicable, art. 293 B du CGI », à ne pas écrire avant confirmation. */
    vat: null as string | null,
    publicationDirector: 'Ryad MIR',
    /**
     * Hébergeur. Source : netlify.com/privacy (mise à jour du 4 novembre 2026)
     * et netlify.com/legal/terms-of-use. Netlify ne publie pas de numéro de
     * téléphone : le contact officiel est le formulaire de netlify.com/contact.
     */
    host: {
      name: 'Netlify, Inc.',
      address: '101 2nd Street, San Francisco, CA 94105, États-Unis',
      contact: 'https://www.netlify.com/contact/',
    } as { name: string; address: string; contact: string } | null,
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
  { label: 'Guides & visites', href: '/guides-visites', description: 'Mise en relation avec des guides, avec ou sans transport' },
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

/** Adresse du siège sur une ligne. */
export function addressLine(): string {
  const a = site.company.address;
  return `${a.street}, ${a.postalCode} ${a.locality}`;
}

/** Valeur à afficher sur une page légale : la donnée, ou le marqueur à compléter. */
export function orTbc(value: string | null | undefined): string {
  return value ?? '[À CONFIRMER]';
}
