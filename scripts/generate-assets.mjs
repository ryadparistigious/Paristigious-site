/**
 * Génère les fichiers statiques dérivés, avant chaque build :
 *  1. l'image Open Graph au bon ratio ;
 *  2. les pages de redirection des anciennes URL en .html.
 *
 * On ne génère PAS de stub pour les anciennes URL dont la cible ne diffère que
 * par l'extension (`/partenaires.html` → `/partenaires`) : selon la façon dont
 * l'hébergeur résout les extensions, le stub pourrait se retrouver servi à la
 * place de la vraie page et créer une boucle de redirection. Ces cas-là sont
 * couverts par `public/_redirects`.
 */
import sharp from 'sharp';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { redirects, needsStub } from './redirects.mjs';
import { ogPages } from './og-pages.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');

await sharp(path.join(root, 'src/assets/van-tour-eiffel-nuit.jpg'))
  .resize(1200, 630, { fit: 'cover', position: 'attention' })
  .jpeg({ quality: 82, mozjpeg: true })
  .toFile(path.join(root, 'public/og-default.jpg'));

/* ─── Aperçus de lien par page (voir scripts/og-pages.mjs) ─── */
await rm(path.join(root, 'public/og'), { recursive: true, force: true });
await mkdir(path.join(root, 'public/og'), { recursive: true });
for (const [slug, { src, focus }] of Object.entries(ogPages)) {
  const file = path.join(root, 'src/assets', src);
  const { width, height } = await sharp(file).metadata();
  // Plus grand cadre 1,91:1 qui tient dans la photo, centré sur `focus`.
  const w = Math.min(width, Math.floor((height * 1200) / 630));
  const h = Math.round((w * 630) / 1200);
  const top = Math.max(0, Math.min(height - h, Math.round(focus * height - h / 2)));
  await sharp(file)
    .extract({ left: Math.round((width - w) / 2), top, width: w, height: h })
    .resize(1200, 630)
    .jpeg({ quality: 80, mozjpeg: true })
    .toFile(path.join(root, 'public/og', `${slug}.jpg`));
}
console.log('Aperçus de lien générés : %d pages.', Object.keys(ogPages).length);

/* ─── Redirections ────────────────────────────────────────
   Source unique : scripts/redirects.mjs. On régénère `_redirects` et les
   pages de secours, après avoir supprimé celles d'une génération précédente
   (reconnues à leur balise `paristigious-redirect`). */
async function removeStaleStubs(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await removeStaleStubs(full);
    else if (entry.name.endsWith('.html') && (await readFile(full, 'utf8')).includes('paristigious-redirect')) {
      await rm(full);
    }
  }
}
await removeStaleStubs(path.join(root, 'public'));

const stubs = redirects.filter(needsStub);
for (const [from, target] of stubs) {
  const file = path.join(root, 'public', from.endsWith('.html') ? from : `${from}.html`);
  const html = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="paristigious-redirect" content="${target}">
<title>Page déplacée | Paristigious</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="https://paristigious.com${target === '/' ? '' : target}">
<script>location.replace(${JSON.stringify(target)} + location.search + location.hash);</script>
<meta http-equiv="refresh" content="0; url=${target}">
</head>
<body>
<p>Cette page a été déplacée. <a href="${target}">Continuer vers la nouvelle adresse</a>.</p>
</body>
</html>
`;
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, html, 'utf8');
}

const width = Math.max(...redirects.map(([from]) => from.length)) + 2;
await writeFile(
  path.join(root, 'public/_redirects'),
  [
    '# Fichier généré par scripts/generate-assets.mjs depuis scripts/redirects.mjs : ne pas modifier à la main.',
    '# Anciennes URL -> nouvelles pages (301, chaîne de requête conservée, jamais de redirection en chaîne).',
    ...redirects.map(([from, to]) => `${from.padEnd(width)}${to.padEnd(width)}301`),
    '',
  ].join('\n'),
  'utf8',
);

console.log('Assets générés : og-default.jpg, _redirects (%d règles), %d pages de secours.', redirects.length, stubs.length);

/* ─── Favicons ─────────────────────────────────────────────
   Monogramme laiton sur navy. Le SVG couvre les navigateurs modernes ;
   le PNG servi sous le nom favicon.ico couvre les plus anciens et évite
   la requête 404 automatique vers /favicon.ico. */
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <rect width="64" height="64" rx="10" fill="#081526"/>
  <path d="M22 46V18h11.5c5.8 0 9.5 3.4 9.5 8.6s-3.7 8.8-9.5 8.8H27.6V46H22zm5.6-15.3h5.2c2.7 0 4.4-1.6 4.4-4.1s-1.7-4-4.4-4h-5.2v8.1z" fill="#c2a06a"/>
</svg>
`;
await writeFile(path.join(root, 'public/favicon.svg'), favicon, 'utf8');

const iconBuffer = Buffer.from(favicon, 'utf8');
await sharp(iconBuffer, { density: 384 })
  .resize(32, 32)
  .png()
  .toFile(path.join(root, 'public/favicon.ico'));
await sharp(iconBuffer, { density: 384 })
  .resize(180, 180)
  .png()
  .toFile(path.join(root, 'public/apple-touch-icon.png'));

console.log('Favicons générés (SVG + ICO + apple-touch-icon).');
