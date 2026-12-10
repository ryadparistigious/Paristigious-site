/**
 * Typographie française, après la build : l'espace avant ? ! ; : et » (et
 * après «) devient insécable, pour qu'un signe ne parte jamais seul à la
 * ligne (« Quelles demandes pouvez-vous traiter
 * ? »).
 *
 * Seul le texte entre les balises est touché : ni les attributs, ni les
 * scripts (JSON-LD compris), ni les styles.
 */
import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const dist = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '../dist');
const NNBSP = ' '; // espace fine insécable : ? ! ; » «
const NBSP = ' '; // espace insécable : deux-points

const fixText = (text) =>
  text
    .replace(/(\S)[  ]([?!;»])/g, `$1${NNBSP}$2`)
    .replace(/(\S) :(?=\s|$)/g, `$1${NBSP}:`)
    .replace(/« /g, `«${NNBSP}`);

const fixHtml = (html) =>
  html
    .split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->|<[^>]+>)/)
    .map((part, i) => (i % 2 ? part : fixText(part)))
    .join('');

async function* htmlFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(full);
    else if (entry.name.endsWith('.html')) yield full;
  }
}

// Seules les pages françaises (sous /fr) suivent la typographie française :
// en anglais, pas d'espace avant ? ! : ;
// (`build.format: 'file'` range l'accueil français dans dist/fr.html.)
async function* frenchFiles() {
  yield path.join(dist, 'fr.html');
  yield* htmlFiles(path.join(dist, 'fr'));
}

let changed = 0;
for await (const file of frenchFiles()) {
  const html = await readFile(file, 'utf8');
  if (html.includes('paristigious-redirect')) continue;
  const out = fixHtml(html);
  if (out !== html) {
    await writeFile(file, out, 'utf8');
    changed += 1;
  }
}
console.log('Typographie française : %d pages corrigées.', changed);
