const masthead = document.querySelector('.masthead');
const menuDialog = document.getElementById('site-menu');
const menuButton = masthead.querySelector('.masthead-menu');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

if (typeof menuDialog.showModal === 'function') {
  menuButton.hidden = false;
  menuButton.addEventListener('click', () => menuDialog.showModal());
  menuDialog.querySelector('[data-close-menu]').addEventListener('click', () => menuDialog.close());
  menuDialog.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => menuDialog.close());
  });
}

const opening = document.querySelector('.opening');
const title = opening?.querySelector('.opening-title');
let scrollFrame = 0;

function positionOpening() {
  scrollFrame = 0;
  if (!opening) return;
  const end = opening.getBoundingClientRect().bottom;
  masthead.classList.toggle('is-solid', end <= masthead.offsetHeight);
  if (!reducedMotion.matches) {
    const shift = Math.max(0, Math.min(window.scrollY, innerHeight)) * 0.19;
    title.style.setProperty('--title-shift', shift + 'px');
  }
}

function queuePosition() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(positionOpening);
}

if (opening) {
  window.addEventListener('scroll', queuePosition, { passive: true });
  window.addEventListener('resize', queuePosition);
  window.addEventListener('pageshow', queuePosition);
  reducedMotion.addEventListener('change', queuePosition);
  positionOpening();
}

if ('IntersectionObserver' in window) {
  document.documentElement.classList.add('enhanced');
  const reveal = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('in-view');
      reveal.unobserve(entry.target);
    });
  }, { threshold: .12 });
  document.querySelectorAll('[data-reveal]').forEach(section => reveal.observe(section));
}

const film = document.getElementById('opening-film');

if (film && film.canPlayType('video/mp4')) {
  const media = opening.querySelector('.opening-media');
  const portrait = matchMedia(media.querySelector('source').media);
  const button = opening.querySelector('.film-control');
  const connection = navigator.connection;
  let manualPlay = null;
  let visible = true;
  let request = 0;

  function playAllowed() {
    return manualPlay ?? (!reducedMotion.matches && !connection?.saveData);
  }

  function syncPlayback() {
    const pending = ++request;
    if (!visible || !playAllowed() || document.hidden || menuDialog.open) {
      film.pause();
      return;
    }
    if (!film.hasAttribute('src')) film.src = portrait.matches ? film.dataset.portrait : film.dataset.wide;
    film.muted = true;
    film.play().catch(error => {
      if (pending === request && error.name === 'NotAllowedError') manualPlay = false;
    });
  }

  button.hidden = false;
  button.addEventListener('click', () => {
    manualPlay = film.paused;
    syncPlayback();
  });
  film.addEventListener('playing', () => {
    media.classList.add('is-playing-film');
    button.classList.add('is-playing');
    button.lastElementChild.textContent = 'Pause opening film';
  });
  film.addEventListener('pause', () => {
    button.classList.remove('is-playing');
    button.lastElementChild.textContent = 'Play opening film';
  });
  film.addEventListener('error', () => {
    media.classList.remove('is-playing-film');
    button.hidden = true;
  });
  portrait.addEventListener('change', () => {
    media.classList.remove('is-playing-film');
    film.removeAttribute('src');
    film.load();
    button.hidden = false;
    syncPlayback();
  });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches && manualPlay !== false) manualPlay = null;
    if (reducedMotion.matches) media.classList.remove('is-playing-film');
    syncPlayback();
  });
  connection?.addEventListener('change', syncPlayback);
  document.addEventListener('visibilitychange', syncPlayback);
  menuButton.addEventListener('click', syncPlayback);
  menuDialog.addEventListener('close', syncPlayback);
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(media);
  } else {
    syncPlayback();
  }
}

const track = document.querySelector('.photo-track');

if (track) {
  const controls = document.querySelector('.photo-controls');
  const previous = controls.querySelector('[data-photo-prev]');
  const next = controls.querySelector('[data-photo-next]');

  function updateControls() {
    previous.disabled = track.scrollLeft < 2;
    next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 2;
  }

  function step(direction) {
    const width = track.firstElementChild.getBoundingClientRect().width;
    const gap = parseFloat(getComputedStyle(track).columnGap);
    track.scrollBy({ left: direction * (width + gap), behavior: reducedMotion.matches ? 'auto' : 'smooth' });
  }

  controls.hidden = false;
  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  track.addEventListener('scroll', updateControls, { passive: true });
  window.addEventListener('resize', updateControls);
  updateControls();
}
