// Bubblotics Sim lobby server.
// It keeps the list of lobbies and passes messages between the players of a lobby.
// The match itself runs in the lobby owner's browser (always Blue 1); everyone else sends
// their controls to the owner and gets back snapshots of the field.
const http = require('http');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 8080;
const ORDER = { '1v1': ['b1', 'r1'], '1v2': ['b1', 'r1', 'r2'], '2v1': ['b1', 'b2', 'r1'], '2v2': ['b1', 'b2', 'r1', 'r2'] };
const DIFS = ['easy', 'normal', 'hard', 'impossible'];
const MAX_LOBBIES = 200;

const server = http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'text/plain', 'Access-Control-Allow-Origin': '*' });
  res.end('Bubblotics lobby server is running. Lobbies: ' + lobbies.size + ', players online: ' + clients.size + '\n');
});
const wss = new WebSocketServer({ server, maxPayload: 256 * 1024, perMessageDeflate: false });

let nextId = 1;
const clients = new Map();   // ws -> { id, name, lobby }
const lobbies = new Map();   // id -> lobby

const clean = (s, n) => String(s == null ? '' : s).replace(/[<>]/g, '').trim().slice(0, n);
const model = (m) => ((m >= 1 && m <= 11) ? m : 0); 
// HOSTING NEEDS AN ACCOUNT: creating a lobby or an online event sends the player's Supabase access token (tok).
// With SUPABASE_URL and SUPABASE_ANON_KEY set (Render -> Environment), Supabase checks the token. Without them the
// server can only read the token, without checking it is real, so set them. Joining and watching need no account.
const SUPA_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, ''), SUPA_KEY = process.env.SUPABASE_ANON_KEY || '';
if (!SUPA_URL || !SUPA_KEY) console.warn('SUPABASE_URL / SUPABASE_ANON_KEY not set: host sign-in tokens are read but not verified.');
const authCache = new Map();   // token -> { uid, until }
async function accountOf(tok) {
  tok = String(tok || ''); if (!tok || tok.length > 4096) return null;
  const c = authCache.get(tok); if (c && c.until > Date.now()) return c.uid;
  let uid = null;
  if (SUPA_URL && SUPA_KEY) {
    try { const r = await fetch(SUPA_URL + '/auth/v1/user', { headers: { apikey: SUPA_KEY, Authorization: 'Bearer ' + tok } }); if (r.ok) { const u = await r.json(); uid = (u && u.id) || null; } } catch (e) { }
  } else {
    try { const p = JSON.parse(Buffer.from(tok.split('.')[1], 'base64url').toString()); if (p && p.sub && p.role === 'authenticated' && p.exp * 1000 > Date.now()) uid = p.sub; } catch (e) { }
  }
  if (authCache.size > 5000) authCache.clear();
  authCache.set(tok, { uid, until: Date.now() + (uid ? 10 * 60e3 : 30e3) });
  return uid;
}
const NEED_ACCOUNT = { t: 'err', code: 'signin', msg: 'You need an account to host. Sign in from the main menu (Account), then try again.' };
function send(ws, o) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); }

function publicInfo(L) {
  const slots = ORDER[L.mode];
  return { id: L.id, name: L.name, mode: L.mode, dif: L.dif, players: slots.filter(s => L.slots[s].pid).length, max: slots.length, started: L.started, watching: L.spec.size };
}
function fullInfo(L) {
  const slots = {};
  for (const s of ORDER[L.mode]) {
    const x = L.slots[s];
    slots[s] = x.pid ? { pid: x.pid, name: x.name, model: x.model, ready: !!x.ready } : { ai: x.ai };
  }
  return { id: L.id, name: L.name, mode: L.mode, dif: L.dif, owner: L.owner, started: L.started, slots, spec: [...L.spec.values()] };
}
function members(L) { const out = []; for (const [ws, c] of clients) if (c.lobby === L.id) out.push(ws); return out; }
function wsOf(pid) { for (const [ws, c] of clients) if (c.id === pid) return ws; return null; }
function slotOf(L, pid) { return ORDER[L.mode].find(s => L.slots[s].pid === pid); }
function pushLobby(L) { const info = fullInfo(L); members(L).forEach(ws => send(ws, { t: 'lobby', lobby: info })); pushList(); }
function pushList() {
  const list = [...lobbies.values()].map(publicInfo);
  for (const [ws, c] of clients) if (!c.lobby) send(ws, { t: 'lobbies', list });
}


// ---------- ONLINE EVENTS (tournaments) ----------
// Anyone can create or sign up (with a robot that is theirs for the whole event). The creator starts qualifications;
// matches are played one at a time from a queue: the players in the next match get 2 minutes to say they're ready,
// then it starts anyway and an AI drives any missing player's robot. One present player's browser runs each match.
const tours = new Map();
function tourPub(T) { return { id: T.id, name: T.name, host: T.hostName, n: Object.keys(T.players).length, status: T.status, per: T.per }; }
function tourFull(T) {
  const players = {}; for (const pid in T.players) { const p = T.players[pid]; players[pid] = { name: p.name, model: p.model, on: !!wsOf(+pid) }; }
  return { id: T.id, name: T.name, host: T.host, hostName: T.hostName, status: T.status, per: T.per, players, sched: T.sched, cur: T.cur, callEnd: T.callEnd, ready: T.ready, sel: T.sel || null, po: T.po || null, now: Date.now() };
}
function tourMembers(T) { const out = []; for (const [ws, c] of clients) if (c.tour === T.id) out.push(ws); return out; }
function pushTour(T) { const info = tourFull(T); tourMembers(T).forEach(w => send(w, { t: 'tstate', tour: info })); pushTours(); }
function pushTours() { const list = [...tours.values()].map(tourPub); for (const [ws, c] of clients) if (!c.tour && !c.lobby) send(ws, { t: 'tours', list }); }
function makeSched(T) {
  const ids = Object.keys(T.players).map(Number), M = []; let n = 0, aiN = 0;
  for (let r = 0; r < T.per; r++) {
    const s = ids.slice().sort(() => Math.random() - .5); while (s.length % 4) s.push('AI' + (++aiN));
    for (let i = 0; i < s.length; i += 4) M.push({ n: ++n, red: [s[i], s[i + 1]], blue: [s[i + 2], s[i + 3]], state: 'wait', res: null });
  }
  return M;
}
function nextMatch(T) {
  T.cur = T.sched.findIndex(m => m.state !== 'done');
  if (T.cur < 0) { T.cur = null; if (T.status === 'quals') { startSel(T); return; } if (T.status === 'po') { poAdvance(T); return; } T.status = 'done'; pushTour(T); return; }
  T.callEnd = Date.now() + 120000; T.ready = {}; T.sched[T.cur].state = 'call'; pushTour(T);
}
function launch(T) {
  const m = T.sched[T.cur], humans = m.red.concat(m.blue).filter(x => typeof x === 'number');
  const present = humans.filter(pid => wsOf(pid) && (T.ready[pid] || Date.now() >= T.callEnd));
  if (!present.length) { // nobody showed up: the match is played out by AI (a simple simulated result)
    const sc = () => Math.round(60 + Math.random() * 180), tp = () => [0,1,2,3,4,5,6,7,8,9,10,11][Math.floor(Math.random() * 12)];
    var rs1 = sc(), bs1 = sc(); if (m.kind === 'po' && rs1 === bs1) bs1++; m.res = { red: rs1, blue: bs1, rt: tp(), bt: tp(), br: null, sim: true, noshow: humans }; m.state = 'done'; T.cur = null; pushTour(T); setTimeout(() => nextMatch(T), 3000); return;
  }
  const runner = present[0], flip = m.red.indexOf(runner) >= 0, B = flip ? m.red : m.blue, R = flip ? m.blue : m.red;
  const order = [B[0] === runner ? B[0] : B[1], B[0] === runner ? B[1] : B[0], R[0], R[1]];
  const slots = {}; ['b1', 'b2', 'r1', 'r2'].forEach((sl, k) => { const x = order[k], p = typeof x === 'number' ? T.players[x] : null;
    slots[sl] = p && present.indexOf(x) >= 0 ? { pid: x, name: p.name, model: p.model, ready: true } : { ai: p ? p.model : [0,1,2,3,4,5,6,7,8,9,10,11][Math.floor(Math.random() * 12)] }; });
  const L = { id: 'T' + T.id + '-' + m.n, name: T.name + ' \u00b7 Q' + m.n, mode: '2v2', dif: 'normal', owner: runner, started: true, slots, spec: new Map(), tour: T.id, tn: m.n, flip };
  lobbies.set(L.id, L); m.state = 'live'; m.noshow = humans.filter(p => present.indexOf(p) < 0); m.flip = flip;
  present.forEach(pid => { const w = wsOf(pid), c = clients.get(w); if (c) c.lobby = L.id; send(w, { t: 'start', lobby: fullInfo(L), tour: { id: T.id, n: m.n } }); });
  pushTour(T);
}
setInterval(() => { for (const T of tours.values()) { if (T.status === 'sel' && T.sel && Date.now() >= T.sel.until) autoPick(T); if ((T.status !== 'quals' && T.status !== 'po') || T.cur == null) continue; const m = T.sched[T.cur]; if (m.state !== 'call') continue;
  const humans = m.red.concat(m.blue).filter(x => typeof x === 'number' && wsOf(x)); if (Date.now() >= T.callEnd || (humans.length && humans.every(p => T.ready[p]))) launch(T); } }, 1000);

// ---- alliance selection and playoffs for online events ----
// Rankings use the same ranking points as the client: win 3, tie 1, SWARM 1 (LEAVE + PARK >= 16), POLLINATOR 1 (4 tips) + 1 (7 tips); a no-show is a loss with 0 RP.
function tRP(my, op, br, tips) { let r = my > op ? 3 : my === op ? 1 : 0; if (br && br.leave + br.park >= 16) r++; if (tips >= 4) r++; if (tips >= 7) r++; return r; }
function tRanks(T) { const S = {}; Object.keys(T.players).forEach(k => S[k] = { pid: +k, n: 0, rp: 0, sc: 0 });
  T.sched.forEach(m => { if (!m.res || m.kind === 'po') return; const r = m.res; [['red', r.red, r.blue, r.br && r.br.r, r.rt], ['blue', r.blue, r.red, r.br && r.br.b, r.bt]].forEach(sd => m[sd[0]].forEach(x => { if (typeof x !== 'number' || !S[x]) return; const q = S[x]; q.n++; if ((r.noshow || []).indexOf(x) >= 0) return; q.rp += tRP(sd[1], sd[2], sd[3], sd[4]); q.sc += sd[1]; })); });
  return Object.values(S).map(q => (q.rs = q.n ? q.rp / q.n : 0, q.avg = q.n ? q.sc / q.n : 0, q)).sort((a, b) => (b.rs - a.rs) || (b.avg - a.avg)).map(q => q.pid); }
function startSel(T) { const order = tRanks(T), nA = order.length >= 8 ? 4 : order.length >= 4 ? 2 : 0;
  if (!nA) { T.status = 'done'; pushTour(T); return; }
  T.status = 'sel'; T.sel = { order, nA, alli: [], taken: {}, turn: 0, until: 0 }; nextCaptain(T); }
function nextCaptain(T) { const S = T.sel; if (S.alli.length >= S.nA) { startPlayoffs(T); return; }
  const cap = S.order.find(p => !S.taken[p]); S.taken[cap] = 1; S.alli.push({ cap, pick: null }); S.turn = S.alli.length - 1; S.until = Date.now() + (wsOf(cap) ? 60000 : 3000); pushTour(T); }
function doPick(T, pid) { const S = T.sel, a = S.alli[S.turn]; if (!a || a.pick != null || S.taken[pid] || !T.players[pid]) return; a.pick = pid; S.taken[pid] = 1; nextCaptain(T); }
function autoPick(T) { const S = T.sel; const p = S.order.find(x => !S.taken[x]); if (p != null) doPick(T, p); else { S.alli[S.turn].pick = null; startPlayoffs(T); } }
function mem(T, i) { const a = T.sel.alli[i]; return [a.cap, a.pick != null ? a.pick : 'AI' + (900 + i)]; }
function poMatch(T, a, b, lab, round) { const n = 1000 + T.sched.length; T.sched.push({ n, kind: 'po', lab, round, a, b, red: mem(T, a), blue: mem(T, b), state: 'wait', res: null }); }
function startPlayoffs(T) { T.status = 'po'; const nA = T.sel.alli.length; T.po = { round: nA >= 4 ? 'semi' : 'final', champ: null };
  if (nA >= 4) { poMatch(T, 0, 3, 'Semifinal 1', 'semi'); poMatch(T, 1, 2, 'Semifinal 2', 'semi'); } else { poMatch(T, 0, 1, 'Final 1', 'final'); }
  nextMatch(T); }
function poWinner(m) { if (!m.res) return null; return m.res.red > m.res.blue ? m.a : m.res.blue > m.res.red ? m.b : null; }
// called when every scheduled playoff match is played: replay ties, send semifinal winners to the final, play the final as best of 3
function poAdvance(T) { const P = T.po, PO = T.sched.filter(m => m.kind === 'po');
  if (P.round === 'semi') { const sf = PO.filter(m => m.round === 'semi'), w = [];
    ['Semifinal 1', 'Semifinal 2'].forEach(l => { const ms = sf.filter(m => m.lab.indexOf(l) === 0), last = ms[ms.length - 1], win = poWinner(last); if (win == null) poMatch(T, last.a, last.b, l + ' (replay)', 'semi'); else w.push(win); });
    if (w.length === 2) { P.round = 'final'; P.fa = w[0]; P.fb = w[1]; poMatch(T, w[0], w[1], 'Final 1', 'final'); }
    nextMatch(T); return; }
  const fm = PO.filter(m => m.round === 'final'), fa = fm[0].a, fb = fm[0].b; let wa = 0, wb = 0; fm.forEach(m => { const x = poWinner(m); if (x === fa) wa++; else if (x === fb) wb++; });
  if (wa >= 2 || wb >= 2) { P.champ = wa >= 2 ? fa : fb; T.status = 'done'; pushTour(T); return; }
  poMatch(T, fa, fb, 'Final ' + (fm.length + 1), 'final'); nextMatch(T); }
function tourResult(T, n, d) { const m = T.sched.find(x => x.n === n); if (!m || m.state !== 'live') return;
  const f = m.flip, br = d.br || null; m.res = { red: f ? d.blue : d.red, blue: f ? d.red : d.blue, rt: f ? d.bt : d.rt, bt: f ? d.rt : d.bt, br: br ? { r: f ? br.b : br.r, b: f ? br.r : br.b } : null, noshow: m.noshow || [] };
  m.state = 'done'; const L = lobbies.get('T' + T.id + '-' + n); if (L) { members(L).forEach(w => { const c = clients.get(w); if (c) c.lobby = null; }); lobbies.delete(L.id); }
  T.cur = null; pushTour(T); setTimeout(() => nextMatch(T), 5000); }

function leave(ws) {
  const c = clients.get(ws); if (!c || !c.lobby) return;
  const L = lobbies.get(c.lobby); c.lobby = null; if (!L) return;
  if (L.tour) { const T = tours.get(L.tour); if (T && L.owner === c.id) { const m = T.sched.find(x => x.n === L.tn); if (m && m.state === 'live') { m.state = 'wait'; members(L).forEach(w => { const cc = clients.get(w); if (cc) cc.lobby = null; send(w, { t: 'hostleft' }); }); lobbies.delete(L.id); T.cur = null; setTimeout(() => nextMatch(T), 3000); } } return; }
  if (L.spec.has(c.id)) { L.spec.delete(c.id); pushLobby(L); return; }   // a spectator leaving changes nothing else
  const s = slotOf(L, c.id);
  if (s) { const old = L.slots[s]; L.slots[s] = { ai: old.model || 0 }; }
  const rest = ORDER[L.mode].filter(x => L.slots[x].pid);
  if (!rest.length) {
    // nobody left playing: close the lobby and send any spectators back to the list
    for (const w of members(L)) { const cc = clients.get(w); if (cc) cc.lobby = null; send(w, { t: 'closed' }); }
    lobbies.delete(L.id); pushList(); return;
  }
  if (L.owner === c.id) {
    // the owner left: the next player becomes owner and moves into Blue 1 (the slot that runs the match)
    const ns = rest[0], np = L.slots[ns];
    if (ns !== 'b1') { L.slots.b1 = np; L.slots[ns] = { ai: np.model || 0 }; }
    L.owner = np.pid;
    if (L.started) { L.started = false; members(L).forEach(m => send(m, { t: 'hostleft' })); }
  } else if (L.started && s) {
    const ow = wsOf(L.owner); send(ow, { t: 'left', slot: s });   // an AI takes over that robot
  }
  pushLobby(L);
}

wss.on('connection', (ws) => {
  const me = { id: nextId++, name: 'Player', lobby: null, tour: null };
  clients.set(ws, me);
  send(ws, { t: 'welcome', id: me.id });
  ws.on('message', (raw) => {
    // fast path for match snapshots/events: pass the owner's message on as it is, without decoding it,
    // and skip any player whose connection is still busy with older ones (they get the next, fresher one)
    const txt = raw.toString();
    if (txt.startsWith('{"t":"st"') || txt.startsWith('{"t":"ev"')) {
      const L2 = me.lobby ? lobbies.get(me.lobby) : null;
      if (!L2 || L2.owner !== me.id) return;
      const ev = txt.startsWith('{"t":"ev"');
      for (const w of members(L2)) if (w !== ws && w.readyState === 1 && (ev || w.bufferedAmount < 64 * 1024)) w.send(txt);
      return;
    }
    let m; try { m = JSON.parse(txt); } catch (e) { return; }
    if (!m || typeof m.t !== 'string') return;
    const L = me.lobby ? lobbies.get(me.lobby) : null;
    switch (m.t) {
      case 'hello': me.name = clean(m.name, 16) || 'Player'; break;
      case 'ping': send(ws, { t: 'pong' }); break;
      case 'list': send(ws, { t: 'lobbies', list: [...lobbies.values()].map(publicInfo) }); break;
      case 'create': accountOf(m.tok).then((uid) => {
        if (ws.readyState !== 1) return;
        if (!uid) return send(ws, NEED_ACCOUNT);
        me.uid = uid;
        if (me.lobby) leave(ws);
        if (lobbies.size >= MAX_LOBBIES) return send(ws, { t: 'err', msg: 'The server is full, try again later.' });
        const mode = ORDER[m.mode] ? m.mode : '2v2', dif = DIFS.includes(m.dif) ? m.dif : 'normal';
        const id = String(nextId++), slots = {}, ai = m.ai || {};
        for (const s of ORDER[mode]) slots[s] = { ai: model(ai[s]) };
        slots.b1 = { pid: me.id, name: me.name, model: model(m.model), ready: true };
        const NL = { id, name: clean(m.name, 24) || (me.name + "'s lobby"), mode, dif, owner: me.id, started: false, slots, spec: new Map() };
        lobbies.set(id, NL); me.lobby = id; pushLobby(NL);
      }); break;
      case 'join': {
        const J = lobbies.get(String(m.id));
        if (!J) return send(ws, { t: 'err', msg: 'That lobby is gone.' });
        if (J.started) return send(ws, { t: 'err', msg: 'That match has already started.' });
        const free = ORDER[J.mode].find(s => !J.slots[s].pid);
        if (!free) return send(ws, { t: 'err', msg: 'That lobby is full.' });
        if (me.lobby && !(me.lobby === J.id && J.spec.has(me.id))) leave(ws);
        J.spec.delete(me.id);
        J.slots[free] = { pid: me.id, name: me.name, model: model(m.model), ready: false };
        me.lobby = J.id; pushLobby(J); break;
      }
      case 'spectate': {
        // watch a lobby (also a match already being played); spectators can't drive anything
        const W = lobbies.get(String(m.id));
        if (!W) return send(ws, { t: 'err', msg: 'That lobby is gone.' });
        if (me.lobby) leave(ws);
        if (W.spec.size >= 16) return send(ws, { t: 'err', msg: 'Too many people are already watching.' });
        W.spec.set(me.id, me.name); me.lobby = W.id; pushLobby(W);
        if (W.started) send(ws, { t: 'start', lobby: fullInfo(W) });
        break;
      }
      case 'tlist': send(ws, { t: 'tours', list: [...tours.values()].map(tourPub) }); break;
      case 'tcreate': accountOf(m.tok).then((uid) => { if (ws.readyState !== 1) return; if (!uid) return send(ws, NEED_ACCOUNT); me.uid = uid; if (tours.size >= 100) return send(ws, { t: 'err', msg: 'Too many events right now.' });
        const id = String(nextId++), T = { id, name: clean(m.name, 28) || (me.name + "'s event"), host: me.id, hostName: me.name, per: Math.max(3, Math.min(6, +m.per || 4)), status: 'signup', players: {}, sched: [], cur: null, callEnd: 0, ready: {} };
        T.players[me.id] = { name: me.name, model: model(m.model) }; tours.set(id, T); me.tour = id; pushTour(T); }); break;
      case 'tjoin': { const T = tours.get(String(m.id)); if (!T) return send(ws, { t: 'err', msg: 'That event is gone.' });
        if (!T.players[me.id]) { if (T.status !== 'signup') return send(ws, { t: 'err', msg: 'Sign-ups for that event are closed.' }); if (Object.keys(T.players).length >= 40) return send(ws, { t: 'err', msg: 'That event is full.' }); T.players[me.id] = { name: me.name, model: model(m.model) }; }
        me.tour = T.id; pushTour(T); break; }
      case 'tleave': { const T = tours.get(me.tour); me.tour = null; if (T && T.status === 'signup') { delete T.players[me.id]; if (!Object.keys(T.players).length) tours.delete(T.id); else if (T.host === me.id) { T.host = +Object.keys(T.players)[0]; T.hostName = T.players[T.host].name; } } if (T && tours.has(T.id)) pushTour(T); send(ws, { t: 'tours', list: [...tours.values()].map(tourPub) }); break; }
      case 'tstart': { const T = tours.get(me.tour); if (!T || T.host !== me.id || T.status !== 'signup') return; if (Object.keys(T.players).length < 2) return send(ws, { t: 'err', msg: 'An event needs at least 2 players.' }); T.status = 'quals'; T.sched = makeSched(T); nextMatch(T); break; }
      case 'tpick': { const T = tours.get(me.tour); if (!T || T.status !== 'sel' || !T.sel) return; const a = T.sel.alli[T.sel.turn]; if (!a || a.cap !== me.id) return; doPick(T, +m.pid); break; }
      case 'tready': { const T = tours.get(me.tour); if (!T || T.cur == null) return; T.ready[me.id] = true; pushTour(T); break; }
      case 'tres': { const T = tours.get(String(m.id)); if (!T || !L || L.owner !== me.id || L.tour !== T.id) return; tourResult(T, +m.n, m.d || {}); break; }
      case 'leave': leave(ws); send(ws, { t: 'lobbies', list: [...lobbies.values()].map(publicInfo) }); break;
      case 'slot': {
        if (!L || L.started || m.slot === 'b1' || !L.slots[m.slot] || L.slots[m.slot].pid || L.owner === me.id) return;
        const s = slotOf(L, me.id); if (!s) return;
        L.slots[m.slot] = L.slots[s]; L.slots[s] = { ai: 0 }; pushLobby(L); break;
      }
      case 'robot': { if (!L || L.started) return; const s = slotOf(L, me.id); if (s) { L.slots[s].model = model(m.model); pushLobby(L); } break; }
      case 'ready': { if (!L || L.started) return; const s = slotOf(L, me.id); if (s) { L.slots[s].ready = !!m.v; pushLobby(L); } break; }
      case 'ai': { if (!L || L.started || L.owner !== me.id || !L.slots[m.slot] || L.slots[m.slot].pid) return; L.slots[m.slot].ai = model(m.model); pushLobby(L); break; }
      case 'dif': { if (!L || L.started || L.owner !== me.id || !DIFS.includes(m.dif)) return; L.dif = m.dif; pushLobby(L); break; }
      case 'start': {
        if (!L || L.owner !== me.id || L.started) return;
        L.started = true; const info = fullInfo(L);
        members(L).forEach(w => send(w, { t: 'start', lobby: info })); pushList(); break;
      }
      case 'end': { if (!L || L.owner !== me.id) return; L.started = false; ORDER[L.mode].forEach(s => { if (L.slots[s].pid && L.slots[s].pid !== me.id) L.slots[s].ready = false; }); members(L).forEach(w => send(w, { t: 'ended' })); pushLobby(L); break; }
      // match traffic: snapshots and events from the owner to everyone else, controls from players to the owner
      case 'st': case 'ev': { if (!L || L.owner !== me.id) return; const out = JSON.stringify(m); members(L).forEach(w => { if (w !== ws && w.readyState === 1) w.send(out); }); break; }
      case 'in': case 'act': { if (!L || !L.started) return; const s = slotOf(L, me.id); const ow = wsOf(L.owner); if (s && ow && ow !== ws) send(ow, { t: m.t, from: s, k: m.k, cam: m.cam, fc: m.fc, a: m.a }); break; }
    }
  });
  ws.on('close', () => { leave(ws); clients.delete(ws); });
  ws.on('error', () => {});
});

server.listen(PORT, () => console.log('Bubblotics lobby server listening on port ' + PORT));
