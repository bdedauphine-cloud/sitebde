// Visionneuse commune aux galeries d’événements.
window.BDE_INIT_GALLERY = function () {
  const albumTrigger = document.querySelector('[data-album-trigger]');
  const albumChoice = document.querySelector('#photosModal .modal-shotgun-btn');
  const slug = document.querySelector('[data-gallery-slug]')?.dataset.gallerySlug;
  const albumUrl = (window.BDE_GALLERIES || []).find(gallery => gallery.slug === slug)?.googlePhotosUrl || '';
  if (albumTrigger && albumChoice && /^https:\/\/(photos\.google\.com|photos\.app\.goo\.gl)\/[^/?#\s]+/i.test(albumUrl)) {
    albumChoice.href = albumUrl;
    albumTrigger.href = '#photosModal';
    albumTrigger.setAttribute('aria-controls', 'photosModal');
    albumTrigger.setAttribute('aria-haspopup', 'dialog');
    albumTrigger.dataset.fr = 'Ouvrir l’album Google Photos';
    albumTrigger.dataset.en = 'Open the Google Photos album';
  }

  const photos = [...document.querySelectorAll('.gallery-masonry .gallery-item')];
  if (!photos.length) return;

  const viewer = document.createElement('dialog');
  viewer.className = 'photo-viewer';
  viewer.dataset.labelFr = 'Visionneuse de photos';
  viewer.dataset.labelEn = 'Photo viewer';
  viewer.innerHTML = `
    <a class="photo-download text-link" download data-fr="Télécharger" data-en="Download">Télécharger</a>
    <button class="photo-close" type="button" autofocus data-label-fr="Fermer" data-label-en="Close">×</button>
    <button class="photo-prev" type="button" data-label-fr="Photo précédente" data-label-en="Previous photo">‹</button>
    <figure class="photo-stage">
      <img alt="">
      <figcaption><span class="photo-caption"></span><span class="photo-count" aria-live="polite"></span></figcaption>
    </figure>
    <button class="photo-next" type="button" data-label-fr="Photo suivante" data-label-en="Next photo">›</button>`;
  document.body.append(viewer);

  const image = viewer.querySelector('img');
  const download = viewer.querySelector('.photo-download');
  const caption = viewer.querySelector('.photo-caption');
  const count = viewer.querySelector('.photo-count');
  const previous = viewer.querySelector('.photo-prev');
  const next = viewer.querySelector('.photo-next');
  const close = viewer.querySelector('.photo-close');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let current = 0;
  let opener;
  let motion;
  let pictureChange = 0;

  function show(index) {
    current = (index + photos.length) % photos.length;
    const item = photos[current];
    const thumbnail = item.querySelector('img');
    const original = item.dataset.src || thumbnail.getAttribute('src');
    image.alt = thumbnail.alt;
    image.src = original;
    download.href = original;
    caption.textContent = item.querySelector('.gallery-item-caption p')?.textContent || item.dataset.caption || '';
    count.textContent = `${current + 1} / ${photos.length}`;
  }

  async function openFrom(item, index) {
    opener = item;
    show(index);
    if (viewer.open) return;
    const animate = !reducedMotion.matches && typeof image.animate === 'function';
    const change = ++pictureChange;
    const from = item.querySelector('img').getBoundingClientRect();
    if (animate) image.style.opacity = '0';
    viewer.showModal();
    if (!animate) return;

    try {
      await image.decode();
      if (!viewer.open || change !== pictureChange) return;
      const to = image.getBoundingClientRect();
      if (!to.width || !to.height || !from.width || reducedMotion.matches) return;
      const x = from.left + from.width / 2 - to.left - to.width / 2;
      const y = from.top + from.height / 2 - to.top - to.height / 2;
      motion = image.animate([
        { transform: `translate(${x}px, ${y}px) scale(${from.width / to.width}, ${from.height / to.height})`, opacity: .8 },
        { transform: 'none', opacity: 1 }
      ], { duration: 340, easing: 'cubic-bezier(.22,.8,.24,1)' });
    } catch { /* Keep the browser’s image fallback if the file cannot decode. */ }
    finally { if (change === pictureChange) image.style.removeProperty('opacity'); }
  }

  function step(direction) {
    ++pictureChange;
    motion?.cancel();
    image.style.removeProperty('opacity');
    show(current + direction);
    if (!reducedMotion.matches && typeof image.animate === 'function') {
      motion = image.animate([
        { opacity: .45, transform: `translateX(${direction * 11}px)` },
        { opacity: 1, transform: 'none' }
      ], { duration: 200, easing: 'ease-out' });
    }
  }

  photos.forEach((item, index) => {
    const thumbnail = item.querySelector('img');
    item.tabIndex = 0;
    item.setAttribute('role', 'button');
    item.setAttribute('aria-haspopup', 'dialog');
    item.dataset.labelFr = thumbnail.alt || `Ouvrir la photo ${index + 1}`;
    item.dataset.labelEn = thumbnail.alt || `Open photo ${index + 1}`;
    item.addEventListener('click', () => openFrom(item, index));
    item.addEventListener('keydown', event => {
      if (!['Enter', ' '].includes(event.key)) return;
      event.preventDefault();
      item.click();
    });
  });

  previous.hidden = next.hidden = photos.length < 2;
  previous.addEventListener('click', () => step(-1));
  next.addEventListener('click', () => step(1));
  close.addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
  viewer.addEventListener('close', () => {
    ++pictureChange;
    motion?.cancel();
    image.style.removeProperty('opacity');
    opener?.focus({ preventScroll: true });
  });
  viewer.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      step(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
};
