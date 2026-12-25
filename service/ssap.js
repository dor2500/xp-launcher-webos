// Minimal client for the TV's own control socket. webOS 26 closes loopback clients (1008 invalid origin),
// so this device's own network address is tried first. It never contacts another host.
var net = require('net'), tls = require('tls'), crypto = require('crypto'), http = require('http'), https = require('https'), os = require('os');
var MANIFEST = { manifestVersion: 1, appVersion: '1.0', permissions: ['LAUNCH', 'LAUNCH_WEBAPP', 'APP_TO_APP', 'CLOSE', 'CONTROL_AUDIO',
  'CONTROL_DISPLAY', 'CONTROL_POWER', 'READ_INSTALLED_APPS', 'READ_RUNNING_APPS', 'READ_INPUT_DEVICE_LIST', 'READ_NETWORK_STATE', 'CONTROL_INPUT_TV'] };

function targets() {
  var t = [];
  try {
    var n = os.networkInterfaces();
    Object.keys(n).forEach(function (k) { n[k].forEach(function (x) { if (!x.internal && (x.family === 'IPv4' || x.family === 4)) t.push({ host: x.address, port: 3001, tls: true }); }); });
  } catch (e) {}
  return t.concat([{ port: 3001, tls: true }, { port: 3000 }]);
}
function Ssap(opts) {
  this.ports = opts.ports || targets(); this.why = [];
  this.onStatus = opts.onStatus; this.onKey = opts.onKey; this.key = opts.key; this.pending = {}; this.next = 1; this.closed = false; this.sock = null;
}
Ssap.prototype.start = function () { this._try(0); };
Ssap.prototype.stop = function () { this.closed = true; if (this.live) this.live.destroy(); };
Ssap.prototype._try = function (i) {
  var self = this, p = this.ports[i], buf = Buffer.alloc(0), up = false, frag = [], done = false;
  if (this.closed) return;
  if (!p) { this.onStatus('offline'); return; }
  var host = p.host || '127.0.0.1', step = 'connect';
  function note(x) { self.why.push(host + ':' + p.port + ' ' + step + ' ' + x); }
  function hello() {
    step = 'upgrade';
    s.write('GET / HTTP/1.1\r\nHost: ' + host + ':' + p.port + '\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: ' + crypto.randomBytes(16).toString('base64') + '\r\n\r\n');
  }
  // The TV's certificate is self-signed and the address is always this device's own.
  var s = p.tls ? tls.connect({ host: host, port: p.port, rejectUnauthorized: false }, hello) : net.connect(p.port, host, hello);
  this.live = s;
  s.setTimeout(6000, function () { if (!up) { note('timeout'); s.destroy(); } });
  s.on('error', function (e) { note(e.code || e.message); });
  s.on('close', function () {
    if (done) return; done = true;
    if (!up) { note('closed'); return self._try(i + 1); }
    self.sock = null; note('closed');
    Object.keys(self.pending).forEach(function (k) { var cb = self.pending[k]; delete self.pending[k]; cb(new Error('closed')); });
    if (!self.closed) self.onStatus('offline');
  });
  s.on('data', function (d) {
    if (self.closed) return;
    buf = Buffer.concat([buf, d]);
    if (!up) {
      var e = buf.indexOf('\r\n\r\n'); if (e < 0) return;
      if (!/^HTTP\/1\.1 101/.test(buf.toString('latin1', 0, 20))) { note(buf.toString('latin1', 0, 40).split('\r')[0]); return s.destroy(); }
      up = true; step = 'session'; buf = buf.slice(e + 4); self.sock = s; self._register();
    }
    for (;;) {
      if (buf.length < 2) return;
      var op = buf[0] & 15, fin = buf[0] & 128, len = buf[1] & 127, o = 2;
      if (len === 126) { if (buf.length < 4) return; len = buf.readUInt16BE(2); o = 4; }
      else if (len === 127) { if (buf.length < 10) return; len = buf.readUInt32BE(2) * 4294967296 + buf.readUInt32BE(6); o = 10; }
      if (buf.length < o + len) return;
      var data = buf.slice(o, o + len); buf = buf.slice(o + len);
      if (op === 8) { note('close ' + (data.length > 1 ? data.readUInt16BE(0) + ' ' + data.toString('utf8', 2) : '')); s.end(); return; }
      if (op === 9) { self._frame(10, data); continue; }
      if (op === 10) continue;
      frag.push(data);
      if (fin) { var t = Buffer.concat(frag).toString('utf8'); frag = []; var m = null; try { m = JSON.parse(t); } catch (x) {} if (m) self._msg(m); }
    }
  });
};
Ssap.prototype._frame = function (op, data) {
  if (!this.sock) return;
  var n = data.length, h = n < 126 ? Buffer.from([128 | op, 128 | n]) : n < 65536 ? Buffer.from([128 | op, 254, n >> 8, n & 255]) : null;
  if (!h) { h = Buffer.alloc(10); h[0] = 128 | op; h[1] = 255; h.writeUInt32BE(n, 6); }
  var k = crypto.randomBytes(4), b = Buffer.alloc(n); for (var i = 0; i < n; i++) b[i] = data[i] ^ k[i & 3];
  this.sock.write(Buffer.concat([h, k, b]));
};
Ssap.prototype._send = function (o) { this._frame(1, Buffer.from(JSON.stringify(o), 'utf8')); };
Ssap.prototype._register = function () {
  var p = { forcePairing: false, pairingType: 'PROMPT', manifest: MANIFEST }; if (this.key) p['client-key'] = this.key;
  this._send({ type: 'register', id: 'reg', payload: p });
};
Ssap.prototype._msg = function (m) {
  if (m.id === 'reg') {
    if (m.type === 'registered') { this.key = m.payload['client-key']; this.onKey(this.key); this.onStatus('ready'); }
    else if (m.type === 'error') { this.why.push('register ' + m.error); if (this.key) { this.key = null; this._register(); } else { this.closed = true; this.onStatus('refused'); if (this.sock) this.sock.end(); } }
    else if (m.payload && m.payload.pairingType) this.onStatus('pairing');
    return;
  }
  var cb = this.pending[m.id]; if (!cb) return; delete this.pending[m.id];
  var p = m.payload || {}; if (m.type === 'error' || p.returnValue === false) cb(new Error(m.error || p.errorText || 'failed')); else cb(null, p);
};
Ssap.prototype.request = function (uri, payload, cb) {
  if (!this.sock) return cb(new Error('offline'));
  var id = 'r' + this.next++, self = this; this.pending[id] = cb;
  setTimeout(function () { if (self.pending[id]) { delete self.pending[id]; cb(new Error('timeout')); } }, 8000);
  this._send({ type: 'request', id: id, uri: 'ssap://' + uri, payload: payload || {} });
};
// App icons are served by the TV itself; always fetch from loopback, whatever host the URL names.
function icon(url, cb) {
  var m = /^(https?):\/\/[^\/]+?(?::(\d+))?(\/.*)$/.exec(url || ''); if (!m) return cb(new Error('bad url'));
  var fin = false; function end(e, r) { if (!fin) { fin = true; cb(e, r); } }
  var rq = (m[1] === 'https' ? https : http).get({ host: '127.0.0.1', port: +m[2] || (m[1] === 'https' ? 443 : 80), path: m[3], rejectUnauthorized: false }, function (r) {
    var c = [], n = 0; if (r.statusCode !== 200) { r.resume(); return end(new Error('http ' + r.statusCode)); }
    r.on('data', function (d) { n += d.length; if (n > 1500000) { r.destroy(); return end(new Error('too big')); } c.push(d); });
    r.on('end', function () {
      var b = Buffer.concat(c), t = b[0] === 0xff ? 'jpeg' : b[0] === 0x47 ? 'gif' : b[0] === 0x3c ? 'svg+xml' : b[0] === 0x52 ? 'webp' : 'png';
      end(null, 'data:image/' + t + ';base64,' + b.toString('base64'));
    });
  });
  rq.setTimeout(6000, function () { rq.destroy(); }); rq.on('error', end);
}
module.exports = { Ssap: Ssap, icon: icon };
