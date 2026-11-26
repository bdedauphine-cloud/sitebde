// Boucles de l’accueil. Les bandes qui tiennent à l’écran restent immobiles.
window.BDE_INIT_MARQUEES = function () {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const strips = [
    ['.artists-carousel', '.artists-carousel-track', 47, 'Artistes', 'Artists'],
    ['.artists-text-strip', '.artists-text-track', 43, 'Noms des artistes', 'Artist names'],
    ['#galerie-band', '.galerie-strip', 36, 'Photos', 'Photos'],
    ['.sponsors-marquee', '.sponsors-track', 33, 'Partenaires', 'Partners']
  ];

  for (const [outer, inner, speed, nameFr, nameEn] of strips) {
    const viewport = document.querySelector(outer);
    const track = viewport?.querySelector(inner);
    if (!track?.children.length) continue;

    const group = document.createElement('div');
    group.className = 'marquee-group';
    group.append(...track.children);
    track.append(group);
    track.classList.add('marquee-track');
    viewport.classList.add('marquee-viewport');

    const copies = group.cloneNode(true);
    copies.setAttribute('aria-hidden', 'true');
    copies.querySelectorAll('a').forEach(link => { link.tabIndex = -1; });

    const controls = document.createElement('div');
    controls.className = 'marquee-controls';
    controls.hidden = true;
    const toggle = document.createElement('button');
    toggle.type = 'button';
    controls.append(toggle);
    viewport.after(controls);

    let running = false;
    let visible = false;
    let paused = false;
    let pointerOver = false;
    let touchUntil = 0;
    let frame = 0;
    let position = 0;
    let last = 0;
    let length = 0;

    function updateLabel() {
      toggle.dataset.fr = paused ? 'Reprendre' : 'Pause';
      toggle.dataset.en = paused ? 'Resume' : 'Pause';
      toggle.dataset.labelFr = `${toggle.dataset.fr} · ${nameFr}`;
      toggle.dataset.labelEn = `${toggle.dataset.en} · ${nameEn}`;
      const english = document.documentElement.lang === 'en';
      toggle.textContent = english ? toggle.dataset.en : toggle.dataset.fr;
      toggle.setAttribute('aria-label', english ? toggle.dataset.labelEn : toggle.dataset.labelFr);
    }

    function move(now) {
      frame = 0;
      if (!running || !visible) return;
      if (paused || pointerOver || viewport.contains(document.activeElement) || now < touchUntil) {
        position = viewport.scrollLeft;
      } else if (last) {
        position = (position + speed * Math.min(48, now - last) / 1000) % length;
        viewport.scrollLeft = position;
      }
      last = now;
      frame = requestAnimationFrame(move);
    }

    function refresh() {
      length = group.getBoundingClientRect().width;
      running = !reduce.matches && length > viewport.clientWidth + 1;
      viewport.classList.toggle('marquee-loop', running);
      controls.hidden = !running;
      if (running && !copies.parentElement) track.append(copies);
      if (!running && copies.parentElement) {
        copies.remove();
        position = viewport.scrollLeft;
      }
      if (running && visible && !frame) {
        last = 0;
        frame = requestAnimationFrame(move);
      }
    }

    toggle.addEventListener('click', () => { paused = !paused; updateLabel(); });
    viewport.addEventListener('pointerenter', event => { pointerOver = event.pointerType === 'mouse'; });
    viewport.addEventListener('pointerleave', () => { pointerOver = false; });
    viewport.addEventListener('pointerdown', event => { if (event.pointerType === 'touch') touchUntil = performance.now() + 2800; }, { passive: true });
    reduce.addEventListener('change', refresh);
    if ('ResizeObserver' in window) {
      const resize = new ResizeObserver(refresh);
      resize.observe(viewport);
      resize.observe(group);
    } else window.addEventListener('resize', refresh, { passive: true });
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; refresh(); }).observe(viewport);
    } else visible = true;
    updateLabel();
    refresh();
  }
};
