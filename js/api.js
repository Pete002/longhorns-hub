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
    try { var s = JSON.parse(localStorage.getItem(DEMO_KEY)); if (s && s.people) return s; } catch (e) {}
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
  function viewOf(st, admin) { var v = Core.view(st, admin); v.donors = DEMO_DONORS; return v; }

  // Same shape as the Apps Script handler in backend/Code.gs
  function demoHandle(req) {
    var pins = CONFIG.demoPins, isAdmin = req.pin === pins.admin, isMember = isAdmin || req.pin === pins.club;
    if (!isMember) return { ok: false, error: 'pin' };
    var st = demoLoad(), now = new Date().toISOString(), res = { ok: true, admin: isAdmin };
    if (req.action === 'data') { res.data = viewOf(st, false); return res; }
    if (req.action === 'submit') { res.ids = Core.addSubs(st, req.subs, now); res.auto = Core.autoApprove(st, res.ids, now); }
    else {
      if (!isAdmin) return { ok: false, error: 'admin' };
      if (req.action !== 'admin') res.result = Core.adminAction(st, req, now);
    }
    demoSave(st);
    res.data = viewOf(st, isAdmin);
    return res;
  }

  async function call(body) {
    if (isDemo) {
      await new Promise(function (r) { setTimeout(r, 150); });
      try { return JSON.parse(JSON.stringify(demoHandle(body))); } catch (e) { return { ok: false, error: e.message }; }
    }
    var r = await fetch(CONFIG.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) });
    if (!r.ok) throw new Error('Server said ' + r.status);
    return r.json();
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

  return { call: call, isDemo: isDemo, queue: queue, flush: flush, outbox: outbox,
    resetDemo: function () { localStorage.removeItem(DEMO_KEY); } };
})();
