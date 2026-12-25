// Takes the README pictures: node build/shots.js <path to Chrome or Edge>. Hebrew first, then English (-en). Runs on sample data, no TV needed.
const { spawn } = require('child_process'), fs = require('fs'), path = require('path'), os = require('os');
const root = path.join(__dirname, '..'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'xps-')), wait = ms => new Promise(r => setTimeout(r, ms));
const S = [['welcome', "BOOT.welcome()", 500], ['desktop', "BOOT.done()", 2500], ['start', "closeBalloon();toggleStart()", 500],
  ['windows', "hideStart();run('mycomp');run('calc');run('winmine')", 900], ['display', "closeAll();run('display')", 900], ['control', "closeAll();run('control')", 900],
  ['system', "closeAll();run('system');X.active.el.querySelectorAll('.tab')[1]._go()", 700], ['menu', "closeAll();toggleStart();setF($('#allp'));$('#allp')._go();X.menus[0].el.querySelectorAll('.mi')[1]._go()", 700], ['shutdown', "closeMenus();hideStart();shutdownDlg()", 1500]];
(async () => {
  const c = spawn(process.argv[2], ['--headless=new', '--remote-debugging-port=9337', '--user-data-dir=' + tmp, '--window-size=1920,1080', '--hide-scrollbars', '--mute-audio', 'file:///' + root.replace(/\\/g, '/').replace(/ /g, '%20') + '/app/index.html']);
  let l; for (let i = 0; i < 40 && !l; i++) { await wait(250); try { l = (await (await fetch('http://127.0.0.1:9337/json')).json()).find(x => x.type === 'page'); } catch (e) {} }
  const w = new WebSocket(l.webSocketDebuggerUrl), p = {}; let n = 0; await new Promise(r => w.onopen = r);
  w.onmessage = e => { const m = JSON.parse(e.data); if (p[m.id]) p[m.id](m.result || m); };
  const s = (method, params = {}) => new Promise(r => { p[++n] = r; w.send(JSON.stringify({ id: n, method, params })); });
  await s('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  for (const lang of ['he', 'en']) {
  await s('Runtime.evaluate', { expression: `localStorage.clear();localStorage.setItem('xp.lang','${lang}');location.reload()` }); await wait(8000);
  for (const [name, js, ms] of S) {
    const r = await s('Runtime.evaluate', { expression: js + ';0' }); if (r.exceptionDetails) console.log(name, r.exceptionDetails.exception.description);
    await wait(ms); fs.writeFileSync(path.join(root, 'docs', name + (lang === 'en' ? '-en' : '') + '.jpg'), Buffer.from((await s('Page.captureScreenshot', { format: 'jpeg', quality: 88 })).data, 'base64')); console.log(lang, name);
  }
  }
  c.once('exit', () => { fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); process.exit(); }); await s('Browser.close');
})();
