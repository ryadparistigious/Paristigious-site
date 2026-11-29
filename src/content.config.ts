import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'zod';

/**
 * Les pages de l'offre (Transport, Groupes & événements, Guides & visites,
 * Conciergerie privée) sont pilotées par le contenu : un fichier Markdown
 * par page, rendu par `src/pages/[service].astro` à la racine du site.
 */
const services = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/services' }),
  schema: ({ image }) =>
    z.object({
      order: z.number(),
      /**
       * Page par usage clé (aéroports, séminaires…) : identifiant de la page
       * de l'offre dont elle dépend. Elle n'entre pas dans l'enchaînement des
       * quatre pages de l'offre ; elle est liée depuis sa page parente.
       */
      parent: z.string().optional(),
      title: z.string(),
      /** Titre court utilisé en navigation. */
      navLabel: z.string(),
      /** Titre du hero ; la partie `headlineEm` passe en italique dorée. */
      headline: z.string(),
      headlineEm: z.string().optional(),
      tagline: z.string(),
      description: z.string(),
      /** Photo du hero. Absente : emplacement « PHOTO À FOURNIR ». */
      cover: image().optional(),
      coverAlt: z.string().default(''),
      /** Cadrage de la photo dans le hero (object-position), selon le sujet. */
      coverPosition: z.string().default('center 55%'),
      /** Cahier des charges de la photo à demander quand `cover` est absente. */
      photoBrief: z.string().optional(),
      /** Type de demande présélectionné dans le formulaire depuis cette page. */
      need: z.enum(['transport', 'groupe', 'visite', 'conciergerie']),
      /** Fragment injecté dans le message WhatsApp. */
      whatsappContext: z.string(),
      highlights: z.array(z.object({ title: z.string(), body: z.string() })).min(2),
      includes: z.array(z.string()).min(3),
      /** Phrase prudente sous la liste des prestations (périmètre, disponibilité). */
      includesNote: z.string().optional(),
      /**
       * Sections ancrées supplémentaires (mise à disposition, mariages, gammes…),
       * insérées entre « Prestations » et « Organisation » et ajoutées au
       * sous-menu d'ancres.
       */
      sections: z
        .array(
          z.object({
            id: z.string(),
            label: z.string(),
            kicker: z.string(),
            title: z.string(),
            titleEm: z.string().optional(),
            body: z.string(),
            points: z.array(z.string()).default([]),
            /** `chips` : liste en pastilles (gammes) ; `list` : puces. */
            style: z.enum(['list', 'chips']).default('list'),
          }),
        )
        .default([]),
      steps: z.array(z.object({ title: z.string(), body: z.string() })).min(2),
      faq: z.array(z.object({ q: z.string(), a: z.string() })).min(2),
    }),
});

export const collections = { services };
