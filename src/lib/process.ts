import { site } from './site';
import { translator, type Lang } from './i18n';

/**
 * Processus de réponse du brief, en cinq étapes. Source unique pour
 * l'Espace professionnels et « Comment ça marche ».
 * WhatsApp n'est cité comme canal que lorsqu'il est renseigné dans site.ts.
 */
export function responseProcess(lang: Lang) {
  const t = translator(lang);
  const wa = site.whatsapp || site.phone ? ['WhatsApp'] : [];
  const channels = [t('formulaire', 'form'), t('e-mail', 'email'), ...wa];
  const channelsText =
    channels.length > 1 ? `${channels.slice(0, -1).join(', ')} ${t('ou', 'or')} ${channels.at(-1)}` : channels[0];

  return [
    { title: t('Réception de la demande', 'Request received'), body: t(`Par ${channelsText}.`, `By ${channelsText}.`) },
    { title: t('Qualification', 'Qualification'), body: t('Dates, lieux, passagers, bagages, gamme, niveau de service, budget.', 'Dates, places, passengers, luggage, range, level of service, budget.') },
    { title: t('Sélection et proposition', 'Selection and proposal'), body: t('Choix du partenaire adapté, proposition détaillée : véhicule, inclus, suppléments, annulation.', 'Choice of the right partner, detailed proposal: vehicle, inclusions, extras, cancellation.') },
    { title: t('Validation et coordination', 'Approval and coordination'), body: t('Transmission des consignes au partenaire, confirmation au client.', 'Instructions passed on to the partner, confirmation sent to the client.') },
    { title: t('Suivi et retour', 'Follow-up and feedback'), body: t('Suivi de la prestation, contrôle terrain éventuel, retour d’expérience.', 'Service monitoring, on-site checks where relevant, feedback.') },
  ];
}

/** Gammes disponibles auprès des partenaires, selon disponibilité. */
export const vehicleRanges = (lang: Lang) =>
  translator(lang)(
    ['Économique', 'Berline', 'Premium', 'Prestige', 'Van', 'Sprinter de luxe', 'Sprinter VIP', 'Autocar de luxe'],
    ['Economy', 'Sedan', 'Premium', 'Prestige', 'Van', 'Luxury Sprinter', 'Sprinter VIP', 'Luxury coach'],
  );
