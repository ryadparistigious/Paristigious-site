import type { FaqItem } from '../components/Faq.astro';
import type { Lang } from './i18n';

/**
 * FAQ générale. Les FAQ spécifiques vivent dans chaque page de service.
 *
 * Paristigious n'exploite aucun véhicule : chaque réponse décrit son rôle de
 * sélection et de coordination, jamais celui d'un transporteur.
 */
const fr: FaqItem[] = [
  {
    q: 'Qui réalise la prestation de transport ?',
    a: 'Paristigious s’appuie sur l’un des plus grands réseaux de transporteurs partenaires, tous assurés et qualifiés. Nous sélectionnons le partenaire adapté, lui transmettons vos consignes, gérons l’organisation et les formalités, et coordonnons la prestation de la proposition à la fin du trajet.',
  },
  {
    q: 'Combien de temps à l’avance faut-il faire une demande ?',
    a: 'Le plus tôt possible, en particulier pour une mise à disposition, un groupe ou un événement. Aucune prestation n’est confirmée tant qu’elle ne l’a pas été par écrit, selon disponibilité de nos partenaires.',
  },
  {
    q: 'Puis-je faire une demande pour le jour même ?',
    a: 'Oui. Nous recherchons alors une solution selon l’horaire, le lieu et la disponibilité de nos partenaires, sans pouvoir la promettre à l’avance.',
  },
  {
    q: 'Quelles gammes de véhicules pouvez-vous proposer ?',
    a: 'Économique, berline, premium, prestige, van, Sprinter VIP ou autocar de luxe : nous recherchons auprès de nos partenaires la gamme adaptée au nombre de passagers, aux bagages et au budget, selon disponibilité.',
  },
  {
    q: 'Que se passe-t-il si mon vol est retardé ?',
    a: 'Lorsque le numéro de vol nous est communiqué, il est transmis au partenaire pour que la prise en charge suive l’horaire réel. Les conditions d’attente sont précisées dans la proposition.',
  },
  {
    q: 'Coordonnez-vous les groupes, mariages et événements ?',
    a: 'Oui. Nous trouvons les transporteurs adaptés, du van à l’autocar de luxe, et coordonnons rotations, accueils et consignes avec un seul interlocuteur.',
  },
  {
    q: 'Travaillez-vous avec les agences, DMC, hôtels et entreprises ?',
    a: 'Oui, c’est notre premier public. Vous gardez la relation client ; nous trouvons les transporteurs adaptés et coordonnons les déplacements de vos clients à Paris.',
  },
  {
    q: 'Intervenez-vous en dehors de Paris ?',
    a: 'Oui. Au-delà de Paris et de l’Île-de-France, nous intervenons partout en France, sur la Côte d’Azur (Cannes, Saint-Tropez), à Monaco et à Marbella.',
  },
  {
    q: 'Quelles sont les conditions de paiement et d’annulation ?',
    // Conditions précises à confirmer par le client : on n'affirme que le principe.
    a: 'Elles figurent dans la proposition écrite envoyée avant toute confirmation : vous les connaissez avant de vous engager.',
  },
  {
    q: 'Mes déplacements restent-ils confidentiels ?',
    a: 'Les informations relatives aux clients, aux adresses et aux déplacements ne sont transmises qu’au partenaire chargé de la prestation, pour son exécution.',
  },
];

const en: FaqItem[] = [
  {
    q: 'Who actually provides the transport?',
    a: 'Paristigious relies on one of the largest networks of partner transport companies, all insured and qualified. We select the right partner, pass on your instructions, handle the organisation and paperwork, and coordinate the service from the proposal to the end of the journey.',
  },
  {
    q: 'How far in advance should I make a request?',
    a: 'As early as possible, especially for a chauffeur at your disposal, a group or an event. No service is confirmed until it has been confirmed in writing, subject to our partners’ availability.',
  },
  {
    q: 'Can I make a same-day request?',
    a: 'Yes. We then look for a solution based on the time, the place and our partners’ availability, without being able to promise it in advance.',
  },
  {
    q: 'Which vehicle ranges can you offer?',
    a: 'Economy, sedan, premium, prestige, van, Sprinter VIP or luxury coach: we look among our partners for the range that suits the number of passengers, the luggage and the budget, subject to availability.',
  },
  {
    q: 'What happens if my flight is delayed?',
    a: 'When you give us your flight number, it is passed on to the partner so that the pick-up follows the actual arrival time. Waiting terms are set out in the proposal.',
  },
  {
    q: 'Do you coordinate groups, weddings and events?',
    a: 'Yes. We find the right transport companies, from van to luxury coach, and coordinate shuttles, welcomes and instructions through a single point of contact.',
  },
  {
    q: 'Do you work with agencies, DMCs, hotels and companies?',
    a: 'Yes, they are our core clients. You keep the client relationship; we find the right transport companies and coordinate your clients’ journeys in Paris.',
  },
  {
    q: 'Do you operate outside Paris?',
    a: 'Yes. Beyond Paris and the Île-de-France region, we operate anywhere in France, on the Côte d’Azur (Cannes, Saint-Tropez), in Monaco and in Marbella.',
  },
  {
    q: 'What are the payment and cancellation terms?',
    a: 'They are set out in the written proposal sent before any confirmation: you know them before you commit.',
  },
  {
    q: 'Do my journeys stay confidential?',
    a: 'Information about clients, addresses and journeys is only passed on to the partner in charge of the service, for the purpose of carrying it out.',
  },
];

export const generalFaq = (lang: Lang): FaqItem[] => (lang === 'fr' ? fr : en);
