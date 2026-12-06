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

export interface NeedDefinition {
  slug: NeedSlug;
  label: string;
  hint: string;
  /** Contexte injecté dans le message WhatsApp depuis ce type de demande. */
  whatsapp: string;
  fields: Field[];
}

const dateField = (label = 'Date', required = true, name = 'date', help?: string): Field => ({
  name,
  label,
  type: 'date',
  required,
  requiredMessage: 'Choisissez une date.',
  notPast: true,
  autocomplete: 'off',
  help,
});

const passengers = (label = 'Nombre de passagers', max = 60): Field => ({
  name: 'passengers',
  label,
  type: 'number',
  required: true,
  requiredMessage: 'Indiquez un nombre de personnes, même approximatif.',
  min: 1,
  max,
  inputmode: 'numeric',
});

const luggage: Field = {
  name: 'luggage',
  label: 'Bagages',
  type: 'number',
  min: 0,
  max: 400,
  inputmode: 'numeric',
  help: 'Facultatif — utile pour retenir la bonne gamme de véhicule.',
};

/** Gammes disponibles auprès des partenaires, selon disponibilité. */
const range: Field = {
  name: 'range',
  label: 'Gamme souhaitée',
  type: 'select',
  options: ['Économique', 'Berline', 'Premium', 'Prestige', 'Van', 'Sprinter VIP', 'Autocar', 'Je ne sais pas encore'],
  help: 'Facultatif — selon disponibilité de nos partenaires.',
};

const budget: Field = {
  name: 'budget',
  label: 'Budget indicatif',
  type: 'text',
  placeholder: 'Un montant ou une fourchette, si vous en avez une',
  help: 'Facultatif — il nous aide à proposer la solution adaptée.',
};

export const needs: NeedDefinition[] = [
  {
    slug: 'transport',
    label: 'Transport',
    hint: 'Transfert, mise à disposition, longue distance',
    whatsapp: 'organiser un transport',
    fields: [
      {
        name: 'kind',
        label: 'Type de trajet',
        type: 'select',
        required: true,
        requiredMessage: 'Choisissez le type de trajet.',
        options: ['Transfert aéroport ou gare', 'Trajet d’adresse à adresse', 'Mise à disposition', 'Longue distance', 'Autre'],
      },
      {
        name: 'pickup',
        label: 'Lieu de prise en charge',
        type: 'address',
        required: true,
        requiredMessage: 'Indiquez le lieu de prise en charge.',
        placeholder: 'Ex. Roissy CDG, Terminal 2E',
      },
      {
        name: 'dropoff',
        label: 'Destination',
        type: 'address',
        placeholder: 'Ex. 31 avenue George V, Paris 8e',
        help: 'Facultatif pour une mise à disposition.',
      },
      dateField(),
      {
        name: 'time',
        label: 'Heure',
        type: 'time',
        required: true,
        requiredMessage: 'Choisissez une heure.',
      },
      dateField('Date de fin', false, 'dateEnd', 'Facultatif — mise à disposition sur plusieurs jours ou séjour.'),
      {
        name: 'flight',
        label: 'Numéro de vol ou de train',
        type: 'text',
        placeholder: 'Ex. AF1234',
        help: 'Facultatif — transmis au partenaire pour suivre l’horaire réel.',
      },
      passengers(),
      luggage,
      range,
      budget,
    ],
  },
  {
    slug: 'groupe',
    label: 'Groupe ou événement',
    hint: 'Séminaire, délégation, mariage, événement',
    whatsapp: 'organiser les transports d’un groupe ou d’un événement',
    fields: [
      {
        name: 'kind',
        label: 'Nature de la demande',
        type: 'select',
        required: true,
        requiredMessage: 'Choisissez la nature de la demande.',
        options: ['Séminaire ou congrès', 'Délégation', 'Mariage', 'Événement ou gala', 'Groupe de voyageurs', 'Autre'],
      },
      {
        name: 'venue',
        label: 'Lieu principal',
        type: 'address',
        required: true,
        requiredMessage: 'Indiquez le lieu principal, même approximatif.',
        placeholder: 'Ex. hôtel, lieu de réception, aéroport d’arrivée',
      },
      dateField('Date de début'),
      dateField('Date de fin', false, 'dateEnd', 'Facultatif'),
      passengers('Nombre de personnes', 2000),
      luggage,
      range,
      budget,
      {
        name: 'programme',
        label: 'Déroulé et autres lieux',
        type: 'textarea',
        wide: true,
        placeholder: 'Arrivées, rotations, lieux successifs, horaires connus…',
        help: 'Facultatif — même incomplet, il structure la proposition.',
      },
    ],
  },
  {
    slug: 'visite',
    label: 'Guide ou visite',
    hint: 'Visite guidée, accompagnement, découverte',
    whatsapp: 'organiser une visite',
    fields: [
      {
        name: 'places',
        label: 'Visites ou lieux souhaités',
        type: 'text',
        required: true,
        requiredMessage: 'Indiquez une visite, un lieu ou un thème, même approximatif.',
        placeholder: 'Ex. Louvre, Versailles, Paris historique…',
      },
      dateField(),
      dateField('Date de fin', false, 'dateEnd', 'Facultatif'),
      passengers('Nombre de personnes', 200),
      {
        name: 'transport',
        label: 'Transport associé',
        type: 'select',
        options: ['Oui', 'Non', 'À voir ensemble'],
        help: 'Facultatif',
      },
      budget,
    ],
  },
  {
    // Mise en relation avec un guide, sans transport ni autre prestation.
    slug: 'guide',
    label: 'Guide uniquement',
    hint: 'Mise en relation avec un guide, sans transport',
    whatsapp: 'être mis en relation avec un guide',
    fields: [
      {
        name: 'places',
        label: 'Visite, lieu ou thème',
        type: 'text',
        required: true,
        requiredMessage: 'Indiquez une visite, un lieu ou un thème, même approximatif.',
        placeholder: 'Ex. Louvre, Montmartre, Paris médiéval…',
      },
      dateField(),
      {
        name: 'duration',
        label: 'Durée souhaitée',
        type: 'select',
        options: ['Deux heures environ', 'Une demi-journée', 'Une journée', 'Plusieurs jours', 'À voir ensemble'],
        help: 'Facultatif',
      },
      passengers('Nombre de personnes', 200),
      {
        name: 'language',
        label: 'Langue de la visite',
        type: 'text',
        placeholder: 'Ex. français, anglais, espagnol…',
        help: 'Facultatif',
      },
      budget,
    ],
  },
  {
    slug: 'conciergerie',
    label: 'Conciergerie',
    hint: 'Réservations, services privés, demandes particulières',
    whatsapp: 'formuler une demande de conciergerie',
    fields: [
      {
        name: 'request',
        label: 'Votre demande',
        type: 'textarea',
        wide: true,
        required: true,
        requiredMessage: 'Décrivez votre demande en quelques mots.',
        placeholder: 'Ce que vous souhaitez organiser, pour qui et quand.',
      },
      dateField('Date souhaitée', false),
      {
        name: 'place',
        label: 'Lieu',
        type: 'text',
        placeholder: 'Quartier, hôtel, adresse…',
        help: 'Facultatif',
      },
      {
        name: 'passengers',
        label: 'Nombre de personnes',
        type: 'number',
        min: 1,
        max: 200,
        inputmode: 'numeric',
        help: 'Facultatif',
      },
      budget,
    ],
  },
];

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

function fieldSchema(field: Field): AnySchema {
  const missing = field.requiredMessage ?? `Renseignez « ${field.label} ».`;
  const min = field.min ?? 0;
  const max = field.max ?? 9999;

  if (field.type === 'number') {
    const number = z.coerce
      .number(`« ${field.label} » doit être un nombre.`)
      .check(
        z.int(`« ${field.label} » doit être un nombre entier.`),
        z.minimum(min, `${field.label} : le minimum est ${min}.`),
        z.maximum(max, `${field.label} : le maximum est ${max}.`),
      );
    // Un champ facultatif laissé vide arrive sous forme de chaîne vide :
    // il ne doit pas être traité comme « pas un nombre ».
    return field.required ? number : z.union([z.literal(''), number]);
  }

  if (field.type === 'date') {
    const notPast = z.refine<string>(
      (value) => !value || new Date(`${value}T00:00:00`) >= startOfToday(),
      'Cette date est déjà passée. Choisissez une date à venir.',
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
export const contactSchema = z.object({
  name: z.string().check(z.trim(), z.minLength(2, 'Indiquez votre nom complet.')),
  email: z
    .string()
    .check(
      z.trim(),
      z.minLength(1, 'Indiquez votre adresse e-mail.'),
      z.regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, 'Cette adresse e-mail semble incomplète.'),
    ),
  phone: z.string().check(z.trim(), z.minLength(6, 'Indiquez un numéro où vous joindre.')),
  message: z.optional(z.string()),
  consent: z
    .string()
    .check(
      z.refine(
        (v: string) => v === 'on' || v === 'true',
        'Merci d’accepter le traitement de vos données pour que nous puissions étudier votre demande.',
      ),
    ),
});

/** Schéma complet pour une prestation donnée. */
export function schemaForNeed(slug: NeedSlug) {
  const need = needBySlug.get(slug);
  if (!need) throw new Error(`Prestation inconnue : ${slug}`);

  const shape: Record<string, AnySchema> = {
    need: z.literal(slug, 'Choisissez le type de demande.'),
  };
  for (const field of need.fields) shape[field.name] = fieldSchema(field);

  return z.extend(contactSchema, shape);
}

/** Valide un FormData et renvoie les erreurs par nom de champ. */
export function validateQuote(
  data: Record<string, string>,
): { ok: true; value: Record<string, unknown> } | { ok: false; errors: Record<string, string> } {
  const slug = data.need as NeedSlug;
  if (!needBySlug.has(slug)) {
    return { ok: false, errors: { need: 'Choisissez le type de demande.' } };
  }

  const result = schemaForNeed(slug).safeParse(data);
  if (result.success) return { ok: true, value: result.data };

  const errors: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!errors[key]) errors[key] = issue.message;
  }
  return { ok: false, errors };
}
