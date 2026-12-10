import { defineCollection, type SchemaContext } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'zod';

/**
 * Les pages de l'offre (Transport, Groupes & événements, Guides & visites,
 * Conciergerie privée) sont pilotées par le contenu : un fichier Markdown
 * par page, rendu par `src/pages/[service].astro` à la racine du site.
 */
const serviceSchema = ({ image }: SchemaContext) =>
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
      /**
       * Ordre et libellés de la bande de navigation de la page. Absent : la
       * bande liste toutes les sections dans l'ordre de la page.
       */
      navOrder: z.array(z.object({ id: z.string(), label: z.string() })).optional(),
      /** Photo affichée sous le texte d'approche, pour équilibrer la colonne. */
      approachImage: image().optional(),
      approachImageAlt: z.string().default(''),
      /** Cadrage de l'image d'approche (object-position). */
      approachPosition: z.string().default('center 50%'),
      /**
       * Courte vidéo en boucle à la place de la photo d'approche : fichier
       * MP4 dans `public/videos/`, première image en poster.
       */
      approachVideo: z
        .object({ src: z.string(), poster: image(), label: z.string(), caption: z.string().optional() })
        .optional(),
      /**
       * Véhicules proposés par les transporteurs partenaires (section « Flotte »).
       * Ce ne sont jamais « nos véhicules » : la note le rappelle.
       */
      fleet: z
        .object({
          kicker: z.string(),
          title: z.string(),
          titleEm: z.string().optional(),
          body: z.string(),
          note: z.string().optional(),
          items: z.array(
            z.object({
              name: z.string(),
              range: z.string(),
              text: z.string(),
              capacity: z.string(),
              image: image(),
              alt: z.string(),
            }),
          ),
          ranges: z.array(z.string()).default([]),
        })
        .optional(),
      /** Photo de fond de l'appel final. */
      ctaImage: image().optional(),
      /** Cadrage de l'image d'appel final (object-position). */
      ctaPosition: z.string().default('center 50%'),
      /** Cahier des charges de la photo à demander quand `cover` est absente. */
      photoBrief: z.string().optional(),
      /** Type de demande présélectionné dans le formulaire depuis cette page. */
      need: z.enum(['transport', 'groupe', 'visite', 'guide', 'conciergerie']),
      /**
       * Formules proposées sur la page (ex. « guide uniquement » / « guide et
       * transport ») : chacune ouvre le formulaire sur son propre type de demande.
       */
      paths: z
        .array(
          z.object({
            label: z.string(),
            title: z.string(),
            body: z.string(),
            points: z.array(z.string()).default([]),
            need: z.enum(['transport', 'groupe', 'visite', 'guide', 'conciergerie']),
            cta: z.string(),
          }),
        )
        .default([]),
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
            image: image().optional(),
            imageAlt: z.string().default(''),
          }),
        )
        .default([]),
      steps: z.array(z.object({ title: z.string(), body: z.string() })).min(2),
      faq: z.array(z.object({ q: z.string(), a: z.string() })).min(2),
    });

const services = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/services' }),
  schema: serviceSchema,
});

/** Mêmes pages en anglais, mêmes noms de fichier (voir `src/lib/services.ts`). */
const servicesEn = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/services-en' }),
  schema: serviceSchema,
});

export const collections = { services, servicesEn };
