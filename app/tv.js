// Everything that talks to the television. Without a TV (a desktop browser) it runs on sample data.
var TV = (function () {
  var SVC = 'luna://com.dorp.xplauncher.service/', real = typeof PalmServiceBridge !== 'undefined', keep = [], ls = window.localStorage;
  var T = { real: real, status: 'offline', apps: [], inputs: [], volume: 12, muted: false, info: {}, on: function () {} };
  function luna(uri, p, cb) {
    if (!real) { if (cb) setTimeout(function () { cb({ returnValue: false, errorText: 'no tv' }); }, 0); return; }
    var b = new PalmServiceBridge(); keep.push(b);
    b.onservicecallback = function (m) { var r; try { r = JSON.parse(m); } catch (e) { r = { returnValue: false, errorText: 'bad reply' }; } if (!(p && p.subscribe)) keep.splice(keep.indexOf(b), 1); if (cb) cb(r); };
    b.call(uri, JSON.stringify(p || {}));
    return b;
  }
  function cmd(uri, p, cb) { luna(SVC + 'cmd', { uri: uri, payload: p || {} }, function (r) { if (!r.returnValue && r.errorText === 'offline' && T.status === 'ready') { T.status = 'offline'; T.connect(); } if (cb) cb(r.returnValue ? null : new Error(r.errorText || 'failed'), r.result || {}); }); }
  // Used until the TV hands over its own list.
  var BASE = [['youtube.leanback.v4', 'YouTube'], ['netflix', 'Netflix'], ['amazon', 'Prime Video'], ['com.disney.disneyplus-prod', 'Disney+'], ['com.apple.appletv', 'Apple TV'], ['spotify-beehive', 'Spotify'],
    ['com.webos.app.livetv', _('טלוויזיה בשידור חי')], ['com.webos.app.browser', _('דפדפן אינטרנט')], ['com.webos.app.discovery', 'LG Content Store'], ['com.webos.app.mediadiscovery', _('מדיה')], ['com.palm.app.settings', _('הגדרות')],
    ['org.webosbrew.hbchannel', 'Homebrew Channel']];
  T.apps = BASE.map(function (a) { return { id: a[0], title: a[1] }; });
  try { var c = JSON.parse(ls.getItem('xp.apps')); if (c && c.length) T.apps = c; } catch (e) {}
  T.inputs = [1, 2, 3, 4].map(function (n) { return { id: 'HDMI_' + n, label: 'HDMI ' + n, appId: 'com.webos.app.hdmi' + n }; });
  T.icons = {};
  function icons() {
    var q = T.apps.filter(function (a) { return a.icon && !T.icons[a.id]; }), run = 0;
    (function next() {
      while (run < 4 && q.length) (function (a) {
        run++; luna(SVC + 'icon', { url: a.icon }, function (r) { run--; if (r.returnValue) T.icons[a.id] = r.data; if (!q.length && !run) T.on('icons'); next(); });
      })(q.shift());
    })();
  }
  T.refresh = function () {
    cmd('com.webos.applicationManager/listLaunchPoints', {}, function (e, r) {
      if (e || !r.launchPoints || !r.launchPoints.length) return;
      T.apps = r.launchPoints.filter(function (p) { return p.id !== 'com.dorp.xplauncher' && !p.hidden; }).map(function (p) { return { id: p.id, title: p.title || p.id, icon: p.largeIcon && /^http/.test(p.largeIcon) ? p.largeIcon : p.icon }; });
      ls.setItem('xp.apps', JSON.stringify(T.apps)); T.on('apps'); icons();
    });
    cmd('tv/getExternalInputList', {}, function (e, r) { if (!e && r.devices && r.devices.length) { T.inputs = r.devices.map(function (d) { return { id: d.id, label: d.label || d.id, appId: d.appId, on: d.connected }; }); T.on('apps'); } });
    T.getVolume();
  };
  T.getVolume = function (cb) { cmd('audio/getVolume', {}, function (e, r) { if (!e) { var v = r.volumeStatus || r; T.volume = v.volume; T.muted = !!(v.muteStatus !== undefined ? v.muteStatus : v.muted !== undefined ? v.muted : v.mute); } if (cb) cb(); }); };
  var lastSent = 0, vt;
  T.setVolume = function (v) {
    var old = T.volume; T.volume = Math.max(0, Math.min(100, v));
    if (T.status === 'ready') { clearTimeout(vt); vt = setTimeout(function () { cmd('audio/setVolume', { volume: T.volume }); }, Math.max(0, 80 - (Date.now() - lastSent))); lastSent = Date.now(); }
    else luna('luna://com.webos.audio/' + (v > old ? 'volumeUp' : 'volumeDown'), {});
  };
  T.setMute = function (m) { T.muted = m; if (T.status === 'ready') cmd('audio/setMute', { mute: m }); else luna('luna://com.webos.audio/setMuted', { muted: m }); };
  T.launch = function (id, params, cb) {
    luna('luna://com.webos.applicationManager/launch', { id: id, params: params || {} }, function (r) {
      if (r.returnValue !== false || T.status !== 'ready') return cb && cb(r.returnValue === false ? r.errorText || _('שגיאה') : null);
      cmd('com.webos.applicationManager/launch', { id: id, params: params || {} }, function (e) { if (cb) cb(e && e.message); });
    });
  };
  T.input = function (i, cb) { if (T.status === 'ready') cmd('tv/switchInput', { inputId: i.id }, function (e) { if (e && i.appId) T.launch(i.appId, {}, cb); else if (cb) cb(e && e.message); }); else T.launch(i.appId, {}, cb); };
  T.browse = function (url, cb) { T.launch('com.webos.app.browser', { target: url }, cb); };
  T.power = function (cb) { cmd('system/turnOff', {}, cb); };
  T.screenOff = function (cb) { cmd('com.webos.service.tvpower/power/turnOffScreen', { standbyMode: 'active' }, cb); };
  // Is the launcher registered as a TV input (autostart.ps1)? The TV reopens its last input when it is switched on.
  T.autostart = function (cb) { luna('luna://com.webos.service.eim/getAllInputStatus', {}, function (r) { cb(r.returnValue ? (r.devices || []).some(function (d) { return d.appId === 'com.dorp.xplauncher' || /com\.dorp\.xplauncher$/.test(d.id); }) : null); }); };
  T.exit = function () { if (window.webOSSystem && webOSSystem.platformBack) webOSSystem.platformBack(); else if (window.PalmSystem && PalmSystem.platformBack) PalmSystem.platformBack(); else window.close(); };
  var link;
  T.connect = function () {
    if (link) { link.cancel(); keep.splice(keep.indexOf(link), 1); }
    link = luna(SVC + 'connect', { subscribe: true, key: ls.getItem('xp.key') || '' }, function (r) {
      if (!r.returnValue) { T.status = 'offline'; T.err = r.errorText; return T.on('status'); }
      if (r.key) ls.setItem('xp.key', r.key);
      if (r.status !== T.status) { T.status = r.status; if (r.status === 'ready') T.refresh(); T.on('status'); }
    });
  };
  T.start = function () {
    if (!real) return;
    T.connect();
    luna('luna://com.webos.service.tv.systemproperty/getSystemInfo', { keys: ['modelName', 'firmwareVersion', 'sdkVersion', 'UHD'] }, function (r) { if (r.returnValue) T.info = r; });
    luna('luna://com.palm.connectionmanager/getStatus', {}, function (r) { if (r.returnValue) T.net = r; });
  };
  return T;
})();
