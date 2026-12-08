(() => {
  const reel = document.querySelector('[data-hero-reel]');
  if (!reel) return;

  const video = reel.querySelector('[data-hero-video]');
  const controls = reel.querySelector('.reel-controls');
  const toggle = controls.querySelector('[data-film-toggle]');
  const scrub = controls.querySelector('input[type="range"]');
  const clock = controls.querySelector('.reel-time');
  const poster = reel.querySelector('picture source');
  const compact = matchMedia(poster.media);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const connection = navigator.connection;
  if (!video.canPlayType('video/mp4')) return;

  // An explicit play or pause takes precedence while scrolling away and back.
  let preference = 'auto';
  let onScreen = false;
  let resumeTime = 0;
  let pendingPlay = 0;
  let failed = false;
  let allowAutomatic = !reduce.matches && !connection?.saveData;

  function clockTime(value) {
    const seconds = Math.floor(value);
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
  }

  function renderTime() {
    if (!Number.isFinite(video.duration)) return;
    const duration = video.duration;
    const time = Math.min(duration, video.currentTime);
    scrub.max = duration;
    scrub.value = time;
    scrub.style.setProperty('--played', (100 * time / duration) + '%');
    scrub.setAttribute('aria-valuetext', clockTime(time) + ' of ' + clockTime(duration));
    clock.textContent = clockTime(time) + ' / ' + clockTime(duration);
  }

  function renderToggle() {
    const playing = !video.paused && !video.ended;
    toggle.dataset.playing = String(playing);
    toggle.setAttribute('aria-label', playing ? 'Pause hero film' : 'Play hero film');
    toggle.title = toggle.getAttribute('aria-label');
  }

  function shouldPlay() {
    return preference === 'play' || (preference === 'auto' && allowAutomatic);
  }

  function sync() {
    const request = ++pendingPlay;
    if (!onScreen || document.hidden || failed || !shouldPlay()) {
      video.pause();
      return;
    }
    if (!video.hasAttribute('src')) {
      video.src = compact.matches ? video.dataset.portrait : video.dataset.wide;
    }
    video.muted = true;
    video.play().catch(error => {
      if (request !== pendingPlay || error.name === 'AbortError') return;
      if (error.name === 'NotAllowedError') preference = 'pause';
      renderToggle();
    });
  }

  function preferencesChanged() {
    const allowed = !reduce.matches && !connection?.saveData;
    if (allowed === allowAutomatic) return;
    allowAutomatic = allowed;
    if (preference !== 'pause') preference = 'auto';
    if (!shouldPlay()) reel.classList.remove('has-film-frame');
    sync();
  }

  function swapRendition() {
    if (!video.hasAttribute('src')) return;
    resumeTime = video.currentTime || 0;
    reel.classList.remove('has-film-frame');
    failed = false;
    controls.hidden = false;
    scrub.disabled = true;
    scrub.value = 0;
    scrub.style.removeProperty('--played');
    scrub.removeAttribute('aria-valuetext');
    clock.textContent = '';
    video.removeAttribute('src');
    video.load();
    sync();
  }

  controls.hidden = false;
  toggle.addEventListener('click', () => {
    preference = video.paused ? 'play' : 'pause';
    // A focused button may be activated before the observer delivers its first entry.
    if (preference === 'play') onScreen = true;
    sync();
  });
  scrub.addEventListener('input', () => {
    if (!Number.isFinite(video.duration)) return;
    video.currentTime = Number(scrub.value);
    renderTime();
  });
  video.addEventListener('loadedmetadata', () => {
    if (resumeTime > 0) video.currentTime = Math.min(resumeTime, video.duration);
    resumeTime = 0;
    scrub.disabled = false;
    renderTime();
  });
  video.addEventListener('playing', () => {
    reel.classList.add('has-film-frame');
    renderToggle();
  });
  video.addEventListener('pause', renderToggle);
  video.addEventListener('timeupdate', renderTime);
  video.addEventListener('error', () => {
    failed = true;
    reel.classList.remove('has-film-frame');
    controls.hidden = true;
  });

  compact.addEventListener('change', swapRendition);
  reduce.addEventListener('change', preferencesChanged);
  connection?.addEventListener('change', preferencesChanged);
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    }).observe(reel.querySelector('.reel-visual'));
  } else {
    onScreen = true;
    sync();
  }
})();
