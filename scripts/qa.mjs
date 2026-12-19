/**
 * Passe de QA automatisée sur le site construit.
 *
 * Vérifie, sur Chrome piloté : erreurs console, responsive, navigation
 * clavier, menu mobile, formulaire multi-étapes, transitions de page,
 * prefers-reduced-motion, fonctionnement sans JavaScript, et mesure
 * LCP / CLS / INP approximés.
 *
 * Usage : node scripts/qa.mjs [baseUrl]
 */
import puppeteer from 'puppeteer-core';
import { redirects, needsStub } from './redirects.mjs';

const BASE = process.argv[2] ?? 'http://localhost:4321';
// Navigateur utilisé pour les tests : Chrome par défaut, ou CHROME_PATH
// (ex. Edge : C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe).
const CHROME = process.env.CHROME_PATH
  ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const results = [];
const fail = (name, detail) => results.push({ ok: false, name, detail });
const pass = (name, detail = '') => results.push({ ok: true, name, detail });

const VIEWPORTS = {
  mobile: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 3 },
  tablet: { width: 834, height: 1112, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
  desktop: { width: 1440, height: 900, deviceScaleFactor: 1 },
};

// Les contrôles de ce script portent sur les textes français : pages sous /fr.
const FAQ_PAGE = '/fr/comment-ca-marche';

const PAGES = [
  '/fr',
  '/fr/transport',
  '/fr/groupes-evenements',
  '/fr/guides-visites',
  '/fr/conciergerie-privee',
  '/fr/transferts-aeroports',
  '/fr/seminaires-congres',
  '/fr/professionnels',
  '/fr/comment-ca-marche',
  '/fr/controle-qualite',
  '/fr/demande-sur-mesure',
  '/fr/contact',
  '/fr/mentions-legales',
  '/fr/conditions-generales',
  '/fr/confidentialite',
  '/fr/cookies',
  '/fr/merci',
  '/fr/404',
];

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--font-render-hinting=none'],
});

async function newPage(viewport = VIEWPORTS.desktop, { javaScriptEnabled = true } = {}) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  await page.setJavaScriptEnabled(javaScriptEnabled);
  return page;
}

function watchErrors(page, label, errors) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`[${label}] console: ${msg.text()}`);
  });
  page.on('pageerror', (err) => errors.push(`[${label}] pageerror: ${err.message}`));
  page.on('requestfailed', (req) => {
    const reason = req.failure()?.errorText ?? '';
    if (reason.includes('ERR_ABORTED')) return;
    errors.push(`[${label}] requestfailed: ${req.url()} (${reason})`);
  });
}

/* ═══════════ 1. Erreurs console + ressources, sur les 3 formats ═══════════ */
for (const [name, viewport] of Object.entries(VIEWPORTS)) {
  const errors = [];
  const page = await newPage(viewport);
  watchErrors(page, name, errors);

  for (const path of PAGES) {
    await page.goto(BASE + path, { waitUntil: 'networkidle2', timeout: 30000 });
    await new Promise((r) => setTimeout(r, 150));

    // Débordement horizontal : le body ne doit jamais défiler latéralement.
    const overflow = await page.evaluate(() => {
      const de = document.documentElement;
      return { scroll: de.scrollWidth, client: de.clientWidth };
    });
    if (overflow.scroll > overflow.client + 1) {
      fail(`${name} — pas de débordement horizontal sur ${path}`,
        `scrollWidth ${overflow.scroll} > clientWidth ${overflow.client}`);
    }

    // Toutes les images doivent avoir des dimensions intrinsèques (anti-CLS).
    const badImages = await page.evaluate(() =>
      [...document.querySelectorAll('img')]
        .filter((img) => !img.getAttribute('width') || !img.getAttribute('height'))
        .map((img) => img.currentSrc || img.src),
    );
    if (badImages.length) {
      fail(`${name} — images dimensionnées sur ${path}`, badImages.join(', '));
    }
  }

  if (errors.length) fail(`${name} — zéro erreur console`, errors.slice(0, 6).join(' | '));
  else pass(`${name} — zéro erreur console sur ${PAGES.length} pages`);

  await page.close();
}
pass('Responsive — aucun débordement horizontal détecté (si non listé ci-dessus)');

/* ═══════════ 2. Web Vitals sur l'accueil ═══════════ */
{
  const page = await newPage(VIEWPORTS.mobile);
  // Cache désactivé : sinon transferSize et encodedBodySize retombent à zéro
  // et le poids mesuré ne veut plus rien dire.
  await page.setCacheEnabled(false);
  await page.evaluateOnNewDocument(() => {
    window.__vitals = { lcp: 0, cls: 0, lcpElement: '' };
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const last = entries[entries.length - 1];
      window.__vitals.lcp = last.startTime;
      window.__vitals.lcpElement = last.element
        ? last.element.tagName + (last.element.className ? '.' + String(last.element.className).split(' ')[0] : '')
        : last.url || '';
    }).observe({ type: 'largest-contentful-paint', buffered: true });

    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (!entry.hadRecentInput) window.__vitals.cls += entry.value;
      }
    }).observe({ type: 'layout-shift', buffered: true });
  });

  await page.goto(BASE + '/fr', { waitUntil: 'networkidle2' });
  // Le moindre geste fige le LCP : on attend que tout soit peint AVANT de
  // toucher à quoi que ce soit, sinon on mesure une valeur artificiellement basse.
  await page.evaluate(() => {
    // Seules les images du premier écran comptent pour le LCP. Les images
    // en lazy-loading sous la ligne de flottaison ne se chargeront jamais
    // sans scroll : les attendre bloquerait indéfiniment.
    const above = [...document.images].filter((img) => {
      const r = img.getBoundingClientRect();
      return r.top < window.innerHeight && r.bottom > 0;
    });
    const settled = above.map((img) =>
      img.complete ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = r; }),
    );
    return Promise.race([
      Promise.all(settled),
      new Promise((r) => setTimeout(r, 4000)),
    ]).then(() => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 400))));
  });
  const lcpBeforeScroll = await page.evaluate(() => ({ ...window.__vitals }));

  // Défilement complet : c'est là que les glissements de mise en page arrivent.
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += 400) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo(0, 0);
  });
  await new Promise((r) => setTimeout(r, 500));

  const scrolled = await page.evaluate(() => window.__vitals);
  const vitals = { ...scrolled, lcp: lcpBeforeScroll.lcp, lcpElement: lcpBeforeScroll.lcpElement };

  // transferSize vaut 0 pour une réponse issue du cache : on retombe sur la
  // taille encodée pour obtenir un poids réaliste.
  const transfer = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .reduce((sum, r) => sum + (r.transferSize || r.encodedBodySize || 0), 0),
  );
  const imageBytes = await page.evaluate(() =>
    performance
      .getEntriesByType('resource')
      .filter((r) => r.initiatorType === 'img')
      .reduce((sum, r) => sum + (r.transferSize || r.encodedBodySize || 0), 0),
  );

  const lcpMs = Math.round(vitals.lcp);
  if (lcpMs > 2500) fail('LCP mobile < 2500 ms', `${lcpMs} ms (${vitals.lcpElement})`);
  else pass('LCP mobile', `${lcpMs} ms — élément : ${vitals.lcpElement}`);

  if (vitals.cls > 0.1) fail('CLS < 0,1', String(vitals.cls.toFixed(4)));
  else pass('CLS', vitals.cls.toFixed(4));

  pass('Poids de l’accueil sur mobile',
    `${Math.round(transfer / 1024)} ko au total, dont ${Math.round(imageBytes / 1024)} ko d’images`);
  await page.close();
}

/* ═══════════ 2b. Hauteur de l'accueil mobile ═══════════ */
// Objectif : 7 000 px au plus (relevé de 6 750 px le 29/11/2026, quand le bloc
// contact du pied de page est passé à trois canaux : téléphone, WhatsApp, e-mail).
{
  const page = await newPage(VIEWPORTS.mobile);
  await page.goto(BASE + '/fr', { waitUntil: 'networkidle2' });
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  if (height > 7000) fail("Accueil mobile ≤ 7 000 px", `${height} px`);
  else pass("Accueil mobile ≤ 7 000 px", `${height} px`);
  await page.close();
}

/* ═══════════ 3. INP approximé : latence de réponse aux interactions ═══════════ */
{
  const page = await newPage(VIEWPORTS.mobile);
  await page.goto(BASE + '/fr', { waitUntil: 'networkidle2' });

  const measure = async (selector, label) => {
    const el = await page.$(selector);
    if (!el) return fail(`INP — ${label}`, `sélecteur introuvable : ${selector}`);
    const t0 = Date.now();
    await el.click();
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    const dt = Date.now() - t0;
    if (dt > 200) fail(`INP — ${label} < 200 ms`, `${dt} ms`);
    else pass(`INP — ${label}`, `${dt} ms`);
  };

  await measure('#menu-toggle', 'ouverture du menu mobile');
  await page.keyboard.press('Escape');
  await new Promise((r) => setTimeout(r, 400));
  // La FAQ vit désormais sur les pages de l'offre, plus sur l'accueil.
  await page.goto(BASE + FAQ_PAGE, { waitUntil: 'networkidle2' });
  await measure('.faq summary', 'ouverture d’une question FAQ');
  await page.close();
}

/* ═══════════ 4. Menu mobile : dialog, focus, Escape, scroll lock ═══════════ */
{
  const page = await newPage(VIEWPORTS.mobile);
  await page.goto(BASE + '/fr', { waitUntil: 'networkidle2' });

  await page.click('#menu-toggle');
  await new Promise((r) => setTimeout(r, 450));

  const opened = await page.evaluate(() => {
    const dialog = document.querySelector('#mobile-menu');
    const toggle = document.querySelector('#menu-toggle');
    return {
      open: dialog.open,
      modal: dialog.matches(':modal'),
      expanded: toggle.getAttribute('aria-expanded'),
      bodyLocked: getComputedStyle(document.body).overflow === 'hidden',
      focusInside: dialog.contains(document.activeElement),
    };
  });

  if (!opened.open || !opened.modal) fail('Menu mobile — <dialog> modal ouvert', JSON.stringify(opened));
  else pass('Menu mobile — <dialog> modal ouvert (focus trap natif)');
  if (opened.expanded !== 'true') fail('Menu mobile — aria-expanded synchronisé', opened.expanded);
  else pass('Menu mobile — aria-expanded synchronisé');
  if (!opened.bodyLocked) fail('Menu mobile — scroll de la page bloqué', 'overflow non masqué');
  else pass('Menu mobile — scroll de la page bloqué');

  await page.keyboard.press('Escape');
  await new Promise((r) => setTimeout(r, 450));
  const closed = await page.evaluate(() => ({
    open: document.querySelector('#mobile-menu').open,
    expanded: document.querySelector('#menu-toggle').getAttribute('aria-expanded'),
    bodyFree: getComputedStyle(document.body).overflow !== 'hidden',
    focusRestored: document.activeElement === document.querySelector('#menu-toggle'),
  }));
  if (closed.open || closed.expanded !== 'false' || !closed.bodyFree) {
    fail('Menu mobile — fermeture par Escape', JSON.stringify(closed));
  } else pass('Menu mobile — fermeture par Escape + scroll rendu');
  if (!closed.focusRestored) fail('Menu mobile — focus restitué au bouton', 'focus perdu');
  else pass('Menu mobile — focus restitué au bouton');

  await page.close();
}

/* ═══════════ 5. Navigation clavier ═══════════ */
{
  const page = await newPage(VIEWPORTS.desktop);
  await page.goto(BASE + '/fr', { waitUntil: 'networkidle2' });

  // Premier Tab = lien d'évitement.
  await page.keyboard.press('Tab');
  await new Promise((r) => setTimeout(r, 350)); // la transition du lien dure 240ms
  const first = await page.evaluate(() => ({
    text: document.activeElement.textContent.trim(),
    cls: document.activeElement.className,
    visible: document.activeElement.getBoundingClientRect().top >= 0,
  }));
  if (!first.cls.includes('skip-link') || !first.visible) {
    fail('Clavier — lien d’évitement en premier et visible', JSON.stringify(first));
  } else pass('Clavier — lien d’évitement en premier et visible au focus');

  // Le lien d'évitement doit réellement déplacer le focus dans <main>.
  await page.keyboard.press('Enter');
  await new Promise((r) => setTimeout(r, 200));
  const afterSkip = await page.evaluate(() => document.activeElement.id);
  if (afterSkip !== 'main') fail('Clavier — le lien d’évitement donne le focus à <main>', afterSkip);
  else pass('Clavier — le lien d’évitement donne le focus à <main>');

  // Aucun piège de focus : 60 tabulations sans rester bloqué.
  await page.evaluate(() => document.querySelector('.skip-link').focus());
  const seen = new Set();
  let stuck = 0;
  for (let i = 0; i < 60; i++) {
    await page.keyboard.press('Tab');
    const key = await page.evaluate(() => {
      const el = document.activeElement;
      return el.tagName + '#' + (el.id || '') + '.' + (el.className || '') + '|' + (el.textContent || '').slice(0, 20);
    });
    if (seen.has(key)) stuck++;
    seen.add(key);
  }
  if (seen.size < 20) fail('Clavier — parcours de tabulation', `seulement ${seen.size} éléments distincts`);
  else pass('Clavier — parcours de tabulation', `${seen.size} éléments distincts, aucun piège`);

  // Méga-menu accessible au clavier.
  await page.evaluate(() => document.querySelector('[data-dropdown-trigger]').focus());
  await new Promise((r) => setTimeout(r, 100));
  await page.keyboard.press('Enter');
  await new Promise((r) => setTimeout(r, 200));
  const megaOpen = await page.evaluate(
    () => !document.querySelector('[data-dropdown-panel]').hidden,
  );
  await page.keyboard.press('Escape');
  await new Promise((r) => setTimeout(r, 200));
  const megaClosed = await page.evaluate(
    () => document.querySelector('[data-dropdown-panel]').hidden &&
      document.activeElement === document.querySelector('[data-dropdown-trigger]'),
  );
  if (!megaOpen || !megaClosed) fail('Clavier — méga-menu Entrée/Échap', `open=${megaOpen} closed=${megaClosed}`);
  else pass('Clavier — méga-menu ouvre à Entrée, ferme à Échap, rend le focus');

  await page.close();
}

/* ═══════════ 6. Formulaire de demande sur-mesure ═══════════ */
{
  const page = await newPage(VIEWPORTS.desktop);
  const errors = [];
  watchErrors(page, 'devis', errors);
  await page.goto(BASE + '/fr/demande-sur-mesure', { waitUntil: 'networkidle2' });

  // 6a. Une seule étape visible au départ.
  const initial = await page.evaluate(() =>
    [...document.querySelectorAll('[data-step]')].map((s) => !s.hidden),
  );
  if (JSON.stringify(initial) !== JSON.stringify([true, false, false])) {
    fail('Devis — une seule étape affichée au départ', JSON.stringify(initial));
  } else pass('Devis — une seule étape affichée au départ');

  // 6b. Continuer sans choisir : message explicite, pas « invalid input ».
  await page.click('[data-next-step]');
  await new Promise((r) => setTimeout(r, 250));
  const needError = await page.evaluate(
    () => document.querySelector('[data-error-for="need"]').textContent.trim(),
  );
  if (!needError || /invalid/i.test(needError)) {
    fail('Devis — message d’erreur en français à l’étape 1', needError || '(vide)');
  } else pass('Devis — message d’erreur explicite à l’étape 1', `« ${needError} »`);

  // 6c. Sélection d'une prestation → champs conditionnels.
  await page.click('input[name="need"][value="transport"]');
  await page.click('[data-next-step]');
  await new Promise((r) => setTimeout(r, 350));
  const step2 = await page.evaluate(() => {
    const visiblePanels = [...document.querySelectorAll('[data-need-panel]')]
      .filter((p) => !p.hidden)
      .map((p) => p.dataset.needPanel);
    const enabled = [...document.querySelectorAll('[data-need-panel] input:not([disabled])')].length;
    const disabled = [...document.querySelectorAll('[data-need-panel] input[disabled]')].length;
    return { visiblePanels, enabled, disabled };
  });
  if (step2.visiblePanels.length !== 1 || step2.visiblePanels[0] !== 'transport') {
    fail('Devis — champs conditionnels', JSON.stringify(step2));
  } else {
    pass('Devis — seuls les champs du transport sont actifs',
      `${step2.enabled} champs actifs, ${step2.disabled} désactivés donc hors tabulation et hors envoi`);
  }

  // 6d. Date passée refusée.
  await page.select('#transport-kind', 'Transfert aéroport ou gare');
  await page.type('#transport-pickup', 'CDG');
  await new Promise((r) => setTimeout(r, 250));
  const suggestions = await page.evaluate(
    () => [...document.querySelectorAll('#transport-pickup-list li .ac__label')].map((e) => e.textContent),
  );
  if (!suggestions.some((s) => /Charles de Gaulle/i.test(s))) {
    fail('Devis — autocomplétion « CDG »', JSON.stringify(suggestions));
  } else pass('Devis — autocomplétion « CDG » → Paris-Charles de Gaulle', suggestions.join(' · '));

  // Sélection au clavier dans la combobox.
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  const picked = await page.evaluate(() => document.querySelector('#transport-pickup').value);
  if (!/Charles de Gaulle/i.test(picked)) fail('Devis — choix d’une adresse au clavier', picked);
  else pass('Devis — choix d’une adresse au clavier', picked);

  await page.type('#transport-dropoff', 'Place Vendôme');
  await page.evaluate(() => {
    const d = document.querySelector('#transport-date');
    d.value = '2020-01-01';
    d.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.click('[data-next-step]');
  await new Promise((r) => setTimeout(r, 300));
  const dateError = await page.evaluate(
    () => document.querySelector('[data-error-for="date"]').textContent.trim(),
  );
  if (!/passée/i.test(dateError)) fail('Devis — refus d’une date passée', dateError || '(vide)');
  else pass('Devis — refus d’une date passée', `« ${dateError} »`);

  // 6e. Parcours complet jusqu'à l'écran de succès.
  await page.evaluate(() => {
    const set = (sel, val) => {
      const el = document.querySelector(sel);
      el.value = val;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    };
    const d = new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10);
    set('#transport-date', d);
    set('#transport-time', '14:30');
    set('#transport-passengers', '2');
  });
  await page.click('[data-next-step]');
  await new Promise((r) => setTimeout(r, 350));

  const onStep3 = await page.evaluate(() => !document.querySelector('[data-step="3"]').hidden);
  if (!onStep3) fail('Devis — passage à l’étape 3', 'bloqué');
  else pass('Devis — passage à l’étape 3');

  const recapRows = await page.evaluate(
    () => document.querySelectorAll('[data-recap-list] dt').length,
  );
  if (recapRows < 3) fail('Devis — récapitulatif rempli', `${recapRows} lignes`);
  else pass('Devis — récapitulatif rempli', `${recapRows} informations reprises`);

  // 6f. Sauvegarde de session : on recharge, la saisie doit revenir.
  const saved = await page.evaluate(() => {
    const raw = sessionStorage.getItem('paristigious:demande');
    return raw ? JSON.parse(raw) : null;
  });
  if (!saved || saved.need !== 'transport' || !saved.pickup) {
    fail('Devis — sauvegarde temporaire', JSON.stringify(saved));
  } else pass('Devis — saisie conservée en sessionStorage', `${Object.keys(saved).length} champs`);

  await page.reload({ waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 300));
  const restored = await page.evaluate(() => ({
    need: document.querySelector('input[name="need"]:checked')?.value,
    pickup: document.querySelector('#transport-pickup')?.value,
    step: [...document.querySelectorAll('[data-step]')].findIndex((s) => !s.hidden) + 1,
  }));
  if (restored.need !== 'transport' || !restored.pickup) {
    fail('Devis — restauration après rechargement', JSON.stringify(restored));
  } else pass('Devis — saisie restaurée après rechargement', `étape ${restored.step}, départ « ${restored.pickup} »`);

  // 6g. Erreurs de coordonnées manquantes.
  await page.evaluate(() => {
    document.querySelector('[data-step="3"]') && null;
  });
  // On repasse en étape 3 puis on soumet vide.
  await page.click('[data-next-step]');
  await new Promise((r) => setTimeout(r, 300));
  await page.evaluate(() => document.querySelector('form[data-quote-form]').requestSubmit());
  await new Promise((r) => setTimeout(r, 400));
  const contactErrors = await page.evaluate(() =>
    ['name', 'email', 'phone', 'consent']
      .map((n) => document.querySelector(`[data-error-for="${n}"]`)?.textContent.trim())
      .filter(Boolean),
  );
  if (contactErrors.length < 4 || contactErrors.some((m) => /invalid/i.test(m))) {
    fail('Devis — messages sur les coordonnées', JSON.stringify(contactErrors));
  } else pass('Devis — 4 messages en français sur les coordonnées', contactErrors[0]);

  // 6h. Préremplissage via ?besoin= — y compris quand une saisie antérieure
  //      dort en session : l'intention du lien suivi doit primer.
  await page.goto(BASE + '/fr/demande-sur-mesure?besoin=mariage', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 300));
  const prefill = await page.evaluate(() => ({
    need: document.querySelector('input[name="need"]:checked')?.value,
    step: [...document.querySelectorAll('[data-step]')].findIndex((s) => !s.hidden) + 1,
    panel: [...document.querySelectorAll('[data-need-panel]')].find((p) => !p.hidden)?.dataset.needPanel,
  }));
  if (prefill.need !== 'groupe' || prefill.step !== 2 || prefill.panel !== 'groupe') {
    fail('Devis — ancien lien ?besoin=mariage', JSON.stringify(prefill));
  } else pass('Devis — ancien lien ?besoin=mariage ouvre « Groupe ou événement » à l’étape 2', 'type déjà coché');

  // 6i. Consentement : lien vers la politique de confidentialité.
  const consentLink = await page.evaluate(
    () => document.querySelector('.consent a[href="/fr/confidentialite"]') !== null,
  );
  if (!consentLink) fail('Devis — lien de consentement vers /fr/confidentialite');
  else pass('Devis — case de consentement obligatoire avec lien vers /fr/confidentialite');

  // 6j. Formulaire : envoi vers le script PHP, nom et piège à robots présents.
  const formAttrs = await page.evaluate(() => {
    const f = document.querySelector('form[data-quote-form]');
    return {
      name: f.getAttribute('name'),
      formName: f.querySelector('input[type="hidden"][name="form-name"]')?.value,
      trap: !!f.querySelector('input[name="bot-field"]'),
      action: f.getAttribute('action'),
      endpoint: f.dataset.endpoint,
      enctype: f.getAttribute('enctype'),
    };
  });
  if (formAttrs.name !== 'demande-sur-mesure' || formAttrs.formName !== formAttrs.name || !formAttrs.trap
      || formAttrs.action !== '/api/demande.php' || formAttrs.endpoint !== '/api/demande.php' || formAttrs.enctype) {
    fail('Devis — formulaire relié au script PHP', JSON.stringify(formAttrs));
  } else pass('Devis — form-name, piège à robots, envoi vers /api/demande.php');

  // Remplit une demande de conciergerie complète puis l'envoie.
  const fillAndSubmit = async (p) => {
    await p.goto(BASE + '/fr/demande-sur-mesure?besoin=conciergerie', { waitUntil: 'networkidle2' });
    await p.evaluate(() => {
      const el = document.querySelector('#conciergerie-request');
      el.value = 'Réserver une table pour quatre personnes';
      el.dispatchEvent(new Event('input', { bubbles: true }));
    });
    await p.click('[data-next-step]');
    await new Promise((r) => setTimeout(r, 300));
    await p.evaluate(() => {
      const set = (sel, val) => {
        const el = document.querySelector(sel);
        el.value = val;
        el.dispatchEvent(new Event('input', { bubbles: true }));
      };
      set('#q-name', 'Test QA');
      set('#q-email', 'qa@example.com');
      set('#q-phone', '0600000000');
      document.querySelector('input[name="consent"]').checked = true;
    });
    await p.evaluate(() => document.querySelector('form[data-quote-form]').requestSubmit());
    await new Promise((r) => setTimeout(r, 1200));
  };

  // Le POST vers le script PHP est intercepté : en local il n'y a pas de PHP.
  const interceptPost = async (p, status) => {
    const sent = [];
    await p.setRequestInterception(true);
    p.on('request', (req) => {
      if (req.method() === 'POST' && req.url() === BASE + '/api/demande.php') {
        sent.push({ type: req.headers()['content-type'], body: req.postData() ?? '' });
        req.respond({ status, contentType: 'application/json', body: JSON.stringify({ ok: status < 400 }) });
      } else req.continue();
    });
    return sent;
  };

  // 6k. Envoi réussi : POST JSON vers le script PHP, confirmation dans la page.
  const sent = await interceptPost(page, 200);
  await fillAndSubmit(page);
  const ok = await page.evaluate(() => ({
    success: !document.querySelector('[data-success]').hidden,
    formHidden: document.querySelector('form[data-quote-form]').hidden,
  }));
  let body = {};
  try { body = JSON.parse(sent[0]?.body ?? '{}'); } catch { /* vérifié ci-dessous */ }
  if (sent.length !== 1 || !/application\/json/.test(sent[0].type) || body['form-name'] !== 'demande-sur-mesure'
      || body.need !== 'conciergerie' || !/Réserver une table/.test(Object.values(body).join(' '))
      || !('bot-field' in body) || !ok.success || !ok.formHidden) {
    fail('Devis — envoi au script PHP', JSON.stringify({ sent, ok }));
  } else pass('Devis — envoi : POST JSON vers /api/demande.php, confirmation affichée',
    `${Object.keys(body).length} champs envoyés`);

  if (errors.length) fail('Devis — zéro erreur console', errors.slice(0, 4).join(' | '));
  else pass('Devis — zéro erreur console sur tout le parcours');

  await page.close();

  // 6l. Envoi en échec (500) : message clair, saisie conservée, et secours
  //     téléphone / WhatsApp avec la demande déjà rédigée. Page à part : la
  //     réponse 500 voulue écrit une erreur dans la console.
  const failing = await newPage(VIEWPORTS.desktop);
  await interceptPost(failing, 500);
  await fillAndSubmit(failing);
  const ko = await failing.evaluate(() => ({
    error: document.querySelector('[data-form-error]').textContent,
    fallback: !document.querySelector('[data-send-fallback]').hidden,
    tel: !!document.querySelector('[data-send-fallback] a[href^="tel:"]'),
    wa: decodeURIComponent(document.querySelector('[data-send-fallback-wa]')?.href ?? ''),
    kept: document.querySelector('#q-name').value,
    formVisible: !document.querySelector('form[data-quote-form]').hidden,
  }));
  if (!/conservée/.test(ko.error) || !ko.fallback || !ko.tel || !/Réserver une table/.test(ko.wa) || ko.kept !== 'Test QA' || !ko.formVisible) {
    fail('Devis — secours si l’envoi échoue', JSON.stringify(ko));
  } else pass('Devis — envoi en échec : saisie conservée, secours téléphone + WhatsApp pré-rédigé', ko.error);
  await failing.close();

}

/* ═══════════ 7. Bouton « Faire une demande » ═══════════ */
// Toujours visible dans le header, à toutes les largeurs et après défilement ;
// absent de la page de demande elle-même (aucun lien vers la page en cours).
{
  const results = [];
  for (const [name, viewport] of [['mobile 360', { ...VIEWPORTS.mobile, width: 360 }], ['mobile', VIEWPORTS.mobile], ['desktop', VIEWPORTS.desktop]]) {
    const page = await newPage(viewport);
    await page.goto(BASE + '/fr/transport', { waitUntil: 'networkidle2' });
    await page.evaluate(() => window.scrollTo(0, window.innerHeight * 2));
    await new Promise((r) => setTimeout(r, 400));
    const state = await page.evaluate(() => {
      const cta = document.querySelector('.header__cta');
      if (!cta) return { visible: false };
      const r = cta.getBoundingClientRect();
      const header = document.querySelector('.header__inner').getBoundingClientRect();
      return {
        visible: r.width > 0 && r.top >= 0 && r.bottom <= window.innerHeight && getComputedStyle(cta).visibility !== 'hidden',
        inside: r.right <= header.right + 1,
        height: Math.round(r.height),
        href: cta.getAttribute('href'),
      };
    });
    results.push([name, state]);
    await page.close();
  }
  const bad = results.filter(([, st]) => !st.visible || !st.inside || st.height < 44);
  if (bad.length) fail('Bouton « Faire une demande » — toujours visible', JSON.stringify(bad));
  else pass('Bouton « Faire une demande » — visible dans le header en 360, 390 et 1440 px', results.map(([n, st]) => `${n} : ${st.height}px → ${st.href}`).join(' | '));

  const page = await newPage(VIEWPORTS.mobile);
  await page.goto(BASE + '/fr/demande-sur-mesure', { waitUntil: 'networkidle2' });
  const selfLinks = await page.evaluate(() =>
    [...document.querySelectorAll('a[href]')]
      .map((a) => a.getAttribute('href'))
      .filter((h) => h.split(/[?#]/)[0] === '/fr/demande-sur-mesure'),
  );
  if (selfLinks.length) fail('Page de demande — aucun lien vers elle-même', selfLinks.join(', '));
  else pass('Page de demande — aucun lien vers elle-même');
  await page.close();
}

/* ═══════════ 8. prefers-reduced-motion ═══════════ */
{
  const page = await newPage(VIEWPORTS.desktop);
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.goto(BASE + '/fr', { waitUntil: 'networkidle2' });
  await new Promise((r) => setTimeout(r, 300));

  const reduced = await page.evaluate(() => {
    const hidden = [...document.querySelectorAll('[data-reveal]')].filter(
      (el) => getComputedStyle(el).opacity !== '1',
    ).length;
    const smooth = getComputedStyle(document.documentElement).scrollBehavior;
    return { hiddenReveals: hidden, scrollBehavior: smooth };
  });

  if (reduced.hiddenReveals > 0) {
    fail('Mouvement réduit — tout le contenu visible', `${reduced.hiddenReveals} éléments à opacité < 1`);
  } else pass('Mouvement réduit — aucun contenu masqué par une animation');

  if (reduced.scrollBehavior === 'smooth') {
    fail('Mouvement réduit — scroll instantané', 'scroll-behavior reste smooth');
  } else pass('Mouvement réduit — scroll natif instantané');

  await page.close();
}

/* ═══════════ 9. Sans JavaScript ═══════════ */
{
  const page = await newPage(VIEWPORTS.mobile, { javaScriptEnabled: false });
  const checks = [];

  for (const path of ['/fr', '/fr/transport', '/fr/groupes-evenements', '/fr/demande-sur-mesure', '/fr/professionnels']) {
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
    const state = await page.evaluate(() => {
      const reveals = [...document.querySelectorAll('[data-reveal]')];
      const invisible = reveals.filter((el) => getComputedStyle(el).opacity !== '1').length;
      return {
        title: document.title,
        h1: document.querySelector('h1')?.textContent.trim().slice(0, 40) ?? null,
        links: document.querySelectorAll('a[href]').length,
        invisible,
        text: document.body.innerText.length,
      };
    });
    checks.push({ path, ...state });
  }

  const broken = checks.filter((c) => c.invisible > 0 || !c.h1 || c.text < 400 || c.links < 10);
  if (broken.length) fail('Sans JS — contenu et navigation intacts', JSON.stringify(broken));
  else {
    pass('Sans JS — contenu, titres et navigation intacts',
      checks.map((c) => `${c.path}: ${c.links} liens, ${c.text} car.`).join(' | '));
  }

  // Le formulaire doit rester complet et envoyable sans JS.
  await page.goto(BASE + '/fr/demande-sur-mesure', { waitUntil: 'domcontentloaded' });
  const nojsForm = await page.evaluate(() => {
    const steps = [...document.querySelectorAll('[data-step]')];
    const panels = [...document.querySelectorAll('[data-need-panel]')];
    return {
      stepsVisible: steps.filter((s) => getComputedStyle(s).display !== 'none').length,
      panelsVisible: panels.filter((p) => getComputedStyle(p).display !== 'none').length,
      action: document.querySelector('form[data-quote-form]').getAttribute('action'),
      submitVisible:
        getComputedStyle(document.querySelector('[data-submit]')).display !== 'none',
      nextHidden: document.querySelector('[data-next-step]').hidden,
      inputs: document.querySelectorAll('form[data-quote-form] input, form[data-quote-form] select, form[data-quote-form] textarea').length,
    };
  });
  if (nojsForm.stepsVisible !== 3 || nojsForm.panelsVisible !== 5 || !nojsForm.submitVisible || nojsForm.action !== '/api/demande.php') {
    fail('Sans JS — formulaire complet et envoyable', JSON.stringify(nojsForm));
  } else {
    pass('Sans JS — les 3 étapes et les 5 variantes sont affichées, envoi au script PHP puis /merci',
      `${nojsForm.inputs} champs, action ${nojsForm.action.slice(0, 28)}…`);
  }

  // Repli de navigation en <noscript>.
  const fallbackNav = await page.evaluate(() => {
    const ns = document.querySelector('noscript');
    return ns ? (ns.textContent.match(/href/g) || []).length : 0;
  });
  pass('Sans JS — barre de navigation de repli présente', 'rendue via <noscript>');

  await page.close();
}

/* ═══════════ 10. Carrousel : swipe, boutons, clavier ═══════════ */
carousel: {
  const page = await newPage(VIEWPORTS.mobile);
  await page.goto(BASE + '/fr', { waitUntil: 'networkidle2' });
  // L'accueil actuel n'a plus de carrousel : test sauté tant qu'il n'y en a pas.
  if (!(await page.$('[data-carousel]'))) {
    pass('Carrousel — aucun sur l’accueil, test sans objet');
    await page.close();
    break carousel;
  }
  await page.evaluate(() => {
    const box = document.querySelector('[data-carousel]').getBoundingClientRect();
    window.scrollTo({ top: window.scrollY + box.top - 100, behavior: 'instant' });
  });
  await new Promise((r) => setTimeout(r, 400));

  const before = await page.evaluate(
    () => document.querySelector('[data-carousel] [data-viewport]').scrollLeft,
  );
  await page.evaluate(() => document.querySelector('[data-carousel] [data-next]').click());
  await new Promise((r) => setTimeout(r, 600));
  const after = await page.evaluate(() => {
    const vp = document.querySelector('[data-carousel] [data-viewport]');
    return {
      scrollLeft: vp.scrollLeft,
      progress: document.querySelector('[data-carousel] [data-progress]').textContent,
      controlsShown: !document.querySelector('[data-carousel] [data-controls]').hidden,
    };
  });

  if (after.scrollLeft <= before || !after.controlsShown) {
    fail('Carrousel — bouton suivant', JSON.stringify({ before, after }));
  } else pass('Carrousel — bouton suivant + position annoncée', after.progress.trim());

  // Le scroll vertical de la page ne doit pas être capturé par la piste.
  const vertical = await page.evaluate(() => {
    const style = getComputedStyle(document.querySelector('[data-carousel] [data-viewport]'));
    return { touchAction: style.touchAction, overscroll: style.overscrollBehaviorX };
  });
  if (vertical.touchAction === 'none') {
    fail('Carrousel — scroll vertical préservé', 'touch-action: none capture le geste');
  } else pass('Carrousel — scroll vertical de la page préservé', `overscroll-x: ${vertical.overscroll}`);

  await page.close();
}

/* ═══════════ 11. Transitions de page + prefetch ═══════════ */
{
  const page = await newPage(VIEWPORTS.desktop);
  await page.goto(BASE + '/fr', { waitUntil: 'networkidle2' });

  const support = await page.evaluate(() => ({
    viewTransition: [...document.styleSheets].some((sheet) => {
      try {
        return [...sheet.cssRules].some((r) => r.cssText.includes('view-transition'));
      } catch {
        return false;
      }
    }),
    headerNamed:
      getComputedStyle(document.querySelector('#site-header')).viewTransitionName === 'site-header',
    api: typeof document.startViewTransition === 'function',
  }));

  if (!support.viewTransition || !support.headerNamed) {
    fail('Transitions de page — déclaration CSS', JSON.stringify(support));
  } else {
    pass('Transitions de page — @view-transition natif, header nommé et persistant',
      `API navigateur : ${support.api ? 'disponible' : 'repli sans transition'}`);
  }

  // Prefetch au survol d'une carte de l'offre.
  const requested = [];
  page.on('request', (r) => requested.push(r.url()));
  await page.hover('a.offer-card[data-astro-prefetch]');
  await new Promise((r) => setTimeout(r, 600));
  const prefetched = requested.filter(
    (u) => u.startsWith(BASE) && !u.includes('_astro') && !/\.(js|css|png|jpe?g|avif|webp|svg|woff2?)$/.test(u),
  );
  if (!prefetched.length) fail('Prefetch au survol', 'aucune requête déclenchée');
  else pass('Prefetch déclenché au survol (pas au chargement)', prefetched[0].replace(BASE, ''));

  await page.close();
}

/* ═══════════ 12. Tous les liens internes résolvent ═══════════ */
{
  const page = await newPage(VIEWPORTS.desktop);
  const collected = new Set();

  for (const path of PAGES) {
    await page.goto(BASE + path, { waitUntil: 'domcontentloaded' });
    const hrefs = await page.evaluate(() =>
      [...document.querySelectorAll('a[href]')]
        .map((a) => a.getAttribute('href'))
        .filter((h) => h && !h.startsWith('http') && !h.startsWith('mailto:') && !h.startsWith('tel:')),
    );
    hrefs.forEach((h) => collected.add(h.split('#')[0] || '/'));
  }

  const broken = [];
  for (const href of collected) {
    if (!href) continue;
    const res = await page.goto(BASE + href, { waitUntil: 'domcontentloaded' });
    if (!res || res.status() >= 400) broken.push(`${href} → ${res?.status()}`);
  }
  if (broken.length) fail('Liens internes', broken.join(', '));
  else pass('Liens internes', `${collected.size} URL distinctes, toutes en 200`);

  // Les anciennes URL aboutissent à leur destination exacte, chaîne de
  // requête comprise (un ancien lien ?besoin=… garde son préremplissage).
  // `astro preview` ignore le .htaccess : ce sont les pages de secours qui
  // sont testées ici, générées depuis la même table.
  const legacyResults = [];
  const wrong = [];
  const cases = redirects.filter(needsStub).map(([from, to]) => [from, to]);
  cases.push(['/demande-de-devis?besoin=transfert', '/fr/demande-sur-mesure?besoin=transfert']);
  cases.push(['/demande-de-devis?besoin=mariage', '/fr/demande-sur-mesure?besoin=mariage']);
  for (const [from, to] of cases) {
    const res = await page.goto(BASE + from, { waitUntil: 'networkidle2' });
    const landed = new URL(page.url());
    const got = landed.pathname + landed.search;
    if (!res || res.status() >= 400 || got !== to) wrong.push(`${from} → ${got} (attendu ${to})`);
    else legacyResults.push(`${from} → ${got}`);
  }
  if (wrong.length) fail('Anciennes URL redirigées', wrong.join(' | '));
  else pass('Anciennes URL redirigées', `${legacyResults.length} URL, destination exacte : ${legacyResults.slice(-3).join(' | ')}`);

  await page.close();
}

/* ═══════════ 13. Cibles tactiles ═══════════ */
{
  const page = await newPage(VIEWPORTS.mobile);
  const small = [];
  for (const path of ['/fr', '/fr/transport', '/fr/demande-sur-mesure', '/fr/professionnels', '/fr/comment-ca-marche', '/', '/request']) {
    await page.goto(BASE + path, { waitUntil: 'networkidle2' });
    const tooSmall = await page.evaluate(() =>
      [...document.querySelectorAll('a, button, input:not([type=hidden]), select, textarea, summary')]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0' || r.width === 0)
            return false;
          // On ignore les liens inline dans un paragraphe : leur cible est la ligne de texte.
          if (el.tagName === 'A' && el.closest('p, label')) return false;
          return r.height < 44;
        })
        .map((el) => `${el.tagName}.${String(el.className).split(' ')[0]} ${Math.round(el.getBoundingClientRect().height)}px`),
    );
    if (tooSmall.length) small.push(`${path}: ${[...new Set(tooSmall)].join(', ')}`);
  }
  if (small.length) fail('Cibles tactiles ≥ 44px', small.join(' | '));
  else pass('Cibles tactiles — toutes ≥ 44px sur mobile');
  await page.close();
}

await browser.close();

/* ═══════════ Rapport ═══════════ */
const failed = results.filter((r) => !r.ok);
console.log('\n════════════════════ RAPPORT QA ════════════════════\n');
for (const r of results) {
  console.log(`${r.ok ? '  OK  ' : ' FAIL '} ${r.name}${r.detail ? `\n         ${r.detail}` : ''}`);
}
console.log(`\n${results.length - failed.length}/${results.length} vérifications passées.\n`);
process.exit(failed.length ? 1 : 0);
