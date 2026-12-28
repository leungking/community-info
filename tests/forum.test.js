const fs = require('fs');
const { JSDOM } = require('jsdom');
const code = fs.readFileSync(__dirname + '/../js/forum.js', 'utf8');
let failures = 0;
function check(name, cond) { console.log((cond ? 'ok   ' : 'FAIL ') + name); if (!cond) failures++; }
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const calls = [];
  const info = { place: '', weather: null, notices: [], warnings: [], air: null, rates: null,
    feeds: [{ source: '深圳市教育局', label: '教育局', items: [
      { title: '2026年小学一年级学位申请通知', url: 'https://example.test/1', date: '2026-12-20', recent: true },
      { title: '幼儿园招生通知', url: 'https://example.test/2', date: '2026-12-19', recent: true }] }],
    links: { education: 'https://example.test/edu' } };
  const dom = new JSDOM(`<!doctype html><html><head></head><body>
    <script id="flarum-json-payload" type="application/json">{"session":{"csrfToken":"tok","userId":7},"resources":[{"attributes":{"infoMarqueeEnabled":"1","infoPlaceName":""}}]}</script>
    <header class="App-header"></header><div id="ci-page-body"></div></body></html>`,
    { url: 'https://example.test/info', runScripts: 'outside-only', pretendToBeVisual: true });
  dom.window.fetch = (path, opts) => {
    const method = (opts && opts.method) || 'GET';
    calls.push({ path, method, body: opts && opts.body ? JSON.parse(opts.body) : null });
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(info) });
  };
  dom.window.alert = () => {};
  dom.window.eval(code.replace('module.exports = {};', ''));
  await sleep(300);
  const html = dom.window.document.body.innerHTML;
  check('marquee bar exists', !!dom.window.document.getElementById('ci-bar'));
  check('education card + items', html.includes('教育') && html.includes('小学一年级学位'));
  check('no subscribe UI', !html.includes('学位提醒订阅') && !html.includes('ci-edu-sub') && !html.includes('退订'));
  check('no subscription API call', !calls.some(c => c.path.includes('education-subscriptions')));
  check('only info API called', calls.length > 0 && calls.every(c => c.path === '/api/hooey/info'));
  console.log(failures ? failures + ' FAILURES' : 'ALL PASS');
  process.exit(failures ? 1 : 0);
})();
