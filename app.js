(function () {
  var app = document.getElementById('app');
  var D = window.KW;

  // ---------- small helpers ----------
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function book(id) { return D.books.filter(function (b) { return b.id === id; })[0]; }
  function article(id) { return D.articles.filter(function (a) { return a.id === id; })[0]; }
  function ar(n) { return String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }); }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function toast(msg) {
    var t = $('.toast') || document.body.appendChild(Object.assign(document.createElement('div'), { className: 'toast', role: 'status' }));
    t.textContent = msg; t.classList.add('on'); clearTimeout(t._h); t._h = setTimeout(function () { t.classList.remove('on'); }, 2600);
  }

  // an origami starling, used for the trail, loading and empty states
  function bird(cls) {
    return '<svg class="' + (cls || '') + '" viewBox="-80 -80 165 90" aria-hidden="true">' +
      '<polygon points="-74,-18 -30,-31 -28,-16" fill="#4a4d52"/><polygon points="-74,-18 -28,-16 -64,-6" fill="#5c5f65"/>' +
      '<polygon points="-30,-31 0,-62 30,-52 10,-30" fill="#6b6e74"/><polygon points="-28,-16 -30,-31 10,-30 12,-6" fill="#7a7d83"/>' +
      '<polygon points="10,-30 30,-52 37,-28 12,-6" fill="#8e9197"/><g class="wing"><polygon points="-36,-30 -2,-57 18,-36" fill="#575a60"/>' +
      '<polygon points="-36,-30 18,-36 4,-21" fill="#6f7278"/></g><polygon points="22,-56 38,-75 55,-63 34,-46" fill="#45484d"/>' +
      '<polygon points="30,-52 55,-63 41,-43" fill="#5f6268"/><polygon points="51,-67 78,-59 53,-59" fill="#f2b40c"/>' +
      '<polygon points="53,-59 78,-59 55,-54" fill="#c99412"/><circle cx="42" cy="-62" r="2.8" fill="#f4f1e6"/>' +
      '<polyline points="2,-12 -1,0" stroke="#d98b3a" stroke-width="3" fill="none"/><polyline points="13,-10 13,0" stroke="#d98b3a" stroke-width="3" fill="none"/></svg>';
  }

  // ---------- data in the browser (no accounts) ----------
  function reviewsFor(id) {
    var mine = (store('kw.reviews') || {})[id] || [];
    return mine.concat(D.seedReviews[id] || []);
  }
  function addReview(id, r) {
    var all = store('kw.reviews') || {};
    (all[id] = all[id] || []).unshift(r);
    store('kw.reviews', all);
  }
  function profile() { return store('kw.reader'); }

  // ---------- router ----------
  function parse() {
    var raw = location.hash.replace(/^#\/?/, '');
    var q = {}, path = raw, i = raw.indexOf('?');
    if (i >= 0) { path = raw.slice(0, i); raw.slice(i + 1).split('&').forEach(function (p) { var kv = p.split('='); if (kv[0]) q[kv[0]] = decodeURIComponent(kv[1] || ''); }); }
    var parts = path.split('/').filter(Boolean);
    return { name: parts[0] || 'home', id: parts[1], q: q };
  }

  function render() {
    var r = parse();
    window.Logo3D.stop();
    var views = { home: home, shops: shops, shelf: shelf, book: bookPage, find: find, articles: articles, article: articlePage };
    (views[r.name] || notFound)(r);
    window.scrollTo(0, 0);
    var h1 = $('h1'); if (h1 && r.name !== 'home') { h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }); }
  }
  addEventListener('hashchange', render);

  // ---------- page 1: mission + 3D logo ----------
  function home() {
    var lines = D.mission.map(function (l, i) {
      var html = esc(l).replace('{FOLLOW}', '<a class="follow" href="#/shelf" aria-label="اتبعني: ادخل إلى رفّ الكتب">اتبعني <span class="arrow" aria-hidden="true">←</span></a>');
      return '<li style="animation-delay:' + (0.25 + i * 0.16).toFixed(2) + 's">' + html + '</li>';
    }).join('');
    app.innerHTML =
      '<main id="main" class="home view">' +
        '<div class="scene" aria-hidden="true">' +
          '<img src="assets/home-base.svg" alt="">' +
          '<img class="fl fl0" src="assets/home-flowers-0.svg" alt=""><img class="fl fl1" src="assets/home-flowers-1.svg" alt=""><img class="fl fl2" src="assets/home-flowers-2.svg" alt="">' +
          '<img class="tree" src="assets/home-tree.svg" alt=""><img class="leaves" src="assets/home-leaves.svg" alt=""><img class="tree birds" src="assets/home-birds.svg" alt="">' +
        '</div>' +
        '<section class="hero" aria-labelledby="mission-title">' +
          '<div class="logo3d" id="logo3d"><img class="logo-still" src="assets/logo-ball.png" alt="" width="748" height="700"></div>' +
          '<div class="wordmark" role="img" aria-label="كتب وله"></div>' +
          '<h1 class="sr" id="mission-title">كتب وله — مهمتي</h1>' +
          '<ol class="mission"><li class="taper l" aria-hidden="true"></li><li class="taper r" aria-hidden="true"></li>' + lines + '</ol>' +
        '</section>' +
      '</main>';
    window.Logo3D.mount($('#logo3d'));
    fitTaper();
    // warm up the next page's frame while the reader is reading
    setTimeout(function () { new Image().src = 'assets/frame.svg'; }, 1500);
  }

  // Wide screens: pick how far the two hidden wedges reach in, so the lines get shorter from top to bottom
  // and the last line (with the Follow button) is the shortest.
  function fitTaper() {
    var ol = $('.mission');
    if (!ol || innerWidth < 761) return;
    var items = [].slice.call(ol.querySelectorAll('li:not(.taper)')), last = items.pop(), range = document.createRange();
    function widths() {
      var rows = [];
      items.forEach(function (li) {
        range.selectNodeContents(li);
        [].forEach.call(range.getClientRects(), function (r) {
          if (r.width < 2) return;
          var row = rows.filter(function (x) { return Math.abs(x.top - r.top) < 12; })[0];
          if (!row) rows.push(row = { top: r.top, l: r.left, r: r.right });
          row.l = Math.min(row.l, r.left); row.r = Math.max(row.r, r.right);
        });
      });
      rows.sort(function (a, b) { return a.top - b.top; });
      return rows.map(function (x) { return x.r - x.l; });
    }
    range.selectNodeContents(last);
    var lastW = [].reduce.call(range.getClientRects(), function (m, r) { return Math.max(m, r.right); }, 0) -
                [].reduce.call(range.getClientRects(), function (m, r) { return Math.min(m, r.left); }, Infinity);
    for (var t = 26; t >= 0; t -= 1) {
      ol.style.setProperty('--taper', t + '%');
      // the wedges stop where the text stops, so the closing line sits right under it at full width
      for (var k = 0, n = 6; k < 4; k++) { ol.style.setProperty('--taper-h', n * 2.05 + 'em'); var m = widths().length; if (m === n) break; n = m; }
      var w = widths(), ok = w.length && w[w.length - 1] >= lastW;
      for (var i = 1; ok && i < w.length; i++) if (w[i] > w[i - 1] + 4) ok = false;
      if (ok) return;
    }
  }
  var taperTimer;
  addEventListener('resize', function () { clearTimeout(taperTimer); taperTimer = setTimeout(fitTaper, 150); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fitTaper(); });

  // ---------- frame for every other page ----------
  var STEPS = [
    { k: 'mission', label: 'الرسالة', href: '#/' },
    { k: 'shelf', label: 'اختر كتاباً', href: '#/shelf' },
    { k: 'book', label: 'رأي الناشر' },
    { k: 'review', label: 'مراجعتك' },
    { k: 'find', label: 'تتبّع الكتاب' }
  ];
  function trail(now, bookId) {
    var idx = STEPS.map(function (s) { return s.k; }).indexOf(now);
    return '<ol class="trail" aria-label="مسارك في الموقع">' + STEPS.map(function (s, i) {
      var href = s.href || (bookId ? (s.k === 'find' ? '#/find/' + bookId : '#/book/' + bookId + (s.k === 'review' ? '?write=1' : '')) : null);
      var cls = i < idx ? 'done' : i === idx ? 'now' : '';
      var dot = i === idx ? bird('bird') : '<span class="dot">' + (i < idx ? '✓' : ar(i + 1)) + '</span>';
      var label = href && i !== idx ? '<a href="' + href + '">' + s.label + '</a>' : '<span' + (i === idx ? ' aria-current="step"' : '') + '>' + s.label + '</span>';
      return '<li class="' + cls + '">' + dot + label + '</li>';
    }).join('') + '</ol>';
  }
  function framed(navKey, step, bookId, body) {
    var nav = [['shelf', '#/shelf', 'رفّ الكتب'], ['articles', '#/articles', 'المقالات'], ['shops', '#/shops', 'ابحث عن مكتبة', 'search-link']];
    app.innerHTML =
      '<div class="framed view"><div class="paper">' +
        '<header class="topbar">' +
          '<a class="brand" href="#/" aria-label="كتب وله: العودة إلى الرسالة"><img src="assets/logo-2d.svg" alt="" width="124" height="150"></a>' +
          '<nav class="nav" aria-label="الأقسام">' + nav.map(function (n) {
            return '<a href="' + n[1] + '"' + (n[3] ? ' class="' + n[3] + '"' : '') + (navKey === n[0] ? ' aria-current="page"' : '') + '>' + n[2] + '</a>';
          }).join('') + '</nav>' +
        '</header>' +
        (step ? trail(step, bookId) : '') +
        '<main id="main" class="page">' + body + '</main>' +
        '<footer class="foot"><span>الكتب والمكتبات والمراجعات هنا أمثلة تجريبية للعرض. لا حاجة إلى حساب.</span>' +
          '<span>حالات التصميم: <a href="#/shelf?state=loading">تحميل</a> · <a href="#/find/b3?gov=4">لا نتائج</a> · <a href="#/find/b1?state=error">خطأ</a></span></footer>' +
      '</div></div>';
  }

  // ---------- page 2: the bookshelf ----------
  function spine(b) {
    return '<a class="book' + (b.dark ? ' dark' : '') + (b.stripes ? ' stripes' : '') + (b.lines ? ' lines' : '') + (b.blue ? ' blue' : '') + (b.taped ? ' taped' : '') + '" href="#/book/' + b.id + '" style="--c:' + b.color + ';--h:' + b.h + 'px;--w:' + b.w + 'px">' +
      '<span class="t">' + esc(b.title) + '</span><img class="mark" src="' + (b.mark || 'assets/logo.png') + '" alt="" aria-hidden="true">' +
      '<span class="tip" role="tooltip"><b>' + esc(b.title) + '</b>' + esc([b.author, b.genre].filter(Boolean).join(' · ')) + '</span></a>';
  }
  // a cascade bonsai eucalyptus: a little pot on the shelf, the trunk rises, bends over and spills down past the front of the plank,
  // with branches ending in pads of origami-folded leaves
  function eucalyptus() {
    var greens = ['#5f8a7e', '#86ad9f', '#4f7a70', '#a6c6ba', '#6f9a8d', '#9bbfb2'];
    // [x, y, leaves, size, turn]: one pad of leaves at the end of each branch
    var pads = [[58, 46, 7, .5, 0], [30, 64, 6, .44, 40], [78, 40, 6, .46, 200], [100, 50, 7, .5, 20], [124, 84, 7, .52, 70], [104, 108, 6, .46, 150],
      [138, 120, 6, .48, 100], [116, 144, 6, .46, 160], [138, 160, 7, .5, 120], [124, 178, 5, .42, 180]];
    var leaves = '', n = 0;
    pads.forEach(function (p) {
      for (var i = 0; i < p[2]; i++) {
        var a = p[4] + i * (360 / p[2]) + (i % 2 ? 14 : -10);
        leaves += '<use href="#euc-leaf" fill="' + greens[(n++) % greens.length] + '" transform="translate(' + p[0] + ',' + p[1] + ') rotate(' + a.toFixed(0) + ') scale(' + (p[3] * (i % 3 ? 1 : .8)).toFixed(2) + ')"/>';
      }
    });
    return '<svg viewBox="0 0 150 240" aria-hidden="true"><defs><symbol id="euc-leaf" overflow="visible"><polygon points="0,0 -7,9 -8,24 0,40"/><polygon points="0,0 7,11 7,26 0,40"/>' +
      '<polygon points="0,0 -7,9 -8,24 0,40" fill="#000" opacity=".16"/><polygon points="0,0 7,11 7,26 0,40" fill="#fff" opacity=".2"/></symbol></defs>' +
      '<g fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      // trunk: up out of the pot, over the edge, and down
      '<path d="M46 116 C44 96 50 80 62 70 C80 56 104 60 116 80 C126 96 126 112 125 126 C124 140 128 156 132 166" stroke="#7a4f3c" stroke-width="7"/>' +
      '<path d="M46 116 C44 96 50 80 62 70 C80 56 104 60 116 80 C126 96 126 112 125 126 C124 140 128 156 132 166" stroke="#a9765c" stroke-width="2.2" transform="translate(-1.4,-1)"/>' +
      // branches
      '<path d="M56 74 C54 64 56 56 58 50" stroke="#7a4f3c" stroke-width="3.4"/>' +
      '<path d="M52 82 C44 78 36 72 30 66" stroke="#7a4f3c" stroke-width="3"/>' +
      '<path d="M88 62 C92 58 96 55 100 50" stroke="#7a4f3c" stroke-width="3"/>' +
      '<path d="M72 62 C74 54 76 46 78 40" stroke="#7a4f3c" stroke-width="2.6"/>' +
      '<path d="M120 92 C122 89 123 86 124 84" stroke="#7a4f3c" stroke-width="3"/>' +
      '<path d="M125 104 C116 105 110 106 104 108" stroke="#7a4f3c" stroke-width="2.8"/>' +
      '<path d="M125 116 C130 117 135 118 138 120" stroke="#7a4f3c" stroke-width="2.8"/>' +
      '<path d="M125 134 C120 138 118 141 116 144" stroke="#7a4f3c" stroke-width="2.6"/>' +
      '<path d="M131 164 C128 170 126 174 124 178" stroke="#7a4f3c" stroke-width="2.2"/></g>' +
      leaves +
      // the shallow bonsai pot, sitting on the plank
      '<polygon points="16,104 82,104 76,120 22,120" fill="#3f6f8f"/><polygon points="49,104 82,104 76,120 49,120" fill="#2f5a77"/>' +
      '<rect x="13" y="101" width="72" height="5" rx="1.5" fill="#4d82a6"/><ellipse cx="47" cy="102.5" rx="30" ry="2" fill="#6b4a3a" opacity=".55"/></svg>';
  }
  function shelfRows(skeleton) {
    function row(list) {
      return '<div class="shelf-row"><span class="prop plant" aria-hidden="true">' + eucalyptus() + '</span>' +
        list.map(function (x) { return skeleton ? '<span class="book" style="--h:' + x.h + 'px;--w:' + x.w + 'px"></span>' : spine(x); }).join('') +
        '<span class="perch" aria-hidden="true">' + bird() + '<span class="prop"></span></span></div><div class="plank" aria-hidden="true"></div>';
    }
    return '<div class="shelf-wrap' + (skeleton ? ' skeleton' : '') + '"' + (skeleton ? ' aria-busy="true"' : '') + '>' +
      (skeleton
        ? '<p class="shelf-note">' + '<span class="dots"><i></i><i></i><i></i></span> نرتّب الكتب على الرف…</p>'
        : '<p class="shelf-note">' + bird('bird" style="width:30px;height:20px') + ' كل كتاب على الرف بابٌ: اضغطه لتقرأ رأيي فيه.</p>') +
      row(D.books) + '</div>';
  }
  function shelf(r) {
    var forced = r.q.state === 'loading';
    var firstVisit = true;
    try { firstVisit = !sessionStorage.getItem('kw.shelf'); } catch (e) { /* storage blocked */ }
    var body =
      '<div class="page-head"><div><h1>رفّ الكتب</h1><p class="lead">إصدارات «كتب وله». اختر كتاباً لتقرأ رأي الناشر فيه، ثم اكتب رأيك وتتبّعه إلى أقرب مكتبة.</p></div></div>' +
      '<div id="shelf">' + shelfRows(true) + '</div>' +
      '<div class="search-strip"><p><b>تبحث عن كتاب في مكتبة قريبة منك؟</b><br>تصفّح مكتبات الكويت مرتّبة حسب الحروف الهجائية.</p><a class="btn btn-leaf" href="#/shops">ابحث عن مكتبة ←</a></div>' +
      '<div class="section-title"><h2 id="articles">من المقالات</h2><a href="#/articles">كل المقالات ←</a></div>' +
      articleCards();
    framed('shelf', 'shelf', null, body);
    if (forced) return; // stay in the loading state, for showing the design
    setTimeout(function () {
      var box = $('#shelf'); if (!box) return;
      box.innerHTML = shelfRows(false);
      try { sessionStorage.setItem('kw.shelf', '1'); } catch (e) { /* storage blocked */ }
    }, firstVisit ? 900 : 250);
  }

  function articleCards() {
    return '<div class="cards">' + D.articles.map(function (a) {
      return '<a class="card" href="#/article/' + a.id + '"><span class="meta">' + a.date + ' · ' + ar(a.mins) + ' دقائق قراءة</span><h3>' + esc(a.title) + '</h3><span>' + esc(a.body[0].slice(0, 90)) + '…</span><span class="more">اقرأ المقالة ←</span></a>';
    }).join('') + '</div>';
  }
  function articles() {
    framed('articles', null, null, '<div class="page-head"><div><h1>المقالات</h1><p class="lead">ما نكتبه عن الكتب والقراءة. اقرأ وعلّق.</p></div></div>' + articleCards());
  }

  // ---------- page 3: one book ----------
  function starsStatic(n) { var s = ''; for (var i = 1; i <= 5; i++) s += i <= n ? '★' : '<span class="off">★</span>'; return '<span class="stars-static" aria-label="' + ar(n) + ' من ٥">' + s + '</span>'; }
  function reviewList(id, emptyMsg) {
    var list = reviewsFor(id);
    if (!list.length) {
      return '<div class="state">' + bird() + '<h3>لا توجد مراجعات بعد</h3><p>' + emptyMsg + '</p><a class="btn btn-sun" href="#write" data-focus-form>اكتب أول مراجعة</a></div>';
    }
    return list.map(function (x) {
      return '<article class="review' + (x.mine ? ' mine' : '') + '"><header><span class="who">' + esc(x.name || 'قارئ') + (x.mine ? ' (أنت)' : '') + '</span>' + (x.stars ? starsStatic(x.stars) : '') + '</header>' +
        '<p>' + esc(x.text) + '</p><span class="meta">' + esc(x.meta || '') + '</span></article>';
    }).join('');
  }

  function bookPage(r) {
    var b = book(r.id); if (!b) return notFound();
    var n = reviewsFor(b.id).length;
    var body =
      '<a class="back" href="#/shelf">→ رجوع إلى الرف</a>' +
      '<section class="book-hero">' +
        (b.cover ? '<img class="cover-img" src="' + b.cover + '" alt="غلاف ' + esc(b.title) + '">' : '<div class="cover' + (b.dark ? ' dark' : '') + '" style="--c:' + b.color + '" aria-hidden="true"><span class="ct">' + esc(b.title) + '</span><span class="ca">' + esc(b.author) + '</span><img class="cl" src="assets/logo.png" alt=""></div>') +
        '<div>' +
          '<h1>' + esc(b.title) + '</h1>' +
          (b.tagline ? '<p class="lead">' + esc(b.tagline) + '</p>' : '') +
          (function () { var f = [b.author && esc(b.author), b.genre && esc(b.genre), b.pages && ar(b.pages) + ' صفحة', b.year && ar(b.year)].filter(Boolean); return f.length ? '<ul class="facts"><li>' + f.join('</li><li>') + '</li></ul>' : ''; })() +
          '<div class="note"><h2>رأي الناشر</h2>' + b.review.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') + '</div>' +
          '<div class="actions"><a class="btn btn-sun" href="#/find/' + b.id + '">تتبّع الكتاب في مكتبات الكويت ←</a><a class="btn btn-ghost" href="#write" data-focus-form>اكتب مراجعتك</a></div>' +
        '</div>' +
      '</section>' +
      '<section class="split">' +
        '<div><div class="section-title" style="margin-top:0"><h2>مراجعات القرّاء</h2><span class="meta" id="rev-count">' + ar(n) + ' مراجعة</span></div><div class="reviews" id="reviews">' +
          reviewList(b.id, 'كن أول من يكتب رأيه في «' + esc(b.title) + '». يستغرق ذلك أقل من دقيقة.') + '</div></div>' +
        '<div id="write"></div>' +
      '</section>';
    framed('shelf', 'book', b.id, body);
    reviewForm($('#write'), {
      id: b.id, stars: true, title: 'اكتب مراجعتك',
      onDone: function (p) {
        $('#reviews').innerHTML = reviewList(b.id, '');
        $('#rev-count').textContent = ar(reviewsFor(b.id).length) + ' مراجعة';
        var t = $('.trail'); if (t) t.outerHTML = trail('find', b.id);
        var gi = D.governorates.indexOf(p.gov);
        return { text: 'نُشرت مراجعتك على صفحة الكتاب. الخطوة الأخيرة: ابحث عن «' + b.title + '» في مكتبة قريبة منك.',
                 cta: '<a class="btn btn-sun" href="#/find/' + b.id + '?gov=' + gi + '">تتبّع الكتاب في ' + esc(p.gov) + ' ←</a>' };
      }
    });
    if (r.q.write) setTimeout(function () { focusForm(); }, 50);
  }

  function focusForm() {
    var f = $('#write'); if (!f) return;
    f.scrollIntoView({ behavior: 'smooth', block: 'start' });
    var first = $('textarea, input', f); if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 400);
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-focus-form]');
    if (a) { e.preventDefault(); focusForm(); }
  });

  // ---------- the review / comment form: two short steps ----------
  function chips(name, list, val) {
    return '<div class="chips">' + list.map(function (x) {
      return '<label class="chip"><input type="radio" name="' + name + '" value="' + esc(x) + '"' + (x === val ? ' checked' : '') + '><span>' + esc(x) + '</span></label>';
    }).join('') + '</div>';
  }
  function reviewForm(box, opt) {
    var data = { stars: 0, text: '', name: '' };
    var p = profile();
    var editing = !p;

    function step1() {
      var starsHtml = '';
      if (opt.stars) {
        starsHtml = '<fieldset class="field" id="f-stars"><legend>تقييمك</legend><div class="stars" role="radiogroup">';
        for (var i = 1; i <= 5; i++) starsHtml += '<input type="radio" name="stars" id="st' + i + '" value="' + i + '"' + (data.stars === i ? ' checked' : '') + '><label for="st' + i + '" title="' + ar(i) + ' من ٥">★</label>';
        starsHtml += '</div><div class="err">اختر عدد النجوم.</div></fieldset>';
      }
      box.innerHTML =
        '<form class="form-card" novalidate><h2>' + opt.title + '</h2>' +
        '<div class="steps" aria-hidden="true"><span class="on"></span><span></span></div><p class="step-label">الخطوة ١ من ٢: رأيك</p>' +
        starsHtml +
        '<div class="field" id="f-text"><label for="txt">' + (opt.stars ? 'ماذا تقول عن الكتاب؟' : 'تعليقك') + ' <span class="count" id="cnt"></span></label>' +
          '<textarea class="input" id="txt" maxlength="600" placeholder="اكتب بحرية، جملة واحدة تكفي…">' + esc(data.text) + '</textarea><div class="err">اكتب ١٠ أحرف على الأقل.</div></div>' +
        '<div class="field"><label for="nm">اسمك أو لقبك <span class="opt">(اختياري)</span></label><input class="input" id="nm" value="' + esc(data.name) + '" placeholder="مثلاً: قارئة من حولي" autocomplete="nickname"></div>' +
        '<div class="form-actions"><span></span><button class="btn btn-sun" type="submit">التالي: عرّفنا بك ←</button></div></form>';
      var form = $('form', box), txt = $('#txt', box), cnt = $('#cnt', box);
      function count() { cnt.textContent = ar(txt.value.length) + ' / ٦٠٠'; }
      count(); txt.addEventListener('input', function () { count(); $('#f-text', box).classList.remove('invalid'); });
      if (opt.stars) {
        var labels = $$('.stars label', box);
        function paint(v) { labels.forEach(function (l, i) { l.classList.toggle('lit', i < v); }); }
        paint(data.stars);
        $$('.stars input', box).forEach(function (inp) {
          inp.addEventListener('change', function () { data.stars = +inp.value; paint(data.stars); $('#f-stars', box).classList.remove('invalid'); });
        });
        labels.forEach(function (l, i) { l.addEventListener('mouseenter', function () { paint(i + 1); }); });
        $('.stars', box).addEventListener('mouseleave', function () { paint(data.stars); });
      }
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        data.text = txt.value.trim(); data.name = $('#nm', box).value.trim();
        var ok = true;
        if (opt.stars && !data.stars) { $('#f-stars', box).classList.add('invalid'); ok = false; }
        if (data.text.length < 10) { $('#f-text', box).classList.add('invalid'); ok = false; }
        if (!ok) { var bad = $('.invalid', box); bad.scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
        step2();
      });
    }

    function step2() {
      p = profile();
      var v = p || {};
      var inner = (!editing && p)
        ? '<div class="profile-sum"><span>' + esc([p.gender, p.age, p.nat, p.gov + (p.area ? '، ' + p.area : '')].join(' · ')) + '</span><button type="button" class="btn btn-ghost" id="edit" style="padding:.35rem .8rem">تعديل</button></div>'
        : '<fieldset class="field" id="f-gender"><legend>الجنس</legend>' + chips('gender', ['ذكر', 'أنثى'], v.gender) + '<div class="err">اختر إجابة.</div></fieldset>' +
          '<fieldset class="field" id="f-age"><legend>العمر</legend>' + chips('age', D.ages, v.age) + '<div class="err">اختر فئتك العمرية.</div></fieldset>' +
          '<div class="field" id="f-nat"><label for="nat">الجنسية</label><select class="input" id="nat"><option value="">اختر الجنسية</option>' +
            D.nationalities.map(function (n) { return '<option' + (n === v.nat ? ' selected' : '') + '>' + n + '</option>'; }).join('') + '</select><div class="err">اختر جنسيتك.</div></div>' +
          '<fieldset class="field" id="f-gov"><legend>مكان السكن (المحافظة)</legend>' + chips('gov', D.governorates, v.gov) + '<div class="err">اختر محافظتك؛ سنستخدمها لنقترح أقرب مكتبة.</div></fieldset>' +
          '<div class="field"><label for="area">المنطقة <span class="opt">(اختياري)</span></label><input class="input" id="area" value="' + esc(v.area || '') + '" placeholder="مثلاً: السالمية"></div>';
      box.innerHTML =
        '<form class="form-card" novalidate><h2>عرّفنا بك</h2>' +
        '<div class="steps" aria-hidden="true"><span class="on"></span><span class="on"></span></div><p class="step-label">الخطوة ٢ من ٢: معلومات قصيرة عنك</p>' +
        inner +
        '<p class="privacy">نسألك هذا لنعرف قرّاءنا ونقترح عليك أقرب مكتبة. لا نطلب اسمك الحقيقي ولا بريدك، ولا حاجة إلى حساب.</p>' +
        '<div class="form-actions"><button type="button" class="btn btn-ghost" id="prev">→ السابق</button><button class="btn btn-sun" type="submit" id="send">' + (opt.stars ? 'انشر مراجعتي' : 'انشر تعليقي') + '</button></div></form>';
      $('#prev', box).addEventListener('click', step1);
      var edit = $('#edit', box); if (edit) edit.addEventListener('click', function () { editing = true; step2(); });
      $$('input[type=radio], select', box).forEach(function (el) { el.addEventListener('change', function () { var f = el.closest('.field'); if (f) f.classList.remove('invalid'); }); });

      $('form', box).addEventListener('submit', function (e) {
        e.preventDefault();
        var who = p && !editing ? p : {
          gender: (($('input[name=gender]:checked', box) || {}).value) || '',
          age: (($('input[name=age]:checked', box) || {}).value) || '',
          nat: $('#nat', box).value,
          gov: (($('input[name=gov]:checked', box) || {}).value) || '',
          area: $('#area', box).value.trim()
        };
        var ok = true;
        [['gender', 'f-gender'], ['age', 'f-age'], ['nat', 'f-nat'], ['gov', 'f-gov']].forEach(function (k) {
          if (!who[k[0]]) { var f = $('#' + k[1], box); if (f) f.classList.add('invalid'); ok = false; }
        });
        if (!ok) { $('.invalid', box).scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
        store('kw.reader', who);
        var btn = $('#send', box); btn.disabled = true; btn.textContent = 'جارٍ النشر…';
        setTimeout(function () {
          addReview(opt.id, { mine: true, name: data.name || ('قارئ' + (who.gender === 'أنثى' ? 'ة' : '') + ' من ' + who.gov), stars: data.stars || 0, text: data.text,
            meta: [who.gender, who.age, who.gov].join(' · ') + ' · الآن' });
          var next = opt.onDone(who);
          box.innerHTML = '<div class="form-card success" tabindex="-1"><div class="tick" aria-hidden="true">✓</div><h2>شكراً لك!</h2><p>' + esc(next.text) + '</p><div class="actions" style="justify-content:center">' + next.cta + '</div></div>';
          $('.success', box).focus();
          toast(opt.stars ? 'نُشرت مراجعتك' : 'نُشر تعليقك');
        }, 700);
      });
    }

    step1();
  }

  // ---------- page 4: trace the book to a bookshop ----------
  var STOCK = ['غير متوفر حالياً', 'نسخ قليلة', 'متوفر'];
  function find(r) {
    var p = profile();
    var bId = r.id && book(r.id) ? r.id : '';
    var gi = r.q.gov != null && r.q.gov !== '' ? +r.q.gov : (p && bId ? D.governorates.indexOf(p.gov) : -1);
    var forceError = r.q.state === 'error';
    var b = book(bId);
    var body =
      (b ? '<a class="back" href="#/book/' + b.id + '">→ رجوع إلى «' + esc(b.title) + '»</a>' : '') +
      '<div class="page-head"><div><h1>' + (b ? 'تتبّع «' + esc(b.title) + '»' : 'ابحث عن مكتبة في الكويت') + '</h1>' +
      '<p class="lead">اختر الكتاب والمحافظة، ثم اضغط «ابحث». سنريك المكتبات التي تبيعه.</p></div></div>' +
      '<form class="finder" id="finder" role="search" novalidate>' +
        '<div class="finder-row">' +
          '<div class="field" style="margin:0"><label for="fb">الكتاب</label><select class="input" id="fb"><option value="">كل المكتبات (بلا كتاب محدد)</option>' +
            D.books.map(function (x) { return '<option value="' + x.id + '"' + (x.id === bId ? ' selected' : '') + '>' + esc(x.title) + (x.author ? ' — ' + esc(x.author) : '') + '</option>'; }).join('') + '</select></div>' +
          '<div class="field" style="margin:0"><label for="fq">اسم المكتبة أو المنطقة <span class="opt">(اختياري)</span></label><input class="input" id="fq" placeholder="مثلاً: السالمية"></div>' +
          '<button class="btn btn-sun" type="submit" style="height:46px">ابحث</button>' +
        '</div>' +
        '<fieldset class="field" style="margin:0"><legend>المحافظة</legend><div class="chips">' +
          ['كل الكويت'].concat(D.governorates).map(function (g, i) {
            return '<label class="chip"><input type="radio" name="g" value="' + (i - 1) + '"' + (i - 1 === gi ? ' checked' : '') + '><span>' + g + (p && p.gov === g ? ' (منطقتك)' : '') + '</span></label>';
          }).join('') + '</div></fieldset>' +
      '</form>' +
      '<div id="out" aria-live="polite"></div>';
    framed('shops', bId ? 'find' : null, bId || null, body);

    var form = $('#finder');
    function run() {
      var bid = $('#fb').value, g = +(($('input[name=g]:checked') || {}).value || -1), q = $('#fq').value.trim();
      var out = $('#out');
      out.innerHTML = '<div class="loading">' + bird('hop" style="width:70px;height:46px') + '<div class="dots"><i></i><i></i><i></i></div><span>نبحث في رفوف المكتبات…</span></div>';
      setTimeout(function () {
        if (forceError || !navigator.onLine) {
          out.innerHTML = '<div class="state error" style="margin-top:1.4rem">' + bird() + '<h3>تعذّر الوصول إلى المكتبات</h3><p>يبدو أن الاتصال انقطع. تأكد من الإنترنت ثم حاول مجدداً؛ لن تفقد اختياراتك.</p><button class="btn btn-sun" id="retry">حاول مجدداً</button></div>';
          $('#retry').addEventListener('click', function () { forceError = false; run(); });
          return;
        }
        results(out, bid, g, q);
      }, 850);
    }
    form.addEventListener('submit', function (e) { e.preventDefault(); run(); });
    $$('input[name=g]', form).forEach(function (el) { el.addEventListener('change', run); });
    $('#fb').addEventListener('change', run);
    run();
  }

  function results(out, bid, g, q) {
    var p = profile(), b = book(bid), gov = g >= 0 ? D.governorates[g] : null;
    var list = D.shops.filter(function (s) {
      return (!gov || s.gov === gov) && (!q || (s.name + ' ' + s.area + ' ' + s.gov).indexOf(q) >= 0);
    }).map(function (s) { return { s: s, k: b ? D.stock(s.id, b.id) : -1 }; });
    if (b) list.sort(function (x, y) { return y.k - x.k; });
    var have = list.filter(function (x) { return x.k > 0; }).length;
    var place = gov || 'كل الكويت';

    if (!list.length || (b && !have)) {
      var title = !list.length ? 'لا توجد مكتبة' + (q ? ' بهذا الاسم' : '') + ' في ' + place + ' بعد' : '«' + b.title + '» غير متوفر حالياً في ' + place;
      out.innerHTML = '<div class="state" style="margin-top:1.4rem">' + bird() + '<h3>' + esc(title) + '</h3>' +
        '<p>' + (gov ? 'جرّب البحث في كل الكويت؛ قد تجده في محافظة قريبة.' : 'جرّب كلمة أخرى، أو امسح خانة البحث.') + '</p>' +
        '<button class="btn btn-sun" id="widen">' + (gov ? 'ابحث في كل الكويت' : 'امسح البحث') + '</button></div>';
      $('#widen').addEventListener('click', function () {
        if (gov) { $('input[name=g][value="-1"]').checked = true; } else { $('#fq').value = ''; }
        $('#finder').requestSubmit();
      });
      return;
    }
    out.innerHTML =
      '<p class="summary">' + (b ? '«<b>' + esc(b.title) + '</b>» متوفر في <b>' + ar(have) + '</b> من ' + ar(list.length) + ' مكتبات في ' + esc(place) + '.' : 'وجدنا <b>' + ar(list.length) + '</b> مكتبات في ' + esc(place) + '. اختر كتاباً لترى أين يتوفر.') + '</p>' +
      '<div class="results">' + list.map(function (x) {
        var near = p && x.s.gov === p.gov;
        return '<article class="shop' + (near && x.k !== 0 ? ' near' : '') + '">' + (near ? '<span class="near-tag">قريبة منك</span>' : '') +
          '<h3>' + esc(x.s.name) + '</h3><span class="where">' + esc(x.s.area) + '، ' + esc(x.s.gov) + ' · ' + esc(x.s.hours) + '</span>' +
          (x.k >= 0 ? '<span class="badge s' + x.k + '">' + STOCK[x.k] + '</span>' : '') + '</article>';
      }).join('') + '</div>' +
      (b ? '<div class="search-strip" style="margin-top:1.6rem"><p><b>وجدت كتابك؟</b> بعد أن تقرأه، عُد واكتب رأيك؛ قرّاء آخرون يتبعون أثرك.</p><a class="btn btn-ghost" href="#/book/' + b.id + '?write=1">اكتب مراجعتك</a><a class="btn btn-leaf" href="#/shelf">اختر كتاباً آخر</a></div>' : '');
  }

  // ---------- bookshops in Kuwait, A to Z ----------
  function firstLetter(name) {
    var c = name.trim().charAt(0);
    return { 'أ': 'ا', 'إ': 'ا', 'آ': 'ا' }[c] || c;
  }
  function shops() {
    var sorted = D.shops.slice().sort(function (a, b) { return a.name.localeCompare(b.name, 'ar'); });
    var body =
      '<a class="back" href="#/shelf">→ رجوع إلى الرف</a>' +
      '<div class="page-head"><div><h1>مكتبات الكويت</h1><p class="lead">كل المكتبات مرتّبة حسب الحروف الهجائية. اضغط مكتبة لترى كتبنا المتوفرة فيها.</p></div></div>' +
      '<div class="finder" style="margin-bottom:1.2rem"><div class="field" style="margin:0"><label for="sq">ابحث باسم المكتبة أو المنطقة</label><input class="input" id="sq" placeholder="مثلاً: الورّاق أو السالمية" autocomplete="off"></div>' +
      '<nav class="letters" id="letters" aria-label="الحروف"></nav></div>' +
      '<div id="az"></div>';
    framed('shops', null, null, body);

    var input = $('#sq');
    function draw() {
      var q = input.value.trim();
      var list = sorted.filter(function (s) { return !q || (s.name + ' ' + s.area + ' ' + s.gov).indexOf(q) >= 0; });
      var groups = [];
      list.forEach(function (s) {
        var l = firstLetter(s.name), g = groups[groups.length - 1];
        if (!g || g.l !== l) groups.push(g = { l: l, items: [] });
        g.items.push(s);
      });
      $('#letters').innerHTML = groups.map(function (g) { return '<button type="button" data-l="' + g.l + '">' + g.l + '</button>'; }).join('');
      if (!list.length) {
        $('#az').innerHTML = '<div class="state">' + bird() + '<h3>لا توجد مكتبة بهذا الاسم</h3><p>جرّب اسماً آخر أو امسح البحث.</p><button class="btn btn-sun" id="clr">امسح البحث</button></div>';
        $('#clr').addEventListener('click', function () { input.value = ''; draw(); input.focus(); });
        return;
      }
      $('#az').innerHTML = '<p class="summary" style="margin-top:0">' + ar(list.length) + ' مكتبة' + (q ? ' تطابق «' + esc(q) + '»' : '') + '</p>' + groups.map(function (g) {
        return '<section class="az-group" id="letter-' + g.l + '"><h2 class="az-letter">' + g.l + '</h2><div class="az-list">' + g.items.map(function (s) {
          var have = D.books.filter(function (b) { return D.stock(s.id, b.id) > 0; });
          return '<details class="az-shop"><summary><span class="az-name">' + esc(s.name) + '</span><span class="where">' + esc(s.area) + '، ' + esc(s.gov) + ' · ' + esc(s.hours) + '</span><span class="az-more">' + ar(have.length) + ' من كتبنا هنا</span></summary>' +
            '<ul>' + have.map(function (b) {
              return '<li><a href="#/book/' + b.id + '">' + esc(b.title) + '</a><span class="badge s' + D.stock(s.id, b.id) + '">' + STOCK[D.stock(s.id, b.id)] + '</span></li>';
            }).join('') + '</ul></details>';
        }).join('') + '</div></section>';
      }).join('');
    }
    input.addEventListener('input', draw);
    $('#letters').addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var sec = document.getElementById('letter-' + b.dataset.l); if (sec) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    draw();
  }

  // ---------- an article ----------
  function articlePage(r) {
    var a = article(r.id); if (!a) return notFound();
    var body =
      '<a class="back" href="#/articles">→ كل المقالات</a>' +
      '<div class="split" style="margin-top:0">' +
        '<article class="article"><span class="meta" style="color:var(--ink-2);font-size:.9rem">' + a.date + ' · ' + ar(a.mins) + ' دقائق قراءة</span><h1>' + esc(a.title) + '</h1>' +
          a.body.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('') +
          '<h2 style="margin:2rem 0 1rem">التعليقات</h2><div class="reviews" id="reviews">' + reviewList(a.id, 'كن أول من يعلّق على هذه المقالة.') + '</div></article>' +
        '<div id="write"></div>' +
      '</div>';
    framed('articles', null, null, body);
    reviewForm($('#write'), {
      id: a.id, stars: false, title: 'اترك تعليقاً',
      onDone: function () {
        $('#reviews').innerHTML = reviewList(a.id, '');
        return { text: 'نُشر تعليقك تحت المقالة. هل تريد أن تختار كتاباً الآن؟', cta: '<a class="btn btn-sun" href="#/shelf">اذهب إلى رفّ الكتب ←</a>' };
      }
    });
  }

  function notFound() {
    framed(null, null, null, '<div class="state" style="margin:2rem auto;max-width:520px">' + bird() + '<h1 style="font-size:1.6rem">ضلّ الطريق</h1><p>لم نجد هذه الصفحة. ربما طار الزرزور بها.</p><a class="btn btn-sun" href="#/shelf">عُد إلى رفّ الكتب</a></div>');
  }

  render();
})();
