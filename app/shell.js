// The XP shell: screen scaling, focus (remote + pointer), taskbar, start menu, menus, windows.
var $ = function (s) { return document.querySelector(s); }, X = {};
function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html !== undefined) e.innerHTML = html; return e; }
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function ic(n, s) { return 'a/i/' + n + '-' + (s || 48) + '.png'; }
// an icon is either a built-in name or "tv:<app id>"
function icon(n, s) { if (n && n.slice(0, 3) === 'tv:') return TV.icons[n.slice(3)] || APPICON[n.slice(3)] || letter(n.slice(3)); return ic(n || 'app', s); }
// Until the TV hands over the real icon: a coloured tile with the first letter.
var LET = {};
function letter(id) {
  if (LET[id]) return LET[id]; var a = app(id), t = (a ? a.title : id).trim(), h = 0; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 360;
  var fix = { netflix: '#b20710', 'youtube.leanback.v4': '#e02020', amazon: '#1399d6', 'com.disney.disneyplus-prod': '#0c2a7a', 'spotify-beehive': '#1a9e4b', 'com.israeltv.plus': '#0a50c8' }[id], c = fix || 'hsl(' + h + ',60%,42%)';
  return LET[id] = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><defs><linearGradient id="g" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".5"/><stop offset=".5" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-opacity=".22"/></linearGradient></defs><rect x="2" y="2" width="44" height="44" rx="7" fill="' + c + '"/><rect x="2" y="2" width="44" height="44" rx="7" fill="url(#g)" stroke="#000" stroke-opacity=".35"/><text x="24" y="33" text-anchor="middle" font-family="Tahoma,Arial" font-weight="700" font-size="25" fill="#fff">' + esc(t.charAt(0)) + '</text></svg>');
}
function bd(t) { return '<bdi>' + esc(t) + '</bdi>'; }
var APPICON = { 'com.webos.app.livetv': ic('display'), 'com.webos.app.browser': ic('globe'), 'com.palm.app.settings': ic('control'), 'com.webos.app.mediadiscovery': ic('wmp'), 'com.webos.app.discovery': ic('addrem') };
var store = { get: function (k, d) { try { var v = JSON.parse(localStorage.getItem('xp.' + k)); return v == null ? d : v; } catch (e) { return d; } }, set: function (k, v) { try { localStorage.setItem('xp.' + k, JSON.stringify(v)); } catch (e) {} } };
var cfg = Object.assign({ wall: 'bliss', wallPos: 'cover', scale: 2, saver: 5, user: '', sounds: true, boot: true }, store.get('cfg', {}));
if (!cfg.user || cfg.user === 'משתמש' || cfg.user === 'User') cfg.user = _('משתמש');
function saveCfg() { store.set('cfg', cfg); }

/* ---- screen ---- */
var W = 960, H = 540;
function layout() {
  var k = Math.min(innerWidth / 1920, innerHeight / 1080) || 1;
  X.k = cfg.scale * k; W = Math.round(1920 / cfg.scale); H = Math.round(1080 / cfg.scale);
  var s = $('#stage').style; s.width = W + 'px'; s.height = H + 'px'; s.transform = 'scale(' + X.k + ')';
}
function wallpaper() { $('#wall').style.backgroundImage = cfg.wall ? 'url(a/w/' + cfg.wall + '.jpg)' : 'none'; $('#wall').style.backgroundSize = cfg.wallPos; }
function rect(e) { var r = e.getBoundingClientRect(), k = X.k; return { l: r.left / k, t: r.top / k, r: r.right / k, b: r.bottom / k, w: r.width / k, h: r.height / k }; }

/* ---- sound ---- */
var snds = {};
function snd(n) { if (!cfg.sounds) return; try { var a = snds[n] || (snds[n] = new Audio('a/s/' + n + '.mp3')); a.currentTime = 0; var p = a.play(); if (p) p.catch(function () {}); } catch (e) {} }

/* ---- focus ----
   e._go  = OK / click,  e._ctx = long OK / right click / yellow,  e._hot = runs when focused,  e._key(dir) = own arrow handling (true = used) */
var F = null;
function f(e, go, ctx) { e.classList.add('f'); e._go = go; if (ctx) e._ctx = ctx; return e; }
function setF(e, mouse) {
  if (F === e) return;
  if (F) F.classList.remove('foc');
  F = e; if (!e) return;
  e.classList.add('foc');
  if (!mouse) { reveal(e); if (/INPUT|TEXTAREA/.test((document.activeElement || {}).tagName) && document.activeElement !== e) document.activeElement.blur(); }
  if (e._hot) e._hot(mouse);
}
function reveal(e) {
  for (var p = e.parentElement; p && p.id !== 'stage'; p = p.parentElement) if (p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY)) {
    var a = rect(e), b = rect(p); if (a.t < b.t + 4) p.scrollTop -= b.t + 4 - a.t; else if (a.b > b.b - 4) p.scrollTop += a.b - b.b + 4;
  }
}
function scope() {
  var full = $('#full').lastElementChild; if (full) return [full];
  var m = $('#modal').lastElementChild; if (m) return [m];
  if (X.menus.length) return [X.menus[X.menus.length - 1].el];
  if ($('#volp')) return [$('#volp')];
  if (!$('#start').classList.contains('hide')) return [$('#start')];
  if (X.active && X.active.modal) return [X.active.el];
  return [X.active ? X.active.el : $('#desk'), $('#bar')].concat($('#bal') ? [$('#bal')] : []);
}
function cands() {
  var a = []; scope().forEach(function (s) { [].push.apply(a, s.querySelectorAll('.f')); });
  return a.filter(function (e) { return !e.classList.contains('dis') && e.offsetParent !== null; });
}
function first() { var c = cands(); setF(c.filter(function (e) { return e._def; })[0] || c[0] || null); }
function move(d) {
  if (!F || !document.contains(F) || !scope().some(function (s) { return s.contains(F); })) return first();
  if (F._key && F._key(d)) return;
  var a = rect(F), best = null, bs = 1e9, cx = (a.l + a.r) / 2, cy = (a.t + a.b) / 2;
  cands().forEach(function (e) {
    if (e === F) return;
    var b = rect(e), p, s, bx = (b.l + b.r) / 2, by = (b.t + b.b) / 2;
    if (d === 'L') { if (bx >= cx - 1) return; p = a.l - b.r; } else if (d === 'R') { if (bx <= cx + 1) return; p = b.l - a.r; }
    else if (d === 'U') { if (by >= cy - 1) return; p = a.t - b.b; } else { if (by <= cy + 1) return; p = b.t - a.b; }
    var hor = d === 'L' || d === 'R';
    s = hor ? Math.max(0, a.t - b.b, b.t - a.b) : Math.max(0, a.l - b.r, b.l - a.r);
    var over = hor ? Math.min(a.b, b.b) - Math.max(a.t, b.t) : Math.min(a.r, b.r) - Math.max(a.l, b.l);
    if (hor && over <= 0 && s > 60) return;
    p = Math.max(p, -5);
    var score = p + s * 2.5 + (over > 0 ? 0 : 25) + Math.abs(hor ? by - cy : bx - cx) * .12;
    if (score < bs) { bs = score; best = e; }
  });
  if (best) setF(best);
}
function hit(e) { while (e && e.id !== 'stage') { if (e.classList && e.classList.contains('f')) return e; e = e.parentElement; } return null; }
function inScope(e) { return scope().some(function (s) { return s.contains(e); }) || X.menus.some(function (m) { return m.el.contains(e); }); }

/* ---- menus ----  item: {t, i, go, sub:[..]|fn, dis, b, ck, dot} or '-' */
X.menus = [];
function openMenu(items, x, y, opt) {
  opt = opt || {}; if (typeof items === 'function') items = items();
  var m = el('div', 'menu' + (opt.prog ? ' prog' : '')), rec = { el: m, from: opt.from, prog: opt.prog }, n = 0;
  items.forEach(function (o) {
    if (o === '-') { if (!opt.prog) m.appendChild(el('div', 'ms')); return; }
    n++;
    var e = el('div', 'mi' + (o.sub ? ' sub' : '') + (o.dis ? ' dis' : '') + (o.b ? ' b' : '') + (o.ck ? ' ck' : '') + (o.dot ? ' dot' : ''), (o.i ? '<img src="' + icon(o.i, 32) + '">' : '') + '<span>' + bd(o.t) + '</span>');
    f(e, function () { if (o.dis) return; if (o.sub) return sub(); closeMenus(); hideStart(); o.go && o.go(); }, o.ctx);
    function sub(noFocus) { if (e._open) return; var r = rect(e); while (X.menus.length && X.menus[X.menus.length - 1] !== rec) popMenu(); openMenu(o.sub, RTL ? r.l + 3 : r.r - 3, r.t - 3, { prog: opt.prog, from: e, noFocus: noFocus }); }
    e._hot = function (mouse) { if (mouse) { while (X.menus.length > 1 && X.menus[X.menus.length - 1] !== rec && X.menus.indexOf(rec) >= 0 && X.menus[X.menus.length - 1].from !== e) popMenu(); if (o.sub) sub(true); } };
    e._key = function (d) { if (d === (RTL ? 'L' : 'R') && o.sub) { sub(); return true; } if (d === (RTL ? 'R' : 'L') && opt.from) { popMenu(true); return true; } return false; };
    m.appendChild(e);
  });
  if (!n) m.appendChild(el('div', 'mi dis', _('<span>(ריק)</span>')));
  $('#menus').appendChild(m);
  if (opt.prog) m.style.gridTemplateRows = 'repeat(' + Math.min(Math.max(n, 1), Math.floor((H - 46) / 21)) + ',21px)';
  var w = m.offsetWidth, h = m.offsetHeight, l = RTL ? x - w : x;
  if (RTL ? l < 0 : l + w > W) l = !opt.from ? (RTL ? 0 : W - w) : RTL ? Math.max(0, Math.min(W - w, rect(opt.from).r - 3)) : Math.max(0, rect(opt.from).l + 3 - w);
  m.style.left = Math.min(l, W - w) + 'px';
  var top = opt.up ? y - h : y; if (top + h > H - (opt.prog ? 32 : 2)) top = opt.prog || opt.from ? H - h - 32 : Math.max(0, y - h);
  m.style.top = Math.max(0, top) + 'px';
  X.menus.push(rec); if (!opt.noFocus) first(); return rec;
}
function popMenu(focus) { var m = X.menus.pop(); if (!m) return; m.el.remove(); if (m.close) m.close(); if (focus) setF(m.from && document.contains(m.from) ? m.from : null); }
function closeMenus() { while (X.menus.length) popMenu(); }
function ctxAt(e, items) { var r = rect(e); closeMenus(); openMenu(items, X.mx != null && X.mouse ? X.mx : (r.l + r.r) / 2 + (RTL ? 40 : -40), X.mx != null && X.mouse ? X.my : (r.t + r.b) / 2, { from: X.mouse ? null : e }); }

/* ---- windows ---- */
X.wins = []; X.active = null; var zi = 1, wid = 0;
function win(o) {
  if (o.id) { var ex = X.wins.filter(function (w) { return w.id === o.id; })[0]; if (ex) { activate(ex); return null; } }
  var w = { id: o.id, title: o.title, icon: o.icon, modal: o.modal, onclose: o.onclose, n: ++wid }, e = w.el = el('div', 'win'), cap = el('div', 'cap sk');
  cap.innerHTML = '<img class="ic" src="' + icon(o.icon, 32) + '"><span></span>'; if (o.modal && !o.icon) cap.firstChild.remove();
  if (!o.modal) {
    var mn = f(el('div', 'cb mn', '<i></i>'), function () { minimize(w); }), mx = el('div', 'cb mx' + (o.fixed ? ' dis' : ''), '<i></i>');
    if (!o.fixed) f(mx, function () { maximize(w); }); cap.appendChild(mn); cap.appendChild(mx);
  }
  cap.appendChild(f(el('div', 'cb x', '<i></i>'), function () { close(w); }));
  e.appendChild(cap); w.body = el('div', 'body'); 
  if (o.menu) { var mb = el('div', 'mbar'); o.menu.forEach(function (m) { var b = f(el('div', 'mb', esc(m.t)), function () { var r = rect(b); b.classList.add('on'); openMenu(m.sub, RTL ? r.r : r.l, r.b, { from: b }).close = function () { b.classList.remove('on'); }; }); mb.appendChild(b); }); if (!o.fixed) mb.appendChild(el('div', 'fl', '<img src="a/c/flag.png">')); w.body.appendChild(mb); }
  e.appendChild(w.body); $('#wins').appendChild(e);
  w.setTitle = function (t) { w.title = t; cap.querySelector('span').textContent = t; drawTasks(); };
  w.w = Math.min(o.w || 400, W); w.h = o.h ? Math.min(o.h, H - 30) : 0; e.style.width = o.w ? w.w + 'px' : 'auto'; if (w.h) e.style.height = w.h + 'px';
  w.place = function () { w.x = Math.max(0, Math.round((W - e.offsetWidth) / 2 + (o.modal ? 0 : (w.n % 5 - 2) * 18))); w.y = Math.max(0, Math.round((H - 30 - e.offsetHeight) / 2 + (o.modal ? 0 : (w.n % 5 - 2) * 12))); if (w.y + e.offsetHeight > H - 30) w.y = Math.max(0, H - 30 - e.offsetHeight); pos(w); };
  drag(cap, w); cap.addEventListener('dblclick', function (ev) { if (!o.modal && !o.fixed && !hit(ev.target)) maximize(w); });
  e.addEventListener('mousedown', function () { if (X.active !== w) activate(w, true); }, true);
  w.prev = X.active; X.wins.push(w); w.setTitle(o.title); if (o.build) o.build(w); w.place(); activate(w); return w;
}
function pos(w) { w.el.style.left = w.x + 'px'; w.el.style.top = w.y + 'px'; }
function drag(cap, w) {
  cap.addEventListener('mousedown', function (ev) {
    if (ev.button || hit(ev.target) || w.max) return; var sx = ev.clientX / X.k - w.x, sy = ev.clientY / X.k - w.y;
    function mv(e) { w.x = Math.max(60 - w.el.offsetWidth, Math.min(W - 60, e.clientX / X.k - sx)); w.y = Math.max(0, Math.min(H - 56, e.clientY / X.k - sy)); pos(w); }
    function up() { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); } addEventListener('mousemove', mv); addEventListener('mouseup', up);
  });
}
function activate(w, keepF) {
  if (w && !w.modal) { var md = X.wins.filter(function (x) { return x.modal && x.prev === w; })[0]; if (md) w = md; }
  X.active = w; if (w) { w.min = false; w.el.classList.remove('hide'); w.el.style.zIndex = ++zi; }
  X.wins.forEach(function (x) { x.el.classList.toggle('ina', x !== w); }); drawTasks();
  if (!keepF) { if (w) { if (w.focus && document.contains(w.focus) && w.el.contains(w.focus)) setF(w.focus); else { var c = cands().filter(function (e) { return w.el.contains(e); }), b = c.filter(function (e) { return e._def; })[0] || c.filter(function (e) { return !e.closest('.cap,.mbar,.tbar,.side'); })[0] || c[0]; setF(b || null); } } else first(); }
}
function topWin(not) { return X.wins.filter(function (x) { return !x.min && x !== not; }).sort(function (a, b) { return b.el.style.zIndex - a.el.style.zIndex; })[0] || null; }
function minimize(w) { w.min = true; w.focus = null; w.el.classList.add('hide'); snd('min'); activate(topWin()); }
function maximize(w) {
  w.max = !w.max; w.el.classList.toggle('max', w.max); var s = w.el.style;
  if (w.max) { s.left = s.top = 0; s.width = W + 'px'; s.height = H - 30 + 'px'; } else { s.width = w.w + 'px'; s.height = w.h ? w.h + 'px' : 'auto'; pos(w); }
}
function close(w) { if (w.onclose && w.onclose() === false) return; var i = X.wins.indexOf(w); if (i < 0) return; X.wins.splice(i, 1); w.el.remove(); activate(w.modal && w.prev && X.wins.indexOf(w.prev) >= 0 ? w.prev : topWin()); }
function showDesktop() { var v = X.wins.filter(function (w) { return !w.min && !w.modal; }); if (v.length) { v.forEach(function (w) { w.min = true; w.el.classList.add('hide'); }); X.hid = v; activate(null); } else if (X.hid) { X.hid.forEach(function (w) { if (X.wins.indexOf(w) >= 0) activate(w); }); X.hid = null; } }
function btn(t, go, def, dis) { var b = el('div', 'btn sk' + (def ? ' def' : '') + (dis ? ' dis' : ''), esc(t)); if (!dis) f(b, go); if (def) b._def = true; return b; }
function msg(title, html, i, buttons, sound) {
  snd(sound || (i === 'info' ? 'ding' : 'error'));
  win({ title: title, modal: true, fixed: true, build: function (w) {
    var b = w.body; b.classList.add('dlg'); b.innerHTML = '<div class="row" style="align-items:flex-start;max-width:330px;min-width:190px"><img src="' + ic(i || 'info', 32) + '" style="width:32px;height:32px;margin-inline-end:12px"><div style="padding-top:3px;overflow-wrap:anywhere">' + html + '</div></div>';
    var r = el('div', 'btns'); r.style.justifyContent = 'center'; (buttons || [[_('אישור')]]).forEach(function (x, n) { r.appendChild(btn(x[0], function () { close(w); x[1] && x[1](); }, !n)); }); b.appendChild(r);
  } });
}

/* ---- taskbar ---- */
function drawTasks() {
  var t = $('#tasks'); if (!t) return; var fw = F && F._w; t.innerHTML = '';
  X.wins.forEach(function (w) {
    if (w.modal) return; var b = el('div', 'tk sk' + (X.active === w || (X.active && X.active.modal && X.active.prev === w) ? ' act' : ''), '<img src="' + icon(w.icon, 32) + '"><span>' + esc(w.title) + '</span>'); b._w = w;
    f(b, function () { if (X.lastAct === w && !w.min) minimize(w); else { if (w.min) snd('restore'); activate(w); } }, function () { ctxAt(b, [{ t: _('שחזר'), dis: !w.min && !w.max, go: function () { if (w.max) maximize(w); activate(w); } }, { t: _('מזער'), dis: w.min, go: function () { minimize(w); } }, { t: _('הגדל'), dis: w.max || w.h === 0, go: function () { activate(w); maximize(w); } }, '-', { t: _('סגור'), b: 1, go: function () { close(w); } }]); });
    t.appendChild(b); if (fw === w) { F = null; setF(b, true); }
  });
}
function drawBar() {
  var b = $('#bar'); b.innerHTML = '';
  var s = f(el('div', '', _('<img src="a/c/flag.png"><b>התחל</b>')), toggleStart, function () { ctxAt(s, barMenu()); }); s.id = 'sbtn'; b.appendChild(s);
  b.appendChild(el('div', 'grip')); var q = el('div'); q.id = 'ql';
  [['desk', showDesktop], ['ie', function () { run('ie'); }], ['wmp', function () { run('wmp'); }]].forEach(function (x) { q.appendChild(f(el('div', 'q', '<img src="' + ic(x[0], 32) + '">'), x[1])); }); b.appendChild(q);
  b.appendChild(el('div', 'grip')); var t = el('div'); t.id = 'tasks'; b.appendChild(t);
  t.addEventListener('contextmenu', function () { if (!F || !t.contains(F)) { X.mouse = true; openMenu(barMenu(), X.mx, X.my); } });
  var y = el('div', 'sk'); y.id = 'tray';
  y.appendChild(f(el('div', 'ti', '<img src="' + ic('netc', 32) + '">'), function () { run('net'); })); y.appendChild(f(el('div', 'ti', '<img src="' + ic('sound', 32) + '">'), volPopup, function () { ctxAt(F, [{ t: _('פתח פקד עוצמת קול'), b: 1, go: volPopup }, { t: TV.muted ? _('בטל השתקה') : _('השתק'), go: function () { TV.setMute(!TV.muted); } }]); }));
  var c = f(el('div'), function () { run('date'); }); c.id = 'clock'; y.appendChild(c); b.appendChild(y); tick(); drawTasks();
}
function tick() { var d = new Date(); if ($('#clock')) $('#clock').textContent = RTL ? d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2) : (d.getHours() % 12 || 12) + ':' + ('0' + d.getMinutes()).slice(-2) + (d.getHours() < 12 ? ' AM' : ' PM'); }
function barMenu() { return [{ t: _('הצג את שולחן העבודה'), go: showDesktop }, '-', { t: _('מנהל המשימות'), go: function () { run('taskmgr'); } }, '-', { t: _('מאפיינים'), go: function () { run('display'); } }]; }
function volPopup() {
  if ($('#volp')) return closePop(); hideStart(); closeMenus(); var v = el('div', '', _('עוצמת קול<div id="vtr"><img src="a/c/tk0.png"></div>')); v.id = 'volp'; $('#pop').appendChild(v); var t = v.querySelector('#vtr');
  function draw() { t.firstChild.style.top = (100 - TV.volume) * .75 + 'px'; m.classList.toggle('on', TV.muted); }
  f(t, function () { closePop(); }); t._key = function (d) { if (d === 'U' && TV.volume < 100) { TV.setVolume(TV.volume + 2); draw(); return true; } if (d === 'D' && TV.volume > 0) { TV.setVolume(TV.volume - 2); draw(); return true; } return d === 'U'; };
  t.addEventListener('mousedown', function (e) { function g(ev) { TV.setVolume(Math.round(100 - (ev.clientY / X.k - rect(t).t - 5) / .75)); draw(); } g(e); t._drag = true; function up() { removeEventListener('mousemove', g); removeEventListener('mouseup', up); } addEventListener('mousemove', g); addEventListener('mouseup', up); });
  var m = f(el('div', 'ck', _('<i></i>השתק')), function () { TV.setMute(!TV.muted); draw(); }); v.appendChild(m); draw(); TV.getVolume(draw); X.ret = F; first();
}
function closePop() { var v = $('#volp'); if (v) { v.remove(); setF(X.ret && document.contains(X.ret) ? X.ret : null); } }
function balloon(t, h, i, go, stay) {
  closeBalloon(); var b = f(el('div', '', '<b><img src="' + ic(i || 'info', 32) + '">' + esc(t) + '</b>' + h), function () { closeBalloon(); go && go(); }); b.id = 'bal'; $('#pop').appendChild(b); snd('balloon'); clearTimeout(X.bt); if (!stay) X.bt = setTimeout(closeBalloon, 12000);
}
function closeBalloon() { var b = $('#bal'); if (b) { if (F === b) F = null; b.remove(); } }

/* ---- start menu ---- */
var PINS = ['youtube.leanback.v4', 'netflix', 'com.israeltv.plus', 'amazon', 'com.disney.disneyplus-prod', 'com.webos.app.discovery', 'spotify-beehive', 'com.palm.app.settings'];
function app(id) { return TV.apps.filter(function (a) { return a.id === id; })[0]; }
function mfu() { var c = store.get('use', {}); return TV.apps.slice().filter(function (a) { return a.id !== 'com.webos.app.browser' && a.id !== 'com.webos.app.livetv'; }).sort(function (a, b) { var s = function (x) { var p = PINS.indexOf(x.id); return (c[x.id] || 0) * 10 + (p < 0 ? 0 : 9 - p); }; return s(b) - s(a); }).slice(0, 5); }
function drawStart() {
  var s = $('#start'); s.innerHTML = '<div id="sm-u" class="sk"><div class="tile"><img src="a/c/avatar.png"></div><b>' + esc(cfg.user) + '</b></div><div id="sm-m"><div id="sm-p"></div><div id="sm-r"></div></div><div id="sm-f" class="sk"></div>';
  var p = $('#sm-p'), r = $('#sm-r'), q = $('#sm-f');
  function L(i, t, sub, go, ctx) { var e = f(el('div', 'sp', '<img src="' + icon(i) + '"><div>' + (sub ? '<b>' + esc(t) + '</b><small>' + esc(sub) + '</small>' : bd(t)) + '</div>'), function () { hideStart(); go(); }, ctx && function () { ctxAt(e, ctx); }); p.appendChild(e); return e; }
  L('ie', _('אינטרנט'), 'Internet Explorer', function () { run('ie'); })._def = true; L('display', _('טלוויזיה'), _('שידור חי'), function () { launch('com.webos.app.livetv'); });
  p.appendChild(el('div', 'sep1')); mfu().forEach(function (a) { L('tv:' + a.id, a.title, '', function () { launch(a.id); }, appMenu(a)); });
  var all = f(el('div', '', _('כל התוכניות<img src="') + pic('more') + '">'), function () { openAll(); }); all.id = 'allp'; all._key = function (d) { if (d === (RTL ? 'L' : 'R')) { openAll(); return true; } }; p.appendChild(all);
  function openAll() { if (X.menus.length) return; var z = rect(all); openMenu(programs(), RTL ? z.l + 8 : z.r - 8, z.b + 2, { prog: true, up: true, from: all }); }
  all._hot = function (m) { if (m) { clearTimeout(X.at); X.at = setTimeout(function () { if (F === all) { openAll(); } }, 350); } };
  [['mydocs', _('המסמכים שלי'), 1, 'docs'], ['pics', _('התמונות שלי'), 1, 'pics'], ['music', _('המוסיקה שלי'), 1, 'music'], ['mycomp', _('המחשב שלי'), 1, 'mycomp'], 0, ['control', _('לוח הבקרה'), 0, 'control'], ['net', _('מיקומי הרשת שלי'), 0, 'net'], 0, ['help', _('עזרה ותמיכה'), 0, 'help'], ['search', _('חיפוש'), 0, 'search'], ['run', _('הפעלה...'), 0, 'run']].forEach(function (x) {
    if (!x) return r.appendChild(el('div', 'sep2')); r.appendChild(f(el('div', 'sr', '<img src="' + ic(x[0]) + '">' + (x[2] ? '<b>' + x[1] + '</b>' : x[1])), function () { hideStart(); run(x[3]); }));
  });
  [['lo0', _('ניתוק'), logoffDlg], ['lo2', _('כיבוי המחשב'), shutdownDlg]].forEach(function (x) { q.appendChild(f(el('div', 'fb', '<img src="a/c/' + x[0] + '.png">' + x[1]), function () { hideStart(); x[2](); })); });
}
function toggleStart() { if ($('#start').classList.contains('hide')) { closeMenus(); closePop(); drawStart(); $('#start').classList.remove('hide'); $('#sbtn').classList.add('on'); snd('click'); X.sret = F && F.id !== 'sbtn' ? F : null; first(); } else { hideStart(); } }
function hideStart() { if ($('#start').classList.contains('hide')) return; closeMenus(); $('#start').classList.add('hide'); $('#sbtn').classList.remove('on'); F = null; if (X.sret && document.contains(X.sret)) setF(X.sret); else setF($('#sbtn')); }
function programs() {
  var g = /pinball|doom|wolf|angry|ninja|tower|sonic|game|airxonix|pacxon|dave|tetris/i, by = function (a, b) { return a.title.localeCompare(b.title, LANG); };
  var it = function (a) { return { t: a.title, i: 'tv:' + a.id, go: function () { launch(a.id); } }; }, games = TV.apps.filter(function (a) { return g.test(a.id + a.title); }).sort(by);
  return [{ t: _('קטלוג התוכניות של LG'), i: 'addrem', go: function () { launch('com.webos.app.discovery'); } }, { t: _('עזרים'), i: 'group', sub: [{ t: _('מחשבון'), i: 'calc', go: function () { run('calc'); } }, { t: _('פנקס רשימות'), i: 'notepad', go: function () { run('notepad'); } }, { t: _('הפעלה...'), i: 'run', go: function () { run('run'); } }, { t: _('מנהל המשימות'), i: 'task', go: function () { run('taskmgr'); } }, { t: _('סייר Windows'), i: 'folder', go: function () { run('docs'); } }] },
    { t: _('משחקים'), i: 'group', sub: [{ t: _('שולה המוקשים'), i: 'mine', go: function () { run('winmine'); } }].concat(games.map(it)) }, { t: _('מקורות'), i: 'group', sub: function () { return TV.inputs.map(function (x) { return { t: x.label, i: 'pc', go: function () { goInput(x); } }; }); } }]
    .concat(TV.apps.filter(function (a) { return !g.test(a.id + a.title); }).sort(by).map(it));
}

/* ---- launching ---- */
function launch(id, params) {
  var u = store.get('use', {}); u[id] = (u[id] || 0) + 1; store.set('use', u);
  var a = app(id) || { title: id }; busy(); TV.launch(id, params, function (e) { if (e) msg(a.title, TV.real ? _('ל- Windows אין אפשרות להפעיל את \'') + esc(a.title) + '\'.<br><br>' + esc(e) : _('במחשב אין טלוויזיה, ולכן היישום \'') + esc(a.title) + _('\' לא נפתח.'), 'cut_'); });
}
function goInput(i) { busy(); TV.input(i, function (e) { if (e) msg(i.label, _('אין אפשרות לעבור אל ') + esc(i.label) + '.', 'cut_'); }); }
function busy() { $('#stage').style.cursor = 'progress'; setTimeout(function () { $('#stage').style.cursor = ''; }, 1500); }
function appMenu(a) {
  return function () {
    var d = store.get('desk', DESK), on = d.indexOf(a.id) >= 0;
    return [{ t: _('פתח'), b: 1, go: function () { launch(a.id); } }, '-', on ? { t: _('מחק'), go: function () { unpin(a.id); } } : { t: _('שלח אל שולחן העבודה (צור קיצור דרך)'), go: function () { d.push(a.id); store.set('desk', d); drawDesk(); } }, '-', { t: _('מאפיינים'), go: function () { props(a); } }];
  };
}
function unpin(id) { msg(_('אישור מחיקת קיצור דרך'), _('האם אתה בטוח שברצונך להעביר את \'') + esc((app(id) || {}).title || id) + _('\' לסל המיחזור?<br>היישום עצמו יישאר מותקן.'), 'bin', [[_('כן'), function () { store.set('desk', store.get('desk', DESK).filter(function (x) { return x !== id; })); var b = store.get('bin', []); if (b.indexOf(id) < 0) b.push(id); store.set('bin', b); drawDesk(); snd('recycle'); }], [_('לא')]], 'excl'); }

/* ---- desktop ---- */
var DESK = ['youtube.leanback.v4', 'netflix', 'com.israeltv.plus', 'amazon', 'com.disney.disneyplus-prod', 'com.webos.app.livetv'];
function drawDesk() {
  var d = $('#desk'), fk = F && F._k; d.innerHTML = '';
  var L = [['mydocs', _('המסמכים שלי'), 'docs'], ['mycomp', _('המחשב שלי'), 'mycomp'], ['net', _('מיקומי הרשת שלי'), 'net'], ['ie', 'Internet Explorer', 'ie']].map(function (x) { return { i: x[0], t: x[1], k: x[2], go: function () { run(x[2]); }, ctx: [{ t: _('פתח'), b: 1, go: function () { run(x[2]); } }, '-', { t: _('מאפיינים'), go: function () { run(x[2] === 'mycomp' ? 'system' : x[2] === 'docs' ? 'users' : 'display'); } }] }; });
  store.get('desk', DESK).forEach(function (id) { var a = app(id); if (a) L.push({ i: 'tv:' + id, t: a.title, k: id, lnk: 1, go: function () { launch(id); }, ctx: appMenu(a) }); });
  var per = Math.floor((H - 34) / 72);
  function add(o, x, y) { var e = f(el('div', 'dic' + (o.lnk ? ' lnk' : ''), '<div class="im"><img src="' + icon(o.i) + '"></div><span>' + bd(o.t) + '</span>'), o.go, function () { ctxAt(e, o.ctx); }); e._k = o.k; e.style[RTL ? 'right' : 'left'] = x + 'px'; e.style.top = y + 'px'; d.appendChild(e); if (fk === o.k) { F = null; setF(e, true); } }
  L.forEach(function (o, i) { add(o, 4 + Math.floor(i / per) * 78, 6 + i % per * 72); });
  var n = store.get('bin', []).length; add({ i: n ? 'binfull' : 'bin', t: _('סל המיחזור'), k: 'bin', go: function () { run('bin'); }, ctx: [{ t: _('פתח'), b: 1, go: function () { run('bin'); } }, { t: _('רוקן את סל המיחזור'), dis: !n, go: emptyBin }] }, W - 82, H - 100);
}
function emptyBin() { msg(_('אישור מחיקת פריטים'), _('האם אתה בטוח שברצונך לרוקן את סל המיחזור?'), 'binfull', [[_('כן'), function () { store.set('bin', []); snd('recycle'); drawDesk(); X.wins.forEach(function (w) { w.reload && w.reload(); }); }], [_('לא')]], 'excl'); }
function deskMenu() { return [{ t: _('סדר סמלים'), sub: [{ t: _('רענן מיקום'), go: drawDesk }] }, { t: _('רענן'), go: function () { drawDesk(); if (TV.status === 'ready') TV.refresh(); else TV.connect(); } }, '-', { t: _('חדש'), sub: [{ t: _('מסמך טקסט'), i: 'txt', go: function () { run('notepad'); } }] }, '-', { t: _('מאפיינים'), go: function () { run('display'); } }]; }

/* ---- shutdown / log off ---- */
function choice(o) {
  hideStart(); closeMenus(); X.mret = F; $('#world').classList.add('gray');
  var v = el('div', 'veil'), d = el('div', 'sdlg'); d.style.cssText = 'width:' + o.w + 'px;height:' + o.h + 'px;left:' + (W - o.w) / 2 + 'px;top:' + (H - o.h) / 2 + 'px;background:url(' + pic(o.bg) + ') 0 0/100% 100%';
  d.innerHTML = '<h1>' + o.t + '</h1><img class="flg" src="a/c/sdflag.png">'; var s = el('div', 'sbs'); if (o.top) s.style.top = o.top + 'px';
  o.b.forEach(function (x, i) { var b = f(el('div', 'sb', '<i></i>' + x[0]), function () { end(); x[2](); }); b.firstChild.style.backgroundImage = 'url(a/c/' + x[1] + '.png)'; if (i === o.def) b._def = true; s.appendChild(b); }); d.appendChild(s); d.appendChild(btn(_('ביטול'), end)); v.appendChild(d); $('#modal').appendChild(v);
  v._back = end; function end() { v.remove(); $('#world').classList.remove('gray'); F = null; setF(X.mret && document.contains(X.mret) ? X.mret : $('#sbtn')); } first();
}
function needTv(what) { return function (e) { if (e) { $('#full').innerHTML = ''; msg(_('כיבוי המחשב'), TV.real ? _('הטלוויזיה לא אישרה ל- Windows ') + what + _('.<br>אשר את החיבור דרך הבלון שליד השעון ונסה שוב.') : _('במחשב אין טלוויזיה לכבות.'), 'info'); } }; }
function shutdownDlg() { choice({ t: _('כבה את המחשב'), bg: 'sd', w: 313, h: 198, def: 1, b: [[_('המתנה'), 'sdb3', function () { TV.screenOff(needTv(_('לכבות את המסך'))); }], [_('כיבוי'), 'sdb0', function () { leaving('shutdown', _('מבצע כיבוי...'), function () { TV.power(needTv(_('לכבות אותה'))); }); }], [_('הפעלה מחדש'), 'sdb6', function () { leaving('shutdown', _('מבצע כיבוי...'), function () { closeAll(); BOOT.boot(); }); }]] }); }
function logoffDlg() { choice({ t: _('צא מ- Windows'), bg: 'lg', w: 313, h: 198, def: 1, b: [[_('מסך הבית של LG'), 'lgb0', function () { TV.exit(); }], [_('נתק'), 'lgb3', function () { leaving('logoff', _('שומר את ההגדרות שלך...'), function () { closeAll(); BOOT.logon(); }); }]] }); }
function closeAll() { X.wins.slice().forEach(function (w) { w.onclose = null; close(w); }); }
function leaving(s, t, cb) { snd(s); BOOT.message(t); setTimeout(cb, 2600); }

/* ---- input: remote, keyboard, pointer ---- */
var okT = 0, okE = null, lastIn = Date.now();
function alive() { lastIn = Date.now(); if (X.saver) { X.saver(); return true; } return false; }
function back() {
  if (X.menus.length) return popMenu(true); if ($('#volp')) return closePop(); var full = $('#full').lastElementChild; if (full) { if (full._back) full._back(); return; }
  var m = $('#modal').lastElementChild; if (m) return m._back && m._back(); if (!$('#start').classList.contains('hide')) return hideStart(); if ($('#bal') && F === $('#bal')) return closeBalloon();
  if (X.active) return close(X.active); logoffDlg();
}
function context() { if (X.menus.length) return popMenu(true); if (F && F._ctx) return F._ctx(); if ($('#full').lastElementChild || $('#modal').lastElementChild) return; if (!X.active) { var r = { from: F }; openMenu(deskMenu(), W / 2, H / 3, r); } }
addEventListener('keydown', function (e) {
  if (alive()) return e.preventDefault(); var k = e.keyCode, t = document.activeElement, typing = t && /INPUT|TEXTAREA/.test(t.tagName);
  var full = $('#full').lastElementChild; if (full && full._skip && !e.repeat) { full._skip(); return e.preventDefault(); }
  X.mouse = false; if (typing) { if (k === 461 || k === 27) { t.blur(); e.preventDefault(); return; } if (k === 13 && t._enter) { t._enter(); return e.preventDefault(); } if (t.tagName === 'TEXTAREA' || k === 37 || k === 39 || (k !== 38 && k !== 40 && k < 403)) return; t.blur(); }
  var d = { 37: 'L', 38: 'U', 39: 'R', 40: 'D' }[k];
  if (d) { e.preventDefault(); return move(d); }
  if (k === 13) { e.preventDefault(); if (!e.repeat) { okE = F; okT = setTimeout(function () { okT = 0; if (okE && okE === F && okE._ctx) { okE = null; context(); } }, 650); } return; }
  if (e.repeat) return;
  if (k === 461 || k === 27) { e.preventDefault(); back(); } else if (k === 403 || k === 91 || k === 92) { e.preventDefault(); if (!$('#full').lastElementChild && !$('#modal').lastElementChild) toggleStart(); }
  else if (k === 404) cycle(); else if (k === 405 || k === 93) { e.preventDefault(); context(); } else if (k === 406) { if (!$('#full').lastElementChild && !$('#modal').lastElementChild) { hideStart(); showDesktop(); } }
});
addEventListener('keyup', function (e) { if (e.keyCode !== 13) return; if (!okE) return; clearTimeout(okT); var x = okE; okE = null; if (x === F && document.contains(x)) press(x); });
function press(x) { if (x.classList.contains('dis')) return; if (/INPUT|TEXTAREA/.test(x.tagName)) return x.focus(); if (X.active && X.active.el.contains(x)) X.active.focus = x; X.lastAct = X.active; x._go && x._go(); }
function cycle() { var v = X.wins.filter(function (w) { return !w.modal; }); if (!v.length || scope().length < 2) return; activate(v[(v.indexOf(X.active) + 1) % v.length]); }
addEventListener('mousemove', function (e) { if (e.movementX || e.movementY || X.mx == null) { lastIn = Date.now(); if (X.saver) return X.saver(); } X.mx = e.clientX / X.k; X.my = e.clientY / X.k; X.mouse = true; var h = hit(e.target); if (h && h !== F && !h.classList.contains('dis') && inScope(h)) setF(h, true); });
addEventListener('mousedown', function (e) {
  if (alive()) return; X.mouse = true; X.mx = e.clientX / X.k; X.my = e.clientY / X.k; X.lastAct = X.active; var full = $('#full').lastElementChild; if (full && full._skip) return full._skip(); if (full || $('#modal').lastElementChild) return;
  if (X.menus.length && !X.menus.some(function (m) { return m.el.contains(e.target); })) { closeMenus(); X.eat = true; } else X.eat = false;
  if (!$('#start').contains(e.target) && !$('#menus').contains(e.target) && !$('#sbtn').contains(e.target)) hideStart(); if ($('#volp') && !$('#volp').contains(e.target)) closePop();
  if (e.target.id === 'desk' && X.active && !X.active.modal) { activate(null, true); setF(null); }
});
addEventListener('click', function (e) { var h = hit(e.target); if (!h || !inScope(h) && !(X.active && !$('#modal').lastElementChild && !$('#full').lastElementChild)) return; if (X.active && X.active.modal && !inScope(h)) return snd('ding'); if (h.id === 'vtr') return; if (/INPUT|TEXTAREA/.test(h.tagName)) return setF(h, true); setF(h, true); X.lastAct = X.lastAct || X.active; if (h.classList.contains('dis')) return; h._go && h._go(); });
addEventListener('contextmenu', function (e) { e.preventDefault(); var h = hit(e.target); X.mouse = true; X.mx = e.clientX / X.k; X.my = e.clientY / X.k; if (h && inScope(h) && h._ctx) { setF(h, true); h._ctx(); } else if (e.target.id === 'desk') openMenu(deskMenu(), X.mx, X.my); });
addEventListener('resize', function () { layout(); });
