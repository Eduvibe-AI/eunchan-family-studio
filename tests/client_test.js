const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync((process.argv[2] || require('path').resolve(__dirname, '..')) + '/app.js', 'utf8');
const store = {};
const localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } };
const stubEl = () => ({ style: {}, classList: { add(){}, remove(){}, toggle(){}, contains(){ return false; } }, addEventListener(){}, appendChild(){}, setAttribute(){}, textContent: '', innerHTML: '' });
// fake family server
const server = { stamps: 0, unread: [], online: true, calls: [] };
async function fakeFetch(url, opts = {}) {
  server.calls.push(url);
  if (!server.online) throw new TypeError('network down');
  const body = opts.body ? JSON.parse(opts.body) : {};
  const json = (o, extra = {}) => ({ ok: true, status: 200, headers: { get: k => extra[k] ?? null }, json: async () => o });
  if (url.startsWith('/api/check_stickers')) return json(server.unread, { 'X-Stamps-Count': String(server.stamps) });
  if (url === '/api/ack_stickers') { server.unread = server.unread.filter(s => !body.ids.includes(s.id)); return json({ success: true }); }
  if (url === '/api/stamp') { server.stamps = Math.max(0, Math.min(10, server.stamps + body.delta)); return json({ success: true, stampsCount: server.stamps }); }
  return { ok: false, status: 404, headers: { get: () => null }, json: async () => ({}) };
}
const sandbox = { console, setTimeout, clearTimeout, setInterval, clearInterval, Math, Number, parseInt, JSON, Set, Promise, URLSearchParams, Date,
  localStorage, sessionStorage: localStorage, fetch: fakeFetch, AbortController,
  document: { getElementById: () => stubEl(), querySelector: () => null, querySelectorAll: () => [], createElement: stubEl, body: stubEl(), readyState: 'complete', addEventListener(){}, hidden: false },
  navigator: {}, location: { search: '', hostname: 'localhost', hash: '', pathname: '/' }, history: {} };
sandbox.window = sandbox; sandbox.window.addEventListener = () => {}; sandbox.window.location = sandbox.location; sandbox.window.speechSynthesis = undefined;
vm.createContext(sandbox);
vm.runInContext(src + '\n;globalThis.__EduApp = EduApp;', sandbox);
const EduApp = sandbox.__EduApp;
['renderStamps','playSuccess','playPop','playError','speakDadReaction','showToast'].forEach(m => { EduApp.prototype[m] = function(){}; });
const mk = (profile) => { const a = Object.create(EduApp.prototype); a.currentProfile = profile; a.stampsCount = 0; a.familyPin = '7979'; a.stickerQueue = []; return a; };
const tick = (ms = 20) => new Promise(r => setTimeout(r, ms));
let pass = 0, fail = 0; const ok = (c, n) => { c ? pass++ : fail++; console.log((c ? 'PASS ' : 'FAIL ') + n); };
(async () => {
  // 1 online quiz stamp reaches the server
  let a = mk('eunchan'); server.stamps = 0;
  a.stampsCount = 0; a.addStamp(1); await tick();
  ok(server.stamps === 1 && a.getPendingStamps('eunchan') === 0, '1 online quiz stamp is stored on the server, nothing left pending');
  // 2 offline stamp stays pending then syncs on next poll
  server.online = false; a.addStamp(1); await tick();
  ok(a.stampsCount === 2 && a.getPendingStamps('eunchan') === 1 && server.stamps === 1, '2a offline stamp counted locally and kept pending');
  server.online = true; a.pollFailCount = 0; await a.pollStickers(); await tick(40);
  ok(server.stamps === 2 && a.getPendingStamps('eunchan') === 0 && a.stampsCount === 2, '2b pending stamp is sent on reconnect and counts agree');
  // 3 sticker from parent: shown once, no double count, acked after display
  server.stamps = 3; server.unread = [{ id: 's1', title: 't', reason: 'r', giverName: 'dad', icon: 'x' }];
  a.isPollingStickers = false; a.pollFailCount = 0; a.pollStickers(); await tick(60);
  ok(a.stampsCount === 3, '3a count follows the server (no double increment)');
  ok(server.unread.length === 0, '3b sticker acked after it was shown');
  // 4 same sticker returned again before ack is not shown twice
  server.unread = [{ id: 's1', title: 't', reason: 'r', giverName: 'dad', icon: 'x' }]; a.stickerQueue = [];
  let shown = 0; const orig = a.showStickerCelebration; a.showStickerCelebration = function(s){ shown++; return orig.call(this, s); };
  a.isPollingStickers = false; a.pollFailCount = 0; a.pollStickers(); await tick(60);
  ok(shown === 0, '4 duplicate sticker id is not shown twice');
  // 5 parent reset on server propagates to the child
  server.stamps = 0; a.isPollingStickers = false; a.pollFailCount = 0; a.pollStickers(); await tick(60);
  ok(a.stampsCount === 0, '5 parent reset on server resets the child count');
  // 6 several stickers at once are shown one by one
  server.stamps = 2; server.unread = [{ id: 'a', title: 'A' }, { id: 'b', title: 'B' }];
  a.isPollingStickers = false; a.pollFailCount = 0; shown = 0; a.pollStickers(); await tick(60);
  ok(shown === 1 && a.stickerQueue.length === 1, '6a first sticker shown, second waits in the queue');
  // 7 failing server backs off
  server.online = false; a.pollFailCount = 0; server.calls.length = 0;
  for (let i = 0; i < 12; i++) { a.isPollingStickers = false; await a.pollStickers(); await tick(5); }
  ok(server.calls.filter(u => u.startsWith('/api/check_stickers')).length <= 5, '7 repeated failures back off instead of polling every 3s');
  // 8 offline same-device sticker delivery
  server.online = false; a.stickerQueue = []; a.pollFailCount = 0; a.pollTick = 0; shown = 0;
  const db = a.getLocalFamilyDb(); db.unreadForChild = { eunchan: [{ id: 'loc1', title: 'L' }], eunwoo: [] }; a.saveLocalFamilyDb(db);
  a.isPollingStickers = false; a.pollStickers(); await tick(40);
  ok(shown === 1, '8 offline sticker saved on the same device is delivered');
  // 9 name personalisation
  const w = mk('eunwoo');
  ok(w.personalizeForChild('은찬아! 정말 대단해!') === '은우야! 정말 대단해!', '9a eunwoo hears his own name');
  ok(w.personalizeForChild('은찬아, 은우야! 사랑해!') === '은찬아, 은우야! 사랑해!', '9b sentences naming both kids are untouched');
  ok(mk('eunchan').personalizeForChild('은찬아! 최고야') === '은찬아! 최고야', '9c eunchan unchanged');
  ok(a.escapeHtml('<img onerror=1>') === '&lt;img onerror=1&gt;', '10 escapeHtml neutralises markup');
  console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})().catch(e => { console.error('TEST CRASH', e); process.exit(2); });
