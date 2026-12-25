// Every Hebrew text in the code must have an English translation, and every picture the English stylesheet names must exist.
var fs = require('fs'), path = require('path'), assert = require('assert'), A = path.join(__dirname, '../app/'), rd = function (f) { return fs.readFileSync(A + f, 'utf8'); };
global.localStorage = { getItem: function () { return 'en'; }, setItem: function () {} }; global.document = { documentElement: {}, write: function () {} };
Object.defineProperty(global, 'navigator', { value: { language: 'en-US' }, configurable: true });
var L = new Function(rd('lang.js') + ';return { _: _, _f: _f, EN: EN };')(), n = 0, bad = [];
['tv', 'shell', 'programs', 'boot'].forEach(function (f) {
  var s = rd(f + '.js'); (s.match(/'(?:[^'\\\n]|\\.)*'/g) || []).forEach(function (t) {
    if (!/[א-ת]/.test(t)) return; n++; var k = t.slice(1, -1).replace(/\\(.)/g, '$1'), i = s.indexOf(t), out = k.indexOf('{0}') >= 0 ? L._f(k, 'X') : L._(k);
    if (/[א-ת]/.test(out) && k !== 'עברית') bad.push(f + ': ' + k);
  });
  s.split('\n').forEach(function (l, i) { if (/^\s*\/\//.test(l)) return; var m = l.replace(/_f?\('(?:[^'\\]|\\.)*'/g, '').replace(/cfg\.user === '[^']*'/g, '').replace("['he', 'עברית']", ''); if (/[א-ת]/.test(m)) bad.push(f + ':' + (i + 1) + ' not wrapped: ' + /.{0,20}[א-ת].{0,20}/.exec(m)[0]); });
});
assert.deepStrictEqual(bad, []); assert(n > 250);
if (fs.existsSync(A + 'a/c')) ['style.css', 'ltr.css'].forEach(function (c) { rd(c).replace(/url\((a\/[^)]+)\)/g, function (m, p) { assert(fs.existsSync(A + p), c + ' ' + p); }); });
console.log('lang ok', n);
