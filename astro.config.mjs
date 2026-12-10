// @ts-check
import { defineConfig, fontProviders } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('.', import.meta.url));
// Pages en noindex, donc hors sitemap : pages légales et confirmation d'envoi.
const LEGAL_PATHS = [
  '/fr/mentions-legales', '/fr/confidentialite', '/fr/conditions-generales', '/fr/cookies', '/fr/merci', '/fr/404',
  '/legal-notice', '/privacy', '/terms', '/cookies', '/thank-you',
];

export default defineConfig({
  site: 'https://paristigious.com',
  // Une seule forme d'URL partout (sitemap, canonicals, redirections) : sans
  // slash final. `format: 'file'` produit `transport.html`, que les hébergeurs
  // statiques servent sous `/transport` sans redirection vers `/transport/`.
  trailingSlash: 'never',
  build: { format: 'file' },

  integrations: [
    sitemap({
      // Les pages légales sont en noindex : elles n'ont rien à faire dans le
      // sitemap, qui ne doit lister que des pages à indexer.
      filter: (page) => !LEGAL_PATHS.some((path) => new URL(page).pathname.replace(/\/$/, '') === path),
    }),
  ],

  // Le prefetch se déclenche sur intention réelle (hover/focus), pas au chargement.
  prefetch: {
    prefetchAll: false,
    defaultStrategy: 'hover',
  },

  image: {
    // Formats modernes générés à la build, aucune dépendance runtime.
    responsiveStyles: true,
    layout: 'constrained',
  },

  // Fonts self-hosted + métriques de fallback générées : zéro CLS, zéro connexion tierce.
  fonts: [
    {
      // Titres — même famille que royaltwins.fr.
      provider: fontProviders.google(),
      name: 'Bodoni Moda',
      cssVariable: '--font-serif',
      weights: ['400 700'],
      styles: ['normal', 'italic'],
      subsets: ['latin'],
      fallbacks: ['Didot', 'Bodoni 72', 'Georgia', 'serif'],
    },
    {
      // Texte courant — même famille que royaltwins.fr.
      provider: fontProviders.google(),
      name: 'Manrope',
      cssVariable: '--font-sans',
      weights: ['300 700'],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['system-ui', 'Segoe UI', 'Helvetica Neue', 'sans-serif'],
    },
  ],

  vite: {
    css: {
      preprocessorOptions: {
        scss: {
          api: 'modern-compiler',
          loadPaths: [root],
          // Breakpoints et mixins disponibles dans chaque bloc <style> sans import.
          additionalData: '@use "src/styles/tokens" as *;',
        },
      },
    },
  },
});
