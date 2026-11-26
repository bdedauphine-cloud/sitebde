// =====================================================
// MOTEUR DE RENDU
// Il lit les attributs data-render dans les pages HTML et injecte les blocs.
// Ne pas modifier pour les mises à jour normales du site.
// =====================================================
(function(){
  function esc(v){return String(v ?? '').replace(/[&<>"']/g, s => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'}[s]));}
  function attrI18n(fr,en){let out=''; if(fr) out += ` data-fr="${esc(fr)}"`; if(en) out += ` data-en="${esc(en)}"`; return out;}
  function events(){return (window.BDE_EVENTS||[]).slice().sort((a,b)=>(a.order||999)-(b.order||999));}
  function imgMarkup(src,alt){return `<img src="${esc(src)}" alt="${esc(alt||'')}" loading="lazy" decoding="async" />`;}
  // Miniature WebP générée pour chaque photo de galerie (voir uploads/*-thumb.webp) —
  // la grille affiche cette version légère, le lightbox et le téléchargement
  // utilisent toujours la photo d'origine en pleine résolution.
  function thumbSrc(src){return src.replace(/\.(jpe?g|png)$/i,'-thumb.webp');}
  function i18nObj(v){
    if(v && typeof v === 'object') return { fr: v.fr || '', en: v.en || '' };
    return { fr: v || '', en: '' };
  }
  function formatEventDate(date,lang){
    if(!date) return '';
    const d = new Date(`${date}T00:00:00`);
    if(Number.isNaN(d.getTime())) return date;
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'fr-FR', { year: 'numeric', month: 'long', day: 'numeric' }).format(d);
  }
  function isPastLabel(label){
    return /^(?:passé(?:e)?s?|past)$/i.test(label.trim());
  }
  function pastStatus(status){
    return isPastLabel(status.fr)||isPastLabel(status.en);
  }
  function isUpcomingDate(days,status){
    return days!==null && days>=0 && !pastStatus(status);
  }
  function eventDateMarkup(e, {announceMissing=true}={}){
    const status=i18nObj(e.statusLabel);
    if(/^passé$/i.test(status.fr.trim())) status.fr='Passée';
    const days=daysUntil(e.date);
    if(!status.fr && !status.en && days!==null && days<0){
      status.fr='Passée';
      status.en='Past';
    }
    const label=i18nObj(e.dateLabel);
    const fr=label.fr||formatEventDate(e.date,'fr')||label.en;
    const en=label.en||formatEventDate(e.date,'en')||label.fr;
    const dateLabel=fr||en;
    const dateClass=isUpcomingDate(days,status) ? 'event-calendar-date event-calendar-date--upcoming' : 'event-calendar-date';
    const date=days!==null
      ? `<time class="${dateClass}" datetime="${esc(e.date)}"${attrI18n(fr,en)}>${esc(dateLabel)}</time>`
      : dateLabel
        ? `<span class="event-calendar-date"${attrI18n(fr,en)}>${esc(dateLabel)}</span>`
        : announceMissing ? '<span class="event-calendar-tba" data-fr="Date à annoncer" data-en="Date to be announced">Date à annoncer</span>' : '';
    const statusText=status.fr||status.en;
    const statusClass=pastStatus(status)
      ? ' event-calendar-status--past'
      : e.statusColor==='red' ? ' event-calendar-status--priority' : '';
    const indicator=statusText?`<span class="event-calendar-status${statusClass}"${attrI18n(status.fr,status.en)}>${esc(statusText)}</span>`:'';
    return date||indicator ? `<div class="event-date">${date}${indicator}</div>` : '';
  }
  const eventPreviews = {
    "uploads/croisette-2025-01.jpg": "uploads/programme-croisette.webp",
    "uploads/begins-2025-04.jpg": "uploads/programme-begins.webp",
    "uploads/wei-2026-07.jpg": "uploads/programme-wei.webp",
    "uploads/DSC05863-scaled.jpg": "uploads/programme-howwedau.webp",
    "uploads/DSC05851-scaled.jpg": "uploads/programme-nuitdauphine.webp",
    "uploads/gala-2026-259.jpg": "uploads/programme-gala.webp",
    "uploads/DSC04433-scaled.jpg": "uploads/programme-dauphinend.webp",
    "uploads/DSC04479-scaled.jpg": "uploads/programme-prixmode.webp"
  };
  function eventHomeRow(e, lead=false){
    const period=e.homePeriodI18n?.fr||e.homePeriod;
    const cover=e.image||e.images?.[0];
    const preview=cover?`<span class="event-row-photo">${imgMarkup(eventPreviews[cover]||cover,'')}</span>`:'';
    const destination=e.showOnEventsPage!==false?`evenements.html#${e.slug}`:e.galleryPage||'evenements.html';
    return `<a href="${esc(destination)}" class="event-row${lead?' event-row--lead':''}">
      ${preview}
      <div class="event-row-title">
        <div class="event-row-name">${esc(e.title)}</div>
        <div class="event-row-meta"${attrI18n(e.homeDescriptionI18n?.fr||e.shortDescription,e.homeDescriptionI18n?.en||'')}>${esc(e.shortDescription)}</div>
      </div>
      ${eventDateMarkup(e)}
      ${period?`<div class="event-row-period"${attrI18n(period,e.homePeriodI18n?.en||'')}>${esc(period)}</div>`:''}
    </a>`;
  }
  function eventIndex(list){
    const links=list.map(e=>`<a href="#${esc(e.slug)}">${esc(e.title)}</a>`).join('');
    return `<div class="event-index" role="navigation" data-label-fr="Accès aux événements" data-label-en="Jump to events"><div class="container event-index-inner">${links}</div></div>`;
  }
  function homeProgramme(){
    const past=[], upcoming=[], undated=[];
    for(const e of events().filter(item=>item.showOnHome!==false)){
      const status=i18nObj(e.statusLabel);
      const ended=(daysUntil(e.date)??0)<0||pastStatus(status);
      (ended?past:daysUntil(e.date)===null?undated:upcoming).push(e);
    }
    const sortDate=(a,b)=>(a.date||'9999').localeCompare(b.date||'9999');
    upcoming.sort(sortDate);
    past.sort((a,b)=>(b.date||'').localeCompare(a.date||''));
    return [[upcoming,'À venir','Upcoming',''],[undated,'Dates à annoncer','Dates to be announced',''],[past,'Éditions passées','Past editions',' programme-group--past']]
      .filter(([list])=>list.length)
      .map(([list,fr,en,modifier])=>{
        const featured=list.length>=3 && (list[0].image||list[0].images?.[0]);
        const rows=featured
          ? `${eventHomeRow(list[0],true)}<div class="programme-following">${list.slice(1).map(item=>eventHomeRow(item)).join('')}</div>`
          : list.map(item=>eventHomeRow(item)).join('');
        return `<section class="programme-group${modifier}" data-programme-entry><h3 class="programme-heading"${attrI18n(fr,en)}>${fr}</h3><div class="programme-rows${featured?' programme-rows--feature':''}">${rows}</div></section>`;
      }).join('');
  }
  function eventDetailSection(e,i,total){
    const imgs=e.images||[];
    const subImgs=imgs.slice(1).map(src=>`<div class="event-gallery-sub-item">${imgMarkup(src,e.title)}</div>`).join('');
    const imgBlock=`<div class="event-photos"><div class="event-img-main" data-frame>${imgMarkup(e.image||imgs[0],e.alt||e.title)}</div>${subImgs?`<div class="event-gallery-sub">${subImgs}</div>`:''}</div>`;
    const tags=e.tags?.length?`<div class="event-tags">${e.tags.map(t=>`<span${t.red?' class="event-tag-priority"':''}${attrI18n(t.i18n?.fr||t.label,t.i18n?.en||'')}>${esc(t.label)}</span>`).join('')}</div>`:'';
    const meta=(e.meta||[]).map(m=>`<div class="event-meta-item"><span class="event-meta-key"${attrI18n(m.keyI18n?.fr||m.key,m.keyI18n?.en||'')}>${esc(m.key)}</span><span class="event-meta-val"${attrI18n(m.valueI18n?.fr||m.value,m.valueI18n?.en||'')}>${esc(m.value)}</span></div>`).join('');
    const paras=(e.descriptionBlocks||[]).map(p=>`<p class="event-body"${attrI18n(p.i18n?.fr||p.text,p.i18n?.en||'')}>${esc(p.text)}</p>`).join('');
    const artistTags=(e.artists||[]).length?`<div class="artist-lineup">${e.artists.map(a=>`<span class="artist-tag${a.highlight?' highlight':''}">${esc(a.label)}</span>`).join('')}</div>`:'';
    const galleryLabel=e.galleryLabel?.replace(/\s*→\s*$/, '');
    const galleryFr=galleryLabel && galleryLabel!=='Galerie photos des éditions' ? galleryLabel : 'Photos des éditions précédentes';
    const gallery=e.galleryPage?`<a href="${esc(e.galleryPage)}" class="text-link event-gallery-link"${attrI18n(galleryFr,'Photos from past editions')}>${esc(galleryFr)}</a>`:'';
    const dossierLabel=i18nObj(e.dossierLabel);
    const dossier=e.dossierUrl?`<a href="${esc(e.dossierUrl)}" class="text-link event-dossier-link"${e.dossierDownload!==false?' download':''}${attrI18n(dossierLabel.fr||'Dossier à remplir',dossierLabel.en||'Form to complete')}>${esc(dossierLabel.fr||'Dossier à remplir')}</a>`:'';
    const heading=`<div class="event-detail-heading"><h2 class="event-name-big">${esc(e.title)}</h2>${eventDateMarkup(e,{announceMissing:false})}${tags}</div>`;
    const content=`<div class="event-detail-content"><div class="event-meta-list">${meta}</div>${paras}${artistTags}${gallery}${dossier}</div>`;
    return `<section id="${esc(e.slug)}" class="event-section"${i===total-1?' style="border-bottom:none;"':''}><div class="container"><div class="event-detail-grid${e.reverse?' reverse':''}">${heading}${imgBlock}${content}</div></div></section>`;
  }
  function activeArtistCards(){
    return ((window.BDE_ARTISTS||{}).cards||[]).filter(a=>a.active!==false).sort((a,b)=>(a.order||999)-(b.order||999));
  }
  function artistCarousel(){
    return activeArtistCards().map(a=>`<div class="artist-card${a.featured?' artist-card-featured':''}"><img src="${esc(a.image)}" alt="${esc(a.alt||a.name)}" loading="lazy" decoding="async" /><div class="artist-card-overlay"></div><div class="artist-card-info"><div class="artist-card-year">${esc(a.yearEvent)}</div><div class="artist-card-name">${esc(a.name)}</div><div class="artist-card-event">${esc(a.eventText)}</div><div class="artist-card-badge">${esc(a.badge)}</div></div></div>`).join('');
  }
  function artistNames(){
    return ((window.BDE_ARTISTS||{}).textStrip||[])
      .filter(Boolean)
      .map(name=>`<span class="artist-text-item">${esc(name)}<span class="artist-text-sep" aria-hidden="true">·</span></span>`).join('');
  }
  // ── GÉNÉRATIONS ────────────────────────────────────────
  // Mosaïque photo asymétrique par génération, sur la page Notre histoire.
  // Source : data/generations.js. Simple affichage, pas de lightbox ni de
  // téléchargement (contrairement aux galeries d'événements).
  function generationBlock(g){
    const title=i18nObj(g.titleI18n||g.title), period=i18nObj(g.periodI18n||g.period);
    const validSizes=new Set(['large','wide','tall','small']);
    const tiles=(g.images||[]).map(im=>{
      const size=validSizes.has(im.size)?im.size:'small';
      return `<figure class="generation-item size-${size}" data-frame>${imgMarkup(im.src,im.alt)}</figure>`;
    }).join('');
    return `<div class="generation-block"><div class="generation-block-header"><h3 class="generation-block-title"${attrI18n(title.fr,title.en)}>${esc(g.title)}</h3>${g.period?`<div class="generation-block-period"${attrI18n(period.fr,period.en)}>${esc(g.period)}</div>`:''}</div><div class="generation-grid${g.images.length===2?' generation-grid--pair':''}">${tiles}</div></div>`;
  }
  function renderGenerations(){
    // Une génération sans photo (pas encore uploadées) ne s'affiche pas —
    // pas de mosaïque vide en attendant.
    return (window.BDE_GENERATIONS||[]).filter(g=>g.active!==false&&(g.images||[]).length).slice().sort((a,b)=>(a.order||999)-(b.order||999)).map(generationBlock).join('');
  }
  // Sélection figée à l'avance (au lieu d'un tirage aléatoire parmi les
  // galeries complètes) pour pouvoir servir des dérivés WebP allégés,
  // dédiés à ce bandeau — les photos en pleine résolution des pages
  // galeries pesaient plusieurs Mo chacune et ne chargeaient pas de
  // façon fiable sur mobile.
  // w/h = dimensions réelles du fichier -strip.webp (toutes générées à 720px
  // de haut). Indispensable pour que le navigateur réserve la bonne largeur
  // AVANT de charger l'image (loading="lazy") : sans ça, chaque vignette
  // démarre à une largeur par défaut arbitraire tant que la photo n'a pas
  // fini de charger, ce qui donnait des trous noirs entre les photos au fil
  // du scroll tactile sur mobile.
  const HOME_GALLERY_STRIP_IMAGES=[
    {src:'uploads/begins-2025-05-strip.webp',alt:'Begins',w:1082,h:720},
    {src:'uploads/croisette-2025-01-strip.webp',alt:'La Croisette',w:960,h:720},
    {src:'uploads/gala-2026-259-strip.webp',alt:'Gala Dauphine',w:1080,h:720},
    {src:'uploads/gala-2026-338-strip.webp',alt:'Gala Dauphine 2026 — photo 52',w:1080,h:720},
    {src:'uploads/croisette-2026-71-strip.webp',alt:'La Croisette 2026 — photo 71',w:960,h:720},
    {src:'uploads/croisette-2025-extra-12-strip.webp',alt:'La Croisette 2025 — photo 12',w:960,h:720},
    {src:'uploads/croisette-2026-79-strip.webp',alt:'La Croisette 2026 — photo 79',w:960,h:720},
    {src:'uploads/gala-2026-4-strip.webp',alt:'Gala Dauphine 2026 — photo 2',w:1080,h:720},
    {src:'uploads/begins-2025-extra-33-strip.webp',alt:'Begins 2025 — photo 33',w:1082,h:720},
    {src:'uploads/croisette-2026-19-strip.webp',alt:'La Croisette 2026 — photo 19',w:960,h:720},
    {src:'uploads/croisette-2025-02-strip.webp',alt:'La Croisette 2025 — photo 2',w:960,h:720},
    {src:'uploads/gala-2026-236-strip.webp',alt:'Gala Dauphine 2026 — photo 42',w:1080,h:720},
    {src:'uploads/croisette-2026-50-strip.webp',alt:'La Croisette 2026 — photo 50',w:960,h:720},
    {src:'uploads/begins-2025-extra-26-strip.webp',alt:'Begins 2025 — photo 26',w:1082,h:720},
    {src:'uploads/begins-2025-extra-05-strip.webp',alt:'Begins 2025 — photo 5',w:1082,h:720},
    {src:'uploads/croisette-2025-extra-03-strip.webp',alt:'La Croisette 2025 — photo 3',w:960,h:720},
    {src:'uploads/gala-2026-42-strip.webp',alt:'Gala Dauphine 2026 — photo 13',w:1080,h:720},
    {src:'uploads/begins-2025-01-strip.webp',alt:'Begins 2025 — photo 3',w:1082,h:720}
  ];
  function homeGalleryStrip(){
    // Pas de loading="lazy" ici : contrairement aux vraies galeries (jusqu'à
    // 100+ photos), cette sélection est fixe et pèse ~750 Ko pour les 18
    // vignettes réunies — aussi léger qu'une seule photo de hero. En lazy,
    // chaque vignette ne démarre son téléchargement qu'au moment où le
    // scroll tactile l'approche, ce qui perd la course contre un swipe
    // rapide sur mobile et donne un trou visible le temps que la photo
    // arrive. En les chargeant toutes dès l'affichage de la page, elles
    // sont déjà prêtes quand l'utilisateur atteint le bandeau.
    return HOME_GALLERY_STRIP_IMAGES.map(im=>`<div class="galerie-strip-item"><img src="${esc(im.src)}" alt="${esc(im.alt||'')}" width="${im.w}" height="${im.h}" decoding="async" /></div>`).join('');
  }
  function renderGallery(el){
    const slug=el.dataset.gallerySlug;
    const g=(window.BDE_GALLERIES||[]).find(x=>x.slug===slug);
    if(!g) return;
    const tagFilter=el.dataset.galleryTag;
    const tagExclude=el.dataset.galleryTagExclude;
    let images=g.images||[];
    if(tagFilter) images=images.filter(im=>im.tag===tagFilter);
    else if(tagExclude) images=images.filter(im=>im.tag!==tagExclude);
    el.innerHTML=images.map(im=>{
      const hasCaption=Boolean(im.tag||im.caption);
      const caption=hasCaption?`<div class="gallery-item-caption"><div class="caption-tag gallery-caption-tag"${attrI18n(im.tagI18n?.fr||im.tag,im.tagI18n?.en||'')}>${esc(im.tag)}</div><p class="gallery-caption-text"${attrI18n(im.captionI18n?.fr||im.caption,im.captionI18n?.en||'')}>${esc(im.caption)}</p></div>`:'';
      return `<div class="gallery-item" data-src="${esc(im.src)}" data-caption="${esc(im.caption)}"><img src="${esc(thumbSrc(im.src))}" alt="${esc(im.alt)}" loading="lazy" decoding="async" />${caption}</div>`;
    }).join('');
  }

  // ── AFFICHE ────────────────────────────────────────────────────
  // Détermine quel événement doit voir son affiche présentée, et construit
  // le contenu du <dialog>. La logique de fenêtre (J-14) vit ici parce
  // qu'elle croise BDE_EVENTS et BDE_SITE ; le comportement (ouverture,
  // animation, mémoire de session) vit dans js/affiche.js.
  function afficheConfig(){
    const c=(window.BDE_SITE||{}).affiche||{};
    return {
      active: c.active!==false,
      daysBefore: c.daysBefore||14,
      frequency: c.frequency||'session',
      pages: c.pages||'toutes',
      delayMs: typeof c.delayMs==='number'?c.delayMs:700
    };
  }
  const parisDate = new Intl.DateTimeFormat('sv-SE',{timeZone:'Europe/Paris',year:'numeric',month:'2-digit',day:'2-digit'});
  function daysUntil(date){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date||'')) return null;
    const d=new Date(`${date}T00:00:00Z`);
    if(Number.isNaN(d.getTime()) || d.toISOString().slice(0,10)!==date) return null;
    const today=Date.parse(`${parisDate.format(new Date())}T00:00:00Z`);
    return (d.getTime()-today)/86400000;
  }
  // L'événement retenu : un « OUI » forcé d'abord, sinon le plus proche
  // dont la fenêtre d'affichage est ouverte. Sans image, pas d'affiche.
  function afficheEvent(){
    const cfg=afficheConfig();
    if(!cfg.active) return null;
    const eligible=(window.BDE_EVENTS||[]).filter(e=>{
      const a=e.affiche||{};
      if(!a.image) return false;
      const mode=String(a.mode||'AUTO').toUpperCase();
      if(mode==='NON') return false;
      if(mode==='OUI') return true;
      const d=daysUntil(e.date);
      return isUpcomingDate(d,i18nObj(e.statusLabel)) && d<=(a.daysBefore||cfg.daysBefore);
    });
    const forced=e=>String((e.affiche||{}).mode||'').toUpperCase()==='OUI'?0:1;
    eligible.sort((a,b)=>{
      if(forced(a)!==forced(b)) return forced(a)-forced(b);
      const da=daysUntil(a.date), db=daysUntil(b.date);
      if(da===null) return 1;
      if(db===null) return -1;
      return da-db;
    });
    return eligible[0]||null;
  }
  // Le prochain événement daté, quelle que soit la fenêtre — sert au modal
  // Billets pour qu'il ne devienne jamais obsolète.
  function nextDatedEvent(){
    return (window.BDE_EVENTS||[])
      .filter(e=>isUpcomingDate(daysUntil(e.date),i18nObj(e.statusLabel)))
      .sort((a,b)=>daysUntil(a.date)-daysUntil(b.date))[0]||null;
  }
  function afficheCountdown(e,lang){
    const d=daysUntil(e.date);
    if(!isUpcomingDate(d,i18nObj(e.statusLabel))) return '';
    if(d===0) return lang==='en'?'Tonight':"C'est ce soir";
    if(d===1) return lang==='en'?'Tomorrow':'Demain';
    return lang==='en'?`In ${d} days`:`Dans ${d} jours`;
  }
  // <picture> AVIF/WebP quand les variantes existent (make_affiche.py),
  // sinon simple <img>. Pas de fetchpriority : l'affiche ne doit pas
  // concurrencer l'image LCP du hero ; js/affiche.js la précharge et
  // attend son décodage avant d'ouvrir.
  function afficheImage(a,title,sizes){
    const alt=a.alt||title;
    // On n'annonce que les largeurs réellement présentes : make_affiche.py
    // ne génère pas une variante plus large que l'image d'origine, et une
    // entrée srcset qui pointe vers un fichier absent casse l'affichage.
    // RATIO porte les dimensions réelles de l'image (ex. 1179/1462) : elles
    // servent aussi à savoir quelles variantes make_affiche.py a pu créer,
    // puisqu'il n'en génère jamais de plus large que l'original. Sans cette
    // information, on sert l'image simple plutôt que d'annoncer des
    // fichiers qui n'existent peut-être pas.
    const intrinsic=parseInt(String(a.ratio||'').split('/')[0],10);
    const widths=intrinsic>320?[640,960,1536].filter(w=>w<=intrinsic):[];
    if(a.responsive && widths.length){
      const base=String(a.image).replace(/\.[a-z0-9]+$/i,'');
      const set=ext=>widths.map(w=>`${esc(base)}-${w}.${ext} ${w}w`).join(', ');
      return `<picture><source type="image/avif" srcset="${set('avif')}" sizes="${sizes}"><source type="image/webp" srcset="${set('webp')}" sizes="${sizes}"><img src="${esc(a.image)}" alt="${esc(alt)}" decoding="async" /></picture>`;
    }
    return `<img src="${esc(a.image)}" alt="${esc(alt)}" decoding="async" />`;
  }
  function featuredHomeEvent(){
    return events().filter(e=>e.showOnHome!==false && isUpcomingDate(daysUntil(e.date),i18nObj(e.statusLabel)))
      .sort((a,b)=>a.date.localeCompare(b.date))[0]||null;
  }
  function eventSpotlight(){
    const e=featuredHomeEvent();
    if(!e) return '';
    const a=e.affiche||{};
    const title=i18nObj(a.title), text=i18nObj(a.text);
    const fr=title.fr||e.title, en=title.en||e.title;
    const descriptionFr=text.fr||text.en;
    const descriptionEn=text.en||descriptionFr;
    const details=e.showOnEventsPage!==false?`evenements.html#${e.slug}`:e.galleryPage||'evenements.html';
    const link=a.ctaUrl||e.ticketUrl;
    const venue=e.venue||e.place;
    const cover=e.image||e.images?.[0];
    const artwork=a.image?afficheImage(a,fr,'(min-width: 900px) 420px, (min-width: 620px) 45vw, 88vw')
      :cover?imgMarkup(eventPreviews[cover]||cover,e.alt||fr):'';
    const soon=daysUntil(e.date)<=(a.daysBefore||afficheConfig().daysBefore);
    const countdownFr=soon?afficheCountdown(e,'fr'):'', countdownEn=soon?afficheCountdown(e,'en'):'';
    const dossierLabel=i18nObj(e.dossierLabel);
    const popup=afficheEvent()?.slug===e.slug;
    return `<section class="spotlight${artwork?'':' spotlight--text-only'}" id="prochain-evenement" aria-labelledby="spotlight-title" data-section-seam>
      <div class="container spotlight-inner">
        <div class="spotlight-content">
          <div class="spotlight-kicker"><span data-fr="Prochain événement" data-en="Next event">Prochain événement</span>${countdownFr?`<span class="spotlight-countdown"${attrI18n(countdownFr,countdownEn)}>${esc(countdownFr)}</span>`:''}</div>
          <h2 class="title-lg" id="spotlight-title"${attrI18n(fr,en)}>${esc(fr)}</h2>
          ${eventDateMarkup(e)}
          ${venue?`<p class="spotlight-venue">${esc(venue)}</p>`:''}
          ${descriptionFr?`<p class="body-md"${attrI18n(descriptionFr,descriptionEn)}>${esc(descriptionFr)}</p>`:''}
          <div class="spotlight-actions">
            ${link?`<a class="spotlight-primary" href="${esc(link)}" target="_blank" rel="noopener" data-fr="Billetterie" data-en="Tickets">Billetterie</a>`:''}
            <a class="btn${link?'':' spotlight-primary'}" href="${esc(details)}" data-fr="Voir l’événement" data-en="Event details">Voir l’événement</a>
            ${e.dossierUrl?`<a class="btn" href="${esc(e.dossierUrl)}"${e.dossierDownload!==false?' download':''}${attrI18n(dossierLabel.fr||'Télécharger le dossier',dossierLabel.en||'Download the form')}>${esc(dossierLabel.fr||'Télécharger le dossier')}</a>`:''}
            ${popup?'<button type="button" class="btn" data-affiche-open aria-controls="afficheModal" aria-haspopup="dialog" data-fr="Afficher l’annonce" data-en="View the announcement">Afficher l’annonce</button>':''}
          </div>
        </div>
        ${artwork?`<div class="spotlight-photo${a.image?' spotlight-photo--poster':''}" data-frame>${artwork}</div>`:''}
      </div>
    </section>`;
  }
  function afficheContent(){
    const e=afficheEvent();
    if(!e) return '';
    const a=e.affiche||{}, site=window.BDE_SITE||{}, t=site.ticket||{};
    const titleI=i18nObj(a.title), textI=i18nObj(a.text), ctaI=i18nObj(a.ctaLabel), dossierCtaI=i18nObj(a.dossierCtaLabel), eligibilityI=i18nObj(a.eligibilityNote);
    const titleFr=titleI.fr||e.title, titleEn=titleI.en||e.title;
    const venue=e.venue||e.place||'';
    const textFr=esc(textI.fr||venue);
    const textEn=esc(textI.en||venue||textI.fr);
    const ticketUrl=a.ctaUrl||e.ticketUrl;
    const ctaFr=ticketUrl?(ctaI.fr||t.buttonLabel||'Réserver sur Shotgun'):'Voir l’événement';
    const ctaEn=ticketUrl?(ctaI.en||t.buttonLabelEn||'Book on Shotgun'):'Event details';
    const url=ticketUrl||`evenements.html#${e.slug}`;
    const dossierUrl=e.dossierUrl||'';
    const dossierCtaFr=dossierCtaI.fr||'Télécharger le dossier';
    const dossierCtaEn=dossierCtaI.en||'Download the form';
    const eligibilityFr=eligibilityI.fr||'';
    const eligibilityEn=eligibilityI.en||'';
    const cdFr=afficheCountdown(e,'fr'), cdEn=afficheCountdown(e,'en');
    return `<div class="affiche-sheet">
      <button type="button" class="affiche-close" data-affiche-close aria-label="Fermer" data-label-fr="Fermer" data-label-en="Close">×</button>
      <div class="affiche-grid">
        <div class="affiche-poster">${afficheImage(a,e.title,'(min-width: 900px) 172px, (min-width: 621px) 118px, 26vw')}</div>
        <div class="affiche-panel">
          <h2 class="affiche-title" id="afficheTitle"${attrI18n(titleFr,titleEn)}>${esc(titleFr)}</h2>
          ${eventDateMarkup(e)}
          ${textFr?`<div class="affiche-text"${attrI18n(textFr,textEn)}>${textFr}</div>`:''}
          ${eligibilityFr?`<p class="affiche-eligibility"${attrI18n(eligibilityFr,eligibilityEn)}>${esc(eligibilityFr)}</p>`:''}
          ${cdFr?`<div class="affiche-countdown"${attrI18n(cdFr,cdEn)}>${esc(cdFr)}</div>`:''}
          <div class="affiche-actions">
            <a class="affiche-cta btn" href="${esc(url)}"${ticketUrl?' target="_blank" rel="noopener"':''}${attrI18n(ctaFr,ctaEn)}>${esc(ctaFr)}</a>
            ${dossierUrl?`<a class="affiche-dossier-cta btn" href="${esc(dossierUrl)}"${e.dossierDownload!==false?' download':''}${attrI18n(dossierCtaFr,dossierCtaEn)}>${esc(dossierCtaFr)}</a>`:''}
          </div>
        </div>
      </div>
    </div>`;
  }
  window.BDE_AFFICHE={config:afficheConfig, event:afficheEvent, nextDatedEvent, daysUntil, dateMarkup:eventDateMarkup};
  window.BDE_RENDER_ALL=function(){
    document.querySelectorAll('[data-render="nav"]').forEach(el=>{el.innerHTML=window.BDEComponents.nav();});
    document.querySelectorAll('[data-render="footer"]').forEach(el=>{el.innerHTML=window.BDEComponents.footer();});
    document.querySelectorAll('[data-render="linkedin-contact"]').forEach(el=>{el.innerHTML=window.BDEComponents.linkedinContact();});
    document.querySelectorAll('[data-render="ticket-modal"]').forEach(el=>{el.innerHTML=window.BDEComponents.ticketModal();});
    document.querySelectorAll('[data-render="sponsors-marquee"]').forEach(el=>{el.outerHTML=window.BDEComponents.sponsorsMarquee();});
    document.querySelectorAll('[data-render="sponsor-cards"]').forEach(el=>{el.innerHTML=window.BDEComponents.sponsorCards();});
    document.querySelectorAll('[data-render="home-events"]').forEach(el=>{el.innerHTML=homeProgramme();});
    document.querySelectorAll('[data-render="home-spotlight"]').forEach(el=>{
      const spotlight=eventSpotlight();
      el.outerHTML=spotlight;
      if(spotlight) document.querySelector('.hero-primary')?.setAttribute('href','#prochain-evenement');
    });
    document.querySelectorAll('[data-render="events-index"]').forEach(el=>{el.outerHTML=eventIndex(events().filter(e=>e.showOnEventsPage!==false));});
    document.querySelectorAll('[data-render="events-page"]').forEach(el=>{const list=events().filter(e=>e.showOnEventsPage!==false); el.outerHTML=list.map(eventDetailSection).join('');});
    document.querySelectorAll('[data-render="artists-carousel"]').forEach(el=>{el.innerHTML=artistCarousel();});
    document.querySelectorAll('[data-render="artists-text-strip"]').forEach(el=>{
      const names=artistNames();
      if(names) el.innerHTML=names;
      else el.parentElement.hidden=true;
    });
    document.querySelectorAll('[data-render="home-gallery-strip"]').forEach(el=>{el.innerHTML=homeGalleryStrip();});
    document.querySelectorAll('[data-render="generations"]').forEach(el=>{
      const html=renderGenerations();
      el.innerHTML=html;
      const section=el.closest('section');
      if(section) section.hidden=!html;
    });
    document.querySelectorAll('[data-render="gallery-masonry"]').forEach(renderGallery);
    document.querySelectorAll('[data-render="affiche"]').forEach(el=>{el.innerHTML=afficheContent();});
  };
})();
