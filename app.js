/**
 * MATHEXPRESS · THƯ VIỆN BÀI TRÌNH CHIẾU (phong cách SlideShare)
 * Dữ liệu: data/presentations.json
 * (mở bằng file:// thì dùng bản dự phòng data/fallback_data.js).
 */
(function () {
  'use strict';

  var GROUPS = [
    { key: 'all', label: 'Tất cả' },
    { key: 'k6', label: 'Khối 6', num: '6' },
    { key: 'k7', label: 'Khối 7', num: '7' },
    { key: 'k8', label: 'Khối 8', num: '8' },
    { key: 'k9', label: 'Khối 9', num: '9' },
    { key: 'bt', label: 'Bổ trợ', num: 'BT' },
    { key: 'tg', label: 'Trợ giảng', num: 'TG' }
  ];

  var items = [], current = 'all', query = '', newestCutoff = 0;
  var $ = function (id) { return document.getElementById(id); };
  var VALID_KEYS = GROUPS.map(function (g) { return g.key; });

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function norm(s) {
    return String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  }

  function parseIsoMs(iso) {
    var d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return d ? Date.UTC(+d[1], +d[2] - 1, +d[3]) : 0;
  }

  function readHashFilter() {
    var h = (location.hash || '').replace(/^#/, '').toLowerCase();
    return (VALID_KEYS.indexOf(h) > -1) ? h : 'all';
  }

  function writeHashFilter(g) {
    try {
      var url = g === 'all' ? (location.pathname + location.search) : ('#' + g);
      history.replaceState(null, '', url);
    } catch (e) { }
  }

  function groupsOf(p) {
    var t = (p.category + ' ' + p.audienceBadge + ' ' + p.title).toLowerCase();
    var out = [];
    // Nhận diện cả dạng "khối 6 & khối 7" lẫn dạng gộp "khối 6 & 7", "khối 6+7", "khối 6, 7"
    var combo = /khối\s*([6-9])(?:\s*(?:&|\+|,|–|-|và)\s*(?:khối\s*)?([6-9]))+/g, m;
    while ((m = combo.exec(t)) !== null) {
      var nums = m[0].match(/[6-9]/g) || [];
      nums.forEach(function (d) {
        var k = 'k' + d;
        if (out.indexOf(k) === -1) out.push(k);
      });
    }
    if (t.indexOf('khối 6') > -1 && out.indexOf('k6') === -1) out.push('k6');
    if (t.indexOf('khối 7') > -1 && out.indexOf('k7') === -1) out.push('k7');
    if (t.indexOf('khối 8') > -1 && out.indexOf('k8') === -1) out.push('k8');
    if (t.indexOf('khối 9') > -1 && out.indexOf('k9') === -1) out.push('k9');
    if (t.indexOf('bổ trợ') > -1 && out.indexOf('bt') === -1) out.push('bt');
    if (t.indexOf('trợ giảng') > -1 && out.indexOf('tg') === -1) out.push('tg');
    var order = ['k6', 'k7', 'k8', 'k9', 'bt', 'tg'];
    out.sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); });
    return out.length ? out : ['all'];
  }

  function groupInfo(key) {
    for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i].key === key) return GROUPS[i];
    return GROUPS[0];
  }

  function fmtDate(iso) {
    var d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    return d ? d[3] + '/' + d[2] + '/' + d[1] : (iso || '');
  }

  function slideCount(p) {
    var m = /(\d+)\s*slide/i.exec(p.duration || '');
    return m ? m[1] : '';
  }

  function matchesQuery(p, qNorm) {
    if (!qNorm) return true;
    return p._search.indexOf(qNorm) > -1;
  }

  function renderFilters() {
    var qNorm = norm(query.trim());
    $('filters').innerHTML = GROUPS.map(function (g) {
      var n = items.filter(function (p) {
        var inGroup = g.key === 'all' || p._gs.indexOf(g.key) > -1;
        return inGroup && matchesQuery(p, qNorm);
      }).length;
      if (!n && !qNorm && g.key !== 'all') return '';
      return '<button type="button" data-g="' + g.key + '" aria-pressed="' + (g.key === current) + '">' +
        g.label + '<span class="filters__num">' + n + '</span></button>';
    }).join('');
  }

  function renderGrid() {
    var qNorm = norm(query.trim());
    var list = items.filter(function (p) {
      return (current === 'all' || p._gs.indexOf(current) > -1) && matchesQuery(p, qNorm);
    });
    $('count').textContent = qNorm
      ? 'Tìm thấy ' + list.length + ' bài trình chiếu cho “' + query.trim() + '”'
      : list.length + ' bài trình chiếu';

    if (!list.length) {
      $('grid').innerHTML =
        '<div class="empty">' +
        '<p>Không tìm thấy bài trình chiếu phù hợp với bộ lọc hiện tại.</p>' +
        '<button type="button" class="empty__btn" id="resetFiltersBtn">Hiển thị tất cả bài trình chiếu</button>' +
        '</div>';
      var resetBtn = $('resetFiltersBtn');
      if (resetBtn) {
        resetBtn.addEventListener('click', function () {
          current = 'all';
          query = '';
          if ($('search')) $('search').value = '';
          syncSearchUi();
          writeHashFilter('all');
          renderFilters();
          renderGrid();
        });
      }
      return;
    }

    $('grid').innerHTML = list.map(function (p) {
      var gs = p._gs, multi = gs.length > 1, n = slideCount(p);
      var g = groupInfo(gs[0]);
      var num = multi
        ? gs.map(function (k) { return groupInfo(k).num || ''; }).filter(Boolean).join('+')
        : (g.num || '');
      var brand = multi
        ? '<span class="thumb__joint">Họp chung</span>Khối ' + gs.map(function (k) { return groupInfo(k).num || groupInfo(k).label; }).join(' &amp; ')
        : esc(g.label);
      var styleAttr = multi
        ? ' style="--c:var(--' + gs[0] + ');--c2:var(--' + gs[1] + ');--c-hi:var(--' + gs[0] + '-hi)"'
        : '';
      var badges = (p._isNew ? '<span class="thumb__new">Mới</span>' : '') +
        (n ? '<span class="thumb__count">' + n + ' slide</span>' : '');
      return '<a class="card' + (multi ? ' card--multi' : '') + '" data-g="' + gs[0] + '"' + styleAttr + ' href="' + encodeURI(p.webViewerUrl || '#') + '" target="_blank" rel="noopener">' +
        '<div class="thumb" data-num="' + esc(num) + '">' +
        '<span class="thumb__brand">' + brand + '</span>' +
        '<span class="thumb__title">' + esc(p.title) + '</span>' +
        (badges ? '<span class="thumb__badges">' + badges + '</span>' : '') +
        '</div>' +
        '<h2>' + esc(p.title) + '</h2>' +
        '<p class="meta">' + esc(p.audienceBadge || g.label) + ' · ' + fmtDate(p.date) + '</p>' +
        '</a>';
    }).join('');
  }

  function syncSearchUi() {
    var inp = $('search'), clr = $('clearSearch');
    if (!inp) return;
    var has = inp.value.length > 0;
    if (clr) clr.hidden = !has;
    if (inp.parentNode) inp.parentNode.classList.toggle('has-value', has);
  }

  $('filters').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var g = b.getAttribute('data-g');
    // Bấm lại khối đang chọn thì bỏ chọn, quay về Tất cả
    current = (g === current) ? 'all' : g;
    writeHashFilter(current);
    renderFilters();
    renderGrid();
  });

  if ($('search')) {
    $('search').addEventListener('input', function (e) {
      query = e.target.value;
      syncSearchUi();
      renderFilters();
      renderGrid();
    });
  }
  if ($('clearSearch')) {
    $('clearSearch').addEventListener('click', function () {
      query = '';
      $('search').value = '';
      syncSearchUi();
      renderFilters();
      renderGrid();
      $('search').focus();
    });
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      var active = document.activeElement;
      if (active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA')) return;
      if ($('search')) { e.preventDefault(); $('search').focus(); }
    } else if (e.key === 'Escape' && document.activeElement === $('search') && query) {
      query = '';
      $('search').value = '';
      syncSearchUi();
      renderFilters();
      renderGrid();
    }
  });

  window.addEventListener('hashchange', function () {
    current = readHashFilter();
    renderFilters();
    renderGrid();
  });

  var themeTimer = 0;

  function applyTheme(dark) {
    if (dark) document.documentElement.setAttribute('data-theme', 'dark');
    else document.documentElement.removeAttribute('data-theme');
    try { localStorage.setItem('mx_theme', dark ? 'dark' : 'light'); } catch (e) { }
  }

  $('theme').addEventListener('click', function () {
    var dark = document.documentElement.getAttribute('data-theme') !== 'dark';
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      applyTheme(dark);
      return;
    }

    if (document.startViewTransition) {
      document.startViewTransition(function () { applyTheme(dark); });
      return;
    }

    document.documentElement.classList.add('is-theme-switching');
    applyTheme(dark);
    clearTimeout(themeTimer);
    themeTimer = setTimeout(function () {
      document.documentElement.classList.remove('is-theme-switching');
    }, 650);
  });

  function init(data) {
    var raw = data.filter(function (p) { return p.webViewerUrl; });
    var maxMs = raw.reduce(function (mx, p) { return Math.max(mx, parseIsoMs(p.date)); }, 0);
    var dayMs = 86400000;
    var todayMs = Date.now();
    var hasRecentToday = raw.some(function (p) {
      var ms = parseIsoMs(p.date);
      return ms > 0 && (todayMs - ms) <= 14 * dayMs && (todayMs - ms) >= -3 * dayMs;
    });
    newestCutoff = hasRecentToday ? (todayMs - 14 * dayMs) : (maxMs - 7 * dayMs);

    items = raw.map(function (p) {
      var gs = groupsOf(p);
      var ms = parseIsoMs(p.date);
      var searchBlob = norm([
        p.title, p.category, p.audienceBadge, p.summary, fmtDate(p.date),
        Array.isArray(p.tags) ? p.tags.join(' ') : ''
      ].join(' '));
      return Object.assign({}, p, {
        _g: gs[0],
        _gs: gs,
        _isNew: ms > 0 && ms >= newestCutoff,
        _search: searchBlob
      });
    }).sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });

    current = readHashFilter();
    syncSearchUi();
    renderFilters();
    renderGrid();
  }

  fetch('data/presentations.json')
    .then(function (r) { if (!r.ok) throw r; return r.json(); })
    .then(init)
    .catch(function () { init(window.INITIAL_PRESENTATIONS || []); });
})();
