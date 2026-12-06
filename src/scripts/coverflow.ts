/**
 * Carrousel « à la Four Seasons » : la carte choisie est au centre, au
 * premier plan, avec sa photo et son texte ; ses voisines restent visibles
 * en retrait, plus petites et plus basses, réduites à leur photo.
 *
 * Défilement automatique toutes les 6 s (minuteur JS : il tourne quel que
 * soit le réglage d'animations du système), arrêté seulement hors écran ou
 * onglet masqué. Flèches, points, clic sur une voisine, glisser au doigt et
 * flèches du clavier.
 *
 * Sans JavaScript, les cartes restent une piste horizontale défilable.
 */

const DURATION = 6000;

function initCoverflow(root: HTMLElement): void {
  const cards = Array.from(root.querySelectorAll<HTMLElement>('[data-cf-card]'));
  const dots = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-cf-dot]'));
  const controls = root.querySelector<HTMLElement>('[data-cf-controls]');
  if (cards.length < 2 || !controls) return;

  let index = 0;
  let elapsed = 0;
  let last = 0;
  let visible = true;
  const count = cards.length;
  root.classList.add('is-enhanced');
  controls.hidden = false;

  /** Écart signé le plus court entre une carte et la carte active (boucle). */
  const offsetOf = (n: number) => {
    let d = n - index;
    if (d > count / 2) d -= count;
    if (d < -count / 2) d += count;
    return d;
  };

  const layout = () => {
    const narrow = window.innerWidth < 640;
    const gap = narrow ? 0.86 : 0.82; // part de la largeur de carte entre deux positions
    cards.forEach((card, n) => {
      const d = offsetOf(n);
      const abs = Math.abs(d);
      const shown = abs <= (narrow ? 1 : 2);
      card.style.setProperty('--x', `${d * gap * 100}%`);
      card.style.setProperty('--y', abs === 0 ? '0rem' : '3rem');
      card.style.setProperty('--s', abs === 0 ? '1' : abs === 1 ? '0.86' : '0.74');
      card.style.opacity = shown ? (abs === 0 ? '1' : abs === 1 ? '0.6' : '0.3') : '0';
      card.style.zIndex = String(10 - abs);
      card.style.pointerEvents = shown ? 'auto' : 'none';
      card.classList.toggle('is-active', abs === 0);
      card.setAttribute('aria-hidden', String(abs !== 0));
      card.tabIndex = -1;
    });
  };

  const show = (i: number) => {
    index = (i + count) % count;
    elapsed = 0;
    layout();
    dots.forEach((dot, n) => {
      dot.setAttribute('aria-current', n === index ? 'true' : 'false');
      dot.style.setProperty('--progress', '0');
    });
  };

  const tick = (now: number) => {
    const dt = last ? now - last : 0;
    last = now;
    if (visible && !document.hidden) {
      elapsed += dt;
      dots[index]?.style.setProperty('--progress', String(Math.min(1, elapsed / DURATION)));
      if (elapsed >= DURATION) show(index + 1);
    }
    requestAnimationFrame(tick);
  };

  // Un clic sur une voisine l'amène au centre.
  cards.forEach((card, n) => card.addEventListener('click', () => n !== index && show(n)));
  dots.forEach((dot, n) => dot.addEventListener('click', () => show(n)));
  root.querySelector('[data-cf-prev]')?.addEventListener('click', () => show(index - 1));
  root.querySelector('[data-cf-next]')?.addEventListener('click', () => show(index + 1));

  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') show(index + 1);
    if (e.key === 'ArrowLeft') show(index - 1);
  });

  let startX = 0;
  let startY = 0;
  root.addEventListener('pointerdown', (e) => {
    startX = e.clientX;
    startY = e.clientY;
  });
  root.addEventListener('pointerup', (e) => {
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) show(index + (dx < 0 ? 1 : -1));
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = !!entry?.isIntersecting;
    }).observe(root);
  }
  // La piste prend la hauteur de la carte la plus haute une fois au centre :
  // les contrôles ne bougent jamais et rien ne se chevauche.
  const track = root.querySelector<HTMLElement>('.cf__track');
  const fitHeight = () => {
    if (!track) return;
    let tallest = 0;
    cards.forEach((card) => {
      card.classList.add('is-measure');
      tallest = Math.max(tallest, card.offsetHeight);
      card.classList.remove('is-measure');
    });
    track.style.height = `${tallest + 8}px`;
  };
  window.addEventListener('resize', () => {
    fitHeight();
    layout();
  }, { passive: true });
  cards.forEach((card) => card.querySelector('img')?.addEventListener('load', fitHeight));
  fitHeight();

  show(0);
  requestAnimationFrame(tick);
}

document.querySelectorAll<HTMLElement>('[data-coverflow]').forEach(initCoverflow);
