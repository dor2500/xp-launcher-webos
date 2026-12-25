// Runs the bridge's socket client against a fake TV: pairing, stored key, big and fragmented replies, refusal, icons.
var http = require('http'), crypto = require('crypto'), assert = require('assert'), lib = require('../service/ssap');
var mode = 'accept', big = 'x'.repeat(70000), png = Buffer.from('89504e470d0a1a0a00', 'hex');
var srv = http.createServer(function (q, r) { if (q.url === '/i.png') r.end(png); else { r.statusCode = 404; r.end(); } });
function frame(op, fin, b) { var n = b.length, h = n < 126 ? Buffer.from([(fin ? 128 : 0) | op, n]) : n < 65536 ? Buffer.from([(fin ? 128 : 0) | op, 126, n >> 8, n & 255]) : Buffer.concat([Buffer.from([(fin ? 128 : 0) | op, 127, 0, 0, 0, 0]), (function () { var x = Buffer.alloc(4); x.writeUInt32BE(n); return x; })()]); return Buffer.concat([h, b]); }
srv.on('upgrade', function (q, s) {
  s.write('HTTP/1.1 101 X\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(q.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
  var send = function (o) { s.write(frame(1, true, Buffer.from(JSON.stringify(o)))); }, buf = Buffer.alloc(0); s.on('error', function () {});
  s.on('data', function (d) {
    buf = Buffer.concat([buf, d]);
    for (;;) { if (buf.length < 6) return; var n = buf[1] & 127, o = 2; if (n === 126) { n = buf.readUInt16BE(2); o = 4; } if (buf.length < o + 4 + n) return; var k = buf.slice(o, o + 4), p = Buffer.from(buf.slice(o + 4, o + 4 + n)); for (var i = 0; i < n; i++) p[i] ^= k[i & 3]; var op = buf[0] & 15; buf = buf.slice(o + 4 + n); if (op !== 1) { if (op === 10) got.pong = true; continue; }
      var m = JSON.parse(p.toString());
      if (m.type === 'register') { if (mode === 'refuse') return send({ type: 'error', id: 'reg', error: '403' }); if (m.payload['client-key'] === 'K1') return send({ type: 'registered', id: 'reg', payload: { 'client-key': 'K1' } }); if (m.payload['client-key']) return send({ type: 'error', id: 'reg', error: '401' }); send({ type: 'response', id: 'reg', payload: { pairingType: 'PROMPT' } }); s.write(frame(9, true, Buffer.from('p'))); setTimeout(send, 30, { type: 'registered', id: 'reg', payload: { 'client-key': 'K1' } }); }
      else { var b = Buffer.from(JSON.stringify({ type: 'response', id: m.id, payload: { returnValue: m.uri.indexOf('bad') < 0, errorText: 'no', t: 'שלום' + big } })); s.write(frame(1, false, b.slice(0, 11))); s.write(frame(0, true, b.slice(11))); } }
  });
});
var got = {};
function go(key) { return new Promise(function (res) { var st = [], c = new lib.Ssap({ key: key, ports: [{ port: 1 }, { port: srv.address().port }], onKey: function (k) { st.push('key:' + k); }, onStatus: function (s) { st.push(s); if (s === 'ready' || s === 'refused') res([c, st]); } }); c.start(); }); }
function rq(c, u) { return new Promise(function (r) { c.request(u, {}, function (e, x) { r([e, x]); }); }); }
srv.listen(0, '127.0.0.1', async function () {
  var a = await go(''); assert.deepStrictEqual(a[1], ['pairing', 'key:K1', 'ready']); var r = await rq(a[0], 'x/y'); assert.strictEqual(r[1].t.length, 70004); assert(got.pong); r = await rq(a[0], 'bad'); assert.strictEqual(r[0].message, 'no'); a[0].stop();
  a = await go('K1'); assert.deepStrictEqual(a[1], ['key:K1', 'ready']); a[0].stop(); a = await go('OLD'); assert.deepStrictEqual(a[1], ['pairing', 'key:K1', 'ready']); a[0].stop();
  var hit = [], z = new lib.Ssap({ ports: [{ port: srv.address().port }], onKey: function () { hit.push('key'); }, onStatus: function (x) { hit.push(x); } }); z.start(); z.stop(); await new Promise(function (r) { setTimeout(r, 300); }); assert.deepStrictEqual(hit, []);
  mode = 'refuse'; a = await go(''); assert.deepStrictEqual(a[1], ['refused']);
  lib.icon('http://192.168.9.9:' + srv.address().port + '/i.png', function (e, d) { assert(!e && d.indexOf('data:image/png') === 0); lib.icon('file:///etc/passwd', function (e2) { assert(e2); console.log('ssap ok'); process.exit(0); }); });
});
setTimeout(function () { console.log('TIMEOUT'); process.exit(1); }, 15000);
