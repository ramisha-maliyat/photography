/* Album viewer only. The original gallery.js still handles hero and award. */
(() => {
  'use strict';
  if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
  const links = document.querySelectorAll('a.story-album-link[data-story-photos]');
  if (!links.length) return;

  const dialog = document.createElement('dialog');
  dialog.className = 'manual-story-viewer';
  dialog.setAttribute('aria-labelledby', 'story-viewer-title');
  const icon = path => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
  dialog.innerHTML = `<div class="story-viewer-head"><div><p class="story-viewer-brand">Framed By Mahdiuzzaman Aunim</p><h2 class="story-viewer-title" id="story-viewer-title"></h2></div><button class="story-viewer-control story-viewer-close" type="button" autofocus>${icon('M7 7l10 10M17 7 7 17')}</button></div>
    <div class="story-viewer-stage"><div class="story-viewer-image-slot"><img class="story-viewer-image" alt="" hidden><div class="story-viewer-status" hidden><p role="status"></p><button class="story-viewer-retry" type="button" hidden></button></div></div>
    <button class="story-viewer-control story-viewer-prev" type="button">${icon('m15 5-7 7 7 7')}</button><button class="story-viewer-control story-viewer-next" type="button">${icon('m9 5 7 7-7 7')}</button></div>
    <div class="story-viewer-strip"><div class="story-viewer-thumbs"></div></div>`;
  document.body.append(dialog);
  const $ = selector => dialog.querySelector(selector);
  const title = $('.story-viewer-title');
  const close = $('.story-viewer-close');
  const prev = $('.story-viewer-prev');
  const next = $('.story-viewer-next');
  const stage = $('.story-viewer-stage');
  const strip = $('.story-viewer-strip');
  const thumbs = $('.story-viewer-thumbs');
  const status = $('.story-viewer-status');
  const statusText = status.querySelector('p');
  const retry = $('.story-viewer-retry');
  let main = $('.story-viewer-image');
  let items = [], buttons = [], index = 0, generation = 0, request = 0;
  let opener = null, observer = null, queue = [], active = 0, pending = null;
  let touch = null;
  const danish = () => document.documentElement.lang.toLowerCase().startsWith('da');
  const text = (en, da) => danish() ? da : en;
  const caption = item => (danish() ? item.da : item.en) || title.textContent;
  const setLabel = (node, en, da) => node.setAttribute('aria-label', text(en, da));
  function setStatus(message, failed = false) {
    statusText.textContent = message;
    status.hidden = !message;
    retry.hidden = !failed;
  }
  // Start only visible thumbnails, at most two at a time. Direct URLs preserve
  // existing percent-encoding and browser cache reuse; never re-encode them.
  function queueThumb(i) {
    const button = buttons[i];
    if (!button || button.dataset.state) return;
    button.dataset.state = 'queued';
    queue.push(i);
    pump();
  }
  function pump() {
    if (!dialog.open) return;
    while (active < 2 && queue.length) {
      const i = queue.shift();
      const button = buttons[i];
      const item = items[i];
      if (!button || !item) continue;
      const img = button.querySelector('img');
      const session = generation;
      active++;
      button.dataset.state = 'loading';
      function done(ok) {
        img.onload = img.onerror = null;
        if (session !== generation) return;
        button.dataset.state = ok ? 'loaded' : 'error';
        if (ok) button.classList.add('is-loaded');
        else img.removeAttribute('src');
        active--;
        pump();
      }
      img.onload = () => done(true);
      img.onerror = () => done(false);
      img.src = item.file;
    }
  }
  function stopThumbs() {
    observer?.disconnect(); observer = null;
    generation++; queue = []; active = 0;
    buttons.forEach(button => {
      const img = button.querySelector('img');
      img.onload = img.onerror = null;
      img.removeAttribute('src');
    });
    thumbs.replaceChildren(); buttons = [];
  }
  function prepareThumbs() {
    items.forEach((item, i) => {
      const button = document.createElement('button');
      button.className = 'story-viewer-thumb'; button.type = 'button';
      button.setAttribute('aria-label', `${text('Photograph', 'Fotografi')} ${i + 1}: ${caption(item)}`);
      const number = document.createElement('span');
      number.className = 'story-viewer-thumb-number'; number.textContent = i + 1;
      number.setAttribute('aria-hidden', 'true');
      const img = document.createElement('img');
      img.alt = ''; img.decoding = 'async'; img.setAttribute('fetchpriority', 'low');
      button.append(number, img);
      button.addEventListener('click', () => show(i));
      buttons.push(button); thumbs.append(button);
    });
  }
  function observeThumbs() {
    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(entries => {
        for (const entry of entries) if (entry.isIntersecting) {
          queueThumb(buttons.indexOf(entry.target)); observer?.unobserve(entry.target);
        }
      }, {root: strip, rootMargin: '0px 100px', threshold: 0});
      buttons.forEach(button => observer.observe(button));
    } else buttons.forEach((_, i) => queueThumb(i));
  }
  function cancelMain() {
    request++;
    if (pending) {
      pending.onload = pending.onerror = null;
      pending.removeAttribute('src'); pending = null;
    }
  }
  function show(position) {
    if (!items.length || !dialog.open) return;
    index = (position + items.length) % items.length;
    cancelMain();
    const token = request;
    const item = items[index];
    buttons.forEach((button, i) => {
      if (i === index) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
    const chosen = buttons[index];
    const r = chosen.getBoundingClientRect(), s = strip.getBoundingClientRect();
    if (r.left < s.left || r.right > s.right) strip.scrollLeft += r.left - s.left - (s.width - r.width) / 2;
    main.hidden = true;
    setStatus(text('Loading photograph…', 'Indlæser fotografi…'));
    const img = new Image(); pending = img;
    img.className = 'story-viewer-image'; img.alt = caption(item);
    img.decoding = 'async'; img.setAttribute('fetchpriority', 'high');
    img.onload = () => {
      if (token !== request || !dialog.open) return;
      img.onload = img.onerror = null; pending = null;
      main.replaceWith(img); main = img; setStatus('');
    };
    img.onerror = () => {
      if (token !== request || !dialog.open) return;
      img.onload = img.onerror = null; pending = null;
      setStatus(text('This photograph could not be loaded.', 'Fotografiet kunne ikke indlæses.'), true);
    };
    img.src = item.file;
  }
  function open(link, photos) {
    opener = link; items = photos; index = 0;
    title.textContent = (danish() ? link.dataset.storyDa : link.dataset.storyEn) || link.textContent.trim();
    setLabel(close, 'Close gallery', 'Luk galleri');
    setLabel(prev, 'Previous photograph', 'Forrige fotografi');
    setLabel(next, 'Next photograph', 'Næste fotografi');
    setLabel(strip, 'Photographs', 'Fotografier');
    retry.textContent = text('Try again', 'Prøv igen');
    prev.disabled = next.disabled = items.length < 2;
    prepareThumbs();
    dialog.showModal();
    document.documentElement.classList.add('story-viewer-open');
    strip.scrollLeft = 0;
    show(0); // the main image starts before any thumbnail requests
    observeThumbs();
    close.focus({preventScroll: true});
  }
  links.forEach(link => link.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    let photos;
    try { photos = JSON.parse(link.dataset.storyPhotos); } catch { return; }
    if (!Array.isArray(photos) || !photos.length || photos.some(item => !item || typeof item.file !== 'string' || !item.file)) return;
    // If enhancement fails, leave the original static album link usable.
    try { open(link, photos); event.preventDefault(); }
    catch (error) { console.warn('Manual story viewer:', error); if (dialog.open) dialog.close(); else stopThumbs(); }
  }));
  close.addEventListener('click', () => dialog.close());
  prev.addEventListener('click', () => show(index - 1));
  next.addEventListener('click', () => show(index + 1));
  retry.addEventListener('click', () => show(index));
  dialog.addEventListener('keydown', event => {
    if (items.length < 2) return;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault(); show(index + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  stage.addEventListener('touchstart', event => {
    if (event.touches.length === 1 && !event.target.closest('button')) touch = {x: event.touches[0].clientX, y: event.touches[0].clientY};
    else touch = null;
  }, {passive: true});
  stage.addEventListener('touchcancel', () => { touch = null; });
  stage.addEventListener('touchend', event => {
    if (!touch || items.length < 2 || !event.changedTouches.length) { touch = null; return; }
    const end = event.changedTouches[0], dx = end.clientX - touch.x, dy = end.clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) show(index + (dx < 0 ? 1 : -1));
  }, {passive: true});
  dialog.addEventListener('close', () => {
    cancelMain(); stopThumbs(); items = []; touch = null;
    main.removeAttribute('src'); main.hidden = true; setStatus('');
    document.documentElement.classList.remove('story-viewer-open');
    opener?.focus({preventScroll: true}); opener = null;
  });
})();
