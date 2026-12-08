/**
 * Montage vidéo du hero de l'accueil.
 *
 * La photo reste l'image affichée en premier (et l'élément LCP) : la vidéo
 * n'est demandée qu'une fois la page chargée, puis apparaît en fondu dès
 * qu'elle joue. Rien n'est chargé en mouvement réduit ni en mode économie de
 * données. Format portrait ou paysage selon l'écran ; lecture suspendue
 * quand le hero sort de l'écran ; bouton pause toujours disponible.
 */
const hero = document.querySelector<HTMLElement>('.hero');
const video = document.querySelector<HTMLVideoElement>('[data-hero-video]');
const toggle = document.querySelector<HTMLButtonElement>('[data-hero-pause]');

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true;

if (hero && video && toggle && !reduced && !saveData) {
  const portrait = window.matchMedia('(orientation: portrait)');
  let userPaused = false;
  let visible = true;

  const pick = () => (portrait.matches ? video.dataset.portrait : video.dataset.landscape) ?? '';

  const play = () => {
    if (userPaused || !visible) return;
    video.play().catch(() => {
      /* Lecture refusée par le navigateur : la photo reste affichée. */
    });
  };

  const sync = () => {
    toggle.setAttribute('aria-pressed', String(video.paused));
    toggle.setAttribute('aria-label', video.paused ? 'Lire la vidéo' : 'Mettre la vidéo en pause');
  };

  const start = () => {
    video.src = pick();
    toggle.hidden = false;
    play();
  };

  video.addEventListener('playing', () => hero.classList.add('is-video'), { once: true });
  video.addEventListener('play', sync);
  video.addEventListener('pause', sync);

  toggle.addEventListener('click', () => {
    if (video.paused) {
      userPaused = false;
      play();
    } else {
      userPaused = true;
      video.pause();
    }
  });

  // Hors écran, la vidéo ne tourne pas pour rien.
  new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting;
    if (visible) play();
    else video.pause();
  }).observe(hero);

  // Rotation de l'écran : on passe au montage du bon format.
  portrait.addEventListener('change', () => {
    if (!video.src) return;
    video.src = pick();
    play();
  });

  if (document.readyState === 'complete') start();
  else window.addEventListener('load', start, { once: true });
}
