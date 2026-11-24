import { site } from './site';

/**
 * Processus de réponse du brief, en cinq étapes. Source unique pour
 * l'Espace professionnels et « Comment ça marche ».
 * WhatsApp n'est cité comme canal que lorsqu'il est renseigné dans site.ts.
 */
const channels = ['formulaire', 'e-mail', ...(site.whatsapp || site.phone ? ['WhatsApp'] : [])];
const channelsText =
  channels.length > 1 ? `${channels.slice(0, -1).join(', ')} ou ${channels.at(-1)}` : channels[0];

export const responseProcess = [
  { title: 'Réception de la demande', body: `Par ${channelsText}.` },
  { title: 'Qualification', body: 'Dates, lieux, passagers, bagages, gamme, niveau de service, budget.' },
  { title: 'Sélection et proposition', body: 'Choix du partenaire adapté, proposition détaillée : véhicule, inclus, suppléments, annulation.' },
  { title: 'Validation et coordination', body: 'Transmission des consignes au partenaire, confirmation au client.' },
  { title: 'Suivi et retour', body: 'Suivi de la prestation, contrôle terrain éventuel, retour d’expérience.' },
];

/** Gammes disponibles auprès des partenaires, selon disponibilité. */
export const vehicleRanges = ['Économique', 'Berline', 'Premium', 'Prestige', 'Van', 'Sprinter VIP', 'Autocar de luxe'];
