'use strict';
(() => {
  const q = (s, p = document) => p.querySelector(s);
  const qa = (s, p = document) => [...p.querySelectorAll(s)];
  const tr = (en, da) => document.documentElement.lang === 'da' ? da : en;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const label = (node, en, da) => node.setAttribute('aria-label', tr(en, da));
  function watchSwipe(node, onSwipe) {
    let start = null;
    node.addEventListener('touchstart', e => {
      start = e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null;
    }, { passive: true });
    node.addEventListener('touchend', e => {
      if (!start || !e.changedTouches.length) { start = null; return; }
      const dx = e.changedTouches[0].clientX - start[0], dy = e.changedTouches[0].clientY - start[1];
      start = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) onSwipe(dx < 0 ? 1 : -1);
    }, { passive: true });
    node.addEventListener('touchcancel', () => { start = null; }, { passive: true });
  }

  // Automatic background slideshow. No controls, counters or dots.
  // All local slides have real src attributes, so the browser can preload them.
  const hero = q('.cinematic-hero');
  if (hero) {
    const slides = qa('.hero-slide', hero);
    const interval = 3200;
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

  // Immersive story viewer. No counts, thumbnails or full-width control bar.
  const albums = qa('[data-album]'), zooms = qa('[data-zoom]');
  if (!albums.length && !zooms.length) return;
  const box = document.createElement('dialog');
  box.className = 'lightbox album-lightbox story-viewer';
  box.setAttribute('aria-labelledby', 'story-viewer-title');
  box.innerHTML = `<header class="story-head"><div class="story-heading"><span class="story-kicker" aria-hidden="true">aunim.</span><h2 id="story-viewer-title" class="story-title"></h2></div><div class="story-tools"><button type="button" class="story-icon story-play" aria-label="Pause automatic playback"><svg class="pause-symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M9 5v14m6-14v14"/></svg><svg class="play-symbol" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m9 5 11 7-11 7z"/></svg></button><button type="button" class="story-icon story-close" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div></header><div class="story-stage"><div class="story-photos"></div><p class="story-message" role="status" hidden></p><button class="story-tap story-prev" type="button" aria-label="Previous photograph"><span class="story-chevron"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="m14 5-7 7 7 7"/></svg></span></button><button class="story-tap story-next" type="button" aria-label="Next photograph"><span class="story-chevron"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="m10 5 7 7-7 7"/></svg></span></button></div><footer class="story-foot"><span class="story-hint"></span></footer>`;
  document.body.append(box);
  const stage = q('.story-stage', box), photos = q('.story-photos', box), message = q('.story-message', box), title = q('.story-title', box), close = q('.story-close', box), prev = q('.story-prev', box), next = q('.story-next', box), play = q('.story-play', box), hint = q('.story-hint', box);
  const interval = 4000;
  let items = [], index = 0, trigger, titleEn = '', titleDa = '', playing = false, timer, requestId = 0, activeImage = null, loading = false, preload = null, ignoreClickUntil = 0;
  const itemText = item => tr(item.en || '', item.da || item.en || '');
  const multiple = () => items.length > 1;
  const wrap = n => (n % items.length + items.length) % items.length;
  function paint() {
    title.textContent = tr(titleEn, titleDa);
    label(close, 'Close story', 'Luk fortælling');
    label(prev, 'Previous photograph', 'Forrige fotografi');
    label(next, 'Next photograph', 'Næste fotografi');
    label(play, playing ? 'Pause automatic playback' : 'Resume automatic playback', playing ? 'Sæt automatisk afspilning på pause' : 'Fortsæt automatisk afspilning');
    play.dataset.playing = String(playing);
    prev.hidden = next.hidden = play.hidden = !multiple();
    hint.textContent = multiple() ? tr('Swipe or tap either side', 'Stryg eller tryk på en af siderne') : '';
    message.textContent = tr('This photograph is not available.', 'Dette fotografi er ikke tilgængeligt.');
    if (activeImage && activeImage.dataset.itemIndex) activeImage.alt = itemText(items[Number(activeImage.dataset.itemIndex)]);
  }
  function schedule() {
    clearTimeout(timer);
    if (playing && multiple() && box.open && !document.hidden && !loading) timer = setTimeout(() => show(index + 1), interval);
  }
  function preloadNext() {
    if (!multiple() || !box.open) return;
    preload = new Image();
    preload.src = items[wrap(index + 1)].file;
  }
  function show(n) {
    if (!items.length || !box.open) return;
    clearTimeout(timer);
    index = wrap(n);
    const token = ++requestId, itemIndex = index, item = items[index];
    loading = true;
    message.hidden = true;
    if (activeImage?.dataset.itemIndex === String(index)) { loading = false; schedule(); return; }
    const img = new Image();
    img.className = 'story-image'; img.alt = itemText(item); img.decoding = 'async'; img.draggable = false;
    img.dataset.itemIndex = String(itemIndex);
    function ready() {
      if (token !== requestId || !box.open) return;
      const old = activeImage;
      // The previous image stays visible until the new photograph has loaded.
      // Remove older layers during rapid manual browsing.
      qa('.story-image', photos).forEach(node => { if (node !== old) node.remove(); });
      photos.append(img); activeImage = img; loading = false;
      img.getBoundingClientRect(); // Establish initial opacity before fading in.
      img.classList.add('is-current');
      if (old) {
        old.classList.remove('is-current'); old.setAttribute('aria-hidden', 'true'); old.alt = '';
        setTimeout(() => { if (old !== activeImage) old.remove(); }, 650);
      }
      img.alt = itemText(item); paint(); preloadNext(); schedule();
    }
    img.onload = ready;
    img.onerror = () => {
      if (token !== requestId || !box.open) return;
      loading = false;
      if (activeImage) { activeImage.remove(); activeImage = null; }
      message.hidden = false; preloadNext(); schedule();
    };
    img.src = item.file;
  }
  function open(list, start, source, en, da, auto = true) {
    if (!list.length || box.open) return;
    items = list; trigger = source; titleEn = en; titleDa = da;
    playing = auto && multiple() && !reduce.matches;
    photos.replaceChildren(); activeImage = null; ignoreClickUntil = 0; loading = false;
    box.showModal(); paint(); show(start); close.focus({ preventScroll: true });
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
  play.addEventListener('click', () => { playing = !playing; paint(); schedule(); });
  box.addEventListener('keydown', e => {
    if (multiple() && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) {
      e.preventDefault(); show(index + (e.key === 'ArrowRight' ? 1 : -1));
    }
  });
  box.addEventListener('close', () => {
    playing = false; loading = false; ++requestId; clearTimeout(timer);
    photos.replaceChildren(); activeImage = null; preload = null;
    trigger?.focus({ preventScroll: true }); document.dispatchEvent(new Event('aunim:viewer'));
  });
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('aunim:language', updateAlbumLabels);
  const motionChanged = e => { if (e.matches) { playing = false; if (box.open) paint(); schedule(); } };
  if (reduce.addEventListener) reduce.addEventListener('change', motionChanged);
  else if (reduce.addListener) reduce.addListener(motionChanged);
  watchSwipe(stage, delta => {
    if (!multiple()) return;
    ignoreClickUntil = performance.now() + 500;
    show(index + delta);
  });
  updateAlbumLabels();
})();
