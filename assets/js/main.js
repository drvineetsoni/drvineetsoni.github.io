/* Shared behaviour: header, menu sheet, reveals, counters, carousels, timeline.
   Everything is passive / IntersectionObserver-driven: no work on scroll except
   one rAF-throttled handler where progress must follow the finger. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  root.classList.remove('no-js');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || d).querySelectorAll(s)); };

  /* header border: watch a 1px sentinel instead of listening to scroll */
  var header = $('.site-header');
  if (header && 'IntersectionObserver' in window) {
    var sentinel = d.createElement('div');
    sentinel.style.cssText = 'position:absolute;top:0;height:8px;width:1px';
    d.body.prepend(sentinel);
    new IntersectionObserver(function (e) { header.classList.toggle('scrolled', !e[0].isIntersecting); }).observe(sentinel);
  }

  /* mobile sheet */
  var sheet = $('#menu'), btn = $('.menu-btn');
  function setMenu(open) {
    if (!sheet) return;
    sheet.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
    sheet.setAttribute('aria-hidden', !open);
    if (open) { var a = $('a', sheet); a && a.focus({ preventScroll: true }); } else btn.focus({ preventScroll: true });
  }
  if (btn && sheet) {
    btn.addEventListener('click', function () { setMenu(!sheet.classList.contains('open')); });
    $$('[data-close]', sheet).forEach(function (el) { el.addEventListener('click', function () { setMenu(false); }); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && sheet.classList.contains('open')) setMenu(false); });
  }

  /* number formatting + count-up (numbers "speak" once, when seen) */
  function fmt(n, dec) { return Number(n).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }); }
  function countUp(el) {
    var end = parseFloat(el.getAttribute('data-count')), dec = +(el.getAttribute('data-dec') || 0);
    var suffix = el.getAttribute('data-suffix') || '';
    if (reduce) { el.textContent = fmt(end, dec) + suffix; return; }
    var t0 = null, dur = Math.min(1800, 700 + end * 2);
    function step(t) {
      if (!t0) t0 = t;
      var p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 4);
      el.textContent = fmt(end * e, p < 1 ? 0 : dec) + suffix;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* odometer roll: each digit spins down a 0-9 reel, right-most digit settles last */
  function roll(el) {
    var end = parseFloat(el.getAttribute('data-count')), dec = +(el.getAttribute('data-dec') || 0);
    var txt = fmt(end, dec) + (el.getAttribute('data-suffix') || '');
    /* reduced motion: still roll (small, contained motion) but quicker and without stagger */
    el.setAttribute('aria-label', txt); el.textContent = ''; el.classList.add('roll');
    var cols = [], chars = txt.split(''), nd = chars.filter(function (c) { return /\d/.test(c); }).length, k = 0;
    chars.forEach(function (ch) {
      var w = d.createElement('span'); w.setAttribute('aria-hidden', 'true');
      if (/\d/.test(ch)) {
        w.className = 'rd';
        var col = d.createElement('span'); col.className = 'rc';
        for (var r = 0; r < 2; r++) for (var n = 0; n < 10; n++) { var c = d.createElement('span'); c.textContent = n; col.appendChild(c); }
        col.style.transitionDelay = (reduce ? 0 : k * 90) + 'ms';
        col.style.transitionDuration = (reduce ? 700 : 1300 + k * 120) + 'ms';
        w.appendChild(col); cols.push([col, 10 + +ch]); k++;
      } else { w.className = 'rs'; w.textContent = ch; }
      el.appendChild(w);
    });
    requestAnimationFrame(function () { requestAnimationFrame(function () {
      cols.forEach(function (c) { c[0].style.transform = 'translateY(' + (-c[1]) + 'em)'; });
    }); });
  }
  window.SITE = { fmt: fmt, countUp: countUp, roll: roll, observe: null };

  /* one observer for everything that animates in */
  var pending = [];
  function reveal(el) {
    if (el.__in) return; el.__in = 1;
    el.classList.add('in');
    if (el.hasAttribute('data-count')) roll(el);
    if (io) io.unobserve(el);
  }
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) { if (en.isIntersecting) reveal(en.target); });
  }, { rootMargin: '0px 0px 0px 0px', threshold: 0 }) : null;
  /* safety net: a fast flick, a background tab or a browser quirk can make the
     observer miss an element; anything on screen or already scrolled past is
     revealed after each scroll settles, so nothing can stay hidden. */
  function sweep() {
    var vh = window.innerHeight || root.clientHeight;
    pending = pending.filter(function (el) {
      if (el.__in) return false;
      if (!el.isConnected) return false;
      var r = el.getBoundingClientRect();
      if (r.top < vh && (r.bottom > 0 || r.top < 0)) {
        // inside a sideways carousel, only reveal what is (nearly) in view horizontally
        var track = el.closest && el.closest('.car-track');
        if (track) { var t = track.getBoundingClientRect(); if (r.left > t.right + 40 || r.right < t.left - 40) return true; }
        reveal(el); return false;
      }
      return true;
    });
  }
  var sweepT = 0;
  function sweepSoon() { clearTimeout(sweepT); sweepT = setTimeout(sweep, 140); }
  window.addEventListener('scroll', sweepSoon, { passive: true });
  window.addEventListener('resize', sweepSoon, { passive: true });
  window.addEventListener('load', function () { setTimeout(sweep, 300); });
  d.addEventListener('scroll', function (e) { if (e.target && e.target.classList && e.target.classList.contains('car-track')) sweepSoon(); }, { passive: true, capture: true });
  setTimeout(sweep, 1200);
  function observe(scope) {
    $$('.rv,.reveal-img,.chart,.hbar,.ojip,.stolon,.pcard,[data-count]', scope).forEach(function (el) {
      if (el.__seen) return; el.__seen = 1;
      if (io) { io.observe(el); pending.push(el); } else reveal(el);
    });
    sweepSoon();
  }
  window.SITE.observe = observe;
  /* auto-stagger children of [data-stagger] */
  $$('[data-stagger]').forEach(function (g) { Array.prototype.forEach.call(g.children, function (c, i) { c.classList.add('rv'); c.style.setProperty('--i', i % 8); }); });
  observe(d);

  /* carousels */
  $$('[data-carousel]').forEach(function (c) {
    var track = $('.car-track', c), prev = $('[data-prev]', c), next = $('[data-next]', c), bar = $('.car-progress i', c);
    if (!track) return;
    var raf = 0;
    function update() {
      raf = 0;
      var max = track.scrollWidth - track.clientWidth;
      var p = max > 0 ? track.scrollLeft / max : 1;
      if (bar) bar.style.transform = 'scaleX(' + Math.max(0.08, Math.min(1, track.clientWidth / track.scrollWidth + p * (1 - track.clientWidth / track.scrollWidth))) + ')';
      if (prev) prev.disabled = track.scrollLeft < 4;
      if (next) next.disabled = track.scrollLeft > max - 4;
    }
    track.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
    function go(dir) {
      var item = track.children[0]; if (!item) return;
      var w = item.getBoundingClientRect().width + 14;
      track.scrollBy({ left: dir * w * Math.max(1, Math.floor(track.clientWidth / w)), behavior: reduce ? 'auto' : 'smooth' });
    }
    prev && prev.addEventListener('click', function () { go(-1); });
    next && next.addEventListener('click', function () { go(1); });
    track.addEventListener('keydown', function (e) { if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } });
    function mid() { var im = $('img', track); if (im) c.style.setProperty('--mid', (im.offsetTop + im.offsetHeight / 2) + 'px'); }
    mid(); window.addEventListener('load', mid); window.addEventListener('resize', mid, { passive: true });
    window.SITE.refreshCarousel = update;
    update(); window.addEventListener('resize', function () { if (!raf) raf = requestAnimationFrame(update); }, { passive: true });
  });

  /* marquee: pause when off-screen (saves battery on phones) */
  $$('.marquee').forEach(function (m) {
    if (!io) return;
    new IntersectionObserver(function (e) { m.classList.toggle('paused', !e[0].isIntersecting); }).observe(m);
  });

  /* timeline progress (only page that needs a scroll listener) */
  var tl = $('.timeline');
  if (tl) {
    var fill = $('.line-fill', tl), items = $$('.t', tl), ticking = false;
    function tick() {
      ticking = false;
      var r = tl.getBoundingClientRect(), vh = window.innerHeight;
      var p = Math.max(0, Math.min(1, (vh * 0.6 - r.top) / r.height));
      if (fill) fill.style.setProperty('--p', p.toFixed(3));
      items.forEach(function (it) { it.classList.toggle('lit', it.getBoundingClientRect().top < vh * 0.6); });
    }
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(tick); } }, { passive: true });
    tick();
  }

  /* copy-to-clipboard buttons */
  window.SITE.toast = function (msg) {
    var t = $('.toast') || d.body.appendChild(Object.assign(d.createElement('div'), { className: 'toast', role: 'status' }));
    t.textContent = msg; t.classList.add('show');
    clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('show'); }, 1800);
  };
  $$('[data-copy]').forEach(function (b) {
    b.addEventListener('click', function () {
      navigator.clipboard && navigator.clipboard.writeText(b.getAttribute('data-copy')).then(function () { window.SITE.toast('Copied'); });
    });
  });

  /* ---------- image viewer: tap any photo; arrows, swipe, keys, caption ---------- */
  (function () {
    var ICON = function (n) { return '<svg class="ico" aria-hidden="true"><use href="/assets/icons/sprite.svg#i-' + n + '"/></svg>'; };
    var imgs = $$('main img').filter(function (im) { return !im.closest('a,button,.cover,.drawer,.pcard,[data-no-zoom]'); });
    if (!imgs.length) return;
    function groupOf(im) { return im.closest('[data-carousel],.gallery,.photo-grid') || im; }
    function full(im) {
      var src = im.currentSrc || im.src, set = im.getAttribute('srcset');
      if (set) {
        var parts = set.split(',').map(function (p) { return p.trim().split(/\s+/); });
        parts.sort(function (a, b) { return parseInt(b[1], 10) - parseInt(a[1], 10); });
        src = parts[0][0];
      }
      return src.replace(/-(640|800)\.webp$/, '.webp');
    }
    function caption(im) {
      var fig = im.closest('figure'), fc = fig && $('figcaption', fig);
      return fc ? fc.innerHTML : (im.getAttribute('alt') || '');
    }
    var box = d.createElement('div');
    box.className = 'lb'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', 'Image viewer'); box.hidden = true;
    box.innerHTML = '<div class="lb-top"><span class="lb-count" aria-live="polite"></span><button class="lb-btn lb-close" type="button" aria-label="Close">' + ICON('x') + '</button></div>' +
      '<div class="lb-stage"><img class="lb-img" alt=""><button class="lb-btn lb-nav lb-prev" type="button" aria-label="Previous image">' + ICON('chevron-left') + '</button><button class="lb-btn lb-nav lb-next" type="button" aria-label="Next image">' + ICON('chevron-right') + '</button></div>' +
      '<div class="lb-cap"></div>';
    d.body.appendChild(box);
    var bImg = $('.lb-img', box), bCap = $('.lb-cap', box), bCount = $('.lb-count', box);
    var bPrev = $('.lb-prev', box), bNext = $('.lb-next', box), bClose = $('.lb-close', box), stage = $('.lb-stage', box);
    var list = [], idx = 0, opener = null, token = 0;
    function show(i, dir) {
      idx = (i + list.length) % list.length;
      var im = list[idx], my = ++token, src = full(im), pre = new Image();
      bImg.classList.remove('in'); bImg.style.setProperty('--dx', (dir || 0) * 24 + 'px');
      pre.onload = pre.onerror = function () {
        if (my !== token) return;
        bImg.src = pre.naturalWidth ? src : (im.currentSrc || im.src);
        bImg.alt = im.alt || '';
        requestAnimationFrame(function () { bImg.classList.add('in'); });
      };
      pre.src = src;
      bCap.innerHTML = caption(im); bCap.hidden = !bCap.textContent.trim();
      var many = list.length > 1;
      bCount.textContent = many ? (idx + 1) + ' / ' + list.length : '';
      bPrev.hidden = bNext.hidden = !many;
      if (many) { new Image().src = full(list[(idx + 1) % list.length]); new Image().src = full(list[(idx - 1 + list.length) % list.length]); }
    }
    function open(im) {
      var g = groupOf(im);
      list = g === im ? [im] : imgs.filter(function (x) { return groupOf(x) === g; });
      opener = im; box.hidden = false; d.documentElement.classList.add('lb-lock');
      requestAnimationFrame(function () { box.classList.add('open'); });
      show(list.indexOf(im), 0); bClose.focus({ preventScroll: true });
    }
    function close() {
      box.classList.remove('open'); d.documentElement.classList.remove('lb-lock'); token++;
      setTimeout(function () { box.hidden = true; bImg.classList.remove('in'); }, reduce ? 0 : 220);
      if (opener && opener.focus) opener.focus({ preventScroll: true });
    }
    imgs.forEach(function (im) {
      im.classList.add('zoomable'); im.tabIndex = 0; im.setAttribute('role', 'button');
      im.setAttribute('aria-label', 'Open image: ' + (im.alt || 'photo'));
      im.addEventListener('click', function () { open(im); });
      im.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(im); } });
    });
    bPrev.addEventListener('click', function (e) { e.stopPropagation(); show(idx - 1, -1); });
    bNext.addEventListener('click', function (e) { e.stopPropagation(); show(idx + 1, 1); });
    bClose.addEventListener('click', close);
    box.addEventListener('click', function (e) { if (e.target === box || e.target === stage) close(); });
    d.addEventListener('keydown', function (e) {
      if (box.hidden) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowRight' && list.length > 1) show(idx + 1, 1);
      else if (e.key === 'ArrowLeft' && list.length > 1) show(idx - 1, -1);
      else if (e.key === 'Tab') {
        var f = [bClose, bPrev, bNext].filter(function (b) { return !b.hidden; });
        var at = f.indexOf(d.activeElement); e.preventDefault();
        f[(at + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    /* swipe: left/right changes photo, down closes; a quick flick is enough */
    var sx = 0, sy = 0, st = 0, tracking = false;
    stage.addEventListener('pointerdown', function (e) {
      if (e.target.closest('.lb-btn')) return;
      tracking = true; sx = e.clientX; sy = e.clientY; st = Date.now(); bImg.style.transition = 'none';
    });
    stage.addEventListener('pointermove', function (e) {
      if (!tracking) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      bImg.style.transform = Math.abs(dx) > Math.abs(dy) ? 'translateX(' + dx + 'px)' : 'translateY(' + Math.max(0, dy) + 'px)';
    });
    function end(e) {
      if (!tracking) return;
      tracking = false; bImg.style.transition = ''; bImg.style.transform = '';
      var dx = e.clientX - sx, dy = e.clientY - sy, v = Math.max(Math.abs(dx), Math.abs(dy)) / Math.max(1, Date.now() - st);
      if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 12 && list.length > 1 && (Math.abs(dx) > 60 || v > 0.11)) show(idx + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      else if (dy > Math.abs(dx) && (dy > 90 || (dy > 20 && v > 0.11))) close();
    }
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  })();
})();
