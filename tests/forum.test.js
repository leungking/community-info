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
  let subs = { enabled: true, logged_in: true, stages: ['全部','幼儿园','小学','初中','高中','大学'],
    subscriptions: [{ id: 9, keyword: '学位', stage: '小学' }],
    matches: [{ title: '2026年小学一年级学位申请通知', url: 'https://example.test/1', date: '2026-12-20' }] };
  const dom = new JSDOM(`<!doctype html><html><head></head><body>
    <script id="flarum-json-payload" type="application/json">{"session":{"csrfToken":"tok","userId":7},"resources":[{"attributes":{"infoMarqueeEnabled":"1","infoPlaceName":""}}]}</script>
    <header class="App-header"></header><div id="ci-page-body"></div></body></html>`,
    { url: 'https://example.test/info', runScripts: 'outside-only', pretendToBeVisual: true });
  dom.window.fetch = (path, opts) => {
    const method = (opts && opts.method) || 'GET';
    calls.push({ path, method, body: opts && opts.body ? JSON.parse(opts.body) : null });
    let data;
    if (path.includes('education-subscriptions')) {
      if (method === 'POST' && path.endsWith('/delete')) subs = { ...subs, subscriptions: [], matches: [] };
      data = subs;
      return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve({ data }) });
    }
    return Promise.resolve({ ok: true, status: 200, json: () => Promise.resolve(info) });
  };
  dom.window.alert = () => {};
  dom.window.eval(code.replace('module.exports = {};', ''));
  await sleep(300);
  const html = dom.window.document.body.innerHTML;
  check('marquee bar exists', !!dom.window.document.getElementById('ci-bar'));
  check('education card + items', html.includes('教育') && html.includes('小学一年级学位'));
  check('subscribe UI + existing sub', html.includes('学位提醒订阅') && html.includes('退订'));
  check('match highlighted + badge', html.includes('ci-edu-hit') && html.includes('订阅提醒'));
  const del = dom.window.document.querySelector('.ci-edu-del');
  check('unsubscribe button', !!del);
  if (del) { del.click(); await sleep(100); }
  check('unsubscribe POST', calls.some(c => c.method === 'POST' && c.path === '/api/hooey/education-subscriptions/9/delete'));
  console.log(failures ? failures + ' FAILURES' : 'ALL PASS');
  process.exit(failures ? 1 : 0);
})();
