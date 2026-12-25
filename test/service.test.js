// Two connect requests at once must make one connection, and stay awake only while someone listens.
var assert = require('assert'), Module = require('module'), made = [], reg = {}, acts = 0, load = Module._load;
function Ssap(o) { this.o = o; this.why = []; made.push(this); }
Ssap.prototype.start = function () {}; Ssap.prototype.stop = function () { this.stopped = true; };
Ssap.prototype.request = function (u, p, cb) { cb(null, { u: u }); };
function Service() { this.activityManager = { create: function (n, cb) { acts++; cb({ n: n }); }, complete: function () { acts--; } }; }
Service.prototype.register = function (n, cb) { var h = reg[n] = { request: cb }; return { on: function (e, f) { h[e] = f; } }; };
Module._load = function (n) { return n === 'webos-service' ? Service : n === './ssap' ? { Ssap: Ssap, icon: function () {} } : load.apply(this, arguments); };
require('../service/service.js');
function msg(tok, p, sub) { return { uniqueToken: tok, isSubscription: sub, payload: p || {}, out: [], respond: function (r) { this.out.push(r); } }; }
var a = msg('a', {}, true), b = msg('b', {}, true);
reg.connect.request(a); reg.connect.request(b); assert.strictEqual(made.length, 1); assert.strictEqual(acts, 1);
made[0].o.onStatus('offline'); reg.connect.request(msg('c')); assert.strictEqual(made.length, 2); assert(made[0].stopped);
made[0].o.onKey('OLD'); made[0].o.onStatus('ready'); assert.strictEqual(a.out[a.out.length - 1].status, 'offline'); // stale connection is ignored
made[1].o.onKey('K'); made[1].o.onStatus('ready'); var l = b.out[b.out.length - 1]; assert(l.status === 'ready' && l.key === 'K');
var c = msg('d', { uri: 'audio/getVolume' }); reg.cmd.request(c); assert(c.out[0].returnValue);
c = msg('e', { uri: 'evil/uri' }); reg.cmd.request(c); assert.strictEqual(c.out[0].errorText, 'not allowed');
reg.connect.cancel(a); assert.strictEqual(acts, 1); reg.connect.cancel(b); assert.strictEqual(acts, 0);
console.log('service ok');
