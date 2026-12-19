/**
 * Source de vérité unique pour les coordonnées, la navigation et les
 * libellés partagés. Les textes affichés existent en deux langues : les
 * fonctions qui les renvoient prennent la langue de la page.
 */

import type { Lang } from './i18n';

export const site = {
  name: 'Paristigious',
  url: 'https://paristigious.com',
  /* Adresse unique demandée par le client (10/12/2026), aussi pour les professionnels. */
  email: 'contact@paristigious.com',
  emailPartners: 'contact@paristigious.com',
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
  hours: '24/7' as string | null,
  areaServed: ['Paris', 'Île-de-France', 'France', 'Cannes', 'Saint-Tropez', 'Monaco', 'Marbella'],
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
    /** Hébergeur : OVH (site hébergé chez OVHcloud, mutualisé). */
    host: {
      name: 'OVH SAS',
      address: '2 rue Kellermann, 59100 Roubaix, France',
      contact: 'https://www.ovhcloud.com/fr/',
    } as { name: string; address: string; contact: string } | null,
  },
  /**
   * Références clients affichées sur l'accueil. Vide tant qu'aucun client n'a
   * donné son accord ÉCRIT : la section n'est alors pas rendue du tout.
   * [À CONFIRMER] — ne jamais ajouter un nom ou un logo sans cet accord.
   */
  references: [] as Array<{ name: string; quote?: string }>,
} as const;

/** Textes de marque, dans la langue de la page. */
export function siteText(lang: Lang) {
  const fr = lang === 'fr';
  return {
    /** Label affiché en petites capitales au-dessus du titre de l'accueil. */
    label: fr ? 'Maison de transport privée · Paris' : 'Private transport house · Paris',
    /** Signature de marque : pied de page, brochure, signature d'e-mail. */
    signature: fr ? 'L’élégance en mouvement.' : 'Elegance in motion.',
    description: fr
      ? 'Paristigious, votre relais de confiance à Paris : pour chaque demande, nous sélectionnons le transporteur partenaire adapté et coordonnons la prestation.'
      : 'Paristigious, your trusted partner in Paris: for every request, we select the right partner transport company and coordinate the service.',
    availability: fr
      ? 'Joignable 7j/7, 24h/24 — partout en France, à Monaco et à Marbella'
      : 'Reachable 24/7 — anywhere in France, in Monaco and in Marbella',
    availabilityNote: fr
      ? 'Les prestations sont confirmées selon la disponibilité de nos partenaires.'
      : 'Services are confirmed subject to our partners’ availability.',
    /** Destinations mises en avant sur l'accueil (section « Présence »). */
    destinations: fr
      ? [
          { name: 'Paris & Île-de-France', detail: 'Roissy-CDG, Orly, Le Bourget, gares et adresses' },
          { name: 'Cannes', detail: 'Croisette, palais des festivals, aéroports de la Côte d’Azur' },
          { name: 'Monaco', detail: 'Principauté, grands prix, événements privés' },
          { name: 'Saint-Tropez', detail: 'Villas, plages, transferts depuis la Côte d’Azur' },
          { name: 'Marbella', detail: 'Costa del Sol, transferts depuis l’aéroport' },
          { name: 'Partout en France', detail: 'Longues distances et destinations sur demande' },
        ]
      : [
          { name: 'Paris & Île-de-France', detail: 'Roissy-CDG, Orly, Le Bourget, stations and addresses' },
          { name: 'Cannes', detail: 'La Croisette, the Palais des Festivals, Côte d’Azur airports' },
          { name: 'Monaco', detail: 'The Principality, Grand Prix, private events' },
          { name: 'Saint-Tropez', detail: 'Villas, beaches, transfers across the Côte d’Azur' },
          { name: 'Marbella', detail: 'Costa del Sol, airport transfers' },
          { name: 'Anywhere in France', detail: 'Long distances and destinations on request' },
        ],
  };
}

/** Numéro affichable, ou mention explicite tant qu'il n'est pas confirmé. */
export function phoneDisplay(lang: Lang = 'fr'): string {
  if (!site.phone) return lang === 'fr' ? 'Communiqué à la confirmation' : 'Provided on confirmation';
  // En anglais, le format international : le visiteur appelle de l'étranger.
  if (lang === 'en') return site.phone.replace(/^\+33(\d)(\d{2})(\d{2})(\d{2})(\d{2})$/, '+33 $1 $2 $3 $4 $5');
  return site.phone.replace(/^\+33(\d)/, '0$1').replace(/(\d{2})(?=\d)/g, '$1 ');
}

/**
 * Lien WhatsApp contextuel : le message donne le contexte de la page
 * d'où part le visiteur, sans rédiger sa demande à sa place. (règle 18)
 */
export function whatsappHref(context?: string, lang: Lang = 'fr'): string | null {
  const number = site.whatsapp ?? site.phone;
  if (!number) return null;
  const message =
    lang === 'fr'
      ? `Bonjour Paristigious, je souhaite ${context ?? 'organiser un déplacement'}.`
      : `Hello Paristigious, I would like to ${context ?? 'arrange a journey'}.`;
  return `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(message)}`;
}

export type NavItem = {
  label: string;
  href: string;
  description?: string;
};

/** Pages de l'offre, dans l'ordre du plan du site. Les `href` sont des clés (voir i18n.ts). */
export function offerNav(lang: Lang): NavItem[] {
  const fr = lang === 'fr';
  return [
    { label: 'Transport', href: '/transport', description: fr ? 'Transferts, mises à disposition, de la berline à l’autocar' : 'Transfers and chauffeur hire, from sedan to coach' },
    { label: fr ? 'Groupes & événements' : 'Groups & events', href: '/groupes-evenements', description: fr ? 'Séminaires, délégations, mariages, événements' : 'Seminars, delegations, weddings, events' },
    { label: fr ? 'Guides & visites' : 'Guides & tours', href: '/guides-visites', description: fr ? 'Mise en relation avec des guides, avec ou sans transport' : 'Introductions to guides, with or without transport' },
    { label: fr ? 'Conciergerie privée' : 'Private concierge', href: '/conciergerie-privee', description: fr ? 'Mise en relation avec des services de conciergerie' : 'Introductions to concierge services' },
  ];
}

/** Sous-menu « Services » : les services complémentaires au transport. */
export const servicesNav = (lang: Lang): NavItem[] => offerNav(lang).slice(2);

/**
 * Menu principal. L'entrée `submenu` ouvre `servicesNav` ; son lien de repli
 * (sans JavaScript) mène à la section de l'accueil qui présente toute l'offre.
 */
export function mainNav(lang: Lang): Array<NavItem & { submenu?: boolean }> {
  const fr = lang === 'fr';
  return [
    { label: 'Transport', href: '/transport' },
    { label: fr ? 'Groupes & événements' : 'Groups & events', href: '/groupes-evenements' },
    { label: 'Services', href: '/#services', submenu: true },
    { label: fr ? 'Professionnels' : 'Business', href: '/professionnels' },
    { label: fr ? 'Comment ça marche' : 'How it works', href: '/comment-ca-marche' },
    { label: 'Contact', href: '/contact' },
  ];
}

/** Liens du pied de page qui ne sont pas dans le menu principal. */
export function maisonNav(lang: Lang): NavItem[] {
  const fr = lang === 'fr';
  return [
    { label: fr ? 'Espace professionnels' : 'For businesses', href: '/professionnels' },
    { label: fr ? 'Comment ça marche' : 'How it works', href: '/comment-ca-marche' },
    { label: fr ? 'Contrôle qualité' : 'Quality control', href: '/controle-qualite' },
    { label: 'Contact', href: '/contact' },
  ];
}

export function legalNav(lang: Lang): NavItem[] {
  const fr = lang === 'fr';
  return [
    { label: fr ? 'Mentions légales' : 'Legal notice', href: '/mentions-legales' },
    { label: fr ? 'Conditions générales' : 'Terms & conditions', href: '/conditions-generales' },
    { label: fr ? 'Confidentialité' : 'Privacy', href: '/confidentialite' },
    { label: 'Cookies', href: '/cookies' },
  ];
}

/**
 * Script qui reçoit les formulaires (devis et grille tarifaire) et envoie les
 * e-mails : public/api/demande.php, exécuté par l'hébergement OVH.
 */
export const formEndpoint = '/api/demande.php';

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
export function orTbc(value: string | null | undefined, lang: Lang = 'fr'): string {
  return value ?? (lang === 'fr' ? '[À CONFIRMER]' : '[TO BE CONFIRMED]');
}
