/**
 * Améliorations globales, chargées une seule fois par page.
 * Tout ce qui est ici est strictement additif : sans ce script, la page
 * reste lisible, navigable et complète. (règle 19)
 */

/**
 * État « scrollé » du header via une sentinelle observée.
 * Aucun écouteur de scroll : le navigateur nous prévient au franchissement,
 * ce qui évite tout travail à chaque frame de défilement. (règle 26)
 */
function headerState(): void {
  const sentinel = document.querySelector('#header-sentinel');
  if (!sentinel || !('IntersectionObserver' in window)) return;

  const observer = new IntersectionObserver(
    ([entry]) => {
      document.documentElement.classList.toggle('is-scrolled', !entry?.isIntersecting);
    },
    { rootMargin: '0px' },
  );
  observer.observe(sentinel);
}

/**
 * Reveals au scroll : opacity + translateY, une seule fois, puis on se
 * désabonne. Pas de librairie, pas d'animation permanente. (règle 4)
 */
function reveals(): void {
  const items = document.querySelectorAll<HTMLElement>('[data-reveal]');
  if (!items.length) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-revealed'));
    return;
  }

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target as HTMLElement;
        const delay = el.dataset.revealDelay;
        if (delay) el.style.setProperty('--reveal-delay', `${delay}ms`);
        el.classList.add('is-revealed');
        observer.unobserve(el);
      });
    },
    { threshold: 0.1, rootMargin: '0px 0px -8%' },
  );

  items.forEach((el) => observer.observe(el));
}

/**
 * Retour en haut : discret, apparaît seulement après un défilement réel,
 * et déplace vraiment le focus pour que le clavier suive. (règle 30)
 */
function backToTop(): void {
  const button = document.querySelector<HTMLButtonElement>('[data-back-to-top]');
  const sentinel = document.querySelector('[data-back-to-top-anchor]');
  if (!button || !sentinel || !('IntersectionObserver' in window)) return;

  // « Non visible » ne suffit pas : au chargement, l'ancre est simplement
  // plus bas dans la page. On ne montre le bouton que lorsqu'elle est passée
  // AU-DESSUS du viewport, c'est-à-dire après un vrai défilement.
  new IntersectionObserver(([entry]) => {
    const scrolledPast = !!entry && !entry.isIntersecting && entry.boundingClientRect.top < 0;
    button.classList.toggle('is-visible', scrolledPast);
  }).observe(sentinel);

  button.addEventListener('click', () => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
    document.querySelector<HTMLElement>('.skip-link')?.focus({ preventScroll: true });
  });
}

/**
 * Scrollspy sobre pour les pages longues : met à jour le lien courant de la
 * navigation secondaire. Purement indicatif, la navigation fonctionne sans. (règle 29)
 */
function scrollspy(): void {
  const nav = document.querySelector<HTMLElement>('[data-scrollspy]');
  if (!nav) return;

  const links = new Map<string, HTMLAnchorElement>();
  nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((a) => {
    links.set(a.getAttribute('href')!.slice(1), a);
  });

  const targets = [...links.keys()]
    .map((id) => document.getElementById(id))
    .filter((el): el is HTMLElement => el !== null);
  if (!targets.length) return;

  // La dernière section dont le haut a franchi le repère fait foi : une
  // section intermédiaire absente de la bande (mise à disposition,
  // organisation…) garde donc allumé le lien de la section qui la précède.
  let frame = 0;
  const update = () => {
    frame = 0;
    const line = window.innerHeight * 0.3;
    let current: string | undefined;
    for (const el of targets) {
      if (el.getBoundingClientRect().top <= line) current = el.id;
    }
    links.forEach((link, id) => link.toggleAttribute('data-current', id === current));
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
  update();
}

/**
 * Halo doré sous le pointeur. Un seul écouteur délégué, sur pointeur fin
 * uniquement ; la position est écrite en custom properties, le dessin
 * reste en CSS.
 */
function spotlight(): void {
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  document.addEventListener(
    'pointermove',
    (event) => {
      const card = (event.target as Element | null)?.closest<HTMLElement>('[data-spotlight]');
      if (!card) return;
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--spot-x', `${event.clientX - rect.left}px`);
      card.style.setProperty('--spot-y', `${event.clientY - rect.top}px`);
    },
    { passive: true },
  );
}

/**
 * Frises d'étapes : la progression suit le défilement. Le calcul n'a lieu
 * que lorsqu'une frise est à l'écran, au plus une fois par frame.
 */
function timelines(): void {
  const lists = [...document.querySelectorAll<HTMLElement>('[data-timeline]')];
  if (!lists.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    lists.forEach((list) => {
      list.style.setProperty('--progress', '1');
      list.querySelectorAll(':scope > li').forEach((li) => li.classList.add('is-active'));
    });
    return;
  }

  const onScreen = new Set<HTMLElement>();
  let frame = 0;

  const update = () => {
    frame = 0;
    const line = window.innerHeight * 0.7;
    onScreen.forEach((list) => {
      const items = [...list.querySelectorAll<HTMLElement>(':scope > li')];
      let active = 0;
      items.forEach((li) => {
        const reached = li.getBoundingClientRect().top < line;
        li.classList.toggle('is-active', reached);
        if (reached) active += 1;
      });
      list.style.setProperty('--progress', String(items.length ? active / items.length : 0));
    });
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const list = entry.target as HTMLElement;
      entry.isIntersecting ? onScreen.add(list) : onScreen.delete(list);
    });
    schedule();
  });
  lists.forEach((list) => observer.observe(list));
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule, { passive: true });
}

/**
 * Chiffres clés : comptage de 0 à la valeur finale au premier passage à
 * l'écran. Le HTML contient déjà la valeur finale : sans JS, ou avec le
 * mouvement réduit, rien ne bouge.
 */
function countUp(): void {
  const items = document.querySelectorAll<HTMLElement>('[data-count-to]');
  if (!items.length || !('IntersectionObserver' in window)) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target as HTMLElement;
        observer.unobserve(el);
        const target = Number(el.dataset.countTo);
        if (!Number.isFinite(target) || target <= 1) return;
        const duration = 1400;
        const start = performance.now();
        const tick = (now: number) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          el.textContent = String(Math.round(target * eased));
          if (t < 1) requestAnimationFrame(tick);
        };
        el.textContent = '0';
        requestAnimationFrame(tick);
      });
    },
    { threshold: 0.6 },
  );
  items.forEach((el) => observer.observe(el));
}

headerState();
reveals();
countUp();
spotlight();
timelines();
backToTop();
scrollspy();
