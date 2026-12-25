// Boot screen, welcome screen, screen saver, start-up.
var BOOT = {
  full: function (id, html) { var o = $('#full'); o.innerHTML = ''; F = null; var e = el('div', 'fs', html); e.id = id; o.appendChild(e); return e; },
  done: function () { $('#full').innerHTML = ''; },
  boot: function () { var e = BOOT.full('boot', '<img class="lg" src="a/c/logo.png"><div id="bbar"><div></div></div><p style="left:18px">Copyright © Microsoft Corporation</p><p style="right:18px;font:italic bold 15px Arial;color:#fff">Microsoft<sup style="font-size:7px">®</sup></p>'), t = setTimeout(go, 4200); function go() { clearTimeout(t); e._skip = null; BOOT.welcome(); } e._skip = go; },
  frame: function (inner) { return '<div class="t"></div><div class="m"><div class="v"></div>' + inner + '</div><div class="b"></div>'; },
  message: function (t) { var e = BOOT.full('logon', BOOT.frame('<div class="l"><img src="a/c/llogo.png"></div><div class="lu" style="font-size:15px">' + t + '</div>')); return e; },
  welcome: function () { BOOT.full('logon', BOOT.frame(_('<div class="wel">ברוך הבא</div>'))); setTimeout(function () { BOOT.done(); snd('startup'); X.active = null; first(); BOOT.hello(); }, 1500); },
  logon: function () {
    var e = BOOT.full('logon', BOOT.frame(_('<div class="l"><img src="a/c/llogo.png"><p>כדי להתחיל, לחץ על שם המשתמש שלך</p></div>'))), u = f(el('div', 'lu sk', '<div class="p"><img src="a/c/avatar.png"></div><div>' + esc(cfg.user) + '</div>'), function () { snd('logon'); BOOT.welcome2(u); }); u._def = true; e.querySelector('.m').appendChild(u);
    var o = f(el('div', 'lo', _('<img src="a/c/loff.png">כיבוי המחשב')), function () { BOOT.message(_('מבצע כיבוי...')); snd('shutdown'); setTimeout(function () { TV.power(needTv(_('לכבות אותה'))); }, 2500); }); e.querySelector('.b').appendChild(o); first();
  },
  welcome2: function (u) { u.lastChild.innerHTML += _('<small>טוען את ההגדרות האישיות שלך...</small>'); setTimeout(function () { BOOT.done(); first(); }, 1300); },
  hello: function () {
    if (BOOT.said) return; BOOT.said = true;
    if (!store.get('seen', false)) { store.set('seen', true); setTimeout(function () { if (!$('#bal')) balloon(_('ברוך הבא ל- Windows XP'), _('המקש האדום פותח את תפריט התחל. לחץ כאן כדי לראות את כל המקשים.'), 'info', r2('help')); }, 1200); }
  },
  saver: function () {
    if (X.saver) return; var had = $('#full').lastElementChild; if (had) return; var keep = F, e = BOOT.full('saver', '<img src="a/c/logo.png">'), i = e.firstChild; function mv() { i.style.left = Math.random() * (W - 200) + 'px'; i.style.top = Math.random() * (H - 130) + 'px'; } mv(); var t = setInterval(mv, 6000); var at = Date.now();
    X.saver = function () { if (Date.now() - at < 400) return; clearInterval(t); X.saver = null; BOOT.done(); F = null; if (keep && document.contains(keep)) setF(keep); else first(); };
  }
};
TV.on = function (w) {
  if (w === 'status') {
    if (TV.status === 'pairing') balloon(_('חיבור לטלוויזיה'), _('אשר את הבקשה שמופיעה על המסך כדי ש- Windows יציג את כל היישומים, המקורות ועוצמת הקול.'), 'netc', null, true);
    else if (TV.status === 'ready') { closeBalloon(); if (!store.get('paired', false)) { store.set('paired', true); snd('hw'); balloon(_('נמצאה חומרה חדשה'), _('הטלוויזיה מחוברת ומוכנה לשימוש.'), 'screen'); } }
    else if (TV.status === 'refused') balloon(_('החיבור נדחה'), _('היישומים הנפוצים יפעלו, אך הרשימה המלאה והכיבוי לא יהיו זמינים. לחץ כאן כדי לנסות שוב.'), 'netc', function () { TV.connect(); });
  } else { drawDesk(); drawTasks(); X.wins.forEach(function (x) { x.reload && x.reload(); }); }
};
layout(); wallpaper(); drawBar(); drawDesk();
setInterval(function () { tick(); if (cfg.saver && !X.saver && !document.hidden && Date.now() - lastIn > cfg.saver * 60000) BOOT.saver(); }, 5000);
document.addEventListener('visibilitychange', function () { if (document.hidden) { Object.keys(snds).forEach(function (k) { snds[k].pause(); }); return; } lastIn = Date.now(); tick(); if (X.saver) { X.saver(); } if (TV.real) { if (TV.status === 'ready') TV.refresh(); else if (TV.status === 'offline') TV.connect(); } });
document.addEventListener('webOSRelaunch', function () { if (!$('#full').lastElementChild) { hideStart(); closeMenus(); } });
addEventListener('keydown', function (e) { if (X.active && X.active.type && !/^(Enter|Escape)$/.test(e.key)) X.active.type(e.key); });
if (cfg.boot) BOOT.boot(); else { first(); BOOT.hello(); }
TV.start();
