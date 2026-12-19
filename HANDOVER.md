# Paristigious : guide de passation

Ce document explique comment le site est construit, où modifier chaque chose et
comment le remettre en ligne. Il est écrit pour quelqu'un qui n'est pas
développeur, et pour l'assistant IA qui l'aide (voir la dernière partie).

---

## 1. Le site en bref

| | |
|---|---|
| Adresse | https://paristigious.com |
| Langues | anglais à la racine (`/`, `/transport`…), français sous `/fr` (`/fr`, `/fr/transport`…) |
| Technologie | [Astro](https://astro.build) : un générateur de site **statique** |
| Hébergement | OVHcloud, hébergement web mutualisé **Starter** |
| Domaine | `paristigious.com`, chez OVH aussi (même espace client) |
| Code source | https://github.com/ryadparistigious/Paristigious-site |

**« Statique », qu'est-ce que ça veut dire ?** On ne modifie jamais le site
directement sur l'hébergement. On modifie les fichiers du **code source** (le
dossier du projet), puis une commande (`npm run build`) fabrique le site final
dans un dossier `dist/`. C'est **le contenu de `dist/`** qu'on envoie sur OVH.
Il n'y a ni base de données ni interface d'administration de type WordPress.

Une seule partie « tourne » sur le serveur : le petit script PHP
`api/demande.php`, qui reçoit les formulaires et envoie les e-mails.

---

## 2. Les pages

Chaque page existe en anglais et en français. **Les deux langues sont écrites
dans le même fichier**, sous la forme `t('texte français', 'English text')`.
Les fichiers de `src/pages/` en anglais (`index.astro`, `contact.astro`…) ne
contiennent rien : ils réutilisent la page française correspondante.

| Page | Adresse EN / FR | Contenu | Fichier à modifier |
|---|---|---|---|
| Accueil | `/` · `/fr` | Vidéo d'ouverture, rôle de Paristigious, flotte, destinations, offre, déroulé d'une demande, contrôle qualité, encart professionnels | `src/pages/fr/index.astro` et `src/components/HomeExperience.astro` |
| Transport | `/transport` · `/fr/transport` | Transferts, mise à disposition, flotte de la berline à l'autocar | `src/content/services/transport.md` (FR) et `src/content/services-en/transport.md` (EN) |
| Groupes & événements | `/groups-events` · `/fr/groupes-evenements` | Séminaires, délégations, mariages | `src/content/services(-en)/groupes-evenements.md` |
| Guides & visites | `/guides-tours` · `/fr/guides-visites` | Mise en relation avec des guides | `src/content/services(-en)/guides-visites.md` |
| Conciergerie privée | `/private-concierge` · `/fr/conciergerie-privee` | Services de conciergerie | `src/content/services(-en)/conciergerie-privee.md` |
| Transferts aéroports | `/airport-transfers` · `/fr/transferts-aeroports` | CDG, Orly, Le Bourget, gares | `src/content/services(-en)/transferts-aeroports.md` |
| Séminaires & congrès | `/seminars-conferences` · `/fr/seminaires-congres` | Transport d'entreprise et d'événements | `src/content/services(-en)/seminaires-congres.md` |
| Professionnels | `/business` · `/fr/professionnels` | Offre agences, hôtels, entreprises + formulaire « grille tarifaire » | `src/pages/fr/professionnels.astro` |
| Comment ça marche | `/how-it-works` · `/fr/comment-ca-marche` | Étapes d'une demande, gammes de véhicules, FAQ générale | `src/pages/fr/comment-ca-marche.astro`, `src/lib/process.ts`, `src/lib/faq.ts` |
| Contrôle qualité | `/quality-control` · `/fr/controle-qualite` | Sélection et suivi des partenaires | `src/pages/fr/controle-qualite.astro` |
| Contact | `/contact` · `/fr/contact` | Téléphone, WhatsApp, e-mail | `src/pages/fr/contact.astro` |
| Demande sur-mesure | `/request` · `/fr/demande-sur-mesure` | Formulaire de demande en 3 étapes | `src/pages/fr/demande-sur-mesure.astro`, champs dans `src/lib/quote.ts`, formulaire dans `src/components/QuoteForm.astro` |
| Merci | `/thank-you` · `/fr/merci` | Confirmation après envoi (non indexée) | `src/pages/fr/merci.astro` |
| Mentions légales | `/legal-notice` · `/fr/mentions-legales` | Éditeur, hébergeur… (non indexée) | `src/pages/fr/mentions-legales.astro` + `src/lib/site.ts` |
| Conditions générales | `/terms` · `/fr/conditions-generales` | CGV / CGU | `src/pages/fr/conditions-generales.astro` |
| Confidentialité | `/privacy` · `/fr/confidentialite` | RGPD | `src/pages/fr/confidentialite.astro` |
| Cookies | `/cookies` · `/fr/cookies` | Politique cookies | `src/pages/fr/cookies.astro` |
| Page introuvable | `/404` · `/fr/404` | Erreur 404 | `src/pages/fr/404.astro` |

Les **six pages d'offre** (Transport, Groupes…) sont des fichiers texte
`.md` : le haut du fichier (entre les `---`) contient le titre, les phrases
d'accroche et les photos ; le reste est du texte simple. La version française
est dans `src/content/services/`, l'anglaise dans `src/content/services-en/`.

L'en-tête, le menu et le pied de page sont dans `src/components/Header.astro`,
`MobileMenu.astro` et `Footer.astro` ; les liens du menu dans `src/lib/site.ts`.

---

## 3. Où modifier quoi

### Coordonnées (téléphone, WhatsApp, e-mail) et infos société
Tout est dans **`src/lib/site.ts`**, une seule fois pour tout le site :
- `email`, `phone`, `whatsapp` (téléphone au format `+33612345678`) ;
- `company` : nom légal, adresse, SIREN/SIRET, forme juridique, directeur de
  publication, hébergeur. Ces valeurs alimentent les mentions légales.

⚠️ Le numéro de téléphone est **aussi écrit en dur** dans la signature des
e-mails automatiques : `public/api/demande.php` (lignes qui contiennent
`+33 6 41 93 78 11`). À changer aux deux endroits.

### Textes
- Pages d'offre : les fichiers `.md` (voir tableau ci-dessus).
- Autres pages : le fichier `.astro` de la page, dans `src/pages/fr/`.
  Chercher la phrase à modifier, et changer les deux versions dans
  `t('…français…', '…English…')`.
- FAQ générale : `src/lib/faq.ts`. Étapes « comment ça marche » : `src/lib/process.ts`.
- Signature, description de la marque, destinations : `siteText()` dans `src/lib/site.ts`.

### Infos légales
- Données de l'entreprise : `company` dans `src/lib/site.ts`.
- Textes juridiques : `src/pages/fr/mentions-legales.astro`,
  `conditions-generales.astro`, `confidentialite.astro`, `cookies.astro`.
- Une valeur laissée à `null` s'affiche « [À CONFIRMER] » sur la page légale.

### Images
- Photos du site : **`src/assets/`**. Elles sont automatiquement redimensionnées
  et converties (AVIF/WebP) au build : déposez des JPG de bonne qualité
  (2000 px de large suffisent).
- Pour **remplacer** une photo, le plus simple : remplacer le fichier en gardant
  **exactement le même nom**.
- Pour en **utiliser une nouvelle**, changer le nom du fichier là où il est
  appelé (dans le `.md` de la page : `cover`, `approachImage`… ; ou dans le
  `.astro` : ligne `import … from '../../assets/nom.jpg'`), et adapter le texte
  alternatif (`coverAlt`…), qui décrit la photo pour les malvoyants et Google.
- Vidéos : `public/videos/` (MP4, garder les mêmes noms ; rester sous ~5 Mo).
- Logo : `src/assets/logo-*.png`. Favicons : générés à partir de
  `src/assets/logo-monogramme.png`, ne pas modifier ceux de `public/`.
- Grille tarifaire PDF : `public/docs/paristigious-grille-tarifaire-2026.pdf`.
  Pour une nouvelle grille, le plus simple est de **remplacer le fichier en
  gardant le même nom**. Sinon, changer le nom aussi dans `public/api/demande.php`
  (constantes `GRILLE_PDF` et `GRILLE_NAME`).

### Formulaires (demande sur-mesure et grille tarifaire)
- Ils sont envoyés au script **`public/api/demande.php`**, qui :
  - envoie chaque demande de devis par e-mail à `contact@paristigious.com`
    (« Répondre » répond directement au client) ;
  - envoie la grille tarifaire PDF à la personne qui la demande, avec une copie
    à `contact@paristigious.com`.
- Adresse de réception : constante `CONTACT` en haut de `demande.php`. Elle doit
  rester une adresse **du domaine paristigious.com** (exigence d'OVH pour l'envoi).
- Protections anti-spam déjà en place : champ piège invisible, 6 envois maximum
  par adresse IP et par 10 minutes.
- Champs et choix du formulaire de devis : `src/lib/quote.ts`.
- Si l'envoi échoue, le visiteur voit un message avec le téléphone, WhatsApp et
  l'e-mail, et sa demande n'est pas perdue.

---

## 4. Mettre à jour le site en ligne

### Une seule fois : préparer l'ordinateur
1. Installer **Node.js 22 LTS** : https://nodejs.org (bouton « LTS »).
2. Installer **FileZilla Client** : https://filezilla-project.org.
3. Récupérer le code : décompresser `paristigious-source.zip`, ou le cloner
   depuis GitHub (voir partie 7).

### À chaque modification
Dans un terminal ouvert **dans le dossier du projet** :

```bash
npm install        # la première fois, puis après une mise à jour des dépendances
npm run dev        # aperçu en direct sur http://localhost:4321 pendant les modifications (Ctrl+C pour arrêter)
npm run build      # fabrique le site final dans le dossier dist/
```

`npm run build` doit se terminer par `Complete!` sans erreur. En cas d'erreur,
ne rien envoyer : le message indique le fichier et la ligne en cause.

### Envoyer sur OVH (FTP)
Dans FileZilla :
1. **Hôte** : `ftp.cluster129.hosting.ovh.net` · **Port** : `21`
   · **Identifiant** et **mot de passe** : donnés à part (jamais dans ce document).
   Mot de passe oublié : espace client OVH > Web Cloud > Hébergements >
   onglet *FTP - SSH* > changer le mot de passe.
2. Menu **Serveur > Forcer l'affichage des fichiers cachés** (sinon le
   `.htaccess` et le `.ovhconfig` ne sont pas envoyés).
3. À droite (le serveur), ouvrir le dossier **`www`**.
4. À gauche (l'ordinateur), ouvrir le dossier **`dist`** du projet,
   sélectionner **tout son contenu** (pas le dossier `dist` lui-même) et le
   glisser dans `www`. Accepter d'**écraser** les fichiers existants.
5. Vérifier sur https://paristigious.com (rafraîchir avec Ctrl+F5).

Le fichier `index.html` doit se retrouver directement dans `www/`, pas dans
`www/dist/`.

`paristigious-site.zip` contient un `dist/` déjà construit, prêt à être
décompressé et envoyé de la même façon.

### Alternative : depuis GitHub
Le dépôt contient un déploiement automatique (`.github/workflows/deploy-ovh.yml`),
**lancé uniquement à la main** : onglet *Actions* > « Déploiement OVH » >
*Run workflow*. Il faut d'abord ajouter les accès FTP dans les secrets du dépôt
(`OVH_FTP_SERVER`, `OVH_FTP_USERNAME`, `OVH_FTP_PASSWORD`). Il n'a pas encore
servi : faire le premier envoi en étant prêt à vérifier le site.

---

## 5. À ne pas toucher

- **`.htaccess`** (dans `public/` et sur le serveur) : il force le HTTPS, sert
  les adresses sans `.html`, redirige les anciennes adresses (important pour
  Google) et règle la sécurité. Il est **généré automatiquement** à chaque build
  par `scripts/generate-assets.mjs` à partir de `scripts/redirects.mjs` : le
  modifier à la main ne sert à rien. Pour ajouter une redirection, ajouter une
  ligne dans `scripts/redirects.mjs`.
- **`.ovhconfig`** : version de PHP utilisée par OVH (8.3).
- **Zone DNS du domaine** (espace client OVH > Domaines > paristigious.com >
  *Zone DNS*) : ne pas modifier ni supprimer les lignes **MX**, **SPF**
  (TXT `v=spf1…`) et **DKIM** (`…._domainkey`). Elles font fonctionner les
  e-mails `@paristigious.com` : les casser, c'est ne plus recevoir ni envoyer
  de mails, formulaires compris.
- **Fichiers générés** (recréés à chaque build, inutile de les modifier) :
  `public/og/`, `public/og-default.jpg`, `public/favicon.*`,
  `public/apple-touch-icon.png`, et les petites pages de redirection de
  `public/*.html` et `public/services/`.
- Le dossier `dist/` : il est effacé et refait à chaque build.

---

## 6. Points encore ouverts (TODO)

1. **Mention TVA** — à confirmer avec l'expert-comptable (probablement « TVA non
   applicable, art. 293 B du CGI »), puis la renseigner dans `vat` de
   `src/lib/site.ts`. Rien n'est affiché tant qu'elle vaut `null`.
2. **Délai de réponse** — `responseTime` dans `src/lib/site.ts` (ex. « sous
   24 heures ouvrées »), non affiché tant qu'il vaut `null`.
3. **Références clients** — la section n'apparaît que si `references` dans
   `src/lib/site.ts` est rempli. N'ajouter un nom ou un logo qu'avec
   l'**accord écrit** du client.
4. **Tester les formulaires en production** — une demande de devis et une
   demande de grille tarifaire, en FR et en EN : vérifier la réception sur
   `contact@paristigious.com`, la pièce jointe PDF, et que rien n'arrive en
   courrier indésirable.
5. **Grille tarifaire 2027** — remplacer le PDF de `public/docs/` le moment
   venu (voir partie 3).
6. **Petites finitions relevées par les tests automatiques** : quelques liens
   un peu petits au doigt sur mobile (moins de 44 px : liens de réservation des
   cartes véhicules, un champ de la page Professionnels) ; la page de demande
   contient un lien vers elle-même.
7. **Tests automatiques** (`npm run qa`) : deux séries sont à mettre à jour après
   la refonte de l'accueil (préchargement des pages, section 11 de
   `scripts/qa.mjs`).
8. **GitHub** — fusionner la branche de travail `positionnement-intermediaire`
   dans `main`, pour que `main` soit à jour.
9. Le dossier `legacy/` (ancien site, gardé pour mémoire) peut être supprimé
   quand plus personne n'en a besoin.

---

## 7. Le code sur GitHub

- Dépôt : **https://github.com/ryadparistigious/Paristigious-site**
- Branche principale : `main`. Le travail le plus récent est sur
  `positionnement-intermediaire` (voir TODO 8).
- Récupérer le code : `git clone https://github.com/ryadparistigious/Paristigious-site.git`
- Le dépôt **ne contient pas** `node_modules/` ni `dist/` : `npm install` et
  `npm run build` les recréent.
- Ne jamais y mettre de mot de passe (FTP, e-mail…).

---

## 8. Consignes pour l'assistant IA

À donner telles quelles à l'assistant au début d'une session :

- Lis `HANDOVER.md` et `README.md` avant de modifier quoi que ce soit.
- Le site est en deux langues dans les mêmes fichiers : toute modification de
  texte doit être faite **en français et en anglais** (`t('fr', 'en')`, ou les
  deux fichiers `.md` dans `services/` et `services-en/`).
- Les coordonnées viennent de `src/lib/site.ts` : ne pas les recopier ailleurs.
- Ne modifie pas à la main les fichiers générés (partie 5) ; pour une
  redirection, passe par `scripts/redirects.mjs`.
- Ne touche pas à `public/api/demande.php` sans raison précise, et garde
  l'expéditeur sur une adresse `@paristigious.com`.
- Après chaque modification : `npm run check` puis `npm run build`, qui
  doivent passer sans erreur, avant tout envoi sur OVH.
- Garde la typographie française (espaces avant `: ; ! ?`, guillemets « »),
  appliquée automatiquement au build par `scripts/typo-fr.mjs`.
