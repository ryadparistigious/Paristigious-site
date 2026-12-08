import type { FaqItem } from '../components/Faq.astro';

/**
 * FAQ générale. Les FAQ spécifiques vivent dans chaque page de service.
 *
 * Paristigious n'exploite aucun véhicule : chaque réponse décrit son rôle de
 * sélection et de coordination, jamais celui d'un transporteur.
 */
export const generalFaq: FaqItem[] = [
  {
    q: 'Qui réalise la prestation de transport ?',
    a: 'Un transporteur partenaire, sélectionné pour votre demande. Paristigious n’exploite pas de véhicules : nous trouvons le partenaire adapté, lui transmettons vos consignes et coordonnons la prestation de la proposition à la fin du trajet.',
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
