/* Talking to the backend. Live mode posts to the Google Apps Script web app.
   Demo mode (CONFIG.apiUrl empty) runs the same Core rules against made-up data kept in this browser. */
var Api = (function () {
  var DEMO_KEY = 'lh-demo-state';
  var isDemo = !CONFIG.apiUrl;

  function demoSeed() {
    var st = Core.empty(), now = '2026-12-01T00:00:00.000Z';
    var ppl = [
      ['p_bill', 'Bill Harper', 'Old Bill', 'One of the originals. Taught half the club how to scrum and the other half how to sing.', true],
      ['p_gary', 'Gary Thompson', 'Thommo', 'Front rower, 1978-1992. Still holds the record for most pies at a Long Lunch.'],
      ['p_mick', "Mick O'Brien", 'Obie', 'Winger with a famous sidestep and an even more famous mullet.'],
      ['p_brett', 'Brett Kowalski', 'Kowa', ''],
      ['p_steve', 'Steve Nguyen', 'Nugget', 'Halfback. Talks more than he passes.'],
      ['p_craig', 'Craig Lawson', 'Lawso', ''],
      ['p_jason', 'Jason Pike', 'Pikey', 'Club captain 2004.'],
      ['p_tom', 'Tom Hadley', 'Hads', ''],
      ['p_luke', 'Luke Ferris', 'Fez', ''],
      ['p_sam', 'Sam Petrovic', 'Petro', ''],
      ['p_josh', 'Josh Kerr', 'Kerrsy', ''],
      ['p_ryan', 'Ryan Doyle', 'Doyley', ''],
      ['p_matt', 'Matt Sinclair', 'Sinners', ''],
      ['p_nathan', 'Nathan Briggs', 'Briggo', ''],
      ['p_adam', 'Adam Cole', '', '']
    ];
    ppl.forEach(function (r) {
      st.people.push({ id: r[0], name: r[1], nickname: r[2], blurb: r[3], deceased: !!r[4], photo: '', email: '', phone: '', showContact: false, createdBy: 'Demo', createdAt: now });
    });
    st.people[1].email = 'thommo@example.com'; st.people[1].phone = '0400 000 001'; st.people[1].showContact = true;
    st.people[4].email = 'nugget@example.com';
    st.people[14].seniorState = 'looking';   // Adam Cole: no senior yet
    st.people[13].seniorState = 'unknown';   // Briggo: an orphan
    st.people[12].freshersState = 'open';    // Sinners: keen to take a fresher
    st.people[10].freshersState = 'none';    // Kerrsy: no freshers yet
    var links = [
      ['p_bill', 'p_gary', '1979', true], ['p_bill', 'p_mick', '1982', false], ['p_gary', 'p_brett', '1990', true],
      ['p_gary', 'p_steve', '1993', true], ['p_mick', 'p_craig', '1995', false], ['p_steve', 'p_jason', '2001', true],
      ['p_steve', 'p_tom', '2004', false], ['p_brett', 'p_luke', '2003', true], ['p_jason', 'p_sam', '2010', true],
      ['p_jason', 'p_josh', '2012', false], ['p_luke', 'p_ryan', '2014', true], ['p_sam', 'p_matt', '2019', true]
    ];
    links.forEach(function (r, i) {
      st.links.push({ id: 'l_demo' + i, seniorId: r[0], fresherId: r[1], year: r[2], note: '', addedBy: r[3] ? 'Demo' : 'Walshy', confirmed: r[3], createdAt: now });
    });
    // A few waiting items so the admin queue has something to check
    Core.addSubs(st, [
      { type: 'link', by: 'Briggo', byId: 'p_nathan', data: { seniorId: 'p_craig', fresherId: 'p_nathan', year: '2008' } },
      { type: 'link', by: 'Coley', byId: 'p_adam', data: { seniorId: 'p_tom', fresherId: 'p_luke', year: '2003' } },
      { type: 'person', by: 'Walshy', data: { id: 'p_thommo2', name: 'Garry Thomson', nickname: '' } },
      { type: 'link', by: 'Walshy', data: { seniorId: 'p_matt', fresherId: 'p_steve', year: '2020' } },
      { type: 'join', by: 'Adam Cole', byId: 'p_adam', data: { name: 'Adam Cole', email: 'adam@example.com', personId: 'p_adam' } }
    ], now);
    return st;
  }
  function demoLoad() {
    try { var s = JSON.parse(localStorage.getItem(DEMO_KEY)); if (s && s.people) { s.photos = s.photos || []; s.shares = s.shares || []; return s; } } catch (e) {}
    var st = demoSeed(); demoSave(st); return st;
  }
  function demoSave(st) { localStorage.setItem(DEMO_KEY, JSON.stringify(st)); }

  // Made-up supporters for the Juniors board in demo mode (the real ones come from the "Juniors Board" tab)
  var DEMO_DONORS = [
    { name: 'Gary Thompson', level: 'gold', year: '2027', plaque: true }, { name: 'Illawarra Plumbing Co.', level: 'gold', year: '2027' },
    { name: 'Brett Kowalski', level: 'silver', year: '2027', plaque: true }, { name: 'Steve Morris', level: 'bronze', year: '2027' },
    { name: 'Luke Harris', level: 'bronze', year: '2027' }, { name: 'Anonymous Longhorn', level: 'other', year: '2027', amount: 150 },
    { name: 'Tom Cole', level: 'bronze', year: 'Before 2026' }, { name: 'Dave Ryan', level: 'gold', year: 'Before 2026' }
  ];
  // Made-up members list for demo mode (the real one comes from the "Members" tab)
  var DEMO_MEMBERS = Core.members([
    ['M001', 'Adam', 'COLE', 'Member', '-'], ['M002', 'Bill', 'HARPER', 'Honorary', '-'], ['M003', 'Brett', 'KOWALSKI', 'Member', '2025'],
    ['M004', 'Craig', 'LAWSON', 'Member', '2021'], ['M005', 'Gary', 'THOMPSON', 'Member', '2026'], ['M006', 'Jason', 'PIKE', 'Member', '2028'],
    ['M007', 'Mick', "O'BRIEN", 'Member', '2025'], ['M008', 'Richard', 'STONE', 'Member', '2027', 'Dick Stone'], ['M009', 'Old', 'TIMER', 'Deceased', '2026'],
    ['M010', 'Steve', 'NGUYEN', 'Member', '2026'], ['M011', 'Tom', 'HADLEY', 'Member', '2019'], ['M012', 'Bartholomew', 'FEATHERSTONEHAUGH', 'Member', '2030']
  ], { year: '2026', updated: '20 December 2026', goalYear: '2027', goal: '10' });
  // Made-up documents for demo mode (the real ones are PDFs in the Documents folder in Drive)
  function demoDocs() {
    var out = [Core.docFrom('dd_min', 'Club history', '1991-08-03_Longhorns_Foundation-Meeting_Minutes.pdf')];
    for (var y = 2015; y <= 2024; y++) for (var n = 1; n <= 6; n++) if (!(y === 2015 && n === 5)) out.push(Core.docFrom('dd_' + y + n, 'Newsletters', y + '_Longhorns_Newsletter_No' + n + '.pdf'));
    return out;
  }
  function demoPdf(title) {
    var text = 'BT /F1 28 Tf 60 700 Td (' + title.replace(/[()\\]/g, '') + ') Tj 0 -40 Td /F1 14 Tf (Demo copy, made-up content) Tj ET';
    var page = '<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 4 0 R>>>>/Contents 5 0 R>>endobj\n';
    return 'data:application/pdf;base64,' + btoa('%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R 6 0 R]/Count 2>>endobj\n3 0 obj' + page + '6 0 obj' + page +
      '4 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\n5 0 obj<</Length ' + text.length + '>>stream\n' + text + '\nendstream endobj\ntrailer<</Root 1 0 R>>\n%%EOF');
  }
  var demoFiles = {};
  function demoThumbs() { try { return JSON.parse(localStorage.getItem('lh-demo-thumbs')) || {}; } catch (e) { return {}; } }
  function viewOf(st, admin, who) { var v = Core.view(st, admin, who); v.donors = DEMO_DONORS; v.members = DEMO_MEMBERS; return Core.addLikes(v, demoLikes()); }
  function demoLikes() { try { return JSON.parse(localStorage.getItem('lh-demo-likes')) || {}; } catch (e) { return {}; } }

  /* Personal PINs in demo mode: kept in this browser (lightly scrambled, made-up data only).
     The real ones are kept scrambled by the server (backend/Code.gs). */
  var PIN_KEY = 'lh-demo-pins', tries = {};
  function demoPins() { try { return JSON.parse(localStorage.getItem(PIN_KEY)) || {}; } catch (e) { return {}; } }
  function demoHash(id, pin) { var h = 7; String(id + '|' + pin).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 2147483647; }); return String(h); }
  function demoCheck(id, pin) {
    var r = demoPins()[id]; if (!r) return 'none';
    var t = tries[id] || { n: 0, until: 0 };
    if (t.until > Date.now()) return 'locked';
    if (demoHash(id, pin) === r.h) { delete tries[id]; return 'ok'; }
    t.n++; if (t.n >= 5) { t.until = Date.now() + 600000; t.n = 0; } tries[id] = t;
    return t.until > Date.now() ? 'locked' : 'wrong';
  }
  function viewWithPins(st, admin, who) {
    var v = viewOf(st, admin, who), pins = demoPins();
    v.pinIds = Object.keys(pins);
    if (admin) { v.pinInfo = {}; v.pinIds.forEach(function (id) { v.pinInfo[id] = { at: pins[id].at, prev: pins[id].prev || '' }; }); }
    return v;
  }

  // Same shape as the Apps Script handler in backend/Code.gs
  function demoHandle(req) {
    var pins = CONFIG.demoPins, isAdmin = req.pin === pins.admin, isMember = isAdmin || req.pin === pins.club;
    if (!isMember) return { ok: false, error: 'pin' };
    var st = demoLoad(), now = new Date().toISOString(), res = { ok: true, admin: isAdmin };
    var who = '', checked = '';
    if (req.me && req.mpin) { checked = demoCheck(req.me, req.mpin); if (checked === 'ok') who = req.me; }
    if (checked) res.verified = checked === 'ok' ? true : checked;
    if (req.action === 'data') { res.data = viewWithPins(st, false, who); return res; }
    if (req.action === 'docs') { res.docs = demoDocs(); return res; }
    if (req.action === 'doc') {
      var dd = demoDocs().filter(function (x) { return x.id === req.id; })[0];
      if (!dd) return { ok: false, error: 'That document is not in the archive' };
      res.file = demoPdf(dd.title); return res;
    }
    if (req.action === 'like') {
      var rows = demoLikes(); res.likes = {};
      Core.setLikes(rows, st, who, req.phone, req.likes).forEach(function (id) { res.likes[id] = rows[id].length; });
      localStorage.setItem('lh-demo-likes', JSON.stringify(rows)); return res;
    }
    if (req.action === 'checkpin') return { ok: true, result: demoCheck(req.pid, req.ppin) };
    if (req.action === 'setpin') {
      var all = demoPins(), pid = String(req.pid || ''), problem = Core.pinProblem(req.ppin);
      if (!(Core.person(st, pid) || Core.pendingPerson(st, pid))) return { ok: false, error: 'not-in-tree' };
      if (problem) return { ok: false, error: problem };
      if (req.ppin === pins.club || req.ppin === pins.admin) return { ok: false, error: 'Pick a different number to the club PIN' };
      if (all[pid]) return { ok: false, error: 'taken' };
      all[pid] = { h: demoHash(pid, req.ppin), at: now };
      if (req.prev && req.prev !== pid) all[pid].prev = Core.nameOf(st, req.prev);
      localStorage.setItem(PIN_KEY, JSON.stringify(all));
      return { ok: true, data: viewWithPins(st, false, pid) };
    }
    if (req.action === 'files') { // demo: small copies kept in this browser, big ones only until the page reloads
      res.files = {}; var ok = {};
      st.photos.forEach(function (g) { if (isAdmin ? g.status !== 'sending' : g.status === 'approved' && Core.canSee(st, g, who)) { ok[g.fileId] = g; ok[g.thumbId] = g; } });
      (req.ids || []).forEach(function (id) { var g = ok[id]; if (g) res.files[id] = demoFiles[id] || demoThumbs()[g.thumbId] || ''; });
      return res;
    }
    if (req.action === 'upload') {
      var rec = Core.cleanUpload(req.photo);
      if (!Core.photo(st, rec.id)) {
        Core.addUpload({ people: st.people, shares: st.shares || [], photos: [] }, JSON.parse(JSON.stringify(rec)), now, who);
        if (rec.kind !== 'video') { rec.fileId = 'df_' + rec.id; demoFiles[rec.fileId] = req.photo.full; }
        if (rec.kind === 'photo') { rec.thumbId = 'dt_' + rec.id; var th = demoThumbs(); th[rec.thumbId] = req.photo.thumb; localStorage.setItem('lh-demo-thumbs', JSON.stringify(th)); }
        Core.addUpload(st, rec, now, who); demoSave(st);
      }
      return { ok: true, id: rec.id, verified: res.verified };
    }
    if (req.action === 'submit') { res.ids = Core.addSubs(st, req.subs, now, who); res.auto = Core.autoApprove(st, res.ids, now); }
    else {
      if (!isAdmin) return { ok: false, error: 'admin' };
      if (req.action === 'clearpin') { var ap = demoPins(); delete ap[req.id]; delete tries[req.id]; localStorage.setItem(PIN_KEY, JSON.stringify(ap)); }
      else if (req.action !== 'admin') res.result = Core.adminAction(st, req, now);
    }
    demoSave(st);
    res.data = viewWithPins(st, isAdmin, who);
    return res;
  }

  /* Who this phone has proved it is: the member whose personal PIN was entered here ({ id, pin }).
     It goes with every request, so the server knows which private albums to show and that "my details" really are theirs. */
  var VER_KEY = 'lh-verified';
  function verified() { try { return JSON.parse(localStorage.getItem(VER_KEY)) || null; } catch (e) { return null; } }
  function setVerified(v) { if (v) localStorage.setItem(VER_KEY, JSON.stringify(v)); else localStorage.removeItem(VER_KEY); }
  async function call(body) {
    var v = verified();
    if (v && v.id && body.action !== 'checkpin' && body.action !== 'setpin') { body.me = v.id; body.mpin = v.pin; }
    var res;
    if (isDemo) {
      await new Promise(function (r) { setTimeout(r, 150); });
      try { res = JSON.parse(JSON.stringify(demoHandle(body))); } catch (e) { return { ok: false, error: e.message }; }
    } else {
      var r = await fetch(CONFIG.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
      if (!r.ok) throw new Error('Server said ' + r.status);
      res = await r.json();
    }
    // The committee cleared this PIN (or it changed): forget it here, so the app asks again when it is needed
    if (res && (res.verified === 'wrong' || res.verified === 'none') && v && verified() && verified().id === v.id) setVerified(null);
    return res;
  }

  /* Outbox: submissions wait here until they reach the server, so nothing is lost without signal. */
  var OUT_KEY = 'lh-outbox';
  function outbox() { try { return JSON.parse(localStorage.getItem(OUT_KEY)) || []; } catch (e) { return []; } }
  function setOutbox(list) { localStorage.setItem(OUT_KEY, JSON.stringify(list)); }
  function queue(subs) { var o = outbox(); o.push({ subs: subs, at: Date.now() }); setOutbox(o); }
  var flushing = null; // only one send at a time, so nothing goes twice
  function flush(pin) {
    if (!flushing) flushing = doFlush(pin).finally(function () { flushing = null; });
    return flushing;
  }
  async function doFlush(pin) {
    var o = outbox(), sent = 0, auto = 0, errors = [], data = null;
    var pr = await flushPhotos(pin); sent += pr.sent; errors = errors.concat(pr.errors); data = pr.data || data;
    o = outbox();
    while (o.length) {
      var item = o[0], res;
      try { res = await call({ action: 'submit', pin: pin, subs: item.subs }); }
      catch (e) { break; } // no signal - try later
      if (res.ok) { sent += item.subs.length; auto += (res.auto || []).length; data = res.data || data; }
      else errors.push(res.error); // a real refusal: drop it so it does not block the rest
      o.shift(); setOutbox(o);
    }
    return { sent: sent, auto: auto, left: o.length, errors: errors, data: data };
  }

  /* Photo batches wait in IndexedDB (too big for localStorage) until they reach the server.
     Each file goes up on its own, then the batch is handed to the committee in one go. */
  function db() {
    return new Promise(function (res, rej) {
      var r = indexedDB.open('lh-db', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('batches', { keyPath: 'batch' }); };
      r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
    });
  }
  async function store(mode, fn) {
    var d = await db();
    return new Promise(function (res, rej) {
      var tx = d.transaction('batches', mode), req = fn(tx.objectStore('batches'));
      tx.oncomplete = function () { res(req && req.result); }; tx.onerror = function () { rej(tx.error); };
    });
  }
  var photoWaiting = 0;
  async function countPhotos() {
    try { var all = await store('readonly', function (s) { return s.getAll(); }); photoWaiting = all.reduce(function (n, b) { return n + b.items.length; }, 0); }
    catch (e) { photoWaiting = 0; }
    return photoWaiting;
  }
  async function queuePhotos(batch) { await store('readwrite', function (s) { return s.put(batch); }); return countPhotos(); }
  async function flushPhotos(pin) {
    var r = { sent: 0, errors: [], data: null }, all;
    try { all = await store('readonly', function (s) { return s.getAll(); }); } catch (e) { return r; }
    for (var b = 0; b < all.length; b++) {
      var batch = all[b], stop = false, refused = '';
      for (var i = 0; i < batch.items.length; i++) {
        var it = batch.items[i]; if (it.sent) continue;
        var res;
        try { res = await call({ action: 'upload', pin: pin, photo: it }); } catch (e) { stop = true; break; } // no signal
        if (!res.ok) { refused = res.error; break; }
        it.sent = true; it.full = null; it.thumb = null; // free the space on the phone
        await store('readwrite', function (s) { return s.put(batch); });
      }
      if (stop) break;
      if (!refused) {
        try { var sr = await call({ action: 'submit', pin: pin, subs: [batch.sub] }); } catch (e) { break; }
        if (sr.ok) { r.sent += batch.items.length; r.data = sr.data || r.data; } else refused = sr.error;
      }
      if (refused) {
        r.errors.push(refused);
        // Server busy, or a PIN is needed first: keep the photos on the phone and try again later.
        // A real refusal: drop it so it does not block the rest.
        if (refused === 'pin' || /personal PIN|lock timeout|timed out|too many times|service (error|invoked|unavailable)|server error|try again|exception:/i.test(refused)) continue;
      }
      await store('readwrite', function (s) { return s.delete(batch.batch); });
    }
    await countPhotos();
    return r;
  }

  /* Gallery files come from the backend (they are private in Drive). Copies are kept on the phone
     (Cache Storage) so photos already looked at open with no signal. */
  var mem = {};
  function cacheKey(id) { return new URL('photo-cache/' + id, location.href).href; }
  async function cached(id) {
    if (mem[id]) return mem[id];
    try { var c = await caches.open('lh-photos'), r = await c.match(cacheKey(id)); if (r) { mem[id] = URL.createObjectURL(await r.blob()); return mem[id]; } } catch (e) {}
    return null;
  }
  async function files(ids, pin) {
    var out = {}, need = [];
    for (var i = 0; i < ids.length; i++) { var u = await cached(ids[i]); if (u) out[ids[i]] = u; else need.push(ids[i]); }
    for (var k = 0; k < need.length; k += 30) {
      var part = need.slice(k, k + 30), res;
      try { res = await call({ action: 'files', pin: pin, ids: part }); } catch (e) { break; }
      if (!res.ok) break;
      for (var id in res.files) {
        if (!res.files[id]) continue;
        var blob = await (await fetch(res.files[id])).blob();
        try { var c = await caches.open('lh-photos'); await c.put(cacheKey(id), new Response(blob)); } catch (e) {}
        out[id] = mem[id] = URL.createObjectURL(blob);
      }
    }
    return out;
  }

  // One document (a PDF), kept on the phone once opened. Gives back its bytes, or throws with a message to show.
  async function doc(id, pin) {
    var c = null, hit = null;
    try { c = await caches.open('lh-photos'); hit = await c.match(cacheKey(id)); } catch (e) {}
    if (hit) return hit.blob();
    var res;
    try { res = await call({ action: 'doc', pin: pin, id: id }); } catch (e) { throw new Error('No signal - try again when you are online'); }
    if (!res.ok || !res.file) throw new Error(res.error || 'That document did not open');
    var blob = await (await fetch(res.file)).blob();
    try { await c.put(cacheKey(id), new Response(blob)); } catch (e) {}
    return blob;
  }

  return { call: call, isDemo: isDemo, doc: doc, queue: queue, flush: flush, outbox: outbox,
    queuePhotos: queuePhotos, countPhotos: countPhotos, photosWaiting: function () { return photoWaiting; }, files: files,
    verified: verified, setVerified: setVerified,
    resetDemo: function () { ['lh-demo-likes', 'lh-likes', 'lh-likes-wait'].forEach(function (k) { localStorage.removeItem(k); }); localStorage.removeItem(DEMO_KEY); localStorage.removeItem(PIN_KEY); localStorage.removeItem(VER_KEY); } };
})();
