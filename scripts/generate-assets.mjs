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
    // « 301! » : la règle s'applique même si une page de secours existe au
    // même chemin (sinon Netlify servirait la page au lieu de rediriger).
    ...redirects.map(([from, to]) => `${from.padEnd(width)}${to.padEnd(width)}301!`),
    '',
    '# Accueil français : build.format « file » le range dans fr.html, à côté du dossier fr/.',
    `${'/fr'.padEnd(width)}${'/fr.html'.padEnd(width)}200`,
    '# Page introuvable en français ; la racine utilise /404.html (anglais) par défaut.',
    `${'/fr/*'.padEnd(width)}${'/fr/404'.padEnd(width)}404`,
    '',
  ].join('\n'),
  'utf8',
);

/* .htaccess : équivalent Apache (hébergement OVH) de _redirects et _headers.
   Mêmes redirections, même source (scripts/redirects.mjs). */
const rx = (p) => p.replace(/^\//, '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
await writeFile(
  path.join(root, 'public/.htaccess'),
  [
    '# Fichier généré par scripts/generate-assets.mjs : ne pas modifier à la main.',
    '# Hébergement OVH (Apache) : HTTPS, URL sans .html, redirections, en-têtes.',
    'Options -Indexes',
    'DirectoryIndex index.html',
    'ErrorDocument 404 /404.html',
    'AddDefaultCharset utf-8',
    '',
    'RewriteEngine On',
    '# Toujours en HTTPS.',
    'RewriteCond %{HTTPS} off',
    'RewriteCond %{HTTP:X-Forwarded-Proto} !https',
    'RewriteRule ^ https://%{HTTP_HOST}%{REQUEST_URI} [R=301,L]',
    '',
    '# Anciennes URL -> nouvelles pages (301, chaîne de requête conservée).',
    // THE_REQUEST : seulement les requêtes des visiteurs, jamais les sous-requêtes
    // internes (sinon /index.html, servi pour « / », bouclerait).
    ...redirects.flatMap(([from, to]) => [`RewriteCond %{THE_REQUEST} \\s${from.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\s?]`, `RewriteRule ^${rx(from)}$ ${to} [R=301,L]`]),
    '',
    '# Accueil français : dist/fr.html (et sa copie fr/index.html).',
    'RewriteRule ^fr/?$ /fr.html [L]',
    '# URL propres : /fr/transport sert fr/transport.html.',
    'RewriteCond %{REQUEST_FILENAME} !-f',
    'RewriteCond %{REQUEST_FILENAME}.html -f',
    'RewriteRule ^(.+?)/?$ /$1.html [L]',
    '# Page introuvable en français.',
    '<If "%{REQUEST_URI} =~ m#^/fr/#">',
    '  ErrorDocument 404 /fr/404.html',
    '</If>',
    '',
    '<IfModule mod_headers.c>',
    '  Header always set Strict-Transport-Security "max-age=31536000; includeSubDomains"',
    '  Header always set X-Content-Type-Options "nosniff"',
    '  Header always set X-Frame-Options "DENY"',
    '  Header always set Referrer-Policy "strict-origin-when-cross-origin"',
    '  Header always set Permissions-Policy "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()"',
    `  Header always set Content-Security-Policy "frame-ancestors 'none'; base-uri 'self'; object-src 'none'"`,
    '  <If "%{REQUEST_URI} =~ m#^/_astro/#">',
    '    Header set Cache-Control "public, max-age=31536000, immutable"',
    '  </If>',
    '  <If "%{REQUEST_URI} =~ m#^/(videos|og)/|^/(favicon\\.(svg|ico)|apple-touch-icon\\.png|og-default\\.jpg)$#">',
    '    Header set Cache-Control "public, max-age=604800"',
    '  </If>',
    '  <If "%{REQUEST_URI} =~ m#^/docs/#">',
    '    Header set X-Robots-Tag "noindex, nofollow"',
    '  </If>',
    '</IfModule>',
    '',
    '<IfModule mod_deflate.c>',
    '  AddOutputFilterByType DEFLATE text/html text/css application/javascript image/svg+xml application/json',
    '</IfModule>',
    '',
  ].join('\n'),
  'utf8',
);

console.log('Assets générés : og-default.jpg, _redirects (%d règles), %d pages de secours.', redirects.length, stubs.length);

/* ─── Favicons ─────────────────────────────────────────────
   Le « P » à l'avion du logo des brochures, en or sur le bleu nuit. Le SVG
   embarque un PNG (navigateurs modernes) ; le PNG servi sous le nom
   favicon.ico couvre les plus anciens et évite la requête 404 automatique. */
const NAVY = { r: 8, g: 21, b: 38, alpha: 1 };
const iconAt = async (size) => {
  const inner = Math.round(size * 0.78);
  const mark = await sharp(path.join(root, 'src/assets/logo-monogramme.png'))
    .resize(inner, inner, { fit: 'inside' })
    .toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: NAVY } })
    .composite([{ input: mark, gravity: 'center' }])
    .png()
    .toBuffer();
};
const icon128 = await iconAt(128);
const favicon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><image width="128" height="128" href="data:image/png;base64,${icon128.toString('base64')}"/></svg>\n`;
await writeFile(path.join(root, 'public/favicon.svg'), favicon, 'utf8');
await writeFile(path.join(root, 'public/favicon.ico'), await iconAt(32));
await writeFile(path.join(root, 'public/apple-touch-icon.png'), await iconAt(180));

console.log('Favicons générés (SVG + ICO + apple-touch-icon).');
