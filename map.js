(function () {
  var COLORS = { landmark: '#b4231f', sculpture: '#0f766e', mural: '#c2410c', architecture: '#1d4ed8', student: '#7c3aed' };
  var CENTER = [41.9215, -71.5385];
  var LEAFLET_CSS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
  var LEAFLET_JS = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
  var maps = {};

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function injectStyle() {
    if (document.getElementById('aaum-map-style')) return;
    var s = document.createElement('style');
    s.id = 'aaum-map-style';
    s.textContent =
      '.aaum-pin{background:none;border:0}' +
      '.aaum-dot{position:relative;width:100%;height:100%;border-radius:50%;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.35);color:#fff;font:700 12px/1 Inter,system-ui,-apple-system,Segoe UI,sans-serif;display:flex;align-items:center;justify-content:center;box-sizing:border-box}' +
      '.aaum-dot.big{font-size:15px}' +
      '.aaum-dot.big::after{content:"";position:absolute;inset:-4px;border-radius:50%;border:2px solid currentColor;border-color:inherit;animation:aaum-pulse 2s ease-out infinite;pointer-events:none}' +
      '@keyframes aaum-pulse{0%{transform:scale(.9);opacity:.8}100%{transform:scale(1.9);opacity:0}}' +
      '.aaum-popup .leaflet-popup-content-wrapper{border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,.22);padding:0;overflow:hidden}' +
      '.aaum-popup .leaflet-popup-content{margin:0;width:200px!important;font-family:Inter,system-ui,-apple-system,Segoe UI,sans-serif}' +
      '.aaum-popup .leaflet-popup-tip{box-shadow:0 8px 24px rgba(0,0,0,.18)}' +
      '.aaum-pop img{display:block;width:100%;height:110px;object-fit:cover}' +
      '.aaum-pop-body{padding:10px 12px 12px}' +
      '.aaum-pop-title{font-weight:700;font-size:14px;line-height:1.25;color:#111}' +
      '.aaum-pop-place{font-size:12px;color:#666;margin:2px 0 8px}' +
      '.aaum-pop a{display:inline-block;font-size:12px;font-weight:600;color:#fff;background:#111;border-radius:999px;padding:5px 12px;text-decoration:none}' +
      '.aaum-pop a:hover{background:#333}';
    document.head.appendChild(s);
  }

  function load(cb) {
    if (window.L) return cb();
    if (!document.querySelector('link[data-aaum-leaflet]')) {
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = LEAFLET_CSS;
      l.setAttribute('data-aaum-leaflet', '1');
      document.head.appendChild(l);
    }
    var existing = document.querySelector('script[data-aaum-leaflet]');
    if (existing) return existing.addEventListener('load', cb);
    var sc = document.createElement('script');
    sc.src = LEAFLET_JS;
    sc.setAttribute('data-aaum-leaflet', '1');
    sc.onload = cb;
    document.head.appendChild(sc);
  }

  function build(el, pieces, opts) {
    var L = window.L;
    opts = opts || {};
    injectStyle();
    var key = el.id || (el.id = 'aaum-map-' + Math.random().toString(36).slice(2));
    if (maps[key]) { try { maps[key].remove(); } catch (e) {} delete maps[key]; }
    el.innerHTML = '';
    if (opts.height) el.style.height = typeof opts.height === 'number' ? opts.height + 'px' : opts.height;
    var interactive = opts.interactive !== false;
    var map = L.map(el, {
      center: CENTER,
      zoom: 17,
      zoomControl: interactive,
      dragging: interactive,
      scrollWheelZoom: false,
      doubleClickZoom: interactive,
      touchZoom: interactive,
      boxZoom: interactive,
      keyboard: interactive
    });
    maps[key] = map;
    L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 19,
      attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics'
    }).addTo(map);

    var layer = L.layerGroup().addTo(map);
    var markers = {};

    function popupHtml(p) {
      return '<div class="aaum-pop">' +
        (p.image ? '<img src="' + esc(p.image) + '" alt="' + esc(p.title) + '" loading="lazy">' : '') +
        '<div class="aaum-pop-body"><div class="aaum-pop-title">' + esc(p.title) + '</div>' +
        '<div class="aaum-pop-place">' + esc(p.place) + '</div>' +
        '<a href="#/piece/' + encodeURIComponent(p.id) + '">View piece</a></div></div>';
    }

    function draw(list) {
      layer.clearLayers();
      markers = {};
      var valid = (list || []).filter(function (p) { return isFinite(p.lat) && isFinite(p.lng); });
      valid.forEach(function (p) {
        var big = p.id === 'archway';
        var size = big ? 40 : 30;
        var color = COLORS[p.cat] || '#444';
        var icon = L.divIcon({
          className: 'aaum-pin',
          iconSize: [size, size],
          iconAnchor: [size / 2, size / 2],
          popupAnchor: [0, -size / 2],
          html: '<div class="aaum-dot' + (big ? ' big' : '') + '" style="background:' + color + ';border-color:#fff;color:' + color + '"><span style="color:#fff">' + (p.stop != null ? esc(p.stop) : '') + '</span></div>'
        });
        var m = L.marker([p.lat, p.lng], { icon: icon, title: p.title, riseOnHover: true }).addTo(layer);
        m.bindPopup(popupHtml(p), { className: 'aaum-popup', closeButton: false, minWidth: 200, maxWidth: 200 });
        m.on('click', function () { if (opts.onSelect) opts.onSelect(p.id); });
        markers[p.id] = m;
      });
      return valid;
    }

    function drawRoute(valid) {
      if (!opts.walkRoute) return;
      var pts = valid.filter(function (p) { return p.stop != null; })
        .sort(function (a, b) { return a.stop - b.stop; })
        .map(function (p) { return [p.lat, p.lng]; });
      if (pts.length > 1) L.polyline(pts, { color: '#222', weight: 3, opacity: 0.7, dashArray: '8 8' }).addTo(layer);
    }

    function fit(valid) {
      if (valid.length > 1) map.fitBounds(L.latLngBounds(valid.map(function (p) { return [p.lat, p.lng]; })), { padding: [40, 40], maxZoom: 18 });
      else if (valid.length === 1) map.setView([valid[0].lat, valid[0].lng], 17);
    }

    function render(list, initial) {
      var valid = draw(list);
      drawRoute(valid);
      var focus = initial && opts.focusId && markers[opts.focusId];
      if (focus) {
        map.setView(focus.getLatLng(), 18);
        focus.openPopup();
      } else {
        fit(valid);
      }
    }

    render(pieces, true);
    setTimeout(function () { map.invalidateSize(); }, 0);
    return { map: map, update: function (list) { render(list, false); } };
  }

  window.renderMap = function (el, pieces, opts) {
    if (typeof el === 'string') el = document.getElementById(el);
    if (!el) return null;
    if (window.L) return build(el, pieces, opts);
    var pending = { map: null, update: function (l) { pieces = l; } };
    load(function () {
      var r = build(el, pieces, opts);
      pending.map = r.map;
      pending.update = r.update;
    });
    return pending;
  };
})();
