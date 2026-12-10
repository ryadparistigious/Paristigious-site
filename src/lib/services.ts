import { getCollection } from 'astro:content';
import type { Lang } from './i18n';
import { routes } from './i18n';

/**
 * Chemins des pages de l'offre, dans une langue. Le contenu français vit dans
 * `src/content/services`, l'anglais dans `src/content/services-en`, sous les
 * mêmes noms de fichier : l'identifiant reste la clé française de la page.
 */
export async function servicePaths(lang: Lang) {
  const all = (await getCollection(lang === 'fr' ? 'services' : 'servicesEn')).sort((a, b) => a.data.order - b.data.order);
  const services = all.filter((s) => !s.data.parent);
  const usages = all.filter((s) => s.data.parent);

  // Segment d'adresse de la page dans cette langue (`groups-events`).
  const slug = (id: string) => {
    const path = routes[`/${id}`]?.[lang];
    if (!path) throw new Error(`Page « ${id} » absente de la table des routes (src/lib/i18n.ts).`);
    return path.replace(/^\/(fr\/)?/, '');
  };

  const offerPaths = services.map((service, index) => ({
    params: { service: slug(service.id) },
    props: {
      service,
      parent: undefined,
      children: usages.filter((u) => u.data.parent === service.id),
      // Enchaînement éditorial : on peut parcourir toutes les prestations
      // sans jamais repasser par le menu. (règle 39)
      next: services[(index + 1) % services.length]!,
    },
  }));

  // Pages par usage clé : elles renvoient vers leur page parente.
  const usagePaths = usages.map((service) => {
    const parent = services.find((s) => s.id === service.data.parent);
    if (!parent) throw new Error(`Page « ${service.id} » : parent « ${service.data.parent} » introuvable.`);
    return { params: { service: slug(service.id) }, props: { service, parent, children: [], next: parent } };
  });

  return [...offerPaths, ...usagePaths];
}
