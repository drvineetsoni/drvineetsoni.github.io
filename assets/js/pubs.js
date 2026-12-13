/* Publications: covers, cards, detail drawer, filters, charts.
   Data: window.PUBS / window.META from data.js (generated; see README). */
(function () {
  'use strict';
  var d = document, P = window.PUBS || [], M = window.META || {}, S = window.SITE || {};
  var $ = function (s, c) { return (c || d).querySelector(s); };
  var ICON = '/assets/icons/sprite.svg#i-';
  function ic(n, cls) { return '<svg class="ico' + (cls ? ' ' + cls : '') + '" aria-hidden="true"><use href="' + ICON + n + '"/></svg>'; }
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  var THEMES = {
    bio: 'Photosynthesis & bioenergetics',
    tox: 'Pollutants & ecotoxicology',
    crop: 'Crop & climate stress',
    res: 'Desiccation & resilience',
    cons: 'Conservation & propagation',
    bio2: 'Plant biology & reviews'
  };
  var IMG = [
    [/azolla/i, 'azolla-pinnata', 'Azolla pinnata'], [/spirodela/i, 'spirodela-polyrhiza', 'Spirodela polyrhiza'],
    [/lemna|duckweed/i, 'lemna-minor', 'Lemna'], [/chlorophytum/i, 'chlorophytum-comosum', 'Chlorophytum comosum'],
    [/commiphora|guggul/i, 'commiphora-wightii', 'Commiphora wightii'], [/eichhornia|hyacinth/i, 'pontederia-crassipes', 'Eichhornia crassipes'],
    [/hydrilla/i, 'hydrilla-verticillata', 'Hydrilla verticillata'], [/flavoparmelia|lichen/i, 'flavoparmelia-caperata', 'Lichens'],
    [/epipremnum|money plant/i, 'epipremnum-aureum', 'Epipremnum aureum']
  ];
  /* species names in titles → italics */
  var SP = (M.speciesTop || []).concat(['Lemna gibba', 'Parmelia sulcata', 'Peltigera neckeri', 'Lobaria pulmonaria', 'Ficus benjamina']);
  var SPRE = SP.length ? new RegExp('(' + SP.map(function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('|') + '|[A-Z]\\. [a-z]{4,})', 'g') : null;
  function ital(t) { t = esc(t); return SPRE ? t.replace(SPRE, '<i>$1</i>') : t; }

  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  /* a procedural OJIP-like fluorescence trace, unique per paper */
  function trace(seed) {
    var r = function (n) { seed = (seed * 1664525 + 1013904223) >>> 0; return (seed / 4294967296) * n; };
    var O = 78 - r(8), J = 50 - r(14), I = 30 - r(10), Pk = 10 + r(8), pts = [];
    for (var x = 0; x <= 300; x += 6) {
      var t = x / 300, y;
      if (t < 0.18) y = O + (J - O) * Math.pow(t / 0.18, 0.7);
      else if (t < 0.45) y = J + (I - J) * ((t - 0.18) / 0.27);
      else if (t < 0.7) y = I + (Pk - I) * Math.pow((t - 0.45) / 0.25, 0.8);
      else y = Pk + (t - 0.7) * r(30);
      pts.push(x + ',' + (y + Math.sin(x * 0.4 + seed) * 0.6).toFixed(1));
    }
    return '<svg class="trace" viewBox="0 0 300 100" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" d="M' + pts.join(' L') + '"/></svg>';
  }
  function coverInfo(p) {
    var s = p.t + ' ' + (p.ab || '').slice(0, 200);
    for (var i = 0; i < IMG.length; i++) if (IMG[i][0].test(p.t)) return IMG[i];
    return null;
  }
  function cover(p, big) {
    var ci = coverInfo(p), k = p.k[0] || 'bio';
    var img = ci ? '<img src="/assets/img/species/' + ci[1] + (big ? '' : '') + '.webp" alt="" loading="lazy" decoding="async">' : '<span class="pattern"></span>';
    var cit = p.c ? '<span class="cit">' + ic('quote') + S.fmt(p.c, 0) + ' cited</span>' : (p.pre ? '<span class="cit">Preprint</span>' : '');
    var SHORT = { bio: 'Photosynthesis', tox: 'Pollutants', crop: 'Crop stress', res: 'Resilience', cons: 'Conservation', bio2: 'Plant biology' };
    var kw = p.kw || (ci ? ci[2] : SHORT[k]);
    return '<div class="cover p-' + k + '">' + img + trace(hash(p.id + p.t)) + '<div class="ov"><span class="yr">' + p.y + '</span>' + cit + '</div><span class="kw">' + esc(kw) + '</span></div>';
  }
  function card(p) {
    var tl = p.tl ? '<p class="tldr"><span class="tl-tag">TL;DR</span>' + esc(p.tl) + '</p>' : (p.ab ? '<p class="tldr">' + esc(p.ab.slice(0, 220)) + '…</p>' : '');
    return '<button class="pcard" type="button" data-id="' + p.id + '" aria-haspopup="dialog">' + cover(p) +
      '<span class="pb"><h3>' + ital(p.t) + '</h3>' + tl +
      '<span class="src"><span>' + esc(p.j || '') + '</span><span class="open">Details' + ic('arrow-right') + '</span></span></span></button>';
  }
  function row(p) {
    return '<button class="prow" type="button" data-id="' + p.id + '" aria-haspopup="dialog"><span class="y">' + p.y + '</span><h3>' + ital(p.t) + '</h3><span class="c">' + (p.c ? S.fmt(p.c, 0) + '×' : '') + '</span><span class="src">' + esc(p.j || '') + '</span></button>';
  }
  window.PUBUI = { card: card, cover: cover, THEMES: THEMES, ital: ital, ic: ic };

  /* ---------- drawer ---------- */
  var drawer, lastFocus;
  function authorsHtml(a) {
    return esc(a).replace(/(Vineet Soni|V\. Soni|Soni,? V\.?|Soni V)/g, '<b>$1</b>');
  }
  function citation(p) {
    var a = (p.a || 'Soni V.').split(/,\s*/);
    var au = a.length > 6 ? a.slice(0, 6).join(', ') + ', et al.' : a.join(', ');
    return au + ' (' + p.y + '). ' + p.t + '. ' + (p.j ? p.j + '.' : '') + (p.d ? ' https://doi.org/' + p.d : '');
  }
  function openDrawer(id) {
    var p = P.find(function (x) { return x.id === id; }); if (!p) return;
    if (!drawer) {
      drawer = d.createElement('div'); drawer.className = 'drawer'; drawer.setAttribute('role', 'dialog'); drawer.setAttribute('aria-modal', 'true'); drawer.setAttribute('aria-labelledby', 'dr-title');
      drawer.innerHTML = '<div class="drawer-scrim" data-x></div><div class="drawer-panel"><span class="grab"></span><button class="drawer-close" data-x aria-label="Close">' + ic('x') + '</button><div class="dr-cover"></div><div class="drawer-body"></div></div>';
      d.body.appendChild(drawer);
      drawer.addEventListener('click', function (e) { if (e.target.closest('[data-x]')) closeDrawer(); });
      d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.classList.contains('open')) closeDrawer(); });
      /* swipe down to dismiss on phones (velocity-aware) */
      var panel = $('.drawer-panel', drawer), y0 = 0, t0 = 0, dy = 0, drag = false;
      panel.addEventListener('touchstart', function (e) { var b = $('.drawer-body', drawer); if (b.scrollTop > 0 || window.innerWidth >= 900) return; drag = true; y0 = e.touches[0].clientY; t0 = Date.now(); dy = 0; panel.style.transition = 'none'; }, { passive: true });
      panel.addEventListener('touchmove', function (e) { if (!drag) return; dy = e.touches[0].clientY - y0; panel.style.transform = 'translateY(' + (dy > 0 ? dy : dy * 0.15) + 'px)'; }, { passive: true });
      panel.addEventListener('touchend', function () { if (!drag) return; drag = false; panel.style.transition = ''; panel.style.transform = ''; var v = Math.abs(dy) / (Date.now() - t0); if (dy > 120 || (dy > 30 && v > 0.11)) closeDrawer(); });
    }
    var links = (p.d ? '<a class="btn sm" href="https://doi.org/' + esc(p.d) + '" target="_blank" rel="noopener">Read at publisher ' + ic('arrow-up-right') + '</a>' : '') +
      (p.u && p.oa ? '<a class="btn sm ghost" href="' + esc(p.u) + '" target="_blank" rel="noopener">Free full text ' + ic('book-open') + '</a>' : '') +
      '<button class="btn sm ghost" type="button" data-cite>Copy citation ' + ic('copy') + '</button>';
    $('.dr-cover', drawer).innerHTML = cover(p, true);
    $('.drawer-body', drawer).innerHTML =
      '<div class="chips">' + p.k.map(function (k) { return '<span class="chip leaf">' + THEMES[k] + '</span>'; }).join('') + (p.rv ? '<span class="chip">Review</span>' : '') + (p.oa ? '<span class="chip">Open access</span>' : '') + '</div>' +
      '<h2 id="dr-title">' + ital(p.t) + '</h2>' +
      (p.a ? '<p class="authors">' + authorsHtml(p.a) + '</p>' : '') +
      (p.tl ? '<div class="tl-box"><span class="eyebrow">TL;DR · plain language</span><p>' + esc(p.tl) + '</p></div>' : '') +
      '<dl class="kv"><dt>Journal</dt><dd>' + esc(p.j || 'Not listed') + '</dd><dt>Year</dt><dd>' + p.y + '</dd>' +
      (p.c ? '<dt>Cited by</dt><dd>' + S.fmt(p.c, 0) + ' works <span class="muted mono" style="font-size:.7rem">(OpenAlex, ' + esc(M.asOf) + ')</span></dd>' : '') +
      (p.d ? '<dt>DOI</dt><dd class="mono" style="font-size:.78rem">' + esc(p.d) + '</dd>' : '') + '</dl>' +
      (p.ab ? '<details class="abstract" open><summary>Abstract ' + ic('chevron-right') + '</summary><p>' + esc(p.ab) + (p.ab.length >= 1100 ? '…' : '') + '</p></details>' : '') +
      '<div class="btn-row" style="margin-top:18px">' + links + '</div>' +
      (p.tl ? '<p class="source-note">TL;DR written for this site from the paper\'s abstract. The abstract is the authors\' own text.</p>' : '');
    $('[data-cite]', drawer).addEventListener('click', function () { navigator.clipboard && navigator.clipboard.writeText(citation(p)).then(function () { S.toast && S.toast('Citation copied'); }); });
    lastFocus = d.activeElement;
    $('.drawer-body', drawer).scrollTop = 0;
    requestAnimationFrame(function () { drawer.classList.add('open'); $('.drawer-close', drawer).focus({ preventScroll: true }); });
    d.body.style.overflow = 'hidden';
    if (history.replaceState) history.replaceState(null, '', '#' + p.id);
  }
  function closeDrawer() {
    drawer.classList.remove('open'); d.body.style.overflow = '';
    if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
    lastFocus && lastFocus.focus({ preventScroll: true });
  }
  d.addEventListener('click', function (e) { var b = e.target.closest('[data-id]'); if (b) openDrawer(b.getAttribute('data-id')); });

  /* ---------- charts (single hue; hover tooltips; table fallback) ---------- */
  function barChart(el, data, opts) {
    opts = opts || {};
    var W = 600, H = opts.h || 220, pl = 34, pr = 6, pt = 18, pb = 24, max = Math.max.apply(null, data.map(function (x) { return x[1]; }));
    var nice = Math.pow(10, Math.floor(Math.log10(max))), top = Math.ceil(max / nice) * nice;
    var bw = (W - pl - pr) / data.length, g = '';
    for (var i = 0; i <= 4; i++) { var v = top * i / 4, y = pt + (H - pt - pb) * (1 - i / 4); g += '<line class="grid-l" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y + '" y2="' + y + '"/><text class="axis" x="' + (pl - 6) + '" y="' + (y + 3) + '" text-anchor="end">' + S.fmt(v, 0) + '</text>'; }
    var bars = '';
    data.forEach(function (x, i) {
      var h = (H - pt - pb) * x[1] / top, bx = pl + i * bw + bw * 0.18, w = bw * 0.64, y = H - pb - h;
      var cls = opts.hl && opts.hl(x) ? 'bar' : (opts.dim && opts.dim(x) ? 'bar dim' : 'bar');
      bars += '<rect class="hit" data-i="' + i + '" x="' + (pl + i * bw) + '" y="' + pt + '" width="' + bw + '" height="' + (H - pt - pb) + '"/>' +
        '<path class="' + cls + '" style="transition-delay:' + (i * 35) + 'ms" d="M' + bx + ',' + (H - pb) + 'V' + (y + Math.min(4, h)) + 'q0,-4 4,-4h' + (w - 8) + 'q4,0 4,4V' + (H - pb) + 'z"/>';
      var showX = data.length < 14 || i % 2 === (data.length - 1) % 2;
      if (showX) bars += '<text class="axis" x="' + (bx + w / 2) + '" y="' + (H - 8) + '" text-anchor="middle">' + (opts.xfmt ? opts.xfmt(x[0]) : x[0]) + '</text>';
    });
    var last = data[data.length - 1], lh = (H - pt - pb) * last[1] / top;
    var lbl = opts.label !== false ? '<text class="lbl" x="' + (pl + (data.length - 1) * bw + bw / 2) + '" y="' + (H - pb - lh - 6) + '" text-anchor="middle">' + S.fmt(last[1], 0) + '</text>' : '';
    el.innerHTML = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opts.aria || '') + '">' + g + '<line class="base" x1="' + pl + '" x2="' + (W - pr) + '" y1="' + (H - pb) + '" y2="' + (H - pb) + '"/>' + bars + lbl + '</svg><div class="tip"></div>';
    var tip = $('.tip', el), svg = $('svg', el);
    function show(i) {
      var x = data[i], r = svg.getBoundingClientRect(), sc = r.width / W;
      tip.textContent = x[0] + ' · ' + S.fmt(x[1], 0) + ' ' + (opts.unit || '');
      tip.style.left = ((pl + i * bw + bw / 2) * sc) + 'px';
      tip.style.top = ((H - pb - (H - pt - pb) * x[1] / top) * sc) + 'px';
      tip.classList.add('show');
      svg.querySelectorAll('.bar').forEach(function (b, j) { b.classList.toggle('on', j === i); });
    }
    function hide() { tip.classList.remove('show'); svg.querySelectorAll('.bar.on').forEach(function (b) { b.classList.remove('on'); }); }
    svg.addEventListener('pointermove', function (e) { var h = e.target.closest('.hit'); if (h) show(+h.getAttribute('data-i')); });
    svg.addEventListener('pointerleave', hide);
    if (opts.table) {
      var t = d.createElement('details'); t.className = 'table-view';
      t.innerHTML = '<summary>View as table</summary><table><tr><th>' + opts.table[0] + '</th><th>' + opts.table[1] + '</th></tr>' + data.map(function (x) { return '<tr><td>' + x[0] + '</td><td>' + S.fmt(x[1], 0) + '</td></tr>'; }).join('') + '</table>';
      el.after(t);
    }
  }
  function hbars(el, data, total) {
    var max = Math.max.apply(null, data.map(function (x) { return x[1]; }));
    el.innerHTML = data.map(function (x, i) {
      return '<div class="row"><span class="name">' + esc(x[0]) + '</span><span class="val">' + x[1] + (total ? '<span class="muted"> · ' + Math.round(x[1] / total * 100) + '%</span>' : '') + '</span><span class="track"><span class="fill" style="--w:' + (x[1] / max).toFixed(3) + ';--i:' + i + '"></span></span></div>';
    }).join('');
  }
  function renderCharts() {
    var c;
    if ((c = $('[data-chart="cites"]')) && M.citesByYear) barChart(c, M.citesByYear.filter(function (x) { return x[0] >= 2016; }), { unit: 'citations', aria: 'Citations per year, rising from 7 in 2016 to ' + M.citesByYear[M.citesByYear.length - 1][1] + ' in 2026', table: ['Year', 'Citations'], xfmt: function (y) { return "'" + String(y).slice(2); } });
    if ((c = $('[data-chart="pubs"]')) && M.pubsByYear) {
      var ys = [], y0 = 2005; for (var y = y0; y <= 2026; y++) ys.push([y, M.pubsByYear[y] || 0]);
      barChart(c, ys, { unit: 'papers', aria: 'Papers per year since 2005', table: ['Year', 'Papers'], xfmt: function (y) { return "'" + String(y).slice(2); } });
    }
    if ((c = $('[data-chart="themes"]')) && M.themes) hbars(c, Object.keys(THEMES).map(function (k) { return [THEMES[k], M.themes[k] || 0]; }).sort(function (a, b) { return b[1] - a[1]; }));
    if ((c = $('[data-chart="journals"]')) && M.journals) hbars(c, M.journals.slice(0, 8));
    S.observe && S.observe(d);
  }
  renderCharts();

  /* ---------- home: recent work carousel ---------- */
  var rec = $('[data-recent]');
  if (rec) {
    var list = P.filter(function (p) { return p.tl && !p.pre; }).slice(0, +rec.getAttribute('data-recent') || 10);
    rec.innerHTML = list.map(card).join('');
    S.observe(rec); S.refreshCarousel && S.refreshCarousel();
  }
  var sel = $('[data-selected]');
  if (sel) {
    var ids = sel.getAttribute('data-selected').split(/\s*,\s*/);
    sel.innerHTML = ids.map(function (doi) { var p = P.find(function (x) { return (x.d || '').toLowerCase() === doi.toLowerCase(); }); return p ? card(p) : ''; }).join('');
    S.observe(sel);
  }

  /* ---------- publications page ---------- */
  var out = $('#pub-out');
  if (out) {
    var state = { q: '', k: 'all', sort: 'new', view: 'grid' };
    var chipsEl = $('#pub-chips'), countEl = $('#pub-count'), input = $('#pub-search');
    var counts = { all: P.length }; P.forEach(function (p) { p.k.forEach(function (k) { counts[k] = (counts[k] || 0) + 1; }); });
    chipsEl.innerHTML = [['all', 'All papers']].concat(Object.keys(THEMES).map(function (k) { return [k, THEMES[k]]; })).map(function (x) {
      return '<button type="button" data-k="' + x[0] + '" aria-pressed="' + (x[0] === 'all') + '">' + x[1] + '<i>' + (counts[x[0]] || 0) + '</i></button>';
    }).join('');
    function norm(s) { return String(s || '').toLowerCase(); }
    function render() {
      var q = norm(state.q).trim(), words = q.split(/\s+/).filter(Boolean);
      var res = P.filter(function (p) {
        if (state.k !== 'all' && p.k.indexOf(state.k) < 0) return false;
        if (!words.length) return true;
        var hay = norm(p.t + ' ' + p.j + ' ' + p.y + ' ' + p.tl + ' ' + p.kw + ' ' + p.a);
        return words.every(function (w) { return hay.indexOf(w) >= 0; });
      });
      if (state.sort === 'cited') res = res.slice().sort(function (a, b) { return b.c - a.c || b.y - a.y; });
      var cites = res.reduce(function (s, p) { return s + (p.c || 0); }, 0);
      countEl.textContent = res.length + ' of ' + P.length + ' publications · ' + S.fmt(cites, 0) + ' citations' + (state.sort === 'cited' ? ' · most cited first' : ' · newest first');
      if (!res.length) { out.className = ''; out.innerHTML = '<p class="empty">Nothing matches “' + esc(state.q) + '”. Try a plant, a pollutant or a year.</p>'; return; }
      var html = '', yr = null, fn = state.view === 'grid' ? card : row;
      res.forEach(function (p) {
        if (state.sort === 'new' && p.y !== yr) { yr = p.y; var n = res.filter(function (x) { return x.y === yr; }).length; html += '<h2 class="yr-head">' + yr + ' <small>' + n + ' paper' + (n > 1 ? 's' : '') + '</small></h2>'; }
        html += fn(p);
      });
      out.className = state.view === 'grid' ? 'pub-grid' : 'pub-list';
      out.innerHTML = html;
      S.observe(out);
    }
    var tmr;
    input.addEventListener('input', function () { clearTimeout(tmr); tmr = setTimeout(function () { state.q = input.value; render(); }, 120); });
    chipsEl.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      state.k = b.getAttribute('data-k');
      chipsEl.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
      render();
    });
    function seg(id, key) {
      var g = $(id), th = $('.thumb', g);
      function place(b) { th.style.width = b.offsetWidth + 'px'; th.style.transform = 'translateX(' + (b.offsetLeft - 3) + 'px)'; }
      g.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        state[key] = b.getAttribute('data-v');
        g.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b); });
        place(b); render();
      });
      requestAnimationFrame(function () { place($('[aria-pressed="true"]', g)); });
      window.addEventListener('resize', function () { place($('[aria-pressed="true"]', g)); }, { passive: true });
    }
    seg('#seg-sort', 'sort'); seg('#seg-view', 'view');
    var params = new URLSearchParams(location.search);
    if (params.get('q')) { input.value = state.q = params.get('q'); }
    if (params.get('theme') && THEMES[params.get('theme')]) { state.k = params.get('theme'); chipsEl.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x.getAttribute('data-k') === state.k); }); }
    render();
  }
  if (/^#p\d+$/.test(location.hash)) setTimeout(function () { openDrawer(location.hash.slice(1)); }, 300);
})();
