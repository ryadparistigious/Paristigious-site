// `zod/mini` : même moteur, même sûreté de typage, API composable — et environ
// trois fois moins de code envoyé au navigateur que le point d'entrée complet.
// Le schéma reste isomorphe : le jour où un endpoint serveur est branché, il
// valide exactement les mêmes règles. (règles 12 et 37)
import * as z from 'zod/mini';

/**
 * Description des champs du devis — source unique.
 *
 * Le même objet sert à rendre le formulaire ET à construire le schéma Zod.
 * Il devient donc impossible d'afficher un champ qui n'est pas validé, ou de
 * valider un champ qui n'est plus affiché. (règles 11 et 12)
 */

export type FieldType = 'text' | 'address' | 'date' | 'time' | 'number' | 'select' | 'textarea';

export interface Field {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  /** Message affiché quand le champ obligatoire est vide — jamais « invalid input ». */
  requiredMessage?: string;
  placeholder?: string;
  help?: string;
  options?: string[];
  min?: number;
  max?: number;
  autocomplete?: string;
  /** Détermine le clavier ouvert sur mobile. (règle 22) */
  inputmode?: 'text' | 'tel' | 'email' | 'numeric' | 'decimal';
  /** Le champ occupe toute la largeur de la grille. */
  wide?: boolean;
  /** Interdit les dates passées. (règle 14) */
  notPast?: boolean;
}

export const needSlugs = ['transport', 'groupe', 'visite', 'guide', 'conciergerie'] as const;

export type NeedSlug = (typeof needSlugs)[number];

export { legacyNeedAliases } from './quote-aliases';
import { translator, type Lang } from './i18n';

export interface NeedDefinition {
  slug: NeedSlug;
  label: string;
  hint: string;
  /** Contexte injecté dans le message WhatsApp depuis ce type de demande. */
  whatsapp: string;
  fields: Field[];
}

/**
 * Les libellés existent en deux langues : `needsFor(lang)` construit la
 * liste dans la langue de la page. Les noms de champ et les slugs, eux, ne
 * changent jamais : une demande reste la même quelle que soit la langue.
 */
export function needsFor(lang: Lang): NeedDefinition[] {
  const t = translator(lang);
  const optional = t('Facultatif', 'Optional');

  const dateField = (label = t('Date', 'Date'), required = true, name = 'date', help?: string): Field => ({
    name,
    label,
    type: 'date',
    required,
    requiredMessage: t('Choisissez une date.', 'Choose a date.'),
    notPast: true,
    autocomplete: 'off',
    help,
  });

  const passengers = (label = t('Nombre de passagers', 'Number of passengers'), max = 60): Field => ({
    name: 'passengers',
    label,
    type: 'number',
    required: true,
    requiredMessage: t('Indiquez un nombre de personnes, même approximatif.', 'Enter a number of people, even a rough one.'),
    min: 1,
    max,
    inputmode: 'numeric',
  });

  const luggage: Field = {
    name: 'luggage',
    label: t('Bagages', 'Luggage'),
    type: 'number',
    min: 0,
    max: 400,
    inputmode: 'numeric',
    help: t('Facultatif — utile pour retenir la bonne gamme de véhicule.', 'Optional — helps us choose the right vehicle range.'),
  };

  /** Véhicules de la flotte : mêmes noms que les cartes de la page Transport
   *  (transport.md), pour que « Réserver » (?vehicule=) les présélectionne. */
  const range: Field = {
    name: 'range',
    label: t('Véhicule souhaité', 'Preferred vehicle'),
    type: 'select',
    options: t(
      ['Berline', 'Berline exécutive', 'Berline de prestige', 'SUV premium', 'Van VIP', 'Sprinter de luxe', 'Sprinter VIP', 'Minicar et autocar', 'Je ne sais pas encore'],
      ['Sedan', 'Executive sedan', 'Prestige sedan', 'Premium SUV', 'VIP van', 'Luxury Sprinter', 'Sprinter VIP', 'Minicoach and coach', 'Not sure yet'],
    ),
    help: t('Facultatif — selon disponibilité de nos partenaires.', 'Optional — subject to our partners’ availability.'),
  };

  const budget: Field = {
    name: 'budget',
    label: t('Budget indicatif', 'Approximate budget'),
    type: 'text',
    placeholder: t('Un montant ou une fourchette, si vous en avez une', 'An amount or a range, if you have one'),
    help: t('Facultatif — il nous aide à proposer la solution adaptée.', 'Optional — it helps us suggest the right solution.'),
  };

  return [
    {
      slug: 'transport',
      label: 'Transport',
      hint: t('Transfert, mise à disposition, longue distance', 'Transfer, chauffeur hire, long distance'),
      whatsapp: t('organiser un transport', 'arrange transport'),
      fields: [
        {
          name: 'kind',
          label: t('Type de trajet', 'Type of journey'),
          type: 'select',
          required: true,
          requiredMessage: t('Choisissez le type de trajet.', 'Choose the type of journey.'),
          options: t(
            ['Transfert aéroport ou gare', 'Trajet d’adresse à adresse', 'Mise à disposition', 'Longue distance', 'Autre'],
            ['Airport or station transfer', 'Address-to-address journey', 'Chauffeur at your disposal', 'Long distance', 'Other'],
          ),
        },
        {
          name: 'pickup',
          label: t('Lieu de prise en charge', 'Pick-up location'),
          type: 'address',
          required: true,
          requiredMessage: t('Indiquez le lieu de prise en charge.', 'Enter the pick-up location.'),
          placeholder: t('Ex. Roissy CDG, Terminal 2E', 'E.g. Roissy CDG, Terminal 2E'),
        },
        {
          name: 'dropoff',
          label: t('Destination', 'Destination'),
          type: 'address',
          placeholder: t('Ex. 31 avenue George V, Paris 8e', 'E.g. 31 avenue George V, Paris 8th'),
          help: t('Facultatif pour une mise à disposition.', 'Optional when hiring a chauffeur at your disposal.'),
        },
        dateField(),
        {
          name: 'time',
          label: t('Heure', 'Time'),
          type: 'time',
          required: true,
          requiredMessage: t('Choisissez une heure.', 'Choose a time.'),
        },
        dateField(
          t('Date de fin', 'End date'),
          false,
          'dateEnd',
          t('Facultatif — mise à disposition sur plusieurs jours ou séjour.', 'Optional — chauffeur over several days, or a whole stay.'),
        ),
        {
          name: 'flight',
          label: t('Numéro de vol ou de train', 'Flight or train number'),
          type: 'text',
          placeholder: t('Ex. AF1234', 'E.g. AF1234'),
          help: t('Facultatif — transmis au partenaire pour suivre l’horaire réel.', 'Optional — passed on to the partner so pick-up follows the actual arrival time.'),
        },
        passengers(),
        luggage,
        range,
        budget,
      ],
    },
    {
      slug: 'groupe',
      label: t('Groupe ou événement', 'Group or event'),
      hint: t('Séminaire, délégation, mariage, événement', 'Seminar, delegation, wedding, event'),
      whatsapp: t('organiser les transports d’un groupe ou d’un événement', 'arrange transport for a group or an event'),
      fields: [
        {
          name: 'kind',
          label: t('Nature de la demande', 'Type of request'),
          type: 'select',
          required: true,
          requiredMessage: t('Choisissez la nature de la demande.', 'Choose the type of request.'),
          options: t(
            ['Séminaire ou congrès', 'Délégation', 'Mariage', 'Événement ou gala', 'Groupe de voyageurs', 'Autre'],
            ['Seminar or conference', 'Delegation', 'Wedding', 'Event or gala', 'Group of travellers', 'Other'],
          ),
        },
        {
          name: 'venue',
          label: t('Lieu principal', 'Main venue'),
          type: 'address',
          required: true,
          requiredMessage: t('Indiquez le lieu principal, même approximatif.', 'Enter the main venue, even roughly.'),
          placeholder: t('Ex. hôtel, lieu de réception, aéroport d’arrivée', 'E.g. hotel, reception venue, arrival airport'),
        },
        dateField(t('Date de début', 'Start date')),
        dateField(t('Date de fin', 'End date'), false, 'dateEnd', optional),
        passengers(t('Nombre de personnes', 'Number of people'), 2000),
        luggage,
        range,
        budget,
        {
          name: 'programme',
          label: t('Déroulé et autres lieux', 'Schedule and other venues'),
          type: 'textarea',
          wide: true,
          placeholder: t('Arrivées, rotations, lieux successifs, horaires connus…', 'Arrivals, shuttles, successive venues, known times…'),
          help: t('Facultatif — même incomplet, il structure la proposition.', 'Optional — even incomplete, it shapes the proposal.'),
        },
      ],
    },
    {
      slug: 'visite',
      label: t('Guide ou visite', 'Guide or tour'),
      hint: t('Visite guidée, accompagnement, découverte', 'Guided tour, escort, discovery'),
      whatsapp: t('organiser une visite', 'arrange a tour'),
      fields: [
        {
          name: 'places',
          label: t('Visites ou lieux souhaités', 'Tours or places you’d like to see'),
          type: 'text',
          required: true,
          requiredMessage: t('Indiquez une visite, un lieu ou un thème, même approximatif.', 'Enter a tour, a place or a theme, even roughly.'),
          placeholder: t('Ex. Louvre, Versailles, Paris historique…', 'E.g. the Louvre, Versailles, historic Paris…'),
        },
        dateField(),
        dateField(t('Date de fin', 'End date'), false, 'dateEnd', optional),
        passengers(t('Nombre de personnes', 'Number of people'), 200),
        {
          name: 'transport',
          label: t('Transport associé', 'Transport included'),
          type: 'select',
          options: t(['Oui', 'Non', 'À voir ensemble'], ['Yes', 'No', 'To be discussed']),
          help: optional,
        },
        budget,
      ],
    },
    {
      // Mise en relation avec un guide, sans transport ni autre prestation.
      slug: 'guide',
      label: t('Guide uniquement', 'Guide only'),
      hint: t('Mise en relation avec un guide, sans transport', 'Introduction to a guide, without transport'),
      whatsapp: t('être mis en relation avec un guide', 'be introduced to a guide'),
      fields: [
        {
          name: 'places',
          label: t('Visite, lieu ou thème', 'Tour, place or theme'),
          type: 'text',
          required: true,
          requiredMessage: t('Indiquez une visite, un lieu ou un thème, même approximatif.', 'Enter a tour, a place or a theme, even roughly.'),
          placeholder: t('Ex. Louvre, Montmartre, Paris médiéval…', 'E.g. the Louvre, Montmartre, medieval Paris…'),
        },
        dateField(),
        {
          name: 'duration',
          label: t('Durée souhaitée', 'Preferred duration'),
          type: 'select',
          options: t(
            ['Deux heures environ', 'Une demi-journée', 'Une journée', 'Plusieurs jours', 'À voir ensemble'],
            ['About two hours', 'Half a day', 'A full day', 'Several days', 'To be discussed'],
          ),
          help: optional,
        },
        passengers(t('Nombre de personnes', 'Number of people'), 200),
        {
          name: 'language',
          label: t('Langue de la visite', 'Language of the tour'),
          type: 'text',
          placeholder: t('Ex. français, anglais, espagnol…', 'E.g. English, French, Spanish…'),
          help: optional,
        },
        budget,
      ],
    },
    {
      slug: 'conciergerie',
      label: t('Conciergerie', 'Concierge'),
      hint: t('Réservations, services privés, demandes particulières', 'Bookings, private services, special requests'),
      whatsapp: t('formuler une demande de conciergerie', 'make a concierge request'),
      fields: [
        {
          name: 'request',
          label: t('Votre demande', 'Your request'),
          type: 'textarea',
          wide: true,
          required: true,
          requiredMessage: t('Décrivez votre demande en quelques mots.', 'Describe your request in a few words.'),
          placeholder: t('Ce que vous souhaitez organiser, pour qui et quand.', 'What you would like to arrange, for whom and when.'),
        },
        dateField(t('Date souhaitée', 'Preferred date'), false),
        {
          name: 'place',
          label: t('Lieu', 'Place'),
          type: 'text',
          placeholder: t('Quartier, hôtel, adresse…', 'Neighbourhood, hotel, address…'),
          help: optional,
        },
        {
          name: 'passengers',
          label: t('Nombre de personnes', 'Number of people'),
          type: 'number',
          min: 1,
          max: 200,
          inputmode: 'numeric',
          help: optional,
        },
        budget,
      ],
    },
  ];
}

/** Liste en français, conservée pour les usages qui ne dépendent pas de la langue (slugs, noms de champ). */
export const needs: NeedDefinition[] = needsFor('fr');

export const needBySlug = new Map(needs.map((n) => [n.slug, n]));

/* ═══════════════════════════════════════════════════════════
   Schéma partagé
   ═══════════════════════════════════════════════════════════ */

/** Aujourd'hui à minuit, pour refuser une date passée sans rejeter le jour même. */
function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

type AnySchema = z.ZodMiniType<unknown, unknown>;

function fieldSchema(field: Field, lang: Lang): AnySchema {
  const t = translator(lang);
  const missing = field.requiredMessage ?? t(`Renseignez « ${field.label} ».`, `Please fill in “${field.label}”.`);
  const min = field.min ?? 0;
  const max = field.max ?? 9999;

  if (field.type === 'number') {
    const number = z.coerce
      .number(t(`« ${field.label} » doit être un nombre.`, `“${field.label}” must be a number.`))
      .check(
        z.int(t(`« ${field.label} » doit être un nombre entier.`, `“${field.label}” must be a whole number.`)),
        z.minimum(min, t(`${field.label} : le minimum est ${min}.`, `${field.label}: the minimum is ${min}.`)),
        z.maximum(max, t(`${field.label} : le maximum est ${max}.`, `${field.label}: the maximum is ${max}.`)),
      );
    // Un champ facultatif laissé vide arrive sous forme de chaîne vide :
    // il ne doit pas être traité comme « pas un nombre ».
    return field.required ? number : z.union([z.literal(''), number]);
  }

  if (field.type === 'date') {
    const notPast = z.refine<string>(
      (value) => !value || new Date(`${value}T00:00:00`) >= startOfToday(),
      t('Cette date est déjà passée. Choisissez une date à venir.', 'This date has already passed. Choose a future date.'),
    );
    const date = field.notPast
      ? z.string().check(z.minLength(1, missing), notPast)
      : z.string().check(z.minLength(1, missing));
    // Facultative, une date laissée vide arrive en chaîne vide : acceptée.
    return field.required ? date : z.optional(z.union([z.literal(''), date]));
  }

  return field.required ? z.string().check(z.minLength(1, missing)) : z.optional(z.string());
}

/** Schéma des coordonnées — commun à toutes les prestations. */
export function contactSchema(lang: Lang) {
  const t = translator(lang);
  return z.object({
    name: z.string().check(z.trim(), z.minLength(2, t('Indiquez votre nom complet.', 'Enter your full name.'))),
    email: z
      .string()
      .check(
        z.trim(),
        z.minLength(1, t('Indiquez votre adresse e-mail.', 'Enter your email address.')),
        z.regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, t('Cette adresse e-mail semble incomplète.', 'This email address looks incomplete.')),
      ),
    phone: z.string().check(z.trim(), z.minLength(6, t('Indiquez un numéro où vous joindre.', 'Enter a number where we can reach you.'))),
    message: z.optional(z.string()),
    consent: z
      .string()
      .check(
        z.refine(
          (v: string) => v === 'on' || v === 'true',
          t(
            'Merci d’accepter le traitement de vos données pour que nous puissions étudier votre demande.',
            'Please accept the processing of your data so that we can review your request.',
          ),
        ),
      ),
  });
}

const chooseNeed = (lang: Lang) => translator(lang)('Choisissez le type de demande.', 'Choose the type of request.');

/** Schéma complet pour une prestation donnée. */
export function schemaForNeed(slug: NeedSlug, lang: Lang = 'fr') {
  const need = needsFor(lang).find((n) => n.slug === slug);
  if (!need) throw new Error(`Prestation inconnue : ${slug}`);

  const shape: Record<string, AnySchema> = {
    need: z.literal(slug, chooseNeed(lang)),
  };
  for (const field of need.fields) shape[field.name] = fieldSchema(field, lang);

  return z.extend(contactSchema(lang), shape);
}

/** Valide un FormData et renvoie les erreurs par nom de champ. */
export function validateQuote(
  data: Record<string, string>,
  lang: Lang = 'fr',
): { ok: true; value: Record<string, unknown> } | { ok: false; errors: Record<string, string> } {
  const slug = data.need as NeedSlug;
  if (!needBySlug.has(slug)) {
    return { ok: false, errors: { need: chooseNeed(lang) } };
  }

  const result = schemaForNeed(slug, lang).safeParse(data);
  if (result.success) return { ok: true, value: result.data };

  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!errors[key]) errors[key] = issue.message;
  }
  return { ok: false, errors };
}
