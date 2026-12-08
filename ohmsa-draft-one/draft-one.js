(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  root.classList.add('js-ready');

  const capsule = document.querySelector('.capsule');
  const menu = capsule.querySelector('.capsule-toggle');
  const menuPanel = capsule.querySelector('.capsule-links');
  const menuLinks = menuPanel.querySelectorAll('a');

  function setMenu(open, returnFocus = false) {
    capsule.classList.toggle('is-open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.querySelector('span').textContent = open ? 'Close' : 'Menu';
    menuPanel.inert = !open;
    if (returnFocus) menu.focus();
  }

  setMenu(false);
  menuLinks.forEach((link, index) => {
    link.style.setProperty('--entry', index);
    link.addEventListener('click', () => setMenu(false, true));
  });
  menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') setMenu(false, true);
  });
  document.addEventListener('click', event => {
    if (!capsule.contains(event.target)) setMenu(false);
  });

  const opening = document.querySelector('.opening');
  if (!opening) return;
  const motionToggle = opening.querySelector('[data-motion-toggle]');
  let pauseMotion = false;

  function syncMotion() {
    opening.classList.toggle('without-motion', pauseMotion || reducedMotion.matches);
    motionToggle.hidden = reducedMotion.matches;
    motionToggle.textContent = pauseMotion ? 'Resume motion' : 'Pause motion';
    motionToggle.setAttribute('aria-pressed', String(pauseMotion));
  }

  syncMotion();
  reducedMotion.addEventListener('change', syncMotion);
  motionToggle.addEventListener('click', () => {
    pauseMotion = !pauseMotion;
    syncMotion();
  });

  const reveals = document.querySelectorAll('[data-rise]');
  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    }, { threshold:0.08, rootMargin:'0px 0px -7% 0px' });
    reveals.forEach(item => observer.observe(item));
  } else {
    reveals.forEach(item => item.classList.add('in-view'));
  }

  const photoRail = document.querySelector('[data-photo-rail]');
  const photoTrack = photoRail.querySelector('.photo-track');
  const frames = Array.from(photoTrack.querySelectorAll('figure'));
  const steps = Array.from(photoRail.querySelectorAll('[data-photo-step]'));
  const photoControls = photoRail.querySelector('.photo-controls');
  const photoStatus = photoRail.querySelector('[data-photo-status]');
  let active = 0;
  let scrollFrame = 0;
  let drag;

  function showPosition(index) {
    if (index === active && photoStatus.textContent) return;
    active = index;
    photoRail.style.setProperty('--slide', active);
    photoStatus.textContent = 'Photo ' + (active + 1) + ' of ' + frames.length + '. ' + frames[active].querySelector('figcaption').textContent;
    steps[0].disabled = active === 0;
    steps[1].disabled = active === frames.length - 1;
  }

  function nearestFrame() {
    const middle = photoTrack.getBoundingClientRect().left + photoTrack.clientWidth / 2;
    let distance = Infinity;
    let closest = 0;
    frames.forEach((frame, index) => {
      const bounds = frame.getBoundingClientRect();
      const offset = Math.abs(bounds.left + bounds.width / 2 - middle);
      if (offset < distance) {
        closest = index;
        distance = offset;
      }
    });
    return closest;
  }

  function scrollToFrame(index) {
    const next = Math.max(0, Math.min(frames.length - 1, index));
    const frame = frames[next].getBoundingClientRect();
    const track = photoTrack.getBoundingClientRect();
    photoTrack.scrollBy({
      left:frame.left - track.left + (frame.width - photoTrack.clientWidth) / 2,
      behavior:reducedMotion.matches ? 'instant' : 'smooth',
    });
  }

  photoControls.hidden = false;
  showPosition(0);
  photoTrack.addEventListener('scroll', () => {
    if (scrollFrame) return;
    scrollFrame = requestAnimationFrame(() => {
      showPosition(nearestFrame());
      scrollFrame = 0;
    });
  }, { passive:true });
  steps.forEach(button => button.addEventListener('click', () => scrollToFrame(active + Number(button.dataset.photoStep))));
  photoTrack.addEventListener('keydown', event => {
    const index = { ArrowLeft:active - 1, ArrowRight:active + 1, Home:0, End:frames.length - 1 }[event.key];
    if (index === undefined) return;
    event.preventDefault();
    scrollToFrame(index);
  });
  photoTrack.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    drag = { id:event.pointerId, x:event.clientX, left:photoTrack.scrollLeft, moved:false, start:nearestFrame() };
    photoTrack.setPointerCapture(event.pointerId);
  });
  photoTrack.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const displacement = event.clientX - drag.x;
    if (!drag.moved && Math.abs(displacement) < 5) return;
    drag.moved = true;
    photoTrack.classList.add('is-dragging');
    photoTrack.scrollLeft = drag.left - displacement;
  });
  function finishDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    if (drag.moved) {
      const closest = nearestFrame();
      const displacement = event.clientX - drag.x;
      const next = closest === drag.start && Math.abs(displacement) > 45 ? closest - Math.sign(displacement) : closest;
      photoTrack.classList.remove('is-dragging');
      scrollToFrame(next);
    }
    drag = undefined;
  }
  photoTrack.addEventListener('pointerup', finishDrag);
  photoTrack.addEventListener('pointercancel', finishDrag);

  const workbench = document.querySelector('[data-guide-workbench]');
  const guideMenu = workbench.querySelector('.guide-select');
  const guideTabs = Array.from(guideMenu.querySelectorAll('button'));
  const guidePanels = guideTabs.map(tab => document.getElementById(tab.getAttribute('aria-controls')));

  function selectGuide(index, animate = true) {
    guideTabs.forEach((tab, position) => {
      const selected = position === index;
      const panel = guidePanels[position];
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
      panel.classList.toggle('is-entering', selected && animate);
    });
  }

  guideMenu.setAttribute('role', 'tablist');
  guideMenu.setAttribute('aria-label', 'Choose an industry guide');
  guideTabs.forEach((tab, index) => {
    tab.setAttribute('role', 'tab');
    guidePanels[index].setAttribute('role', 'tabpanel');
    tab.addEventListener('click', () => selectGuide(index));
    tab.addEventListener('keydown', event => {
      const navigation = { ArrowLeft:(index + guideTabs.length - 1) % guideTabs.length, ArrowRight:(index + 1) % guideTabs.length, Home:0, End:guideTabs.length - 1 };
      const next = navigation[event.key];
      if (next === undefined) return;
      event.preventDefault();
      selectGuide(next);
      guideTabs[next].focus();
    });
  });
  selectGuide(0, false);

  const dialog = document.querySelector('.film-dialog');
  if (!dialog.showModal) return;
  const film = dialog.querySelector('video');
  let opener;

  document.querySelectorAll('[data-film-open]').forEach(link => {
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      opener = link;
      if (!film.hasAttribute('src')) film.src = link.href;
      dialog.showModal();
      film.play().catch(() => {});
    });
  });
  dialog.querySelector('[data-film-close]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    film.pause();
    opener?.focus();
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });
})();
