'use strict';
(() => {
  const q = (s, p = document) => p.querySelector(s);
  const qa = (s, p = document) => [...p.querySelectorAll(s)];
  const tr = (en, da) => document.documentElement.lang === 'da' ? da : en;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const label = (node, en, da) => node.setAttribute('aria-label', tr(en, da));
  // Automatic background slideshow. No controls, counters or dots.
  // All local slides have real src attributes, so the browser can preload them.
  const hero = q('.cinematic-hero');
  if (hero) {
    const slides = qa('.hero-slide', hero);
    const interval = 2000;
    let index = 0, timer = null, inView = true;
    const canPlay = () => slides.length > 1 && inView && !document.hidden && !q('dialog[open]');
    const isReady = img => img.complete && img.naturalWidth > 0;
    function activate(target) {
      slides.forEach((img, i) => img.classList.toggle('is-active', i === target));
      index = target;
      hero.dataset.currentSlide = String(target + 1);
    }
    function schedule(delay = interval) {
      clearTimeout(timer);
      if (canPlay()) timer = setTimeout(advance, delay);
    }
    function advance() {
      if (!canPlay()) return;
      // Skip images that failed or are still loading; never block on a promise.
      for (let step = 1; step < slides.length; step++) {
        const target = (index + step) % slides.length;
        if (isReady(slides[target])) {
          activate(target);
          schedule();
          return;
        }
      }
      schedule(800);
    }
    slides.forEach((img, i) => {
      if (!img.getAttribute('src') && img.dataset.slideSrc) img.src = img.dataset.slideSrc;
      img.addEventListener('load', () => {
        if (!isReady(slides[index])) activate(i);
        if (timer === null) schedule();
      });
      img.addEventListener('error', () => {
        if (i === index) {
          const fallback = slides.findIndex(isReady);
          if (fallback >= 0) activate(fallback);
        }
      });
    });
    const updateLabel = () => label(hero, 'Featured photographs', 'Udvalgte fotografier');
    document.addEventListener('visibilitychange', () => schedule());
    window.addEventListener('pageshow', () => schedule());
    document.addEventListener('aunim:language', updateLabel);
    document.addEventListener('aunim:viewer', () => schedule());
    q('#drawer')?.addEventListener('close', () => schedule());
    if ('IntersectionObserver' in window) new IntersectionObserver(entries => {
      inView = entries[0].isIntersecting;
      schedule();
    }, { threshold: .05 }).observe(hero);
    activate(0);
    updateLabel();
    schedule();
  }

  // Immersive story viewer with a filmstrip for the current album.
  const albums = qa('[data-album]'), zooms = qa('[data-zoom]');
  if (!albums.length && !zooms.length) return;
  const box = document.createElement('dialog');
  box.className = 'lightbox album-lightbox story-viewer';
  box.setAttribute('aria-labelledby', 'story-viewer-title');
  box.innerHTML = `<header class="story-head"><div class="story-heading"><span class="story-kicker" aria-hidden="true">Framed By Mahdiuzzaman Aunim</span><h2 id="story-viewer-title" class="story-title"></h2></div><div class="story-tools"><button type="button" class="story-icon story-play" aria-label="Pause automatic playback"><svg class="pause-symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M9 5v14m6-14v14"/></svg><svg class="play-symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m9 5 11 7-11 7z"/></svg></button><button type="button" class="story-icon story-close" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div></header><div class="story-stage"><div class="story-photos"></div><p class="story-message" role="status" hidden></p><button class="story-tap story-prev" type="button" aria-label="Previous photograph"><span class="story-chevron"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="m14 5-7 7 7 7"/></svg></span></button><button class="story-tap story-next" type="button" aria-label="Next photograph"><span class="story-chevron"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="m10 5 7 7-7 7"/></svg></span></button></div><footer class="story-foot"><div class="story-thumbs" role="group" aria-label="Album photographs" hidden></div><span class="story-hint"></span></footer>`;
  document.body.append(box);
  const stage = q('.story-stage', box), photos = q('.story-photos', box), message = q('.story-message', box), title = q('.story-title', box), close = q('.story-close', box), prev = q('.story-prev', box), next = q('.story-next', box), play = q('.story-play', box), hint = q('.story-hint', box), thumbs = q('.story-thumbs', box);
  const interval = 4000, loadTimeout = 15000, fadeDuration = 450;
  let items = [], index = 0, trigger, titleEn = '', titleDa = '', playing = false;
  let timer, loadTimer, requestId = 0, activeImage = null, pendingImage = null;
  let loading = false, preload = null, ignoreClickUntil = 0, gesture = null;
  let thumbnailButtons = [], failed = new Set(), messageKind = '';
  const itemText = item => tr(item.en || '', item.da || item.en || '');
  const multiple = () => items.length > 1;
  const wrap = n => (n % items.length + items.length) % items.length;
  const displayedIndex = () => activeImage ? Number(activeImage.dataset.itemIndex) : -1;

  function setMessage(kind = '') {
    messageKind = kind;
    message.hidden = !kind;
    message.textContent = kind === 'loading'
      ? tr('Loading photograph…', 'Indlæser fotografi…')
      : kind === 'error'
        ? tr('This photograph could not be loaded. Try another or select it again.', 'Dette fotografi kunne ikke indlæses. Prøv et andet, eller vælg det igen.')
        : '';
  }

  function paint() {
    title.textContent = tr(titleEn, titleDa);
    label(close, 'Close story', 'Luk fortælling');
    label(prev, 'Previous photograph', 'Forrige fotografi');
    label(next, 'Next photograph', 'Næste fotografi');
    label(play, playing ? 'Pause automatic playback' : 'Resume automatic playback', playing ? 'Sæt automatisk afspilning på pause' : 'Fortsæt automatisk afspilning');
    label(thumbs, 'Album photographs', 'Albumfotografier');
    play.dataset.playing = String(playing);
    prev.hidden = next.hidden = play.hidden = thumbs.hidden = !multiple();
    hint.textContent = multiple() ? tr('Swipe or tap either side', 'Stryg eller tryk på en af siderne') : '';
    if (activeImage) activeImage.alt = itemText(items[displayedIndex()]);
    setMessage(messageKind);
    thumbnailButtons.forEach((button, i) => {
      const unavailable = failed.has(i);
      const suffix = unavailable ? ' — unavailable, select to retry' : '';
      const suffixDa = unavailable ? ' — ikke tilgængeligt, vælg for at prøve igen' : '';
      label(button, `Photograph ${i + 1} of ${items.length}: ${items[i].en || ''}${suffix}`, `Fotografi ${i + 1} af ${items.length}: ${items[i].da || items[i].en || ''}${suffixDa}`);
      button.classList.toggle('is-unavailable', unavailable);
      button.classList.toggle('is-pending', loading && i === index);
      if (i === displayedIndex()) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  }

  function revealThumbnail(i, smooth = true) {
    const button = thumbnailButtons[i];
    if (!button || thumbs.hidden) return;
    const stripRect = thumbs.getBoundingClientRect(), rect = button.getBoundingClientRect();
    // Move only the horizontal strip, never the page or full-screen dialog.
    if (rect.left >= stripRect.left + 4 && rect.right <= stripRect.right - 4) return;
    const left = thumbs.scrollLeft + rect.left - stripRect.left - (thumbs.clientWidth - rect.width) / 2;
    thumbs.scrollTo({ left, behavior: smooth && !reduce.matches ? 'smooth' : 'instant' });
  }

  function buildThumbnails() {
    thumbs.replaceChildren();
    thumbnailButtons = [];
    thumbs.hidden = !multiple();
    if (!multiple()) return;
    const fragment = document.createDocumentFragment();
    items.forEach((item, i) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'story-thumb';
      const img = document.createElement('img');
      img.alt = ''; img.loading = 'lazy'; img.decoding = 'async';
      img.fetchPriority = 'low'; img.draggable = false;
      img.addEventListener('error', () => button.classList.add('thumb-image-error'));
      img.addEventListener('load', () => button.classList.remove('thumb-image-error'));
      img.src = item.file;
      const number = document.createElement('span');
      number.className = 'story-thumb-number'; number.textContent = String(i + 1);
      number.setAttribute('aria-hidden', 'true');
      button.append(img, number);
      button.addEventListener('click', () => show(i));
      thumbnailButtons.push(button); fragment.append(button);
    });
    thumbs.append(fragment); thumbs.scrollLeft = 0;
    paint(); revealThumbnail(index, false);
  }

  function nextAvailable() {
    for (let step = 1; step < items.length; step++) {
      const candidate = wrap(index + step);
      if (!failed.has(candidate) && candidate !== displayedIndex()) return candidate;
    }
    return -1;
  }

  function schedule() {
    clearTimeout(timer);
    if (!playing || !multiple() || !box.open || document.hidden || loading) return;
    const target = nextAvailable();
    if (target < 0) { playing = false; paint(); return; }
    timer = setTimeout(() => show(target), interval);
  }

  function preloadNext() {
    if (!multiple() || !box.open) return;
    const target = nextAvailable();
    if (target < 0) { preload = null; return; }
    preload = new Image(); preload.fetchPriority = 'low'; preload.src = items[target].file;
  }

  function cancelPending() {
    clearTimeout(loadTimer);
    ++requestId;
    if (pendingImage) {
      pendingImage.onload = pendingImage.onerror = null;
      pendingImage = null;
    }
    loading = false;
  }

  function show(n) {
    if (!items.length || !box.open) return;
    clearTimeout(timer); cancelPending();
    index = wrap(n);
    const token = requestId, itemIndex = index, item = items[index];
    failed.delete(index);
    setMessage();
    if (displayedIndex() === index) {
      paint(); revealThumbnail(index); preloadNext(); schedule(); return;
    }
    loading = true; paint(); revealThumbnail(index);
    if (!activeImage) setMessage('loading');
    const img = new Image(); pendingImage = img;
    img.className = 'story-image'; img.alt = itemText(item); img.decoding = 'async';
    img.fetchPriority = 'high'; img.draggable = false;
    img.dataset.itemIndex = String(itemIndex);
    function ready() {
      if (token !== requestId || !box.open) return;
      cancelPending();
      const old = activeImage;
      qa('.story-image', photos).forEach(node => { if (node !== old) node.remove(); });
      // Keep the old photograph opaque beneath the incoming one until the fade ends.
      if (old) {
        old.classList.replace('is-current', 'is-leaving');
        old.setAttribute('aria-hidden', 'true'); old.alt = '';
      }
      photos.append(img); activeImage = img;
      img.getBoundingClientRect();
      img.classList.add('is-current');
      if (old) {
        if (reduce.matches) old.remove();
        else setTimeout(() => { if (old !== activeImage) old.remove(); }, fadeDuration + 50);
      }
      setMessage(); paint(); revealThumbnail(itemIndex); preloadNext(); schedule();
    }
    function unavailable() {
      if (token !== requestId || !box.open) return;
      cancelPending(); failed.add(itemIndex);
      // Never blank out a successfully displayed photograph when another fails.
      setMessage('error'); paint(); preloadNext(); schedule();
    }
    img.onload = () => {
      if (token !== requestId || !box.open) return;
      if (typeof img.decode === 'function') img.decode().then(ready, unavailable);
      else ready();
    };
    img.onerror = unavailable;
    loadTimer = setTimeout(unavailable, loadTimeout);
    img.src = item.file;
  }

  function open(list, start, source, en, da, auto = true) {
    if (!list.length || box.open) return;
    items = list; trigger = source; titleEn = en; titleDa = da;
    playing = auto && multiple() && !reduce.matches;
    index = wrap(start); failed = new Set(); thumbnailButtons = [];
    cancelPending(); photos.replaceChildren(); thumbs.replaceChildren();
    activeImage = null; preload = null; ignoreClickUntil = 0; gesture = null;
    setMessage();
    box.showModal();
    paint(); show(index); buildThumbnails(); close.focus({ preventScroll: true });
    document.dispatchEvent(new Event('aunim:viewer'));
  }
  function updateAlbumLabels() {
    albums.forEach(b => label(b, `Open album: ${b.dataset.titleEn}`, `Åbn album: ${b.dataset.titleDa}`));
    if (box.open) paint();
  }
  albums.forEach(b => b.addEventListener('click', () => {
    const list = JSON.parse(b.dataset.album);
    open(list, 0, b, b.dataset.titleEn, b.dataset.titleDa);
  }));
  const zoomItem = z => { const img = q('img', z); return { file: img.dataset.src || img.src, en: img.dataset.altEn || img.alt, da: img.dataset.altDa || img.alt }; };
  zooms.forEach(z => {
    const launch = () => {
      if (!z.classList.contains('loaded')) return;
      const group = z.hasAttribute('data-single') ? [z] : zooms.filter(other => !other.hasAttribute('data-single'));
      open(group.map(zoomItem), group.indexOf(z), z, z.dataset.titleEn || 'The single frame', z.dataset.titleDa || 'Det enkelte billede', false);
    };
    z.addEventListener('click', launch);
    z.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); launch(); } });
  });
  close.addEventListener('click', () => box.close());
  function tap(e, delta) {
    if (performance.now() < ignoreClickUntil && e.detail !== 0) return;
    if (multiple()) show(index + delta);
  }
  prev.addEventListener('click', e => tap(e, -1));
  next.addEventListener('click', e => tap(e, 1));
  play.addEventListener('click', () => {
    playing = !playing;
    if (playing) failed.clear(); // Allow a new playback attempt after temporary network failures.
    paint(); schedule();
  });
  box.addEventListener('keydown', e => {
    if (multiple() && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault();
      const target = wrap(index + (e.key === 'ArrowRight' ? 1 : -1));
      const inStrip = thumbs.contains(document.activeElement);
      show(target);
      if (inStrip) thumbnailButtons[target]?.focus({ preventScroll: true });
    }
  });
  box.addEventListener('close', () => {
    // A queued close event must not clear a newly reopened viewer.
    if (box.open) return;
    playing = false; clearTimeout(timer); cancelPending();
    photos.replaceChildren(); thumbs.replaceChildren(); thumbnailButtons = [];
    activeImage = null; preload = null; gesture = null; setMessage();
    trigger?.focus({ preventScroll: true }); document.dispatchEvent(new Event('aunim:viewer'));
  });
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('aunim:language', updateAlbumLabels);
  const motionChanged = e => { if (e.matches) { playing = false; if (box.open) paint(); schedule(); } };
  if (reduce.addEventListener) reduce.addEventListener('change', motionChanged);
  else if (reduce.addListener) reduce.addListener(motionChanged);

  // Pointer gestures are scoped to the large photograph, not the filmstrip.
  // A completed swipe suppresses its synthetic click, preventing a double advance.
  stage.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) { gesture = null; return; }
    ignoreClickUntil = 0;
    gesture = { id: e.pointerId, x: e.clientX, y: e.clientY };
  });
  stage.addEventListener('pointerup', e => {
    if (!gesture || gesture.id !== e.pointerId) return;
    const dx = e.clientX - gesture.x, dy = e.clientY - gesture.y;
    gesture = null;
    if (Math.abs(dx) > 12 || Math.abs(dy) > 12) ignoreClickUntil = performance.now() + 500;
    if (multiple() && Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      show(index + (dx < 0 ? 1 : -1));
    }
  });
  stage.addEventListener('pointercancel', () => { gesture = null; });
  updateAlbumLabels();
})();
