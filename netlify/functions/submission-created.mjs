/**
 * Envoi automatique de la grille tarifaire (formulaire « grille-tarifaire »
 * de l'espace professionnels).
 *
 * Netlify appelle cette fonction à chaque envoi de formulaire validé (les
 * envois classés comme spam ne la déclenchent pas). Elle n'agit que pour la
 * grille tarifaire et n'envoie rien tant que ces variables d'environnement ne
 * sont pas définies dans Netlify (Site configuration > Environment variables) :
 *
 *   RESEND_API_KEY  clé API Resend (https://resend.com), domaine
 *                   paristigious.com vérifié chez Resend.
 *   GRILLE_URL      adresse publique du PDF de la grille, par exemple
 *                   https://paristigious.com/docs/paristigious-grille-tarifaire-2026.pdf
 *                   (le PDF est déjà dans public/docs/)
 *   MAIL_FROM       (facultatif) expéditeur, par défaut
 *                   « Paristigious <contact@paristigious.com> ».
 *
 * Sans elles, la demande reste visible dans Netlify (onglet Forms) et dans
 * les notifications e-mail du formulaire : Paristigious l'envoie à la main.
 * Ne fonctionne qu'en déploiement Git ou Netlify CLI : un glisser-déposer du
 * dossier dist/ ne déploie pas les fonctions.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function message(lang, societe) {
  const en = lang === 'en';
  const hello = societe ? (en ? `Hello ${societe} team,` : `Bonjour l’équipe ${societe},`) : en ? 'Hello,' : 'Bonjour,';
  const lines = en
    ? [hello, 'Please find our business rate card attached.', 'For a specific request (dates, number of passengers, vehicles), reply to this email or send a request on paristigious.com: we will get back to you quickly.', 'Kind regards,', 'Paristigious']
    : [hello, 'Vous trouverez ci-joint notre grille tarifaire professionnelle.', 'Pour une demande précise (dates, nombre de passagers, véhicules), répondez simplement à cet e-mail ou faites une demande sur paristigious.com : nous revenons vers vous rapidement.', 'Bien cordialement,', 'Paristigious'];
  return {
    subject: en ? 'Paristigious rate card' : 'Grille tarifaire Paristigious',
    text: lines.join('\n\n'),
    html: lines.map((l) => `<p style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6;color:#1b1b1b">${esc(l)}</p>`).join(''),
  };
}

export const handler = async (event) => {
  let payload;
  try {
    payload = JSON.parse(event.body ?? '{}').payload ?? {};
  } catch {
    return { statusCode: 400, body: 'bad payload' };
  }
  if (payload.form_name !== 'grille-tarifaire') return { statusCode: 200, body: 'ignored' };

  const { RESEND_API_KEY, GRILLE_URL, MAIL_FROM } = process.env;
  if (!RESEND_API_KEY || !GRILLE_URL) {
    console.log('grille-tarifaire : envoi automatique non configuré, demande à traiter à la main.');
    return { statusCode: 200, body: 'not configured' };
  }

  const data = payload.data ?? {};
  const to = String(data.email ?? '').trim();
  if (!EMAIL_RE.test(to) || to.length > 254) return { statusCode: 200, body: 'invalid email' };
  const societe = String(data.societe ?? '').trim().slice(0, 120);
  const { subject, text, html } = message(data.lang, societe);
  const from = MAIL_FROM || 'Paristigious <contact@paristigious.com>';

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from,
      to: [to],
      reply_to: 'contact@paristigious.com',
      subject,
      text,
      html,
      attachments: [{ filename: 'Grille-tarifaire-Paristigious.pdf', path: GRILLE_URL }],
    }),
  });
  if (!res.ok) {
    console.error('grille-tarifaire : échec Resend', res.status, await res.text());
    return { statusCode: 502, body: 'send failed' };
  }
  return { statusCode: 200, body: 'sent' };
};
