// =====================================================
// POINT D'ENTRÉE DU SITE DATA-DRIVEN
// Ce fichier lance le rendu immédiatement après le chargement
// des fichiers /data/*.js et avant les scripts historiques des pages.
// =====================================================
if (window.BDE_RENDER_ALL) { window.BDE_RENDER_ALL(); }

(() => {
  const root = document.documentElement;
  const nav = document.querySelector('#nav');
  const menu = document.querySelector('#navLinks');
  const burger = document.querySelector('#navBurger');
  const ticket = document.querySelector('#ticketModal');
  const languageButton = document.querySelector('#langToggle');
  const narrowNav = matchMedia('(max-width: 900px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const languageKey = 'bde-lang';

  function showPageArrival() {
    if (reducedMotion.matches || !document.referrer) return;
    const previous = new URL(document.referrer);
    if (previous.origin === location.origin && previous.pathname !== location.pathname) {
      document.querySelector('main')?.classList.add('page-arrival');
    }
  }

  showPageArrival();
  window.addEventListener('pagereveal', event => {
    if (event.viewTransition) document.querySelector('main')?.classList.remove('page-arrival');
  }, { once: true });

  function setMenu(open) {
    burger.classList.toggle('open', open);
    menu.classList.toggle('open', open);
    burger.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('menu-open', open);
  }

  function applyLanguage(language) {
    root.lang = language;
    if (languageButton) {
      languageButton.textContent = language === 'en' ? 'FR' : 'EN';
      languageButton.setAttribute('aria-label', language === 'en' ? 'Afficher le site en français' : 'View the site in English');
    }
    document.querySelectorAll('[data-fr]').forEach(element => {
      const translation = element.dataset[language];
      if (translation && element.innerHTML !== translation) element.innerHTML = translation;
    });
    document.querySelectorAll('[data-label-fr]').forEach(element => {
      element.setAttribute('aria-label', language === 'en' ? element.dataset.labelEn : element.dataset.labelFr);
    });
  }

  function setupModal(dialog) {
    let returnFocus;
    document.querySelectorAll(`[aria-controls="${dialog.id}"]`).forEach(trigger => {
      trigger.addEventListener('click', event => {
        event.preventDefault();
        returnFocus = menu?.classList.contains('open') ? burger : trigger;
        if (!dialog.open) dialog.showModal();
      });
    });
    dialog.addEventListener('click', event => {
      if (event.target === dialog || event.target.closest('.modal-close')) dialog.close();
    });
    dialog.addEventListener('close', () => returnFocus?.focus());
  }

  function followEventIndex() {
    const index = document.querySelector('.event-index');
    if (!index) return;
    const links = [...index.querySelectorAll('a')];
    if (!links.length) return;
    const sections = links.map(link => document.getElementById(link.hash.slice(1)));
    let current = -1;
    const update = () => {
      const threshold = index.getBoundingClientRect().bottom + 24;
      const next = Math.max(0, sections.findLastIndex(section => section?.getBoundingClientRect().top <= threshold));
      if (next === current) return;
      links[current]?.removeAttribute('aria-current');
      links[next].setAttribute('aria-current', 'location');
      current = next;
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    const measure = () => root.style.setProperty('--event-index-height', `${index.offsetHeight}px`);
    measure();
    if ('ResizeObserver' in window) new ResizeObserver(measure).observe(index);
  }

  // Les décalages des photos suivent la position réelle, à une cadence
  // maximale d'une image par rafraîchissement. Les éléments hors écran ne travaillent pas.
  function startDepth() {
    if (!('IntersectionObserver' in window) || !CSS.supports('translate', '0 1px')) return;

    const scenes = [
      { frame: '#hero', foreground: '.hero-lockup, .hero-meta, .hero-facts', layers: [['.hero-picture img', .27, 148], ['.hero-content', .034, 20]] },
      { frame: '.show-hero', layers: [['.nuits-hero-bg img, .hwd-hero-bg img', .22, 114]] },
      { frame: '.partner-opening', layers: [['.partner-opening-gala', .14, 68], ['.partner-opening-croisette', -.10, 48]] },
      { frame: '.gallery-hero', layers: [['.gallery-hero-bg', .20, 106]] },
      { frame: '.photo-full', layers: [['img', .09, 46]], centre: true },
      { frame: '.offer-media', layers: [['img', .08, 36]], centre: true },
      { frame: '.spotlight', layers: [['.spotlight-photo--poster', .07, 24]], centre: true }
    ].flatMap(profile => [...document.querySelectorAll(profile.frame)].map(frame => ({
      frame,
      centre: profile.centre,
      foreground: profile.foreground ? [...frame.querySelectorAll(profile.foreground)] : [],
      layers: profile.layers.map(([selector, rate, limit]) => ({ node: frame.querySelector(selector), rate, limit }))
        .filter(layer => layer.node)
    }))).filter(scene => scene.layers.length);

    if (!scenes.length) return;

    const byFrame = new Map(scenes.map(scene => [scene.frame, scene]));
    const visible = new Set();
    let animation = 0;
    const compactScreen = matchMedia('(max-width: 680px), (max-height: 520px)');

    function draw() {
      animation = 0;
      if (reducedMotion.matches) return;
      const viewport = window.innerHeight;
      const intensity = compactScreen.matches ? .52 : 1;
      const headerBottom = nav?.offsetHeight || 0;
      const measurements = [...visible].map(scene => ({
        scene,
        rect: scene.frame.getBoundingClientRect(),
        foreground: scene.foreground.map(node => [node, node.getBoundingClientRect().top])
      }));
      for (const { scene, rect, foreground } of measurements) {
        for (const [node, top] of foreground) {
          const opacity = Math.max(0, Math.min(1, (top - headerBottom) / (intensity < 1 ? 64 : 108)));
          node.style.setProperty('--hero-retreat', opacity.toFixed(3));
        }
        const distance = scene.centre ? (viewport - rect.height) / 2 - rect.top : Math.max(0, -rect.top);
        for (const { node, rate, limit } of scene.layers) {
          const cap = Math.min(limit, rect.height * (scene.centre ? .095 : .22));
          const offset = Math.max(-cap, Math.min(cap, rate * distance)) * intensity;
          node.style.setProperty('--depth-y', `${offset.toFixed(1)}px`);
        }
      }
    }

    function queue() {
      if (visible.size && !animation) animation = requestAnimationFrame(draw);
    }

    const observer = new IntersectionObserver(entries => {
      if (reducedMotion.matches) return;
      for (const entry of entries) {
        const scene = byFrame.get(entry.target);
        if (entry.isIntersecting) visible.add(scene);
        else visible.delete(scene);
      }
      queue();
    }, { rootMargin: '48px 0px' });

    function refresh() {
      observer.disconnect();
      visible.clear();
      if (animation) cancelAnimationFrame(animation);
      animation = 0;
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      for (const scene of scenes) {
        scene.frame.classList.toggle('depth-scene', !reducedMotion.matches);
        for (const node of scene.foreground) node.style.removeProperty('--hero-retreat');
        for (const { node } of scene.layers) {
          node.classList.toggle('depth-layer', !reducedMotion.matches);
          node.style.removeProperty('--depth-y');
        }
        if (!reducedMotion.matches) observer.observe(scene.frame);
      }
      if (reducedMotion.matches) return;
      window.addEventListener('scroll', queue, { passive: true });
      window.addEventListener('resize', queue, { passive: true });
    }

    reducedMotion.addEventListener('change', refresh);
    refresh();
  }

  function start() {
    if (burger && menu) {
      burger.addEventListener('click', () => setMenu(!menu.classList.contains('open')));
      menu.addEventListener('click', event => {
        if (event.target.closest('a')) setMenu(false);
      });
      narrowNav.addEventListener('change', () => setMenu(false));
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && menu.classList.contains('open')) {
          setMenu(false);
          burger.focus();
        }
      });
    }

    if (nav) {
      const hero = document.getElementById('hero');
      const updateNav = () => {
        const pastHero = hero ? hero.getBoundingClientRect().bottom <= nav.offsetHeight : window.scrollY > 40;
        nav.classList.toggle('scrolled', pastHero);
      };
      updateNav();
      window.addEventListener('scroll', updateNav, { passive: true });
      if (hero) window.addEventListener('resize', updateNav, { passive: true });
    }

    if (ticket) setupModal(ticket);
    window.BDE_INIT_GALLERY?.();
    window.BDE_INIT_MARQUEES?.();
    startDepth();
    const albums = document.querySelector('#photosModal');
    if (albums) setupModal(albums);

    if ('IntersectionObserver' in window && !reducedMotion.matches) {
      const frames = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          if (entry.target.hasAttribute('data-programme-entry')) {
            entry.target.classList.add('programme-entered');
            frames.unobserve(entry.target);
            return;
          }
          if (entry.target.hasAttribute('data-section-seam')) {
            entry.target.classList.add('seam-reached');
            entry.target.querySelector('h2')?.classList.add('seam-title');
            frames.unobserve(entry.target);
            return;
          }
          entry.target.classList.replace('frame-pending', 'frame-reached');
          entry.target.addEventListener('animationend', () => entry.target.classList.remove('frame-reached'), { once: true });
          frames.unobserve(entry.target);
        });
      }, { rootMargin: '0px 0px -9% 0px', threshold: .04 });
      document.querySelectorAll('[data-section-seam], [data-programme-entry]').forEach(seam => frames.observe(seam));
      document.querySelectorAll('[data-frame], .identite-photo, .structure-photo, .artists-carousel, .hwd-identity-photo, .identity-photo, .hwd-lineup-grid, .hwd-galerie-grid, .gallery-year-group .gallery-item:first-child').forEach(frame => {
        if (frame.getBoundingClientRect().top < innerHeight + 30) return;
        frame.classList.add('frame-pending');
        frames.observe(frame);
      });
    }
    followEventIndex();

    let saved;
    try { saved = localStorage.getItem(languageKey) || localStorage.getItem('lang'); } catch { /* Storage can be disabled. */ }
    applyLanguage(saved === 'fr' || saved === 'en' ? saved : /^fr/i.test(navigator.language) ? 'fr' : 'en');
    languageButton?.addEventListener('click', () => {
      const language = root.lang === 'fr' ? 'en' : 'fr';
      applyLanguage(language);
      try { localStorage.setItem(languageKey, language); } catch { /* The current page stays translated. */ }
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
