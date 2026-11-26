// Affiche du prochain événement. Le contenu et les règles d'affichage viennent des données du BDE.
(() => {
  const dialog = document.getElementById('afficheModal');
  const config = window.BDE_AFFICHE?.config();
  const event = window.BDE_AFFICHE?.event();
  if (!dialog?.querySelector('.affiche-sheet') || !config?.active || !event) return;

  const closeButton = dialog.querySelector('[data-affiche-close]');
  const key = `bde_affiche_${event.slug}`;
  let opener;
  let dismissed = false;

  function seen(value) {
    if (config.frequency === 'toujours') return false;
    try {
      const storage = config.frequency === 'evenement' ? localStorage : sessionStorage;
      if (value) storage.setItem(key, '1');
      return storage.getItem(key) === '1';
    } catch { return false; }
  }

  function open(trigger, arrival = false) {
    if (trigger) opener = trigger;
    if (!dialog.open) {
      dialog.classList.toggle('affiche-dialog--arrival', arrival);
      dialog.open = true;
    }
    seen(true);
    if (trigger) closeButton.focus({ preventScroll: true });
  }

  function close() {
    if (!dialog.open) return;
    const focusWasInside = dialog.contains(document.activeElement);
    dialog.open = false;
    dismissed = true;
    if (focusWasInside) opener?.focus({ preventScroll: true });
    opener = null;
  }

  closeButton.addEventListener('click', close);
  document.querySelectorAll('[data-affiche-open]').forEach(trigger => {
    trigger.addEventListener('click', () => open(trigger));
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !document.querySelector('dialog:modal')) close();
  });

  const home = !location.pathname.split('/').pop() || location.pathname.endsWith('/index.html');
  if ((config.pages === 'home' && !home) || seen()) return;

  function autoOpen() {
    if (dismissed || dialog.open || seen() || document.querySelector('dialog:modal')) return;
    if (!document.hidden) {
      open(null, home);
      return;
    }
    document.addEventListener('visibilitychange', autoOpen, { once: true });
  }

  setTimeout(async () => {
    const poster = dialog.querySelector('.affiche-poster img');
    await Promise.race([poster?.decode?.().catch(() => {}), new Promise(resolve => setTimeout(resolve, 1600))]);
    autoOpen();
  }, config.delayMs);
})();
