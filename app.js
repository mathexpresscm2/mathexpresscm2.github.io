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

  var items = [], current = 'all';
  var $ = function (id) { return document.getElementById(id); };

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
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

  function renderFilters() {
    $('filters').innerHTML = GROUPS.map(function (g) {
      var n = g.key === 'all' ? items.length : items.filter(function (p) { return p._gs.indexOf(g.key) > -1; }).length;
      if (!n) return '';
      return '<button type="button" data-g="' + g.key + '" aria-pressed="' + (g.key === current) + '">' + g.label + '</button>';
    }).join('');
  }

  function renderGrid() {
    var list = items.filter(function (p) { return current === 'all' || p._gs.indexOf(current) > -1; });
    $('count').textContent = list.length + ' bài trình chiếu';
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
        ? ' style="--c:var(--' + gs[0] + ');--c2:var(--' + gs[1] + ')"'
        : '';
      return '<a class="card' + (multi ? ' card--multi' : '') + '" data-g="' + gs[0] + '"' + styleAttr + ' href="' + encodeURI(p.webViewerUrl || '#') + '" target="_blank" rel="noopener">' +
        '<div class="thumb" data-num="' + esc(num) + '">' +
        '<span class="thumb__brand">' + brand + '</span>' +
        '<span class="thumb__title">' + esc(p.title) + '</span>' +
        (n ? '<span class="thumb__count">' + n + ' slide</span>' : '') +
        '</div>' +
        '<h2>' + esc(p.title) + '</h2>' +
        '<p class="meta">' + esc(p.audienceBadge || g.label) + ' · ' + fmtDate(p.date) + '</p>' +
        '</a>';
    }).join('');
  }

  $('filters').addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var g = b.getAttribute('data-g');
    // Bấm lại khối đang chọn thì bỏ chọn, quay về Tất cả
    current = (g === current) ? 'all' : g;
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
    items = data.filter(function (p) { return p.webViewerUrl; }).map(function (p) {
      var gs = groupsOf(p);
      return Object.assign({}, p, { _g: gs[0], _gs: gs });
    }).sort(function (a, b) { return (b.date || '').localeCompare(a.date || ''); });
    renderFilters();
    renderGrid();
  }

  fetch('data/presentations.json')
    .then(function (r) { if (!r.ok) throw r; return r.json(); })
    .then(init)
    .catch(function () { init(window.INITIAL_PRESENTATIONS || []); });
})();
