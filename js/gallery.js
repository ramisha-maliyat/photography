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

  // Retains the original lightbox styling, with per-album navigation and optional autoplay.
  const albums = qa('[data-album]'), zooms = qa('[data-zoom]');
  if (!albums.length && !zooms.length) return;
  const box = document.createElement('dialog'); box.className = 'lightbox album-lightbox';
  box.innerHTML = `<div class="lightbox-head"><div><span class="micro count"></span><h2 class="viewer-title"></h2></div><button type="button" class="icon-btn close" aria-label="Close">×</button></div><figure class="viewer-figure"><img alt="" decoding="async"><p class="viewer-message" role="status" hidden></p><figcaption></figcaption></figure><div class="lightbox-controls"><button type="button" class="icon-btn prev" aria-label="Previous photograph">←</button><button type="button" class="viewer-play icon-btn" aria-label="Play slideshow">▶ <span></span></button><button type="button" class="icon-btn next" aria-label="Next photograph">→</button></div><div class="viewer-strip" aria-label="Photographs"></div>`;
  document.body.append(box);
  const image = q('.viewer-figure img', box), message = q('.viewer-message', box), title = q('.viewer-title', box), count = q('.count', box), caption = q('figcaption', box), close = q('.close', box), prev = q('.prev', box), next = q('.next', box), play = q('.viewer-play', box), strip = q('.viewer-strip', box);
  let items = [], index = 0, trigger, titleEn = '', titleDa = '', playing = false, timer;
  const itemText = item => tr(item.en || '', item.da || item.en || '');
  function paint() {
    const item = items[index];
    label(box, 'Photograph viewer', 'Billedvisning'); label(close, 'Close', 'Luk');
    label(prev, 'Previous photograph', 'Forrige fotografi'); label(next, 'Next photograph', 'Næste fotografi');
    label(play, playing ? 'Pause slideshow' : 'Play slideshow', playing ? 'Sæt diasshow på pause' : 'Afspil diasshow');
    play.setAttribute('aria-pressed', String(playing));
    play.firstChild.textContent = playing ? 'Ⅱ ' : '▶ ';
    q('span', play).textContent = playing ? tr('Pause', 'Pause') : tr('Slideshow', 'Diasshow');
    title.textContent = tr(titleEn, titleDa); count.textContent = `${index + 1} / ${items.length}`;
    if (item) { image.alt = itemText(item); caption.textContent = itemText(item); }
    message.textContent = tr('This photograph is not available.', 'Dette fotografi er ikke tilgængeligt.');
    const single = items.length < 2; prev.disabled = next.disabled = play.disabled = single;
    q('.lightbox-controls', box).hidden = single; strip.hidden = single;
    label(strip, 'Photographs', 'Fotografier');
    qa('button', strip).forEach((b, i) => {
      label(b, `Photograph ${i + 1}: ${itemText(items[i])}`, `Fotografi ${i + 1}: ${itemText(items[i])}`);
      b.setAttribute('aria-current', String(i === index));
    });
  }
  function schedule() {
    clearTimeout(timer);
    if (playing && box.open && !document.hidden) timer = setTimeout(() => show(index + 1), 4000);
  }
  function show(n) {
    if (!items.length) return;
    index = (n % items.length + items.length) % items.length;
    const item = items[index];
    message.hidden = true; image.hidden = false; image.src = item.file;
    paint();
    const selected = strip.children[index];
    if (selected && strip.clientWidth > 0) strip.scrollLeft = Math.max(0, selected.offsetLeft - strip.offsetLeft - strip.clientWidth / 2 + selected.clientWidth / 2);
    schedule();
  }
  image.addEventListener('error', () => { image.hidden = true; message.hidden = false; });
  image.addEventListener('load', () => { image.hidden = false; message.hidden = true; });
  function open(list, start, source, en, da) {
    if (!list.length) return;
    items = list; trigger = source; titleEn = en; titleDa = da; playing = false;
    strip.replaceChildren(...list.map((item, i) => {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'viewer-thumb';
      const img = document.createElement('img'); img.src = item.file; img.alt = ''; img.loading = 'lazy';
      img.addEventListener('error', () => img.hidden = true);
      b.append(img); b.addEventListener('click', () => show(i)); return b;
    }));
    box.showModal(); show(start); close.focus(); document.dispatchEvent(new Event('aunim:viewer'));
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
      open(group.map(zoomItem), group.indexOf(z), z, z.dataset.titleEn || 'The single frame', z.dataset.titleDa || 'Det enkelte billede');
    };
    z.addEventListener('click', launch);
    z.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); launch(); } });
  });
  close.addEventListener('click', () => box.close());
  prev.addEventListener('click', () => show(index - 1)); next.addEventListener('click', () => show(index + 1));
  play.addEventListener('click', () => { playing = !playing; paint(); schedule(); });
  box.addEventListener('keydown', e => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); show(index + (e.key === 'ArrowRight' ? 1 : -1)); } });
  box.addEventListener('click', e => { if (e.target === box) { const r = box.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) box.close(); } });
  box.addEventListener('close', () => { playing = false; clearTimeout(timer); trigger?.focus(); document.dispatchEvent(new Event('aunim:viewer')); });
  document.addEventListener('visibilitychange', schedule);
  document.addEventListener('aunim:language', updateAlbumLabels);
  const motionChanged = e => { if (e.matches) { playing = false; if (box.open) paint(); schedule(); } };
  if (reduce.addEventListener) reduce.addEventListener('change', motionChanged);
  else if (reduce.addListener) reduce.addListener(motionChanged);
  watchSwipe(q('.viewer-figure', box), delta => show(index + delta));
  updateAlbumLabels();
})();
