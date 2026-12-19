/**
 * Accueil français : avec `build.format: 'file'`, Astro le range dans
 * dist/fr.html, à côté du dossier dist/fr/. Selon l'hébergeur, `/fr` peut
 * alors chercher fr/index.html et répondre 404. On en dépose une copie à
 * cet endroit : `/fr` et `/fr/` fonctionnent partout, avec ou sans .htaccess.
 * (Le canonical de la page reste https://paristigious.com/fr.)
 */
import { copyFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../dist');
await copyFile(path.join(dist, 'fr.html'), path.join(dist, 'fr/index.html'));
console.log('Accueil français copié dans dist/fr/index.html.');
