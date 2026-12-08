(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  const hero = document.querySelector('.n-hero');
  const heroHeading = hero?.querySelector('h1');
  const photo = document.querySelector('.n-intro-image');
  const floatingNav = document.querySelector('.floating-nav');
  const menu = floatingNav?.querySelector('.menu');
  const nav = floatingNav?.querySelector('nav');

  if (nav && menu) {
    nav.querySelectorAll('a').forEach((link, index) => {
      link.style.setProperty('--menu-item', index);
      link.addEventListener('click', () => {
        if (menu.getAttribute('aria-expanded') === 'true') menu.click();
      });
    });
    document.addEventListener('click', event => {
      if (!floatingNav.contains(event.target) && menu.getAttribute('aria-expanded') === 'true') {
        menu.click();
      }
    });
  }

  document.querySelectorAll('.n-actions a, .guide-panel .n-button').forEach(link => {
    const label = link.textContent.trim();
    const wrap = document.createElement('span');
    wrap.className = 'label-window';
    const motionLabel = document.createElement('span');
    motionLabel.textContent = label;
    motionLabel.dataset.label = label;
    wrap.append(motionLabel);
    link.replaceChildren(wrap);
    link.setAttribute('aria-label', label);
  });

  if (heroHeading) {
    const lines = heroHeading.innerHTML.split(/<br\s*\/?\s*>/i);
    heroHeading.removeAttribute('data-reveal');
    heroHeading.innerHTML = lines.map((line, index) =>
      `<span class="line-mask"><span style="--line:${index}">${line}</span></span>`
    ).join(' ');
  }

  if ('IntersectionObserver' in window && !reducedMotion.matches) {
    root.classList.add('has-motion');
    const reveal = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        reveal.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -5% 0px', threshold: 0.12 });

    document.querySelectorAll('[data-reveal]').forEach(element => reveal.observe(element));
  }

  const progress = document.createElement('div');
  progress.className = 'page-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.append(progress);

  let scrollFrame = 0;
  function renderScroll() {
    scrollFrame = 0;
    const height = window.innerHeight;
    const length = root.scrollHeight - height;
    progress.style.setProperty('--reading', length ? Math.min(1, window.scrollY / length) : 0);

    if (reducedMotion.matches) return;
    if (hero) {
      const bounds = hero.getBoundingClientRect();
      if (bounds.bottom >= 0) {
        const travel = Math.max(0, Math.min(bounds.height, -bounds.top));
        hero.style.setProperty('--hero-drift', `${travel * 0.105}px`);
        hero.style.setProperty('--hero-scale', 1.025 + travel / bounds.height * 0.085);
        hero.style.setProperty('--copy-drift', `${travel * 0.055}px`);
      }
    }
    if (photo) {
      const bounds = photo.getBoundingClientRect();
      if (bounds.top < height && bounds.bottom >= 0) {
        const range = Math.min(36, bounds.height * 0.037);
        const travel = Math.min(1, Math.max(0, (height - bounds.top) / (height + bounds.height)));
        photo.style.setProperty('--photo-drift', `${range * (2 * travel - 1)}px`);
      }
    }
  }

  function queueScroll() {
    if (!scrollFrame) scrollFrame = requestAnimationFrame(renderScroll);
  }

  window.addEventListener('scroll', queueScroll, { passive: true });
  window.addEventListener('resize', queueScroll);
  reducedMotion.addEventListener('change', queueScroll);
  queueScroll();

  document.querySelectorAll('[data-gallery]').forEach(gallery => {
    const track = gallery.querySelector('.film-track');
    const frames = [...gallery.querySelectorAll('[data-frame]')];
    const dots = [...gallery.querySelectorAll('.film-dots button')];
    const counter = gallery.querySelector('[data-current]');
    const play = gallery.querySelector('[data-play]');
    let playback;
    function pause() {
      clearInterval(playback);
      playback = undefined;
      play.textContent = 'Play photo story';
      play.setAttribute('aria-pressed', 'false');
    }
    let active = 0;
    let target = 0;
    let scrollUpdate = 0;
    let drag;
    let settleTimer;

    function mark(index) {
      active = index;
      frames.forEach((frame, position) => frame.classList.toggle('is-current', position === index));
      dots.forEach((dot, position) => dot.setAttribute('aria-current', String(position === index)));
      counter.textContent = String(index + 1).padStart(2, '0');
    }

    function go(index, immediate = false) {
      target = (index + frames.length) % frames.length;
      const frame = frames[target].getBoundingClientRect();
      const viewport = track.getBoundingClientRect();
      const distance = frame.left - viewport.left + (frame.width - viewport.width) / 2;
      track.scrollTo({
        left: track.scrollLeft + distance,
        behavior: immediate || reducedMotion.matches ? 'instant' : 'smooth',
      });
    }

    function update() {
      scrollUpdate = 0;
      const viewport = track.getBoundingClientRect();
      const centre = viewport.left + viewport.width / 2;
      let nearest = 0;
      let distance = Infinity;
      frames.forEach((frame, index) => {
        const box = frame.getBoundingClientRect();
        const gap = Math.abs(box.left + box.width / 2 - centre);
        if (gap < distance) {
          distance = gap;
          nearest = index;
        }
      });
      if (nearest !== active) mark(nearest);
    }

    track.addEventListener('scroll', () => {
      if (!scrollUpdate) scrollUpdate = requestAnimationFrame(update);
      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => { target = active; }, 150);
    }, { passive: true });

    play.addEventListener('click', () => {
      if (playback) {
        pause();
        return;
      }
      play.textContent = 'Pause photo story';
      play.setAttribute('aria-pressed', 'true');
      go(target + 1);
      playback = setInterval(() => go(target + 1), 5500);
    });
    if ('IntersectionObserver' in window) {
      const watchGallery = new IntersectionObserver(([entry]) => {
        if (!entry.isIntersecting) pause();
      });
      watchGallery.observe(gallery);
    }
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pause();
    });
    gallery.querySelector('[data-previous]').addEventListener('click', () => {
      pause();
      go(target - 1);
    });
    gallery.querySelector('[data-next]').addEventListener('click', () => {
      pause();
      go(target + 1);
    });
    dots.forEach((dot, index) => dot.addEventListener('click', () => {
      pause();
      go(index);
    }));
    track.addEventListener('keydown', event => {
      const navigation = { ArrowLeft: target - 1, ArrowRight: target + 1, Home: 0, End: frames.length - 1 };
      if (navigation[event.key] === undefined) return;
      event.preventDefault();
      pause();
      go(navigation[event.key]);
    });

    track.addEventListener('pointerdown', event => {
      pause();
      if (event.pointerType !== 'mouse' || event.button !== 0 || !event.target.closest('.film-image')) return;
      drag = { pointer: event.pointerId, start: event.clientX, left: track.scrollLeft, startIndex: active };
      track.setPointerCapture(event.pointerId);
    });
    track.addEventListener('pointermove', event => {
      if (!drag || event.pointerId !== drag.pointer) return;
      const delta = event.clientX - drag.start;
      if (Math.abs(delta) < 5 && !track.classList.contains('is-dragging')) return;
      track.classList.add('is-dragging');
      track.scrollLeft = drag.left - delta;
    });
    function stopDrag(event) {
      if (!drag || event.pointerId !== drag.pointer) return;
      const distance = event.clientX - drag.start;
      const isDragging = track.classList.contains('is-dragging');
      const index = Math.abs(distance) > 40
        ? Math.max(0, Math.min(frames.length - 1, drag.startIndex - Math.sign(distance)))
        : drag.startIndex;
      drag = undefined;
      track.classList.remove('is-dragging');
      if (isDragging) go(index);
    }
    track.addEventListener('pointerup', stopDrag);
    track.addEventListener('pointercancel', stopDrag);
    mark(0);
  });

  document.querySelectorAll('.guide-selector').forEach(guide => {
    const choices = guide.querySelector('.guide-choices');
    const buttons = [...choices.querySelectorAll('[data-topic]')];
    const panels = [...guide.querySelectorAll('[data-panel]')];
    choices.setAttribute('role', 'tablist');
    choices.setAttribute('aria-label', 'Choose a guide topic');
    buttons.forEach((button, index) => {
      const panel = panels[index];
      button.id = `guide-${button.dataset.topic}`;
      panel.id = `panel-${panel.dataset.panel}`;
      button.setAttribute('role', 'tab');
      button.setAttribute('aria-controls', panel.id);
      panel.setAttribute('role', 'tabpanel');
      panel.setAttribute('aria-labelledby', button.id);
    });

    function select(index, animate = true) {
      buttons.forEach((button, position) => {
        const selected = position === index;
        button.setAttribute('aria-selected', String(selected));
        button.tabIndex = selected ? 0 : -1;
        panels[position].hidden = !selected;
        panels[position].classList.toggle('is-entering', selected && animate);
      });
    }

    buttons.forEach((button, index) => {
      button.addEventListener('click', () => select(index));
      button.addEventListener('keydown', event => {
        const navigation = {
          ArrowLeft: (index - 1 + buttons.length) % buttons.length,
          ArrowRight: (index + 1) % buttons.length,
          Home: 0,
          End: buttons.length - 1,
        };
        const next = navigation[event.key];
        if (next === undefined) return;
        event.preventDefault();
        select(next);
        buttons[next].focus();
      });
    });
    select(0, false);
  });

  document.querySelectorAll('.n-accordion details').forEach(details => {
    const summary = details.querySelector('summary');
    const body = document.createElement('div');
    body.className = 'answer-body';
    [...details.children].filter(child => child !== summary).forEach(child => body.append(child));
    details.append(body);
    summary.querySelector('span')?.setAttribute('aria-hidden', 'true');
  });
})();
