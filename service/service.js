var Service = require('webos-service'), lib = require('./ssap');
var service = new Service('com.dorp.xplauncher.service'), conn = null, status = 'offline', key = '', subs = {}, awake = null;
// Without an open activity the TV ends an idle service after a few seconds and the connection is lost.
function keep() {
  var n = Object.keys(subs).length;
  if (n && !awake) service.activityManager.create('xp-connection', function (a) { awake = a; });
  else if (!n && awake) { service.activityManager.complete(awake); awake = null; }
}
var ALLOWED = ['com.webos.applicationManager/listLaunchPoints', 'com.webos.applicationManager/launch', 'system.launcher/launch', 'tv/getExternalInputList', 'tv/switchInput',
  'audio/getVolume', 'audio/setVolume', 'audio/setMute', 'system/turnOff', 'system/getSystemInfo', 'com.webos.service.update/getCurrentSWInformation', 'com.webos.service.tvpower/power/turnOffScreen'];
function push() { Object.keys(subs).forEach(function (k) { subs[k].respond({ returnValue: true, status: status, key: key, why: conn ? conn.why : [] }); }); }
function connect() {
  if (conn) conn.stop();
  status = 'connecting';
  var c = conn = new lib.Ssap({ key: key, onKey: function (k) { if (c === conn) key = k; }, onStatus: function (s) { if (c === conn) { status = s; push(); } } });
  conn.start();
}
var con = service.register('connect');
con.on('request', function (m) {
  if (m.payload.key) key = String(m.payload.key);
  if (m.isSubscription) { subs[m.uniqueToken] = m; keep(); }
  if (status === 'offline' || status === 'refused') connect();
  m.respond({ returnValue: true, subscribed: !!m.isSubscription, status: status, key: key, node: process.version, why: conn ? conn.why : [] });
});
con.on('cancel', function (m) { delete subs[m.uniqueToken]; keep(); });
service.register('cmd', function (m) {
  if (ALLOWED.indexOf(m.payload.uri) < 0 || !conn) return m.respond({ returnValue: false, errorText: conn ? 'not allowed' : 'offline' });
  conn.request(m.payload.uri, m.payload.payload, function (e, r) { m.respond(e ? { returnValue: false, errorText: e.message } : { returnValue: true, result: r }); });
});
service.register('icon', function (m) {
  lib.icon(m.payload.url, function (e, d) { m.respond(e ? { returnValue: false, errorText: e.message } : { returnValue: true, data: d }); });
});
