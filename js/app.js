/* Vikings Longhorns Hub - screens. Plain JavaScript, no frameworks. */
(function () {
  var $ = function (s, el) { return (el || document).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); };
  var store = {
    get: function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { localStorage.setItem(k, JSON.stringify(v)); },
    del: function (k) { localStorage.removeItem(k); }
  };
  var S = {
    pin: store.get('lh-pin', ''),
    adminPin: store.get('lh-admin-pin', ''),
    me: store.get('lh-me', null),           // { id, name, isNew }
    data: store.get('lh-cache', null),      // what members can see
    admin: null,                            // full data for the admin
    adminTab: 'queue'
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  /* Line icons (one style throughout, drawn here so they work offline) */
  var ICONS = {
    tree: '<circle cx="12" cy="4.5" r="2.5"/><circle cx="5" cy="19.5" r="2.5"/><circle cx="19" cy="19.5" r="2.5"/><path d="M12 7v5M5 17v-2.5a2.5 2.5 0 0 1 2.5-2.5h9a2.5 2.5 0 0 1 2.5 2.5V17"/>',
    add: '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M8 12h8"/>',
    heart: '<path d="M12 20.5S3.5 15.6 3.5 9.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.500 2.400C20.500 15.600 12 20.500 12 20.500z"/>',
    members: '<circle cx="9" cy="8" r="3.500"/><path d="M2.500 20c0-3.600 2.900-6 6.500-6s6.500 2.400 6.500 6M16 4.900a3.500 3.500 0 0 1 0 6.200M18 14.500c2.100.800 3.500 2.700 3.500 5.500"/>',
    camera: '<path d="M4 7.500h3.500L9.500 5h5l2 2.500H20a1.500 1.500 0 0 1 1.500 1.500v9a1.500 1.500 0 0 1-1.500 1.500H4A1.500 1.500 0 0 1 2.500 18V9A1.500 1.500 0 0 1 4 7.500z"/><circle cx="12" cy="13" r="3.500"/>',
    paper: '<path d="M6 3h8.500L19 7.500V21H6z"/><path d="M14 3v5h5M9 12.500h7M9 16.500h7"/>',
    film: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M10 9.200v5.600l5-2.800z"/>',
    hall: '<path d="M3 9.500 12 4l9 5.500zM5.500 12.500v5M10 12.500v5M14 12.500v5M18.500 12.500v5M3 20.500h18"/>',
    flame: '<path d="M12 3c.6 3.600 5.500 6 5.500 11.200a5.500 5.500 0 0 1-11 0c0-2.200 1-3.700 2.300-5 .3 1.500 1 2.300 1.900 2.700C10.400 8.800 10.600 5.500 12 3z"/>',
    lock: '<rect x="5" y="10.500" width="14" height="10" rx="2"/><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3"/>',
    key: '<circle cx="8" cy="15.500" r="4.500"/><path d="M11.200 12.300 20 3.500M16 7.500l3 3"/>',
    search: '<circle cx="11" cy="11" r="6.500"/><path d="m16 16 4.500 4.500"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 1 1 3.500 2.300c-.700.300-1 .800-1 1.700M12 16.800v.100"/>',
    send: '<path d="M12 15.500V4M7.500 8 12 3.500 16.500 8M4 15v4.500h16V15"/>',
    alert: '<path d="M12 3.500 22 20.500H2zM12 10v4.500M12 17.300v.100"/>',
    tag: '<path d="M3.500 11V3.500H11l9.500 9.500-7.500 7.500z"/><path d="M7.500 7.500v.100"/>'
  };
  function ic(name) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">' + ICONS[name] + '</svg>'; }
  var toastTimer;
  function toast(msg, ms) {
    var t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, ms || 3500);
  }
  function st() { return S.data || Core.empty(); }
  function P(id) { return Core.person(st(), id); }
  function initials(name) { return String(name || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join('').toUpperCase(); }
  function avatar(p, size) {
    var cls = 'avatar' + (size ? ' ' + size : '');
    if (p && p.photo) return photoImg(p.photo, cls, initials(p.name));
    return '<span class="' + cls + '">' + esc(initials(p && p.name)) + '</span>';
  }
  /* Photos live in Google Drive. iPhones don't always load Drive's "thumbnail" links, so use Google's direct
     image link, fall back to the old link, and show initials (not a broken picture) if neither loads. */
  function photoUrl(u) {
    var m = /drive\.google\.com\/thumbnail\?id=([\w-]+)/.exec(String(u || ''));
    return m ? 'https://lh3.googleusercontent.com/d/' + m[1] + '=w420' : u;
  }
  function photoImg(u, cls, ini) {
    var main = photoUrl(u);
    return '<img class="' + cls + '" src="' + esc(main) + '"' + (main !== u ? ' data-alt="' + esc(u) + '"' : '') +
      (ini != null ? ' data-ini="' + esc(ini) + '"' : '') + ' referrerpolicy="no-referrer" alt="" onerror="LH_imgFail(this)">';
  }
  window.LH_imgFail = function (img) {
    var alt = img.getAttribute('data-alt');
    if (alt) { img.removeAttribute('data-alt'); img.src = alt; return; }
    if (img.hasAttribute('data-ini')) { var s = document.createElement('span'); s.className = img.className; s.textContent = img.getAttribute('data-ini'); img.replaceWith(s); }
  };
  function nickList(p) { return Core.nicks(p).map(function (n) { return '"' + esc(n) + '"'; }).join(', '); }
  function nick(p) { return Core.nicks(p).length ? ' <span class="nick">' + nickList(p) + '</span>' : ''; }
  // Tree label: first nickname leads, full name in brackets ("Walshy (Peter Walsh)"); just one name if that's all we have
  function shortName(p) {
    if (!p) return '?';
    var n = Core.nicks(p)[0];
    return n && Core.norm(n) !== Core.norm(p.name) ? n + ' (' + p.name + ')' : p.name;
  }
  function memBadge(p) { return p && p.deceased ? ' <span class="badge mem">In Memoriam</span>' : ''; }
  function linkBadge(l) {
    return l.confirmed ? '<span class="badge ok">✔ Confirmed</span>' : '<span class="badge others">Added by ' + esc(l.addedBy || 'others') + '</span>';
  }
  function matches(p, q) { q = Core.norm(q); return !q || Core.norm(p.name).indexOf(q) >= 0 || Core.norm(p.nickname).indexOf(q) >= 0; }
  function byName(a, b) { return String(a.name).localeCompare(String(b.name)); }
  // Freshers sit under their senior in the order they became a fresher. "1997?", "around 1994" and "94" all count;
  // no year (or "not sure") goes last. Same year: by name.
  function yearNum(y) {
    var s = String(y || ''), m = /(19|20)\d\d/.exec(s);
    if (m) return +m[0];
    m = /\b(\d\d)\b/.exec(s);
    return m ? (+m[1] > 40 ? 1900 : 2000) + +m[1] : 9999;
  }
  function byYear(a, b) {
    return (yearNum(a.year) - yearNum(b.year)) || Core.nameOf(st(), a.fresherId).localeCompare(Core.nameOf(st(), b.fresherId));
  }

  /* ---------- status chip ---------- */
  function updateChip() {
    var c = $('#chip'), n = Api.outbox().reduce(function (t, o) { return t + o.subs.length; }, 0) + Api.photosWaiting();
    var on = navigator.onLine;
    c.className = 'chip' + (on ? '' : ' off');
    c.hidden = on && !n; // quiet when all is well
    c.textContent = [on ? '' : 'No signal', n ? n + ' waiting to send' : ''].filter(Boolean).join(' · ');
  }

  /* ---------- talking to the server ---------- */
  // background = the app is updating itself (coming back to it, signal returning), so leave half-filled forms alone
  async function refresh(quiet, background) {
    try {
      var res = await Api.call({ action: 'data', pin: S.pin });
      if (!res.ok) { if (res.error === 'pin') return lockOut(); if (!quiet) toast(res.error); return; }
      S.data = res.data; store.set('lh-cache', S.data);
      // Committee phone: the approvals list may have changed elsewhere (e.g. approved or rejected from the email),
      // so load it again rather than showing the old one
      if (S.adminPin && route().page !== 'admin') S.admin = null;
      if (S.picking || (background && /^(upload|add|join)$/.test(route().page))) { updateChip(); return; }
      render();
    } catch (e) { if (!quiet) toast('No signal - showing the last copy saved on this device'); }
  }
  var flushing = false;
  async function flush() {
    sendLikes();
    if (flushing) return; // one send at a time
    await Api.countPhotos();
    await pendingPin(); // a PIN picked in a form goes first, so the form's changes count as theirs
    if (!Api.outbox().length && !Api.photosWaiting()) return;
    flushing = true;
    var r;
    try { r = await Api.flush(S.pin); await pendingPin(); } finally { flushing = false; }
    updateChip();
    if (r.data) { S.data = r.data; store.set('lh-cache', S.data); S.admin = null; }
    var wait = r.sent - r.auto;
    if (r.sent) toast(wait ? 'Sent ' + wait + ' item' + (wait > 1 ? 's' : '') + ' for approval' + (r.auto ? ', the rest went straight in' : '') + '. Thanks!' : 'Saved. Thanks!');
    if (r.errors.length) toast('Could not send: ' + r.errors.join('; '), 6000);
  }
  async function adminCall(body) {
    body.pin = S.adminPin;
    var res;
    try { res = await Api.call(body); } catch (e) { toast('No signal - try again when you are online'); return null; }
    if (!res.ok) {
      if (res.error === 'pin' || res.error === 'admin') { S.adminPin = ''; store.del('lh-admin-pin'); S.admin = null; toast('Admin PIN not accepted'); render(); return null; }
      if (/already been dealt with|no longer there/.test(res.error || '') && body.action !== 'admin') {
        // done elsewhere already (from the email or another phone): fetch the fresh list so it drops off here
        toast('Already done (maybe from the email). Updating the list.', 4000);
        var again = await adminCall({ action: 'admin' });
        if (again) render();
        return null;
      }
      toast(res.error, 6000); return null;
    }
    S.admin = res.data;
    S.data = Core.view(res.data, false, verifiedId()); store.set('lh-cache', S.data);
    return res;
  }
  function lockOut() { S.pin = ''; store.del('lh-pin'); render(); }

  /* ---------- router ---------- */
  function route() {
    var h = location.hash.replace(/^#\/?/, ''), q = {}, parts;
    var qi = h.indexOf('?');
    if (qi >= 0) { h.slice(qi + 1).split('&').forEach(function (kv) { var a = kv.split('='); q[a[0]] = decodeURIComponent(a[1] || ''); }); h = h.slice(0, qi); }
    parts = h.split('/');
    return { page: parts[0] || 'home', id: parts[1], q: q };
  }
  function render() {
    updateChip();
    var v = $('#view');
    if (!S.pin) { $('#tabs').hidden = true; return pinScreen(v); }
    $('#tabs').hidden = false;
    var r = route();
    var tab = { home: 'home', p: 'tree', tree: 'tree', valhalla: 'tree', add: 'add', support: 'support', join: 'support', more: 'more', admin: 'more', gallery: 'home', photo: 'home', upload: 'home', docs: 'home', doc: 'home' }[r.page] || 'home';
    $$('#tabs a').forEach(function (a) { a.classList.toggle('on', a.dataset.tab === tab); });
    var pages = { home: homePage, tree: treePage, valhalla: valhallaPage, p: personPage, add: addPage, support: supportPage, join: joinPage, more: morePage, admin: adminPage, gallery: galleryPage, photo: photoPage, upload: uploadPage, docs: docsPage, doc: docPage };
    (pages[r.page] || homePage)(v, r);
    window.scrollTo(0, 0);
  }

  /* ---------- PIN screen ---------- */
  function pinScreen(v) {
    v.innerHTML = '<div class="pin-screen card"><img class="pin-logo" src="icons/longhorn.png" alt="">' +
      '<h1>Vikings Longhorns Hub</h1><p class="muted">Enter the club PIN to come in.</p>' +
      '<input id="pin" type="password" inputmode="numeric" autocomplete="off" placeholder="PIN" aria-label="Club PIN">' +
      '<button class="btn block" id="go">Come in</button>' +
      (Api.isDemo ? '<p class="small muted">Demo mode: club PIN ' + CONFIG.demoPins.club + ', admin PIN ' + CONFIG.demoPins.admin + '</p>' : '') +
      '<p class="small muted">Ask a committee member for the PIN.</p></div>';
    var go = async function () {
      var pin = $('#pin').value.trim(); if (!pin) return;
      $('#go').disabled = true;
      try {
        var res = await Api.call({ action: 'data', pin: pin });
        if (!res.ok) { toast(res.error === 'pin' ? 'That PIN is not right' : res.error); $('#go').disabled = false; return; }
        S.pin = pin; store.set('lh-pin', pin); S.data = res.data; store.set('lh-cache', S.data);
        location.hash = '#/'; render(); flush();
      } catch (e) { toast('No signal - you need signal the first time'); $('#go').disabled = false; }
    };
    $('#go').onclick = go;
    $('#pin').onkeydown = function (e) { if (e.key === 'Enter') go(); };
    $('#pin').focus();
  }

  /* ---------- Home ---------- */
  function homePage(v) {
    var d = st();
    v.innerHTML = '<div id="cbanner"></div>' + (S.me ? sentBackCard(S.me.id) : '') +
      '<div class="card hero"><div class="hero-top"><h1><span class="big70">70 years</span>of Vikings rugby</h1><img src="icons/longhorn.png" alt=""></div>' +
      '<div class="hero-find"><label for="q">Find yourself or a mate</label><div class="searchbox">' + ic('search') + '<input id="q" type="search" autocomplete="off" placeholder="Name or nickname"></div>' +
      '<p class="small muted">See who your senior was, who your freshers are, and how far back your line goes.</p></div></div>' +
      '<div id="results"></div>' +
      '<h2 class="sec">Fresher Tree</h2><div class="grid2">' +
      tile('#/tree', 'tree', 'See the tree', d.people.length + ' people, ' + d.links.length + ' links') +
      tile('#/add', 'add', 'Add to the tree', 'You, your senior, your freshers') +
      '</div><h2 class="sec">Club history</h2><div class="grid2">' +
      tile('#/gallery', 'camera', 'The 70th archive', (d.photos || []).length + ' photos, clippings and stories') +
      tile('#/docs', 'paper', 'Documents', 'Newsletters, minutes and club history') +
      '</div><div class="solo">' + tile('#/valhalla', 'flame', 'Gone to Valhalla', 'In Memoriam: the Vikings we remember') +
      '</div><h2 class="sec">Get involved</h2><div class="grid2">' +
      tile('#/join', 'members', 'Members and joining', d.members ? d.members.paid + ' paid up for ' + d.members.year + '. Are you?' : '$30 for the year') +
      tile('#/support', 'heart', 'Donate', 'Longhorns and Juniors') +
      '</div><div class="solo">' + tile('', 'hall', 'Valhalla', 'Club archive and kiosk', SOON.valhalla) +
      '</div>' + '<a class="btn block ghost" href="#/admin">' + ic('key') + ' Committee: approvals' + (S.adminPin && d.pending ? ' (' + d.pending + ' waiting)' : '') + '</a>' +
      (S.me ? '<p class="small muted">You are set as <b>' + esc(S.me.name) + '</b>. <a href="#/more">Change</a></p>' : '');
    var q = $('#q');
    q.oninput = function () {
      var t = q.value.trim(), box = $('#results');
      if (!t) { box.innerHTML = ''; return; }
      var hits = d.people.filter(function (p) { return matches(p, t); }).sort(byName).slice(0, 30);
      box.innerHTML = '<div class="card">' + (hits.length ? personList(hits) : '<p class="empty">Nobody by that name yet. <a href="#/add">Add them</a></p>') + '</div>';
    };
    wireSoon(v);
    committeeBanner($('#cbanner'));
    wireSentBack(v); loadFiles(v);
  }
  /* On a committee phone (admin PIN saved on this device), the home screen shows what is waiting,
     with Approve / Reject buttons right there. */
  var bannerLoading = false;
  function committeeBanner(box) {
    if (!box || !S.adminPin) return;
    if (!S.admin) {
      if ((st().pending || 0) > 0) box.innerHTML = '<div class="card cbanner"><b>' + ic('alert') + ' ' + st().pending + ' approval' + (st().pending > 1 ? 's' : '') + ' waiting</b> <span class="small muted">Loading…</span></div>';
      if (!bannerLoading && navigator.onLine) {
        bannerLoading = true;
        adminCall({ action: 'admin' }).then(function (r) { bannerLoading = false; if (r && route().page === 'home') committeeBanner($('#cbanner')); });
      }
      return;
    }
    var d = S.admin, pending = d.subs.filter(function (s) { return s.status === 'pending'; });
    var btn = $('#view a[href="#/admin"]'); if (btn) btn.innerHTML = ic('key') + ' Committee: approvals' + (pending.length ? ' (' + pending.length + ' waiting)' : '');
    if (!pending.length) { box.innerHTML = ''; return; }
    var show = pending.slice(0, 3);
    box.innerHTML = '<div class="card cbanner"><h2 style="margin:0 0 8px">' + ic('alert') + ' ' + pending.length + ' approval' + (pending.length > 1 ? 's' : '') + ' waiting</h2>' +
      show.map(function (s) {
        var isDispute = s.type === 'dispute';
        return '<div class="citem"><div>' + describe(d, s) + '</div><div class="small muted">Sent by ' + esc(s.by) + '</div>' +
          (s.flags || []).filter(function (f) { return f.level === 'red' || f.level === 'amber'; }).map(function (f) { return '<span class="flag ' + f.level + '">' + esc(f.text) + '</span>'; }).join('') +
          '<div class="row" style="margin-top:8px"><button class="btn good" data-capprove="' + s.id + '">' + (isDispute ? 'Agree: take it out' : '✔ Approve') + '</button>' +
          '<button class="btn danger" data-creject="' + s.id + '">' + (isDispute ? 'Keep it' : '✕ Reject') + '</button></div></div>';
      }).join('') +
      (pending.length > show.length ? '<a class="btn block ghost" href="#/admin">See all ' + pending.length + '</a>' : '') + '</div>';
    function act(b, action, msg) {
      b.onclick = async function () {
        $$('button', box).forEach(function (x) { x.disabled = true; });
        if (action === 'approve') await approveSub(b.dataset.capprove);
        else if (await adminCall({ action: action, id: b.dataset.creject })) toast(msg);
        committeeBanner(box);
      };
    }
    loadFiles(box); wireFixPhotos(box); wireLeaveOut(box);
    $$('[data-capprove]', box).forEach(function (b) { act(b, 'approve', 'Approved'); });
    $$('[data-creject]', box).forEach(function (b) { act(b, 'reject', 'Done'); });
  }
  // soon = a short blurb. The tile then gets a yellow "Coming soon" ribbon and shows the blurb on hover (PC) or tap (phone).
  function tile(href, em, title, sub, soon) {
    if (soon) return '<button type="button" class="tile soon" aria-label="' + esc(title) + ', coming soon">' +
      '<span class="ribbon-clip"><span class="ribbon">Coming soon</span></span><span class="em">' + ic(em) + '</span><b>' + esc(title) + '</b><span class="small muted">' + esc(sub) + '</span>' +
      '<span class="soon-blurb"><b>' + esc(title) + '</b>' + esc(soon) + '</span></button>';
    return '<a class="tile" href="' + href + '"><span class="em">' + ic(em) + '</span><b>' + esc(title) + '</b><span class="small muted">' + esc(sub) + '</span></a>';
  }
  function wireSoon(v) {
    $$('.tile.soon', v).forEach(function (t) {
      t.onclick = function (e) {
        e.stopPropagation();
        var on = !t.classList.contains('show');
        $$('.tile.soon.show', v).forEach(function (o) { o.classList.remove('show'); });
        t.classList.toggle('show', on);
      };
    });
    v.onclick = function () { $$('.tile.soon.show', v).forEach(function (o) { o.classList.remove('show'); }); }; // tap anywhere else to close
  }
  var SOON = {
    archive: 'Upload old photos, team sheets, clippings and stories, and tag the people in them so they show up on each person\'s page. Opening for the 70th in 2027.',
    valhalla: 'The tree and the photo archive on the clubhouse PC in Valhalla, with a slideshow of old photos running when nobody is using it.'
  };

  /* The Juniors board, set out like the real whiteboard in the clubhouse:
     Vikings header, four ruled columns (Bronze / Silver / Gold / Other),
     every name on an engraved-style plaque. The current year is the full board (with empty lines to fill);
     earlier boards sit underneath, smaller and only as long as their names, so nobody drops off. */
  function boardYears() {
    // The main board is the newest season in the Sheet (so once 2028 names come in, 2027 moves underneath)
    var cur = CONFIG.juniorsBoard.current;
    (st().donors || []).forEach(function (d) { if (/^\d{4}$/.test(d.year) && +d.year > +cur) cur = d.year; });
    var ys = [cur];
    (st().donors || []).forEach(function (d) { if (d.year && ys.indexOf(d.year) < 0) ys.push(d.year); });
    return [cur].concat(ys.slice(1).sort(function (a, b) {
      var na = +a || 0, nb = +b || 0; return nb - na; // newest first, words like "Before 2026" last
    }));
  }
  function yearLabel(y) { return /^\d{4}$/.test(y) ? y + ' season' : y; }
  function boardFor(year, past) {
    var b = CONFIG.juniorsBoard, list = (st().donors || []).filter(function (d) { return (d.year || b.current) === year; });
    var cols = b.columns.map(function (c) { return list.filter(function (d) { return d.level === c[0]; }); });
    var most = Math.max.apply(null, cols.map(function (c) { return c.length; }));
    var rows = past ? most : Math.max(8, most + 2);
    var cells = '';
    for (var i = 0; i < rows; i++) {
      cells += '<tr>' + cols.map(function (c) {
        var d = c[i];
        return '<td>' + (d ? '<span class="vb-plaque">' + esc(d.name) + (d.amount ? ' <span class="vb-amt">($' + esc(String(d.amount)) + ')</span>' : '') + '</span>' : '') + '</td>'; // every name as an engraved plaque, easy to read
      }).join('') + '</tr>';
    }
    var grid = '<table class="vb-grid"><thead><tr>' + b.columns.map(function (c) { return '<th>' + esc(c[1]) + '</th>'; }).join('') +
      '</tr></thead><tbody>' + cells + '</tbody></table>';
    return '<div class="vboard' + (past ? ' vb-past' : '') + '">' +
      '<div class="vb-head"><span class="vb-vikings">VIKINGS</span><span class="vb-club">RUGBY CLUB</span>' +
      '<span class="vb-logo"><img src="icons/crest.png" alt=""></span></div>' +
      '<div class="vb-thanks">' + esc(b.thanks) + '</div>' + grid +
      '<div class="vb-motto">' + esc(b.motto) + '</div>' +
      '<div class="vb-year">' + esc(yearLabel(year)) + '</div></div>';
  }
  function juniorsBoard() {
    var b = CONFIG.juniorsBoard, ys = boardYears();
    var past = ys.slice(1).filter(function (y) { return (st().donors || []).some(function (d) { return d.year === y; }); });
    return boardFor(ys[0]) +
      '<p class="small muted" style="margin-top:8px">' + esc(b.about) + ' Names go up once the treasurer has matched the donation. Want to stay off the board? Put "anon" in the reference.</p>' +
      (past.length ? '<h3 class="vb-past-head">Still thanked: earlier boards</h3>' + past.map(function (y) { return boardFor(y, true); }).join('') : '');
  }
  function wireBoard() {}
  function personList(list) {
    return '<ul class="plist">' + list.map(function (p) {
      return '<li><a href="#/p/' + p.id + '">' + avatar(p) + '<span>' + esc(p.name) + nick(p) + memBadge(p) + '</span></a></li>';
    }).join('') + '</ul>';
  }

  /* ---------- Tree ---------- */
  function nodeHtml(id, focus, depth, openDepth) {
    var d = st(), p = P(id), kids = Core.fresherLinks(d, id).sort(byYear);
    var sl = Core.seniorLink(d, id);
    var chip = '<a class="node' + (id === focus ? ' focus' : '') + '" href="#/p/' + id + '">' + avatar(p, 'xs') +
      '<span>' + esc(shortName(p)) + (sl ? (sl.year ? ' <small class="yr">' + esc(sl.year) + '</small>' : ' <small class="yr none">year?</small>') : '') + '</span></a>';
    var collapsed = depth >= openDepth && kids.length;
    var html = '<li class="' + (collapsed ? 'collapsed' : '') + '"><div class="node-row">' +
      '<button class="toggle' + (kids.length ? '' : ' none') + '" data-toggle aria-label="Show or hide freshers">' + (kids.length ? (collapsed ? '+' + Core.countBelow(d, id) : '−') : '') + '</button>' + chip + '</div>';
    if (kids.length) html += '<ul>' + kids.map(function (l) { return nodeHtml(l.fresherId, focus, depth + 1, openDepth); }).join('') + '</ul>';
    return html + '</li>';
  }
  function wireToggles(el) {
    $$('[data-toggle]', el).forEach(function (b) {
      b.onclick = function () {
        var li = b.closest('li'), c = li.classList.toggle('collapsed');
        var id = (li.querySelector('a.node').getAttribute('href') || '').split('/').pop();
        b.textContent = c ? '+' + Core.countBelow(st(), id) : '−';
      };
    });
  }
  function treePage(v) {
    var d = st();
    var roots = d.people.filter(function (p) { return !Core.seniorLink(d, p.id) && Core.fresherLinks(d, p.id).length; })
      .sort(function (a, b) { return Core.countBelow(d, b.id) - Core.countBelow(d, a.id); });
    var loose = d.people.filter(function (p) { return !Core.seniorLink(d, p.id) && !Core.fresherLinks(d, p.id).length; }).sort(byName);
    var looking = d.people.filter(function (p) { return p.seniorState === 'looking' && !Core.seniorLink(d, p.id); }).sort(byName);
    var orphans = d.people.filter(function (p) { return p.seniorState === 'unknown' && !Core.seniorLink(d, p.id); }).sort(byName);
    var keen = d.people.filter(function (p) { return p.freshersState === 'open'; }).sort(byName);
    function box(title, help, list) { return list.length ? '<div class="card"><h3>' + title + ' (' + list.length + ')</h3><p class="small muted">' + help + '</p>' + personList(list) + '</div>' : ''; }
    v.innerHTML = '<h1>The Fresher Tree</h1><p class="muted">Each line starts with someone whose senior we don\'t know yet. Tap a name to see their page, or + to open their freshers.</p>' +
      box('Looking for a senior', 'No senior yet. Seniors, here\'s your chance.', looking) +
      box('Keen to take a fresher', 'Seniors with room for one more.', keen) +
      box('Orphans: who was their senior?', 'They had a senior but nobody remembers who. Know? Tap them and add it.', orphans) +
      (roots.length ? roots.map(function (r) {
        return '<div class="card"><h3>' + esc(r.name) + nick(r) + memBadge(r) + ' <span class="small muted">· ' + Core.countBelow(d, r.id) + ' below</span></h3>' +
          '<div class="tree-wrap"><ul class="tree">' + nodeHtml(r.id, null, 0, 3) + '</ul></div></div>';
      }).join('') : '<p class="empty">Nothing in the tree yet. <a href="#/add">Be the first</a></p>') +
      (loose.length ? '<details class="card" id="loose"><summary><b>Not connected yet</b> (' + loose.length + ')</summary><p class="small muted">Know their senior or freshers? <a href="#/add">Add them</a>.</p>' + personList(loose) + '</details>' : '');
    wireToggles(v);
  }

  /* ---------- Gone to Valhalla (In Memoriam) ----------
     Everyone marked In Memoriam. What is said about them is their own "a bit about them" text, so it lives in the club's
     data, never in this code, and anyone can add to it with the usual form (the committee checks it first). */
  function surname(p) { return String(p.name).replace(/ (Snr|Jnr|Sr|Jr)\.?$/i, '').split(' ').pop(); }
  function bySurname(a, b) { return surname(a).localeCompare(surname(b)) || byName(a, b); }
  function valhallaPage(v) {
    var all = st().people.filter(function (p) { return p.deceased && !p.removed; }).sort(bySurname);
    var told = all.filter(function (p) { return p.blurb; }), rest = all.filter(function (p) { return !p.blurb; });
    v.innerHTML = '<div class="card valhead"><h1>Gone to Valhalla</h1><p class="vsub">In Memoriam</p>' +
      '<p>The Vikings and Longhorns who have gone before us. ' + (all.length ? all.length + ' remembered here.' : '') + '</p></div>' +
      told.map(function (p) {
        var n = photosOf(p.id).length;
        return '<div class="card vcard"><div class="vtop">' + avatar(p, p.photo ? 'lg' : '') + '<div><h2><a href="#/p/' + p.id + '">' + esc(p.name) + '</a></h2>' +
          (p.nickname ? '<div class="muted">' + nickList(p) + '</div>' : '') + '</div></div><p>' + esc(p.blurb) + '</p>' +
          '<div class="row">' + (n ? '<a class="btn sm ghost" href="#/gallery?who=' + p.id + '">' + n + ' photo' + (n > 1 ? 's' : '') + '</a>' : '') +
          '<a class="btn sm ghost" href="#/add?about=' + p.id + '">' + (p.photo ? 'Add to this' : 'Add a photo or words') + '</a></div></div>';
      }).join('') +
      (rest.length ? '<div class="card"><h2 style="margin-top:0">Can you tell us about them?</h2><p class="small muted">We remember them too, but we have no words for them yet. Tap a name to add a few, or a photo.</p>' +
        '<ul class="plist">' + rest.map(function (p) {
          return '<li><a href="#/add?about=' + p.id + '">' + avatar(p) + '<span>' + esc(p.name) + nick(p) + '</span></a></li>';
        }).join('') + '</ul></div>' : '') +
      '<p class="small muted">Someone missing, or something not right? Please tell the committee.</p>';
    loadFiles(v);
  }

  /* ---------- Person page ---------- */
  function personPage(v, r) {
    var d = st(), p = P(r.id);
    if (!p) { v.innerHTML = '<p class="empty">That person is not in the tree (yet). <a href="#/">Back</a></p>'; return; }
    var sl = Core.seniorLink(d, p.id), fl = Core.fresherLinks(d, p.id).sort(byYear);
    var chain = [], cur = sl, guard = 0;
    while (cur && guard++ < 60) { chain.unshift(cur.seniorId); cur = Core.seniorLink(d, cur.seniorId); }
    var contact = ''; // contact details are no longer shown in the app (they live in the membership register)
    function relRow(l, otherId, role) {
      var o = P(otherId);
      return '<div class="rel">' + avatar(o) + '<div class="who"><a href="#/p/' + otherId + '">' + esc(o ? o.name : '?') + '</a>' + nick(o) + memBadge(o) +
        '<div class="small muted">' + role + ' · ' + (l.year ? '<b>' + esc(l.year) + '</b>' : 'year not known') + (l.note ? ' · ' + esc(l.note) : '') + '</div>' +
        '<div class="acts">' + linkBadge(l) +
        '<button class="btn sm ghost" data-year="' + l.id + '">' + (l.year ? 'Fix year' : 'Add year') + '</button>' +
        (!l.confirmed ? '<button class="btn sm good" data-confirm="' + l.id + '">Yes, that\'s right</button>' : '') +
        '<button class="btn sm ghost" data-dispute="' + l.id + '">That\'s not right</button></div></div></div>';
    }
    v.innerHTML =
      '<div class="card"><div class="profile-head">' + avatar(p, 'lg') + '<div><h1>' + esc(p.name) + '</h1>' +
      (p.nickname ? '<div class="muted">' + nickList(p) + '</div>' : '') + memBadge(p) +
      '<div class="small muted" style="margin-top:4px">' + (sl ? '1 senior' : 'Senior not known yet') + ' · ' + fl.length + ' fresher' + (fl.length === 1 ? '' : 's') +
      ' · ' + Core.countBelow(d, p.id) + ' in their line</div></div></div>' +
      (p.blurb ? '<p style="margin-top:12px">' + esc(p.blurb) + '</p>' : '') + contact + '</div>' + sentBackCard(p.id) + photoStrip(p) +
      '<div class="card"><h2 style="margin-top:0">Senior</h2>' + (sl ? relRow(sl, sl.seniorId, 'Senior') : '<p>' + seniorStateText(p) + '</p>') +
      '<button class="btn sm ghost" data-rel="senior">' + (sl ? 'Change their senior' : 'Add their senior') + '</button></div>' +
      '<div class="card"><h2 style="margin-top:0">Freshers</h2>' + (fl.length ? fl.map(function (l) { return relRow(l, l.fresherId, 'Fresher'); }).join('') : '<p>' + freshersStateText(p) + '</p>') +
      '<button class="btn sm ghost" data-rel="fresher">Add a fresher</button></div>' +
      '<div class="card"><h2 style="margin-top:0">Their line</h2><div class="tree-wrap">' +
      (chain.length ? '<div class="lineage">' + chain.map(function (id) { var o = P(id); return '<div class="node-row"><span class="toggle none"></span><a class="node" href="#/p/' + id + '">' + avatar(o, 'xs') + '<span>' + esc(shortName(o)) + '</span></a></div><div class="up">↓</div>'; }).join('') + '</div>' : '') +
      '<ul class="tree">' + nodeHtml(p.id, p.id, 0, 4) + '</ul></div></div>' +
      '<div class="row"><a class="btn ghost" href="#/add?about=' + p.id + '">Add or fix details</a>' +
      '<button class="btn danger" id="remove">Remove my details</button></div>' +
      (S.adminPin ? '<p><button class="btn sm ghost" id="admin-edit">Admin: edit this person</button></p>' : '');
    wireToggles(v); wireSentBack(v); loadFiles(v);
    $$('[data-confirm]', v).forEach(function (b) { b.onclick = function () { confirmLink(b.dataset.confirm); }; });
    $$('[data-dispute]', v).forEach(function (b) { b.onclick = function () { disputeLink(b.dataset.dispute); }; });
    $$('[data-rel]', v).forEach(function (b) { b.onclick = function () { relEdit(p, b.dataset.rel); }; });
    $$('[data-year]', v).forEach(function (b) { b.onclick = function () { yearEdit(b.dataset.year); }; });
    $('#remove').onclick = function () { removeMe(p); };
    if ($('#admin-edit')) $('#admin-edit').onclick = async function () { if (!S.admin) await adminCall({ action: 'admin' }); if (S.admin) editPerson(p.id); };
  }

  function seniorStateText(p) {
    if (p.seniorState === 'looking') return '<span class="badge others">Looking for a senior</span> No senior yet. Fancy taking them on? Let the committee know.';
    if (p.seniorState === 'unknown') return '<span class="badge">Orphan</span> Had a senior, but nobody remembers who. <b>Know who it was?</b> Add it below.';
    return '<span class="muted">Not known yet.</span>';
  }
  function freshersStateText(p) {
    if (p.freshersState === 'open') return '<span class="badge ok">Keen to take a fresher</span> No freshers yet.';
    if (p.freshersState === 'none') return 'No freshers yet.';
    return '<span class="muted">None recorded yet.</span>';
  }
  function linkText(l) { return Core.nameOf(st(), l.seniorId) + ' was senior to ' + Core.nameOf(st(), l.fresherId); }
  function modal(html) { $('#modal-box').innerHTML = html; $('#modal').hidden = false; return $('#modal-box'); }
  function closeModal() { $('#modal').hidden = true; $('#modal-box').innerHTML = ''; }
  $('#modal').addEventListener('click', function (e) { if (e.target.id === 'modal') closeModal(); });

  function whoBlock() {
    return '<label>Who are you?</label>' + pickerHtml('who', 'Start typing your name or nickname');
  }
  function sendSubs(subs, done) {
    Api.queue(subs); updateChip();
    if (!navigator.onLine) toast('Saved on this phone. It will send when you have signal.', 5000);
    flush().then(function () { if (done) done(); pinNudge(); });
  }
  function confirmLink(linkId) {
    var l = Core.link(st(), linkId); if (!l) return;
    var box = modal('<h2>Confirm this link</h2><p><b>' + esc(linkText(l)) + '</b>' + (l.year ? ' (' + esc(l.year) + ')' : '') + '</p>' + whoBlock() +
      '<p class="small muted">It shows as Confirmed once the senior or the fresher says yes and the committee approves.</p>' +
      '<div class="row"><button class="btn" id="ok">Yes, that\'s right</button><button class="btn ghost" id="cancel">Cancel</button></div>');
    var who = wirePicker($('.picker', box), S.me);
    $('#cancel').onclick = closeModal;
    $('#ok').onclick = function () {
      var me = who.get(); if (!me) return toast('Pick who you are first');
      var extra = [], byId = resolveMe(me, extra);
      sendSubs(extra.concat([{ type: 'confirm', by: me.name, byId: byId, data: { linkId: linkId } }]));
      closeModal();
    };
  }
  function disputeLink(linkId) {
    var l = Core.link(st(), linkId); if (!l) return;
    var box = modal('<h2>Something not right?</h2><p><b>' + esc(linkText(l)) + '</b></p>' + whoBlock() +
      '<label for="cmt">What is wrong?</label><textarea id="cmt" placeholder="e.g. My senior was actually Thommo, in 1994"></textarea>' +
      '<p class="small muted">If you\'re the senior or the fresher, the link comes out straight away. Otherwise the committee checks it first.</p>' +
      '<div class="row" style="margin-top:12px"><button class="btn" id="ok">Send</button><button class="btn ghost" id="cancel">Cancel</button></div>');
    var who = wirePicker($('.picker', box), S.me);
    $('#cancel').onclick = closeModal;
    $('#ok').onclick = function () {
      var me = who.get(); if (!me) return toast('Pick who you are first');
      var c = $('#cmt').value.trim(); if (!c) return toast('Say what is wrong so the committee can fix it');
      var extra = [], byId = resolveMe(me, extra);
      sendSubs(extra.concat([{ type: 'dispute', by: me.name, byId: byId, data: { linkId: linkId, comment: c } }]));
      closeModal();
    };
  }
  // Add or change someone's senior, or add a fresher, straight from their page
  function relEdit(p, role) {
    var d = st(), sl = role === 'senior' ? Core.seniorLink(d, p.id) : null, nm = shortName(p), whoPick, relPick;
    var box = modal('<h2>' + (role === 'senior' ? (sl ? 'Change ' : 'Add ') + esc(nm) + '\'s senior' : 'Add a fresher for ' + esc(nm)) + '</h2>' +
      '<fieldset class="fs-who"><legend>You (the one sending this)</legend>' + whoBlock() + '</fieldset>' +
      '<fieldset class="' + (role === 'senior' ? 'fs-sen' : 'fs-fre') + '"><legend>' + (role === 'senior' ? esc(nm) + '\'s senior' : esc(nm) + '\'s fresher') + '</legend>' +
      pickerHtml('rel', role === 'senior' ? 'Senior\'s name or nickname' : 'Fresher\'s name or nickname') +
      '<label for="rel-year">Year</label><input id="rel-year" type="text" inputmode="numeric" placeholder="e.g. 1998 or not sure"></fieldset>' +
      '<p class="small muted">' + (sl ? 'This replaces ' + esc(Core.nameOf(d, sl.seniorId)) + ' as senior, so the committee checks it first.'
        : 'It shows in the tree straight away. If the name looks like someone already in the tree, the committee checks it first.') + '</p>' +
      '<div class="row" style="margin-top:12px"><button class="btn" id="ok">Send</button><button class="btn ghost" id="cancel">Cancel</button></div>');
    function typedNew() { // a new "you" typed above can also be picked below, and the other way round
      return [whoPick && whoPick.peek(), relPick && relPick.peek()].filter(function (x) { return x && x.isNew; }).map(function (x) { return { id: x.id, name: x.name, isNew: true }; });
    }
    whoPick = wirePicker($('[data-key=who]', box), S.me, null, typedNew);
    relPick = wirePicker($('[data-key=rel]', box), null, null, typedNew);
    $('#cancel').onclick = closeModal;
    $('#ok').onclick = function () {
      var me = whoPick.get(); if (!me) return toast('Pick who you are first');
      var o = relPick.get(); if (!o) return toast(role === 'senior' ? 'Type the senior\'s name' : 'Type the fresher\'s name');
      if (o.id === p.id) return toast('Someone cannot be their own ' + role);
      if (sl && sl.seniorId === o.id) return toast(Core.nameOf(d, o.id) + ' is already their senior');
      if (role === 'fresher' && Core.fresherLinks(d, p.id).some(function (l) { return l.fresherId === o.id; })) return toast('Already one of their freshers');
      var subs = [], byId = resolveMe(me, subs);
      if (o.isNew && o.id !== me.id) subs.push({ type: 'person', by: me.name, byId: byId, data: newPersonData(o) });
      var yr = $('#rel-year').value.trim();
      subs.push({ type: 'link', by: me.name, byId: byId, data: role === 'senior'
        ? { seniorId: o.id, fresherId: p.id, year: yr, note: '' } : { seniorId: p.id, fresherId: o.id, year: yr, note: '' } });
      $('#ok').disabled = true;
      sendSubs(subs, function () { render(); });
      closeModal();
    };
  }
  // The year someone became a fresher (it sets the order freshers sit in under their senior)
  function yearEdit(linkId) {
    var l = Core.link(st(), linkId); if (!l) return;
    var box = modal('<h2>' + (l.year ? 'Fix the year' : 'Add the year') + '</h2><p><b>' + esc(linkText(l)) + '</b></p>' +
      '<fieldset class="fs-who"><legend>You (the one sending this)</legend>' + whoBlock() + '</fieldset>' +
      '<label for="yr">Year they became a fresher</label><input id="yr" type="text" inputmode="numeric" placeholder="e.g. 1994 or 1994?" value="' + esc(l.year || '') + '">' +
      '<p class="small muted">' + (l.year ? 'Only the senior or the fresher can change a year that is already there.' : 'It shows straight away.') + ' Freshers sit under their senior in year order.</p>' +
      '<div class="row" style="margin-top:12px"><button class="btn" id="ok">Send</button><button class="btn ghost" id="cancel">Cancel</button></div>');
    var who = wirePicker($('.picker', box), S.me);
    $('#cancel').onclick = closeModal;
    $('#ok').onclick = function () {
      var me = who.get(); if (!me) return toast('Pick who you are first');
      var y = $('#yr').value.trim(); if (!y) return toast('Type the year');
      if (y === l.year) return closeModal();
      var extra = [], byId = resolveMe(me, extra);
      if (l.year && byId !== l.seniorId && byId !== l.fresherId) return toast('Only ' + Core.nameOf(st(), l.seniorId) + ' or ' + Core.nameOf(st(), l.fresherId) + ' can change the year');
      sendSubs(extra.concat([{ type: 'link', by: me.name, byId: byId, data: { seniorId: l.seniorId, fresherId: l.fresherId, year: y, note: '' } }]), function () { render(); });
      closeModal();
    };
  }
  function removeMe(p) {
    var box = modal('<h2>Remove details</h2><p>This asks the committee to remove the photo, blurb and nickname for <b>' + esc(p.name) + '</b>. ' +
      'Their name stays in the tree so their freshers are not left without a senior.</p>' + whoBlock() +
      '<label for="cmt">Anything to add? (optional)</label><textarea id="cmt"></textarea>' +
      '<div class="row" style="margin-top:12px"><button class="btn danger" id="ok">Ask to remove</button><button class="btn ghost" id="cancel">Cancel</button></div>');
    var who = wirePicker($('.picker', box), S.me);
    $('#cancel').onclick = closeModal;
    $('#ok').onclick = function () {
      var me = who.get(); if (!me) return toast('Pick who you are first');
      var extra = [], byId = resolveMe(me, extra);
      sendSubs(extra.concat([{ type: 'remove', by: me.name, byId: byId, data: { personId: p.id, comment: $('#cmt').value } }]));
      closeModal();
    };
  }
  // Make sure "me" exists: a new name becomes a waiting "person" item
  function resolveMe(me, subs) {
    if (me.isNew && !me.sent) {
      var d = newPersonData(me);
      subs.push({ type: 'person', by: me.name, byId: me.id, data: d });
      me.sent = true;
    }
    S.me = me; store.set('lh-me', me);
    return me.id;
  }

  /* ---------- personal PIN ----------
     Each member picks their own 4-number PIN. This phone remembers it (Api.verified), so it is typed once per phone.
     It opens private albums, and makes changes to your own details go straight in. Nobody can look it up:
     if it's forgotten, a committee member clears it and the member picks a new one. */
  function isVerified(id) { var v = Api.verified(); return !!v && !!id && v.id === id; }
  function verifiedId() { var v = Api.verified(); return v ? v.id : ''; }
  function hasPin(id) { return (st().pinIds || []).indexOf(id) >= 0; }
  function pinBox(id) { return '<input id="' + id + '" class="pinbox" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" placeholder="····">'; }
  // Ask person p for their PIN on this phone (or to pick one). then(true) once this phone is verified as them.
  function pinModal(p, why, then) {
    then = then || function () {};
    var set = !hasPin(p.id), nm = esc(shortName(p));
    var box = modal((set
      ? '<h2>Pick your personal PIN</h2><p>Hi ' + nm + '. Pick 4 numbers you\'ll remember.' + (why ? ' ' + why : '') + '</p>' +
        '<p class="small">You\'ll use it to open private photo albums, and so changes to your own details go straight in. This phone remembers it, so you only type it once.</p>' +
        '<label for="pp1">Your PIN</label>' + pinBox('pp1') + '<label for="pp2">Type it again</label>' + pinBox('pp2') +
        '<div class="note">Don\'t use your bank PIN.</div>'
      : '<h2>Your personal PIN</h2><p>Hi ' + nm + '. Type your 4-number PIN and this phone will remember it.' + (why ? ' ' + why : '') + '</p>' +
        pinBox('pp1') + '<p class="small muted">Forgotten it? Ask any committee member to clear it, then pick a new one.</p>') +
      '<div class="row" style="margin-top:12px"><button class="btn" id="ppok">OK</button><button class="btn ghost" id="pplater">Not now</button></div>' +
      '<p class="small muted">Not ' + nm + '? <a href="#/more" id="ppnot">Change who you are</a></p>');
    $('#pp1', box).focus();
    $('#pplater', box).onclick = function () { store.set('lh-pin-later', { id: p.id, at: Date.now() }); closeModal(); then(false); };
    $('#ppnot', box).onclick = function () { closeModal(); };
    $('#ppok', box).onclick = async function () {
      var a = $('#pp1', box).value.trim(), b = set ? $('#pp2', box).value.trim() : a;
      var problem = Core.pinProblem(a); if (problem) return toast(problem);
      if (a !== b) return toast('The two PINs are not the same. Try again.');
      var btn = this; btn.disabled = true;
      var res;
      try { res = await Api.call(set ? { action: 'setpin', pin: S.pin, pid: p.id, ppin: a, prev: verifiedId() } : { action: 'checkpin', pin: S.pin, pid: p.id, ppin: a }); }
      catch (e) { btn.disabled = false; return toast('No signal - try again when you are online'); }
      btn.disabled = false;
      if (set) {
        if (!res.ok) {
          if (res.error === 'taken') { toast('A PIN has already been picked for ' + shortName(p) + '. If that wasn\'t you, ask a committee member to clear it.', 7000); closeModal(); return then(false); }
          if (res.error === 'not-in-tree') { store.set('lh-pin-pending', { id: p.id, pin: a }); toast('Saved. It is set once you are in the tree.'); closeModal(); return then(false); }
          return toast(res.error, 6000);
        }
      } else if (res.result !== 'ok') {
        if (res.result === 'none') { toast('Your PIN was cleared. Pick a new one.'); S.data.pinIds = (S.data.pinIds || []).filter(function (x) { return x !== p.id; }); return pinModal(p, why, then); }
        return toast(res.result === 'locked' ? 'Too many tries. Wait 10 minutes, or ask a committee member to clear it.' : 'That PIN is not right. Try again.', 6000);
      }
      Api.setVerified({ id: p.id, pin: a });
      if (!S.me || S.me.id !== p.id) { S.me = { id: p.id, name: p.name }; store.set('lh-me', S.me); }
      closeModal(); toast(set ? 'Done. This phone will remember your PIN.' : 'Thanks. This phone will remember it.');
      await refresh(true);
      then(true);
    };
  }
  // A PIN typed in a form (Add to the tree) waits here, and is set or checked before (and after) the form sends
  async function pendingPin() {
    var pp = store.get('lh-pin-pending', null); if (!pp || !S.pin) return;
    var res;
    try { res = await Api.call(pp.check ? { action: 'checkpin', pin: S.pin, pid: pp.id, ppin: pp.pin } : { action: 'setpin', pin: S.pin, pid: pp.id, ppin: pp.pin, prev: verifiedId() }); }
    catch (e) { return; } // no signal: try later
    if (!pp.check && !res.ok && res.error === 'not-in-tree') return; // they are still on their way into the tree
    store.del('lh-pin-pending');
    if (pp.check ? res.result === 'ok' : res.ok) { Api.setVerified({ id: pp.id, pin: pp.pin }); if (res.data) { S.data = res.data; store.set('lh-cache', S.data); } }
    else toast(pp.check ? 'That PIN was not right, so the committee will check your changes first.' : 'Your PIN was not set: ' + (res.error === 'taken' ? 'one has already been picked for you. Ask a committee member to clear it.' : res.error), 7000);
  }
  // After someone does something as themselves, ask once (then every couple of weeks) for their PIN
  function pinNudge() {
    var me = S.me, p = me && P(me.id);
    if (!p || isVerified(p.id) || (store.get('lh-pin-pending', {}) || {}).id === p.id || !$('#modal').hidden) return;
    var later = store.get('lh-pin-later', null);
    if (later && later.id === p.id && Date.now() - later.at < 14 * 864e5) return;
    pinModal(p, '', function () {});
  }
  // Ask who is using this phone (someone already in the tree), then carry on
  function pickMe(then) {
    var box = modal('<h2>First, who are you?</h2>' + whoBlock() + '<div class="row" style="margin-top:12px"><button class="btn" id="wok">That\'s me</button><button class="btn ghost" id="cancel">Cancel</button></div>' +
      '<p class="small muted">Not in the tree yet? <a href="#/add" id="wadd">Add yourself first</a>.</p>');
    var who = wirePicker($('.picker', box), null);
    $('#cancel').onclick = closeModal; $('#wadd').onclick = closeModal;
    $('#wok').onclick = function () {
      var m = who.get(); if (!m) return toast('Pick who you are first');
      if (m.isNew || !P(m.id)) return toast('You need to be in the tree first. Tap "Add yourself first".', 5000);
      S.me = m; store.set('lh-me', m); closeModal(); then(m);
    };
  }
  // Run then() once this phone has entered the PIN of the person it is set as (picking who they are first if needed)
  function requirePin(why, then) {
    var p = S.me && P(S.me.id);
    if (p && isVerified(p.id)) return then();
    if (p) return pinModal(p, why, function (ok) { if (ok) then(); });
    pickMe(function (m) { if (isVerified(m.id)) then(); else pinModal(P(m.id), why, function (ok) { if (ok) then(); }); });
  }

  /* ---------- person picker ---------- */
  function pickerHtml(key, placeholder) {
    return '<div class="picker" data-key="' + key + '"><div class="pick-chosen" hidden></div>' +
      '<div class="pick-full" hidden><input type="text" autocomplete="off" data-who="' + (key === 'who' ? 1 : 0) + '"></div>' +
      '<input type="search" class="pick-input" autocomplete="off" placeholder="' + esc(placeholder) + '"><div class="pick-list"></div></div>';
  }
  // Returns { get, set }. A chosen value is { id, name, isNew }.
  // A new person from a picker: typed nickname + optional full name, or typed full name + optional nickname(s)
  function newPersonData(pick) {
    var d = { id: pick.id, name: pick.fullName || pick.name }, nk = [];
    if (pick.fullName && Core.norm(pick.fullName) !== Core.norm(pick.name)) nk.push(pick.name);
    if (pick.extraNick) nk = nk.concat(Core.nicks({ nickname: pick.extraNick }));
    if (nk.length) d.nickname = nk.join(', ');
    return d;
  }
  function wirePicker(el, initial, onChange, extraPeople) {
    var input = $('.pick-input', el), list = $('.pick-list', el), chosen = $('.pick-chosen', el), val = null;
    var full = $('.pick-full', el), fullInput = $('input', full);
    // One word typed ("Crano") reads as a nickname: offer the full name. Two or more ("John Crane") reads as
    // a full name: offer the nickname instead.
    function typedFull(v) { return v && /\s/.test(v.name.trim()); }
    function set(v) {
      val = v || null;
      // Someone saved as "new" earlier (e.g. "who are you") who has since been approved is no longer new
      if (val && val.isNew && st().people.some(function (p) { return p.id === val.id; })) val = Object.assign({}, val, { isNew: false });
      if (val) {
        var p = P(val.id);
        chosen.innerHTML = avatar(p || { name: val.name }, 'xs') + '<span>' + esc(val.name) + (val.isNew ? ' <span class="badge others">new to the tree</span>' : nick(p)) + '</span><button type="button" class="x" aria-label="Clear">✕</button>';
        chosen.hidden = false; input.hidden = true; list.innerHTML = '';
        $('.x', chosen).onclick = function () { set(null); input.value = ''; input.focus(); };
      } else { chosen.hidden = true; input.hidden = false; }
      // A new name might only be a nickname: offer an optional box for the full name
      full.hidden = !(val && val.isNew && !val.sent);
      var you = fullInput.dataset.who === '1';
      fullInput.placeholder = typedFull(val)
        ? (you ? 'Your nickname(s), main one first (optional)' : 'Their nickname(s), main one first (optional)')
        : (you ? 'Your full name, if you typed a nickname (optional)' : 'Their full name, if you know it (optional)');
      fullInput.value = val ? (typedFull(val) ? (val.extraNick || '') : (val.fullName || '')) : '';
      if (onChange) onChange(val);
    }
    // Blank, "?" or "dunno"-style answers mean "not known"
    fullInput.oninput = function () {
      if (!val) return;
      var f = fullInput.value.trim().replace(/\s+/g, ' ');
      if (/^[?\-.\s]*$|^(dunno|don'?t know|unknown|not sure|n\/?a)$/i.test(f)) f = '';
      if (typedFull(val)) { val.extraNick = f; val.fullName = ''; } else { val.fullName = f; val.extraNick = ''; }
    };
    input.oninput = function () {
      var t = input.value.trim();
      if (t.length < 1) { list.innerHTML = ''; return; }
      var pool = st().people.concat(extraPeople ? extraPeople() : []);
      var hits = pool.filter(function (p) { return matches(p, t); }).sort(byName).slice(0, 8);
      list.innerHTML = hits.map(function (p) {
        return '<button type="button" data-id="' + p.id + '">' + avatar(p, 'xs') + '<span>' + esc(p.name) + nick(p) + memBadge(p) + '</span></button>';
      }).join('') + (t.length >= 2 && !hits.some(function (p) { return Core.norm(p.name) === Core.norm(t) || Core.nicks(p).some(function (n) { return Core.norm(n) === Core.norm(t); }); })
        ? '<button type="button" class="new" data-new>"' + esc(t) + '" is new to the tree. That\'s fine, just carry on.</button>' : '');
      $$('button', list).forEach(function (b) {
        b.onclick = function () {
          if (b.dataset.new !== undefined) set({ id: Core.uid('p'), name: t.replace(/\s+/g, ' '), isNew: true });
          else { var p = pool.filter(function (x) { return x.id === b.dataset.id; })[0]; set({ id: p.id, name: p.name, isNew: !!p.isNew }); }
        };
      });
    };
    // Leaving the box with a typed name (and no tap on the list) accepts it, so nobody has to tap "add"
    input.onblur = function () { setTimeout(function () { list.innerHTML = ''; if (!val && input.value.trim().length >= 2) get(); }, 250); };
    input.onfocus = input.oninput;
    if (initial) set(initial);
    // If someone typed a name but didn't tap the list: use the person whose name or nickname
    // matches exactly, otherwise treat it as a new person (the committee sees a "new" flag).
    function get() {
      if (val) return val;
      var t = input.value.trim().replace(/\s+/g, ' ');
      if (t.length < 2) return null;
      var pool = st().people.concat(extraPeople ? extraPeople() : []), k = Core.norm(t);
      var hits = pool.filter(function (p) { return Core.norm(p.name) === k || Core.nicks(p).some(function (n) { return Core.norm(n) === k; }); });
      if (hits.length === 1) set({ id: hits[0].id, name: hits[0].name, isNew: !!hits[0].isNew });
      else set({ id: Core.uid('p'), name: t, isNew: true });
      return val;
    }
    return { get: get, set: set, peek: function () { return val; } };
  }

  /* ---------- photo: shrink on the phone before sending ---------- */
  async function loadImage(file) {
    var blob = new Blob([await file.arrayBuffer()], { type: file.type || 'image/jpeg' });
    try {
      return await new Promise(function (res, rej) {
        var img = new Image(), url = URL.createObjectURL(blob);
        img.onload = function () { res(img); setTimeout(function () { URL.revokeObjectURL(url); }, 30000); };
        img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('Could not read it')); }; img.src = url;
      });
    } catch (e) { return await createImageBitmap(blob, { imageOrientation: 'from-image' }); }
  }
  async function shrinkPhoto(file) {
    var img = await loadImage(file), size = 420, q = 0.82;
    for (var i = 0; i < 12; i++) {
      var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, s = Math.min(1, size / Math.max(w, h));
      var c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      var url = c.toDataURL('image/jpeg', q);
      if (url.length <= Core.MAX_PHOTO - 2000) return url;
      if (q > 0.55) q -= 0.08; else size = Math.round(size * 0.85);
    }
    throw new Error('Could not make that photo small enough');
  }
  function wirePhoto(input, preview, onDone) {
    input.onchange = async function () {
      var f = input.files && input.files[0]; if (!f) return;
      var copy = new File([await f.arrayBuffer()], f.name || 'photo.jpg', { type: f.type });
      input.value = '';
      try { var url = await shrinkPhoto(copy); preview.innerHTML = '<img class="thumb" src="' + url + '" alt="">'; onDone(url); }
      catch (e) { toast('Could not read that photo. Try another one.'); }
    };
  }

  /* ---------- Add to the tree ---------- */
  function addPage(v, r) {
    var aboutPerson = r.q.about ? P(r.q.about) : null;
    // Opened from someone's page: a short "Fix details" screen with what we already have filled in
    var fix = !!aboutPerson, fixSelf = fix && S.me && S.me.id === aboutPerson.id;
    v.innerHTML = (fix
      ? '<h1>' + (aboutPerson.deceased ? 'Remembering ' : 'Fix details: ') + esc(aboutPerson.deceased ? aboutPerson.name : shortName(aboutPerson)) + '</h1><p class="muted">' + (aboutPerson.deceased ? 'Add a photo, add to the words, or fix anything that is wrong, then tap Send. ' : 'Change what needs changing and tap Send. ') +
        (fixSelf ? 'Changes to your own details go straight in (with your personal PIN).' : 'The committee checks changes to someone else\'s details before they show.') + '</p>'
      : '<h1>Add to the tree</h1><p class="muted">Fill in what you know and leave the rest blank. It goes straight into the tree. Only photos wait for the committee.</p>' +
        '<div class="fs-key small"><span><i class="fs-dot who"></i>You (sending this)</span><span><i class="fs-dot subj"></i>The person it\'s about</span><span><i class="fs-dot sen"></i>Senior</span><span><i class="fs-dot fre"></i>Freshers</span></div>') +
      '<fieldset class="fs-who"><legend>You (the one sending this)</legend><label>Who are you?</label>' + pickerHtml('who', 'Start typing your name or nickname') +
      '<p class="small muted">So we can show who added what, for example "Added by Walshy".</p></fieldset>' +
      '<fieldset class="fs-subj"><legend>Who is this about?</legend>' +
      '<label class="check"><input type="radio" name="about" value="me" ' + (aboutPerson ? '' : 'checked') + '> Me</label>' +
      '<label class="check"><input type="radio" name="about" value="other" ' + (aboutPerson ? 'checked' : '') + '> Someone else (for example an old member)</label>' +
      '<div id="about-other" hidden>' + pickerHtml('about', 'Their name or nickname') + '</div></fieldset>' +
      '<fieldset class="fs-subj" id="fs-prof"><legend id="lg-prof">Profile (optional)</legend>' +
      '<label for="f-nick">Nickname(s)</label><input id="f-nick" type="text" placeholder="e.g. Walshy, Pistol">' +
      '<p class="small muted">Got more than one? Separate them with commas. Put the main one first: it\'s the one shown in the tree.</p>' +
      '<label for="f-blurb">A bit about them</label><textarea id="f-blurb" placeholder="Position, years played, best story..."></textarea>' +
      '<label>Photo</label><input id="f-photo" type="file" accept="image/*"><div id="f-prev"></div>' +
      '<p class="small muted">A photo waits for the committee to have a look.</p>' +
      '<label class="check" id="consent-row" hidden><input id="f-consent" type="checkbox"> This photo is of them, or I have their OK to share it</label>' +
      '<label class="check" id="deceased-row" hidden><input id="f-deceased" type="checkbox"> They have passed away (shows an In Memoriam badge)</label>' +
      '</fieldset>' +
      '<fieldset class="fs-who" id="fs-pin" hidden><legend>Your personal PIN</legend><div id="pin-in"></div></fieldset>' +
      '<fieldset class="fs-sen"><legend id="lg-senior">Senior</legend><p class="small muted">Everyone has only one senior.</p>' +
      '<select id="s-state"><option value="">I know who (pick below)</option><option value="looking">No senior yet: looking for one</option>' +
      '<option value="unknown">Not sure who it was: an orphan</option><option value="skip">Skip this for now</option></select>' +
      '<div id="senior-pick"><label>Senior</label>' + pickerHtml('senior', 'Senior\'s name or nickname') +
      '<div class="grid2"><div><label for="s-year">Year</label><input id="s-year" type="text" inputmode="numeric" placeholder="e.g. 1994 or not sure"></div>' +
      '<div><label for="s-note">Note</label><input id="s-note" type="text" placeholder="optional"></div></div></div></fieldset>' +
      '<fieldset class="fs-fre"><legend id="lg-freshers">Freshers</legend>' +
      '<select id="fr-state"><option value="">Has freshers (add below)</option><option value="none">No freshers yet</option>' +
      '<option value="open">No freshers yet: keen to take one</option><option value="skip">Skip this for now</option></select>' +
      '<div id="fresher-pick"><div id="freshers"></div>' +
      '<button type="button" class="btn sm ghost" id="add-fresher" style="margin-top:10px">+ Add a fresher</button></div></fieldset>' +
      '<button class="btn block" id="send">Send</button>';

    var photo = '';
    if (fix) {
      // Only the profile part is needed; seniors and freshers have their own buttons on the person's page
      ['#lg-senior', '#lg-freshers'].forEach(function (s) { $(s, v).parentNode.hidden = true; });
      $('input[name=about]', v).closest('fieldset').hidden = true;
      $('#s-state').value = 'skip'; $('#fr-state').value = 'skip';
      $('#f-nick').value = aboutPerson.nickname || '';
      $('#f-blurb').value = aboutPerson.blurb || '';
      $('#f-deceased').checked = !!aboutPerson.deceased;

      if (aboutPerson.photo) $('#f-prev').innerHTML = photoImg(aboutPerson.photo, 'thumb') + '<div class="small muted">Current photo. Pick a new one to replace it.</div>';
    }
    var who = wirePicker($('[data-key=who]', v), S.me, null, formNewPeople);
    var about = wirePicker($('[data-key=about]', v), aboutPerson ? { id: aboutPerson.id, name: aboutPerson.name } : null, null, formNewPeople);
    var senior = wirePicker($('[data-key=senior]', v), null, null, formNewPeople);
    var fresherPicks = [];
    function formNewPeople() { // new names typed elsewhere in this form show up in the other pickers too
      var all = [who && who.peek(), about && about.peek(), senior && senior.peek()].concat(fresherPicks.map(function (f) { return f.pick.peek(); }));
      var seen = {};
      return all.filter(function (x) { return x && x.isNew && !seen[x.id] && (seen[x.id] = true); }).map(function (x) { return { id: x.id, name: x.name, isNew: true }; });
    }
    function addFresherRow() {
      var row = document.createElement('div'); row.className = 'fresher-row';
      row.innerHTML = pickerHtml('fr', 'Fresher\'s name or nickname');
      $('#freshers').appendChild(row);
      fresherPicks.push({ pick: wirePicker($('.picker', row), null, null, formNewPeople) });
    }
    addFresherRow();
    $('#add-fresher').onclick = addFresherRow;
    // Each heading says whose details it is, by name, so nobody fills in their fresher's details as their own
    var form = $('#send', v);
    function aboutMode() {
      if (!form.isConnected || !$('input[name=about]:checked', v)) return; // they have moved to another page
      var other = $('input[name=about]:checked', v).value === 'other';
      $('#about-other').hidden = !other;
      $('#deceased-row').hidden = !other;
      var p = other ? about.peek() : who.peek(), nm = p ? (p.isNew ? p.name : shortName(P(p.id) || p)) : '';
      var whose = other ? (nm ? nm + '\'s' : 'Their') : 'My';
      $('#lg-prof').textContent = fix ? 'Details: ' + (nm || 'them') : (other ? (nm ? 'About ' + nm : 'About them') : 'About me' + (nm ? ' (' + nm + ')' : '')) + ' (optional)';
      $('#lg-senior').textContent = whose + ' senior' + (other || !nm ? '' : ' (' + nm + '\'s)');
      $('#lg-freshers').textContent = whose + ' freshers' + (other || !nm ? '' : ' (' + nm + '\'s)');
      pinMode();
    }
    // Setting up your own profile: pick your personal PIN here (or type it, so your changes go straight in)
    var pinShown = '';
    function pinMode() {
      var me = who && who.peek(), mode = '';
      var self = me && ($('input[name=about]:checked', v).value === 'me' || (fix && me.id === aboutPerson.id));
      if (self && !isVerified(me.id) && (store.get('lh-pin-pending', {}) || {}).id !== me.id) mode = (me.isNew || !hasPin(me.id)) ? 'set' : 'check';
      $('#fs-pin').hidden = !mode;
      if (mode === pinShown) return;
      pinShown = mode;
      $('#pin-in').innerHTML = mode === 'set'
        ? '<p class="small">Pick 4 numbers you\'ll remember. You\'ll use them to open private photo albums, and so changes to your own details go straight in. This phone remembers it.</p>' +
          '<div class="grid2"><div><label for="np1">Your PIN</label>' + pinBox('np1') + '</div><div><label for="np2">Type it again</label>' + pinBox('np2') + '</div></div>' +
          '<div class="note">Don\'t use your bank PIN.</div>'
        : mode === 'check' ? '<label for="np1">Your PIN (so your changes go straight in)</label>' + pinBox('np1') +
          '<p class="small muted">Leave it empty and the committee checks your changes first. Forgotten it? Ask any committee member to clear it.</p>' : '';
    }
    $$('input[name=about]', v).forEach(function (x) { x.onchange = aboutMode; });
    $$('.pick-input', v).forEach(function (x) { x.addEventListener('input', function () { setTimeout(aboutMode, 0); }); x.addEventListener('blur', function () { setTimeout(aboutMode, 50); }); });
    var onTap = function () { if (!form.isConnected) return v.removeEventListener('click', onTap); setTimeout(aboutMode, 50); };
    v.addEventListener('click', onTap);
    if (fixSelf) $('input[name=about][value=me]', v).checked = true; // fixing your own page: your contact boxes show too
    aboutMode();
    $('#s-state').onchange = function () { var known = !$('#s-state').value; $('#senior-pick').hidden = !known; if (!known) senior.set(null); };
    $('#fr-state').onchange = function () { $('#fresher-pick').hidden = !!$('#fr-state').value; };
    wirePhoto($('#f-photo'), $('#f-prev'), function (url) { photo = url; $('#consent-row').hidden = false; });

    $('#send').onclick = function () {
      var me = who.get(); if (!me) return toast('Start with who you are');
      var other = $('input[name=about]:checked', v).value === 'other';
      var subject = other ? about.get() : me;
      if (!subject) return toast('Pick who this is about');
      if (photo && !$('#f-consent').checked) return toast('Tick the box to say you have OK to share the photo');
      var newPin = null;
      if (!$('#fs-pin').hidden && pinShown) {
        var a = $('#np1').value.trim();
        if (pinShown === 'set') {
          var problem = Core.pinProblem(a); if (problem) return toast(problem);
          if (a !== $('#np2').value.trim()) return toast('The two PINs are not the same. Try again.');
          newPin = { id: me.id, pin: a };
        } else if (a) newPin = { id: me.id, pin: a, check: true };
      }
      var subs = [], made = {};
      var by = me.name, byId = me.id;
      // Returns the person id. A new name becomes a "person" item (once); profile details ride along with it,
      // or go as a "profile" item for someone already in the tree (or already sent earlier).
      function ensure(pick, profile) {
        var alreadySent = S.me && S.me.id === pick.id && S.me.sent;
        if (pick.isNew && !alreadySent) {
          if (!made[pick.id]) {
            // What was typed may be a nickname: with a full name given, the full name leads and the typed one is a nickname
            made[pick.id] = newPersonData(pick);
            subs.push({ type: 'person', by: by, byId: byId, data: made[pick.id] });
          }
          if (profile) {
            var both = Core.nicks(made[pick.id]).concat(Core.nicks(profile));
            Object.assign(made[pick.id], profile);
            if (both.length) made[pick.id].nickname = both.filter(function (n, i) { return both.indexOf(n) === i; }).join(', ');
          }
        } else if (profile) subs.push({ type: 'profile', by: by, byId: byId, data: Object.assign({ personId: pick.id }, profile) });
        return pick.id;
      }
      var prof = {};
      var nk = $('#f-nick').value.trim(), bl = $('#f-blurb').value.trim();
      if (fix) { // send only what changed (clearing a box counts as a change)
        if (nk !== (aboutPerson.nickname || '')) prof.nickname = nk;
        if (bl !== (aboutPerson.blurb || '')) prof.blurb = bl;
        if (other && $('#f-deceased').checked !== !!aboutPerson.deceased) prof.deceased = $('#f-deceased').checked;
      } else {
        if (nk) prof.nickname = nk;
        if (bl) prof.blurb = bl;
        if (other && $('#f-deceased').checked) prof.deceased = true;
      }
      if (photo) { prof.photo = photo; prof.photoConsent = true; }
      var ss = $('#s-state').value, fs = $('#fr-state').value;
      if (ss === 'looking' || ss === 'unknown') prof.seniorState = ss;
      if (fs === 'none' || fs === 'open') prof.freshersState = fs;
      var noFreshers = !!fs;

      var hasProf = Object.keys(prof).length > 0;
      var sp = senior.get();
      if (noFreshers) fresherPicks.forEach(function (f) { f.pick.set(null); });
      if (fix && !hasProf) return toast('Nothing has changed yet');
      if (!sp && !fresherPicks.some(function (f) { return f.pick.get(); }) && !hasProf)
        return toast('Add a senior, a fresher or some profile details first');
      ensure(me);
      var subjectId = ensure(subject, hasProf ? prof : null);
      if (sp) {
        if (sp.id === subjectId) return toast('Someone cannot be their own senior');
        subs.push({ type: 'link', by: by, byId: byId, data: { seniorId: ensure(sp), fresherId: subjectId, year: $('#s-year').value.trim(), note: $('#s-note').value.trim() } });
      }
      for (var i = 0; i < fresherPicks.length; i++) {
        var fp = fresherPicks[i].pick.get(); if (!fp) continue;
        if (fp.id === subjectId) return toast('Someone cannot be their own fresher');
        if (sp && fp.id === sp.id) return toast('The same person cannot be both senior and fresher');
        subs.push({ type: 'link', by: by, byId: byId, data: { seniorId: subjectId, fresherId: ensure(fp), year: '', note: '' } });
      }
      var real = subs;
      if (me.isNew) me.sent = true;
      S.me = me; store.set('lh-me', me);
      if (newPin) store.set('lh-pin-pending', newPin); // set (or checked) just before the rest sends
      var n = real.length;
      var btn = $('#send'); btn.disabled = true; btn.textContent = 'Sending…'; // one tap is enough
      sendSubs(real, function () {
        v.innerHTML = '<div class="card" style="text-align:center">' + doneLogo + '<h1>Thanks, ' + esc(me.name.split(' ')[0]) + '!</h1>' +
          (stillWaiting() ? savedNote : fix ? '<p>Sent. ' + (fixSelf && !photo && isVerified(me.id) ? 'Your own details go straight in.' : 'It shows once the committee has had a look.') + '</p>'
            : '<p>Sent. It shows in the tree straight away' + (photo ? ', and the photo once the committee has had a look' : '') +
              '. If a name looks like someone already in the tree, the committee checks it first.</p>') +
          '<a class="btn block" href="#/add">Add more</a><a class="btn block ghost" href="#/tree">See the tree</a></div>';
      });
    };
  }

  // Shown on "thank you" screens. With no signal nothing has been sent yet, so say that instead of "Sent".
  var doneLogo = '<img class="done-logo" src="icons/longhorn.png" alt="">';
  var savedNote = '<p><b>Saved on this phone.</b> It sends by itself when you have signal and the app is open.</p>';
  function stillWaiting() { return Api.outbox().length > 0; }

  /* ---------- Support / Join ---------- */
  function bankBox(b, ref) {
    function line(k, v) { return '<div><span>' + k + ': <b>' + esc(v) + '</b></span><button type="button" data-copy="' + esc(v) + '">Copy</button></div>'; }
    return '<div class="bankbox">' + line('Name', b.name) + line('BSB', b.bsb) + line('Account', b.account) + '<div><span>Reference: <b>' + esc(ref) + '</b></span></div></div>';
  }
  function wireCopy(v) {
    $$('[data-copy]', v).forEach(function (b) {
      b.onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(b.dataset.copy) : Promise.reject()).then(function () { toast('Copied'); }, function () { toast(b.dataset.copy); }); };
    });
  }
  function supportPage(v) {
    v.innerHTML = '<h1>Support the club</h1><p class="muted">2027 is the Vikings\' 70th year. Here is how you can help.</p>' +
      '<a class="card tile" href="#/join" ><span class="em">' + ic('members') + '</span><b>Join or renew the Longhorns</b><span class="small muted">$30 for the year, or $50 clears everything</span></a>' +
      CONFIG.donate.map(function (d) {
        return '<div class="card"' + (d.board ? ' id="juniors"' : '') + '><h2 style="margin-top:0">Donate to ' + esc(d.title) + '</h2><p>' + esc(d.text) + '</p>' +
          (d.board ? juniorsBoard() + '<h3>How to donate</h3>' : '') +
          (d.bank ? bankBox(d.bank, d.reference) : '<p class="note">' + esc(d.todo) + '</p>') + '</div>';
      }).join('') +
      tile('#/upload', 'camera', 'Share old photos and stories', 'The 70th archive');
    wireCopy(v); wireSoon(v); wireBoard(v);
  }
  /* ---------- The members list (red and black, like the newsletter) ----------
     Comes from the "Members" tab, which the monthly bank update refreshes from the membership register. */
  function memName(m) { return m.f + ' ' + m.s; }
  function memOwes(m) { return !m.ok && !m.h; }
  function memRow(m, i) {
    return '<button type="button" class="mem' + (memOwes(m) ? ' owes' : '') + '" data-mem="' + i + '">' + esc(m.f) + ' <b>' + esc(m.s) + '</b>' + (m.to ? ' (' + m.to + ')' : '') +
      (memOwes(m) ? '<span class="sr"> owes subs</span>' : '') + '</button>';
  }
  function memStats(M) {
    var pct = M.goal ? Math.min(100, Math.round(100 * M.goalPaid / M.goal)) : 0, left = Math.max(0, M.goal - M.goalPaid);
    function box(n, label, cls) { return '<div class="stat ' + cls + '"><b>' + n + '</b><span>' + label + '</span></div>'; }
    return '<div class="card" id="mstats"><h2 style="margin-top:0">Longhorns ' + M.year + '</h2><div class="stats">' +
      box(M.paid, 'paid up', 'good') + box(M.due, 'due to renew', 'warn') + box(M.lapsed, 'to win back', 'bad') + '</div>' +
      (M.goal && M.goalYear ? '<div class="goal"><b>' + (M.goalYear === 2027 ? '70th year goal' : M.goalYear + ' goal') + ': ' + M.goal + ' members</b>' +
        '<div class="bar" role="img" aria-label="' + M.goalPaid + ' of ' + M.goal + '"><i style="width:' + pct + '%"></i></div>' +
        '<div class="small"><b>' + M.goalPaid + '</b> paid for ' + M.goalYear + ' so far. ' + (left ? '<b>' + left + '</b> to go.' : 'We made it!') + '</div></div>' : '') +
      (M.updated ? '<p class="small muted" style="margin-bottom:0">From the bank records to ' + esc(M.updated) + '. Updated monthly.</p>' : '') + '</div>';
  }
  function memStatus(m, M) {
    var name = esc(memName(m));
    if (m.h) return '<div class="mstat good"><b>' + name + '</b><p>Honorary member. No subs to pay.</p></div>';
    if (m.ok) return '<div class="mstat good"><b>' + name + '</b><p>✔ Paid up to the end of ' + (m.to || M.year) + '. Thank you!</p>' +
      (m.to ? '' : '<p class="small">Want to get ahead? $30 covers ' + (M.year + 1) + '.</p>') + '</div>';
    return '<div class="mstat bad"><b>' + name + '</b><p>In the red for ' + M.year + '.</p>' +
      '<p class="small">Paid last year? <b>$30</b> covers this year. Missed more than that, or not sure? <b>$50</b> clears everything you owe and covers this year too.</p>' +
      bankBox(CONFIG.join.bank, CONFIG.join.reference) +
      '<label for="m-amt">Already paid? Tell the treasurer</label><div class="row"><select id="m-amt"><option>$50</option><option>$30</option><option>Another amount</option></select>' +
      '<button type="button" class="btn sm" id="m-paid">I\'ve paid</button></div>' +
      '<p class="small muted">The name turns black after the next bank update.</p></div>';
  }
  function memCard(M) {
    var blk = M.list.map(function (m, i) { return m.h ? '' : memRow(m, i); }).join(''), hon = M.list.map(function (m, i) { return m.h ? memRow(m, i) : ''; }).join('');
    return '<div class="card" id="mlook"><h2 style="margin-top:0">Are you a member?</h2><p class="small">Type your name to see if you are on the list and paid up.</p>' +
      '<input id="m-q" type="search" autocomplete="off" placeholder="Your name" aria-label="Your name"><div id="m-hits"></div><div id="m-one"></div></div>' +
      '<details class="card" id="mlist"><summary><b>See the full members list</b> (' + M.list.length + ')</summary>' +
      '<p class="small">Names in <b>black</b> are paid up. Names in <b class="owes">red</b> still owe their subs. A year in brackets means paid ahead to the end of that year.</p>' +
      '<div class="mems">' + blk + '</div>' + (hon ? '<h3>Honorary members</h3><div class="mems">' + hon + '</div>' : '') + '</details>';
  }
  function wireMembers(v, M) {
    var q = $('#m-q', v), hits = $('#m-hits', v), one = $('#m-one', v);
    function show(i, scroll) {
      var m = M.list[i]; if (!m) return;
      hits.innerHTML = ''; q.value = ''; one.innerHTML = memStatus(m, M); wireCopy(one);
      if (scroll) $('#mlook', v).scrollIntoView({ block: 'start' });
      if ($('#m-paid', one)) $('#m-paid', one).onclick = function () {
        this.disabled = true; this.textContent = 'Sending…';
        sendSubs([{ type: 'paid', by: S.me ? S.me.name : memName(m), byId: S.me && !S.me.isNew ? S.me.id : '', data: { name: memName(m), amount: $('#m-amt', one).value } }], function () {
          one.innerHTML = '<div class="mstat good"><b>' + esc(memName(m)) + '</b>' + (stillWaiting() ? savedNote : '<p>Thanks! The treasurer has been told. The name turns black after the next bank update.</p>') + '</div>';
        });
      };
    }
    function wire(box) { $$('[data-mem]', box).forEach(function (b) { b.onclick = function () { show(+b.dataset.mem, true); }; }); }
    q.oninput = function () {
      var t = Core.norm(q.value); one.innerHTML = '';
      if (t.length < 2) { hits.innerHTML = ''; return; }
      var words = t.split(' '), found = [];
      M.list.forEach(function (m, i) {
        var parts = Core.norm(memName(m) + ' ' + (m.a || '')).split(' ');
        if (words.every(function (w) { return parts.some(function (p) { return p.indexOf(w) === 0; }); })) found.push(memRow(m, i));
      });
      hits.innerHTML = found.length ? '<div class="mems">' + found.slice(0, 12).join('') + '</div>' +
          (found.length > 12 ? '<p class="small muted">Keep typing to narrow it down.</p>' : '')
        : '<div class="mstat"><b>Not on the list</b><p>Try just your surname in case we have your first name differently. If you are still not there, you are not a member yet, so come and join us.</p><button type="button" class="btn sm" id="m-join">Join now</button></div>';
      wire(hits);
      if ($('#m-join', hits)) $('#m-join', hits).onclick = function () {
        if (!$('#j-name', v).value) $('#j-name', v).value = q.value.trim();
        $('#jform', v).scrollIntoView({ block: 'start' });
      };
    };
    wire($('#mlist', v));
    // This phone already knows who you are: show your own status straight away
    var me = S.me && Core.norm((P(S.me.id) || S.me).name), mine = -1;
    if (me) M.list.forEach(function (m, i) { if (Core.norm(memName(m)) === me || (m.a && Core.norm(m.a) === me)) mine = i; });
    if (mine >= 0) show(mine);
  }
  function joinPage(v) {
    var j = CONFIG.join, me = S.me && P(S.me.id), M = st().members;
    v.innerHTML = '<div class="card hero"><h1>Be a Longhorn</h1><p>' + esc(j.who) + '</p></div>' + (M ? memStats(M) + memCard(M) : '') +
      '<div class="card"><h2 style="margin-top:0">Fees</h2><ul>' + j.fees.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' +
      '<h2>What members get</h2><ul>' + j.perks.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' +
      '<h2>How to pay</h2>' + bankBox(j.bank, j.reference) + '<p class="small muted">' + esc(j.contact) + '</p></div>' +
      '<div class="card" id="jform"><h2 style="margin-top:0">New member? Join here</h2><p class="small">Pay your $30 into the account above, then send us your details.</p>' +
      '<label for="j-name">Name</label><input id="j-name" type="text" value="' + esc(me ? me.name : (S.me ? S.me.name : '')) + '">' +
      '<label for="j-email">Email</label><input id="j-email" type="email" autocomplete="email">' +
      '<label for="j-phone">Phone</label><input id="j-phone" type="tel" autocomplete="tel">' +
      '<label for="j-cmt">Anything else? (optional)</label><textarea id="j-cmt" placeholder="e.g. Paid $50 today"></textarea>' +
      '<div class="note">Recorded in the Longhorns register for the committee only. Not shown in the app.</div>' +
      '<button class="btn block" id="j-send">Send to the treasurer</button></div>';
    wireCopy(v); if (M) wireMembers(v, M);
    $('#j-send').onclick = function () {
      var name = $('#j-name').value.trim(), em = $('#j-email').value.trim(), ph = $('#j-phone').value.trim();
      if (!name) return toast('Put your name in');
      if (!em && !ph) return toast('Leave an email or phone so the treasurer can reach you');
      var data = { name: name, email: em, phone: ph, comment: $('#j-cmt').value.trim() };
      if (S.me && !S.me.isNew && Core.norm(S.me.name) === Core.norm(name)) data.personId = S.me.id;
      $('#j-send').disabled = true; $('#j-send').textContent = 'Sending…';
      sendSubs([{ type: 'join', by: name, byId: data.personId || '', data: data }], function () {
        v.innerHTML = '<div class="card" style="text-align:center">' + doneLogo + '<h1>Welcome aboard!</h1>' + (stillWaiting() ? savedNote : '') + '<p>The treasurer will tick you off once your payment arrives.</p><a class="btn block" href="#/">Home</a></div>';
      });
    };
  }

  /* ---------- More / settings ---------- */
  function morePage(v) {
    var n = Api.outbox().reduce(function (t, o) { return t + o.subs.length; }, 0);
    v.innerHTML = '<h1>More</h1>' +
      '<div class="card"><h2 style="margin-top:0">Who you are</h2><p>' + (S.me ? 'Set as <b>' + esc(S.me.name) + '</b>' : 'Not set yet') + '</p>' +
      (S.me ? '<button class="btn sm ghost" id="forget">Not you? Clear this</button>' : '<button class="btn sm" id="setme">Set who I am</button>') + '</div>' +
      (function () {
        var p = S.me && P(S.me.id), vid = verifiedId(), vp = vid && P(vid);
        if (!p && !vp) return '';
        var html = '<div class="card"><h2 style="margin-top:0">Your personal PIN</h2>';
        if (vp) html += '<p>✔ ' + esc(shortName(vp)) + '\'s PIN is entered on this phone.</p><p class="small muted">It opens your private albums, and your own changes go straight in.</p>' +
          '<button class="btn sm ghost" id="pinforget">Forget it on this phone</button>';
        if (p && p.id !== vid) html += '<p>' + (hasPin(p.id) ? 'You have a PIN. Enter it here once and this phone remembers it.' : 'You haven\'t picked one yet. It takes a few seconds.') + '</p>' +
          '<button class="btn sm" id="pinset">' + (hasPin(p.id) ? 'Enter my PIN' : 'Pick my PIN') + '</button>' +
          (hasPin(p.id) ? '<p class="small muted">Forgotten it? Ask any committee member to clear it, then pick a new one.</p>' : '');
        return html + '</div>';
      })() +
      '<div class="card"><h2 style="margin-top:0">Coming next</h2>' +
      '<p><b>Valhalla kiosk</b>: the archive and tree on the clubhouse PC, with a photo slideshow when nobody is using it.</p></div>' +
      '<div class="card"><h2 style="margin-top:0">Privacy</h2><p class="small">Email and phone numbers are kept only in the Longhorns register (membership forms), never in the tree. ' +
      'Photos are checked by the committee before they show. A private album is seen only by the people in it (and the committee). Anyone can ask to have their details removed from their page.</p></div>' +
      '<div class="card"><h2 style="margin-top:0">This device</h2>' +
      '<p class="small">Version ' + CONFIG.version + (Api.isDemo ? ' · demo mode' : '') + ' · ' + (n ? n + ' item(s) waiting to send' : 'nothing waiting to send') + '</p>' +
      '<div class="row">' + (n ? '<button class="btn sm" id="sendnow">Send now</button>' : '') +
      '<button class="btn sm ghost" id="reload">Refresh data</button>' +
      '<button class="btn sm ghost" id="getlatest">Get latest version</button>' +
      '<a class="btn sm ghost" href="#/admin">Committee admin</a>' +
      '<button class="btn sm ghost" id="logout">Sign out</button>' +
      (Api.isDemo ? '<button class="btn sm danger" id="reset">Reset demo data</button>' : '') + '</div></div>';
    if ($('#setme')) $('#setme').onclick = function () { pickMe(render); };
    if ($('#forget')) $('#forget').onclick = function () { S.me = null; store.del('lh-me'); Api.setVerified(null); refresh(true); render(); };
    if ($('#pinforget')) $('#pinforget').onclick = function () { Api.setVerified(null); toast('Forgotten on this phone'); refresh(true); render(); };
    if ($('#pinset')) $('#pinset').onclick = function () { pinModal(P(S.me.id), '', function () { render(); }); };
    if ($('#sendnow')) $('#sendnow').onclick = function () { flush().then(render); };
    $('#reload').onclick = function () { refresh().then(function () { toast('Up to date'); }); };
    $('#getlatest').onclick = function () { window.LH_checkForUpdate(); };
    $('#logout').onclick = function () { S.adminPin = ''; store.del('lh-admin-pin'); S.admin = null; Api.setVerified(null); lockOut(); };
    if ($('#reset')) $('#reset').onclick = function () { Api.resetDemo(); store.del('lh-me'); S.me = null; S.admin = null; refresh().then(function () { toast('Demo data reset'); location.hash = '#/'; }); };
  }

  /* ---------- Admin ---------- */
  function sugName(sg) { var d = st(), p = Core.person(d, sg.value) || (Core.pendingPerson(d, sg.value) || {}).data; return p ? shortName(p) : (sg.name || '?'); }
  function sugText(d, sg) {
    var v = sg.value;
    if (sg.kind === 'tag') return '<b>' + esc(sugName(sg)) + '</b> is in it' + (sg.name ? ' (new to the tree)' : '');
    if (sg.kind === 'year') return 'it was <b>' + esc(yearText(v)) + '</b>';
    if (sg.kind === 'album') return 'it belongs in <b>' + esc(v) + '</b>';
    return 'caption <b>"' + esc(v) + '"</b>';
  }
  function describe(d, s) {
    var x = s.data, n = function (id) { return '<b>' + esc(Core.nameOf(d, id)) + '</b>'; };
    var l = x.linkId ? Core.link(d, x.linkId) : null;
    var lt = l ? n(l.seniorId) + ' → senior of ' + n(l.fresherId) : '<i>a link that is no longer there</i>';
    var prof = function () {
      var bits = [];
      if (x.nickname) bits.push('Nickname(s): ' + nickList(x));
      if (x.blurb) bits.push('Blurb: ' + esc(x.blurb));

      if (x.deceased) bits.push('Passed away');
      if (x.seniorState) bits.push(x.seniorState === 'looking' ? 'No senior yet: looking for one' : 'Orphan: not sure who their senior was');
      if (x.freshersState) bits.push(x.freshersState === 'open' ? 'No freshers yet: keen to take one' : 'No freshers yet');
      return bits.length ? '<div class="small">' + bits.join('<br>') + '</div>' : '';
    };
    switch (s.type) {
      case 'person': return 'New person: <b>' + esc(x.name) + '</b>' + prof();
      case 'profile': return 'Profile update for ' + n(x.personId) + prof();
      case 'link': return n(x.seniorId) + ' was senior to ' + n(x.fresherId) + (x.year ? ' (' + esc(x.year) + ')' : '') + (x.note ? '<div class="small">' + esc(x.note) + '</div>' : '');
      case 'confirm': return 'Says this is right: ' + lt;
      case 'dispute': return 'Says this is wrong: ' + lt + '<div class="small">"' + esc(x.comment) + '"</div>';
      case 'remove': return 'Asks to remove the details of ' + n(x.personId) + (x.comment ? '<div class="small">"' + esc(x.comment) + '"</div>' : '');
      case 'join': return 'Membership: <b>' + esc(x.name) + '</b><div class="small">' + [x.email, x.phone, x.comment].filter(Boolean).map(esc).join('<br>') + '</div>';
      case 'paid': return '<b>' + esc(x.name) + '</b> says they have paid their subs' + (x.amount ? ': <b>' + esc(x.amount) + '</b>' : '') + (x.comment ? '<div class="small">' + esc(x.comment) + '</div>' : '');
      case 'photos':
        var gs = (d.photos || []).filter(function (g) { return x.ids.indexOf(g.id) >= 0; }), g0 = gs[0] || {};
        if (s.status !== 'pending') { // already dealt with: one line, no buttons
          var inN = gs.filter(function (g) { return g.status === 'approved'; }).length;
          return '<b>' + gs.length + ' for the archive</b>' + (s.status === 'approved' && inN < gs.length ? ' (' + (gs.length - inN) + ' left out or removed since)' : '');
        }
        gs = gs.filter(function (g) { return g.status === 'pending'; });
        return '<b>' + gs.length + ' for the archive</b>' + (g0.year ? ' · ' + esc(g0.year) : '') + (g0.album ? ' · ' + esc(g0.album) : '') +
          (g0.story ? '<div class="small">' + esc(g0.story) + '</div>' : '') +
          '<div class="ggrid">' + gs.map(function (g) {
            return '<div class="gpick' + (leaveOut[g.id] ? ' out' : '') + '">' + thumbBox(g, true) + '<div class="small">' + esc(g.caption || g.name || '') + (g.tags && g.tags.length ? ' · ' + g.tags.map(function (id) { return esc(shortName(Core.person(d, id) || (Core.pendingPerson(d, id) || {}).data)); }).join(', ') : '') +
              '</div><button type="button" class="btn sm ghost" data-fixphoto="' + g.id + '">Edit details</button>' +
              '<div class="pbtns" data-pick="' + g.id + '">' + pickBtns(g) + '</div></div>';
          }).join('') + '</div>' + (gs.length && !gs[0].shareId ? '<p class="small muted"><b>Send back:</b> fine to keep, but not for everyone. It goes to a private folder only they (and the committee) can see. <b>Leave out:</b> should not be kept, e.g. recognisable juniors. Then approve the rest.</p>' : '');
      case 'untag': return 'Took their tag off a photo';
      case 'photoinfo':
        var gq = Core.photo(d, x.photoId) || {};
        return '<b>Adds info to a photo</b> shared by ' + esc(gq.by || '?') + '<div class="ggrid"><div>' + thumbBox(gq, true) + '</div></div><div class="small">' +
          [(x.tags || []).length ? 'In it: ' + x.tags.map(function (id) { return esc(shortName(Core.person(d, id) || (Core.pendingPerson(d, id) || {}).data)); }).join(', ') + (x.others ? ' and others' : '') : (x.others ? 'And others not in the tree' : ''),
           x.year ? 'When: ' + esc(yearText(x.year)) : '', x.caption ? 'Caption: "' + esc(x.caption) + '"' : '', x.comment ? 'Comment: "' + esc(x.comment) + '"' : ''].filter(Boolean).join('<br>') + '</div>';
      case 'suggest': case 'vote':
        var gv = Core.photo(d, x.photoId) || {}, sv = s.type === 'vote' ? ((gv.suggestions || []).filter(function (q) { return q.id === x.sugId; })[0]) : x;
        return (s.type === 'vote' ? (x.yes ? 'Seconds: ' : 'Says this is not right: ') : 'Suggests: ') + (sv ? sugText(d, sv) : 'a suggestion that has since been settled') +
          '<div class="ggrid"><div>' + thumbBox(gv, true) + '</div></div>';
      case 'copyreq': case 'takedown':
        var gp = Core.photo(d, x.photoId) || {};
        return (s.type === 'copyreq' ? 'Asks for a <b>better copy</b> of a photo shared by ' : 'Asks to <b>remove</b> a photo shared by ') + esc(gp.by || '?') +
          '<div class="ggrid"><div>' + thumbBox(gp, true) + '</div></div>' + (x.comment ? '<div class="small">"' + esc(x.comment) + '"</div>' : '');
      case 'share':
        return '🔒 Private album <b>' + esc(x.name) + '</b><div class="small">Who can see it: ' + (x.members || []).map(function (id) { return esc(Core.nameOf(d, id)); }).join(', ') + '</div>';
      case 'delphoto': return 'Deleted ' + x.ids.length + ' of their own private photo' + (x.ids.length === 1 ? '' : 's');
      case 'move':
        var gm = Core.photo(d, x.photoId) || {}, am = Core.share(d, x.shareId || gm.shareId) || {};
        return (x.shareId ? 'Moved a photo into the private album <b>' + esc(am.name || '?') + '</b>' : 'Asks to make a photo from the private album <b>' + esc(am.name || '?') + '</b> <b>public</b>') +
          '<div class="ggrid"><div>' + thumbBox(gm, true) + '</div></div>';
    }
    return esc(s.type);
  }
  /* Committee: for each photo in a waiting batch, leave it out ('out') or send it back to the person as private ('back').
     It is only a mark on this phone (tap "Undo" to change your mind) until Approve is tapped; the marked ones are then dealt with
     first, so they are never shown. */
  var leaveOut = {};
  function pendingIn(s) { return s && s.type === 'photos' ? (S.admin.photos || []).filter(function (g) { return s.data.ids.indexOf(g.id) >= 0 && g.status === 'pending'; }) : []; }
  function pickBtns(g) {
    var m = leaveOut[g.id];
    if (m) return '<b class="small">' + (m === 'back' ? '🔒 Going back' : '✕ Left out') + '</b><button type="button" class="btn sm ghost" data-mark="">↩ Undo</button>';
    return (g.shareId ? '' : '<button type="button" class="btn sm ghost" data-mark="back">🔒 Send back</button>') +
      '<button type="button" class="btn sm danger" data-mark="out">✕ Leave out</button>';
  }
  function wireLeaveOut(el) {
    function label(s) {
      var b = $('[data-approve="' + s.id + '"],[data-capprove="' + s.id + '"]', el); if (!b) return;
      var all = pendingIn(s), back = all.filter(function (g) { return leaveOut[g.id] === 'back'; }).length;
      var n = all.filter(function (g) { return !leaveOut[g.id]; }).length;
      b.textContent = n === all.length ? '✔ Approve all' : [n ? '✔ Approve ' + n + ' of ' + all.length : '', back ? (n ? 'send back ' : '🔒 Send back ') + back : ''].filter(Boolean).join(', ') || '✔ Approve 0 of ' + all.length;
    }
    var batches = S.admin.subs.filter(function (s) { return s.status === 'pending' && s.type === 'photos'; });
    batches.forEach(label);
    $$('[data-pick]', el).forEach(function (box) {
      box.onclick = function (e) {
        var b = e.target.closest('[data-mark]'), id = box.dataset.pick; if (!b) return;
        if (b.dataset.mark) leaveOut[id] = b.dataset.mark; else delete leaveOut[id];
        box.innerHTML = pickBtns(Core.photo(S.admin, id) || { id: id });
        box.closest('.gpick').classList.toggle('out', !!leaveOut[id]);
        batches.forEach(function (s) { if (s.data.ids.indexOf(id) >= 0) label(s); });
      };
    });
  }
  // Deals with the marked photos on these items. Returns what it did, or null if it had to stop (then nothing should be approved).
  async function dropLeftOut(subs) {
    var out = [], back = [], none = false, id = function (g) { return g.id; };
    subs.forEach(function (s) {
      var all = pendingIn(s), o = all.filter(function (g) { return leaveOut[g.id] === 'out'; });
      if (all.length && o.length === all.length) none = true;
      out = out.concat(o.map(id)); back = back.concat(all.filter(function (g) { return leaveOut[g.id] === 'back'; }).map(id));
    });
    if (none) { toast('That leaves no photos in the batch. Tap Reject instead.', 5000); return null; }
    for (var k = 0; k < back.length; k += 20) {
      var part = back.slice(k, k + 20);
      toast('Sending back ' + back.length + '…', 60000);
      if (!await adminCall({ action: 'sendBack', ids: part })) return null;
      part.forEach(function (x) { delete leaveOut[x]; });
    }
    for (var i = 0; i < out.length; i++) {
      toast('Leaving out ' + (i + 1) + ' of ' + out.length + '…', 60000);
      if (!await adminCall({ action: 'removePhoto', id: out[i] })) return null;
      delete leaveOut[out[i]];
    }
    return { out: out.length, back: back.length };
  }
  async function approveSub(id) {
    var s = S.admin.subs.filter(function (x) { return x.id === id; })[0], n = pendingIn(s).length, did = s ? await dropLeftOut([s]) : { out: 0, back: 0 };
    if (!did) return false;
    if (!await adminCall({ action: 'approve', id: id })) return false;
    var bits = [did.back ? did.back + ' sent back as private' : '', did.out ? did.out + ' left out' : ''].filter(Boolean).join(', ');
    toast((n && did.back + did.out === n ? 'Done' : 'Approved') + (bits ? '. ' + bits + '.' : ''), bits ? 5000 : 3500); return true;
  }

  /* Photos the committee sent back: only the person who shared them (and the committee) can see them. They delete them, or share
     them with people they pick, which turns the folder into an ordinary private album. */
  function sentBackCard(pid) {
    if (!S.me || S.me.id !== pid || (st().sentBackFor || []).indexOf(pid) < 0) return '';
    var sh = isVerified(pid) && inboxOf(pid), n = sh ? photos().filter(function (g) { return g.shareId === sh.id; }) : [];
    return '<div class="card cbanner"><h2 style="margin:0 0 6px">' + ic('lock') + ' ' + (n.length ? n.length + ' photo' + (n.length > 1 ? 's' : '') : 'Photos') + ' sent back to you</h2>' +
      '<p class="small">Better suited to a private album than the public archive. Only you and the committee can see ' + (n.length === 1 ? 'it' : 'them') + '. Share with people you pick, or delete.</p>' +
      (n.length ? '<div class="ggrid">' + n.slice(0, 6).map(function (g) { return thumbBox(g); }).join('') + '</div>' : '') +
      '<button class="btn sm" data-sentback="' + pid + '">' + (sh ? 'Open them' : 'Enter my PIN to see them') + '</button></div>';
  }
  function inboxOf(pid) { return (st().shares || []).filter(function (s) { return s.inbox && s.ownerId === pid; })[0]; }
  function wireSentBack(v) {
    $$('[data-sentback]', v).forEach(function (b) { b.onclick = function () {
      requirePin('', function () { var sh = inboxOf(verifiedId()); if (sh) location.hash = '#/gallery?share=' + sh.id; else render(); });
    }; });
  }
  function deletePhotos(ids, then) {
    var me = P(verifiedId()); if (!me || !ids.length) return;
    if (!confirm(ids.length > 1 ? 'Delete these ' + ids.length + ' photos from the app?' : 'Delete this photo from the app?')) return;
    sendSubs([{ type: 'delphoto', by: me.name, byId: me.id, data: { ids: ids } }], function () { toast(navigator.onLine ? 'Deleted' : 'They go once you have signal'); then(); });
  }
  function adminPage(v) {
    if (!S.adminPin) {
      v.innerHTML = '<div class="pin-screen card"><h1>Committee admin</h1><p class="muted">Enter the admin PIN.</p>' +
        '<input id="apin" type="password" autocomplete="off" placeholder="Admin PIN"><button class="btn block" id="ago">Open</button></div>';
      var go = async function () {
        S.adminPin = $('#apin').value.trim(); if (!S.adminPin) return;
        if (await adminCall({ action: 'admin' })) { store.set('lh-admin-pin', S.adminPin); render(); }
      };
      $('#ago').onclick = go; $('#apin').onkeydown = function (e) { if (e.key === 'Enter') go(); };
      return;
    }
    if (!S.admin) { v.innerHTML = '<p class="empty">Loading…</p>'; adminCall({ action: 'admin' }).then(function (r) { if (r) render(); }); return; }
    var d = S.admin, pending = d.subs.filter(function (s) { return s.status === 'pending'; });
    v.innerHTML = '<h1>Committee admin</h1><div class="subtabs">' +
      ['queue:Waiting (' + pending.length + ')', 'people:People', 'backup:Backup'].map(function (t) {
        var a = t.split(':'); return '<button data-tab="' + a[0] + '" class="' + (S.adminTab === a[0] ? 'on' : '') + '">' + a[1] + '</button>';
      }).join('') + '</div><div id="atab"></div>' +
      '<p><button class="btn sm ghost" id="alock">Lock admin on this device</button></p>';
    $$('.subtabs button', v).forEach(function (b) { b.onclick = function () { S.adminTab = b.dataset.tab; render(); }; });
    $('#alock').onclick = function () { S.adminPin = ''; store.del('lh-admin-pin'); S.admin = null; location.hash = '#/more'; };
    var t = $('#atab');
    if (S.adminTab === 'queue') adminQueue(t, d, pending);
    else if (S.adminTab === 'people') adminPeople(t, d);
    else adminBackup(t, d);
  }
  function adminQueue(t, d, pending) {
    var done = d.subs.filter(function (s) { return s.status !== 'pending'; }).slice(-15).reverse();
    // Removal requests and "better copy" requests need a person to look, so Approve all leaves them (same rule as the server)
    var oneByOne = pending.filter(function (s) { return s.type === 'takedown' || s.type === 'copyreq'; }).length;
    var easy = pending.filter(function (s) { return s.type !== 'takedown' && s.type !== 'copyreq' && !(s.flags || []).some(function (f) { return f.level === 'red'; }); }).length;
    t.innerHTML = (easy > 1 ? '<button class="btn block good" id="approveall">✔ Approve all ' + easy + (easy < pending.length - oneByOne ? ' without a red warning' : '') + '</button>' : '') +
      (oneByOne ? '<p class="small muted">' + oneByOne + ' removal / better-copy request' + (oneByOne > 1 ? 's' : '') + ' must be done one at a time' + (easy > 1 ? ' (Approve all leaves them)' : '') + ': tap "Agree: take it out" or "Done" on each.</p>' : '') +
      (pending.length ? pending.map(function (s) {
      var isDispute = s.type === 'dispute';
      var isDispute = isDispute || s.type === 'takedown';
      return '<div class="card"><div>' + describe(d, s) + '</div>' + (s.data.photo ? photoImg(s.data.photo, 'thumb') : '') +
        '<div class="small muted" style="margin:6px 0">Sent by ' + esc(s.by) + ' · ' + esc(new Date(s.createdAt).toLocaleString()) + '</div>' +
        (s.flags || []).map(function (f) { return '<span class="flag ' + f.level + '">' + esc(f.text) + '</span>'; }).join('') +
        '<div class="row" style="margin-top:10px"><button class="btn sm good" data-approve="' + s.id + '">' + (s.type === 'photos' ? 'Approve all' : s.type === 'copyreq' || s.type === 'paid' ? 'Done' : isDispute ? 'Agree: take it out' : 'Approve') + '</button>' +
        '<button class="btn sm danger" data-reject="' + s.id + '" data-kind="' + s.type + '">' + (s.type === 'photos' ? 'Reject all' : s.type === 'copyreq' || s.type === 'paid' ? 'Ignore' : isDispute ? 'Keep it' : 'Reject') + '</button></div></div>';
    }).join('') : '<p class="empty">Nothing waiting. All done.</p>') +
      (done.length ? '<h2>Recently dealt with</h2><div class="card small">' + done.map(function (s) {
        return '<div style="padding:4px 0;border-bottom:1px solid #EDF3F8">' + (s.status === 'approved' ? '✔' : '✕') + ' ' + describe(d, s).replace(/<div[^>]*>.*?<\/div>/g, '') + ' <span class="muted">(' + esc(s.by) + (s.auto ? ', went straight in' : s.reviewedBy === 'email' ? ', from email' : '') + ')</span></div>';
      }).join('') + '</div>' : '');
    if ($('#approveall')) $('#approveall').onclick = async function () {
      if (!confirm('Approve all ' + easy + '? Anything with a red warning stays for you to check.')) return;
      this.disabled = true;
      if (!await dropLeftOut(pending)) { this.disabled = false; return; }
      var r = await adminCall({ action: 'approveAll' });
      if (r) { toast('Approved ' + (r.result || 0)); render(); } else this.disabled = false;
    };
    $$('[data-approve]', t).forEach(function (b) { b.onclick = async function () { b.disabled = true; if (await approveSub(b.dataset.approve)) render(); else b.disabled = false; }; });
    $$('[data-reject]', t).forEach(function (b) {
      b.onclick = async function () {
        var reason = '';
        if (b.dataset.kind === 'photos') { reason = prompt('Reason, shown to the person who shared them (optional):', ''); if (reason === null) return; }
        b.disabled = true; if (await adminCall({ action: 'reject', id: b.dataset.reject, reason: reason })) { toast('Done'); render(); } else b.disabled = false;
      };
    });
    wireFixPhotos(t); wireLeaveOut(t); loadFiles(t);
  }
  function adminPeople(t, d) {
    t.innerHTML = '<input id="aq" type="search" placeholder="Search people"><div class="card" id="alist" style="margin-top:10px"></div>';
    function draw() {
      var q = $('#aq').value, list = d.people.filter(function (p) { return matches(p, q); }).sort(byName);
      $('#alist').innerHTML = '<p class="small muted">' + list.length + ' people. Tap to edit.</p><ul class="plist">' + list.map(function (p) {
        return '<li><a href="#" data-edit="' + p.id + '">' + avatar(p) + '<span>' + esc(p.name) + nick(p) + memBadge(p) + '</span></a></li>';
      }).join('') + '</ul>';
      $$('[data-edit]', t).forEach(function (a) { a.onclick = function (e) { e.preventDefault(); editPerson(a.dataset.edit); }; });
    }
    $('#aq').oninput = draw; draw();
  }
  function opts(list, cur) { return list.map(function (o) { return '<option value="' + o[0] + '"' + ((cur || '') === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join(''); }
  function editPerson(id) {
    var d = S.admin, p = Core.person(d, id); if (!p) return;
    var sl = Core.seniorLink(d, id), fl = Core.fresherLinks(d, id);
    var linkRow = function (l, label) { return '<div class="row" style="justify-content:space-between;padding:4px 0"><span>' + label + '</span><button class="btn sm danger" data-dellink="' + l.id + '">Take out</button></div>'; };
    var box = modal('<h2>Edit ' + esc(p.name) + '</h2>' +
      '<label>Name</label><input id="e-name" type="text" value="' + esc(p.name) + '">' +
      '<label>Nickname(s), separated by commas, main one first</label><input id="e-nick" type="text" value="' + esc(p.nickname) + '">' +
      '<label>Blurb</label><textarea id="e-blurb">' + esc(p.blurb) + '</textarea>' +
      '<label>Photo</label><div id="e-prev">' + (p.photo ? photoImg(p.photo, 'thumb') : '<span class="muted small">No photo</span>') + '</div>' +
      '<div class="row"><input id="e-photo" type="file" accept="image/*">' + (p.photo ? '<button class="btn sm danger" id="e-nophoto" type="button">Remove photo</button>' : '') + '</div>' +
      '<p class="small muted">Contact details are not kept in the tree. They are in the membership applications (the register).</p>' +
      '<h3>Personal PIN</h3>' + (function () {
        var info = (d.pinInfo || {})[id];
        if (!info) return '<p class="small muted">No PIN yet. They pick their own the next time they use the app.</p>';
        return '<p class="small">PIN set ' + esc(new Date(info.at).toLocaleDateString()) + (info.prev ? '. <b>That phone was last used by ' + esc(info.prev) + '</b>: check it was really them.' : '.') +
          ' Nobody can see the PIN itself.</p><button class="btn sm danger" id="e-clearpin" type="button">Clear PIN</button>' +
          '<p class="small muted">Forgotten it, or set by the wrong person? Clear it and they pick a new one next time.</p>';
      })() +
      '<label class="check"><input id="e-dec" type="checkbox" ' + (p.deceased ? 'checked' : '') + '> In Memoriam</label>' +
      '<label>Senior status (when none is recorded)</label><select id="e-ss">' + opts([['', 'Not said'], ['looking', 'Looking for a senior'], ['unknown', 'Orphan: not sure who']], p.seniorState) + '</select>' +
      '<label>Fresher status (when none are recorded)</label><select id="e-fs">' + opts([['', 'Not said'], ['none', 'No freshers yet'], ['open', 'Keen to take a fresher']], p.freshersState) + '</select>' +
      '<h3>Links</h3>' + (sl ? linkRow(sl, 'Senior: ' + esc(Core.nameOf(d, sl.seniorId))) : '') +
      fl.map(function (l) { return linkRow(l, 'Fresher: ' + esc(Core.nameOf(d, l.fresherId))); }).join('') + (!sl && !fl.length ? '<p class="small muted">None</p>' : '') +
      '<div class="row" style="margin-top:14px"><button class="btn" id="e-save">Save</button><button class="btn ghost" id="e-cancel">Cancel</button>' +
      '<button class="btn danger" id="e-del">Delete person</button></div>');
    var newPhoto;
    wirePhoto($('#e-photo', box), $('#e-prev', box), function (url) { newPhoto = url; });
    if ($('#e-nophoto', box)) $('#e-nophoto', box).onclick = function () { newPhoto = ''; $('#e-prev', box).innerHTML = '<span class="muted small">Photo will be removed</span>'; };
    $('#e-cancel', box).onclick = closeModal;
    if ($('#e-clearpin', box)) $('#e-clearpin', box).onclick = async function () {
      if (!confirm('Clear ' + p.name + '\'s personal PIN? They pick a new one the next time they use the app.')) return;
      if (await adminCall({ action: 'clearpin', id: id })) { toast('PIN cleared'); editPerson(id); }
    };
    $$('[data-dellink]', box).forEach(function (b) {
      b.onclick = async function () { if (!confirm('Take this link out of the tree?')) return; if (await adminCall({ action: 'deleteLink', id: b.dataset.dellink })) { toast('Link taken out'); editPerson(id); render(); } };
    });
    $('#e-save', box).onclick = async function () {
      var f = { name: $('#e-name', box).value, nickname: $('#e-nick', box).value, blurb: $('#e-blurb', box).value, deceased: $('#e-dec', box).checked,
        seniorState: $('#e-ss', box).value, freshersState: $('#e-fs', box).value };
      if (newPhoto !== undefined) f.photo = newPhoto;
      if (await adminCall({ action: 'editPerson', id: id, fields: f })) { toast('Saved'); closeModal(); render(); }
    };
    $('#e-del', box).onclick = async function () {
      if (!confirm('Delete ' + p.name + ' completely? This cannot be undone.')) return;
      if (await adminCall({ action: 'deletePerson', id: id })) { toast('Deleted'); closeModal(); location.hash = '#/admin'; render(); }
    };
  }
  function csv(rows) { return rows.map(function (r) { return r.map(function (c) { c = String(c == null ? '' : c); return /[",\n]/.test(c) ? '"' + c.replace(/"/g, '""') + '"' : c; }).join(','); }).join('\r\n'); }
  async function saveFile(name, text, type) {
    var file = new File([text], name, { type: type });
    if (navigator.canShare && navigator.canShare({ files: [file] }) && /iPhone|iPad|Android/.test(navigator.userAgent)) {
      try { await navigator.share({ files: [file], title: name }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    var a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }
  function adminBackup(t, d) {
    var today = new Date().toISOString().slice(0, 10);
    t.innerHTML = '<div class="card"><p>Save these to OneDrive › Vikings_Longhorns › <b>Fresher_Tree</b>. ' +
      'Keep them in the committee folder.</p>' +
      '<button class="btn block" id="b-people">People (CSV for Excel)</button>' +
      '<button class="btn block" id="b-links">Fresher links (CSV for Excel)</button>' +
      '<button class="btn block ghost" id="b-json">Full backup (JSON)</button>' +
      '<p class="small muted">' + d.people.length + ' people · ' + d.links.length + ' links</p></div>';
    $('#b-people').onclick = function () {
      saveFile(today + '_Longhorns_Fresher-Tree_People.csv', csv([['Name', 'Nickname', 'In Memoriam', 'Senior', 'Freshers', 'Added by']].concat(
        d.people.slice().sort(byName).map(function (p) {
          var sl = Core.seniorLink(d, p.id);
          return [p.name, p.nickname, p.deceased ? 'Yes' : '', sl ? Core.nameOf(d, sl.seniorId) : '',
            Core.fresherLinks(d, p.id).map(function (l) { return Core.nameOf(d, l.fresherId); }).join('; '), p.createdBy];
        }))), 'text/csv');
    };
    $('#b-links').onclick = function () {
      saveFile(today + '_Longhorns_Fresher-Tree_Links.csv', csv([['Senior', 'Fresher', 'Year', 'Note', 'Status', 'Added by']].concat(
        d.links.map(function (l) { return [Core.nameOf(d, l.seniorId), Core.nameOf(d, l.fresherId), l.year, l.note, l.confirmed ? 'Confirmed' : 'Added by others', l.addedBy]; }))), 'text/csv');
    };
    $('#b-json').onclick = function () { saveFile(today + '_Longhorns_Fresher-Tree_Backup.json', JSON.stringify(d, null, 1), 'application/json'); };
  }

  /* ---------- Documents ----------
     PDFs from the Documents folder in the committee's Drive (see Code.gs). Read inside the app with pdf.js,
     which only loads when someone opens a document. Once opened, a document stays on the phone. */
  function docsAll() { return store.get('lh-docs', null) || []; }
  function sameSection(d) {
    return docsAll().filter(function (x) { return x.section === d.section; }).sort(function (a, b) {
      return String(a.date || a.year).localeCompare(String(b.date || b.year)) || (a.no || 0) - (b.no || 0) || a.title.localeCompare(b.title);
    });
  }
  async function getDocs() {
    var res = await Api.call({ action: 'docs', pin: S.adminPin || S.pin });
    if (!res.ok) throw new Error(res.error);
    var was = JSON.stringify(docsAll()); store.set('lh-docs', res.docs); return JSON.stringify(res.docs) !== was;
  }
  // Issues missing between the first and last year we have (there were six a year)
  function missingNews() {
    var news = docsAll().filter(function (d) { return d.no; }), out = [], years = news.map(function (d) { return +d.year; });
    if (!news.length) return out;
    for (var y = Math.min.apply(null, years); y <= Math.max.apply(null, years); y++) for (var n = 1; n <= 6; n++)
      if (!news.some(function (d) { return +d.year === y && d.no === n; })) out.push('No. ' + n + ', ' + y);
    return out;
  }
  function missingBox() {
    var gaps = missingNews(), mail = CONFIG.secretaryEmail;
    return '<div class="card"><h2 style="margin-top:0">Are we missing anything?</h2>' +
      '<p>Do you have something you can contribute? An old newsletter, a programme, a team list, a letter? We would love a copy.</p>' +
      (gaps.length && gaps.length <= 6 ? '<p><b>Newsletters we are still looking for:</b> ' + gaps.map(esc).join('; ') + '.</p>' : '') +
      '<a class="btn block" href="#/upload?album=Documents">' + ic('send') + ' Send it to the committee here</a>' +
      '<p class="small muted">PDFs or photos of the pages. The committee checks everything before it shows.</p>' +
      '<p>Or email it to the Secretary: <a class="mail" href="mailto:' + esc(mail) + '?subject=' + encodeURIComponent('Something for the Longhorns archive') + '">' + esc(mail) + '</a></p></div>';
  }
  function docsPage(v) {
    var got = store.get('lh-docs', null);
    function draw(msg) {
      var sent = photos().filter(function (g) { return g.album === 'Documents' && !g.shareId; }); // approved, from the Share screen
      var all = docsAll(), sections = all.map(function (d) { return d.section; }).filter(function (x, i, a) { return a.indexOf(x) === i; })
        .sort(function (a, b) { return (a === 'Newsletters' ? 0 : 1) - (b === 'Newsletters' ? 0 : 1) || a.localeCompare(b); });
      v.innerHTML = '<h1>Documents</h1>' + (msg ? '<p class="empty">' + esc(msg) + '</p>' : '') + sections.map(function (sec) {
        var list = sameSection({ section: sec }), news = list.filter(function (d) { return d.no; }), other = list.filter(function (d) { return !d.no; });
        var years = news.map(function (d) { return d.year; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).reverse();
        return '<div class="card"><h2 style="margin-top:0">' + esc(sec) + '</h2>' +
          (news.length ? '<p class="small muted">' + news.length + ' issues, ' + esc(years[years.length - 1]) + ' to ' + esc(years[0]) + '. Tap a number to read it. Most are from the collection of the late John "Storky" Martin.</p>' +
            years.map(function (y) {
              return '<div class="nyear"><b>' + esc(y) + '</b><span>' + news.filter(function (d) { return d.year === y; }).map(function (d) {
                return '<a href="#/doc/' + esc(d.id) + '" aria-label="' + esc(d.title) + '">' + d.no + '</a>'; }).join('') + '</span></div>';
            }).join('') : '') +
          (other.length ? '<ul class="plist">' + other.map(function (d) {
            return '<li><a href="#/doc/' + esc(d.id) + '"><span class="em">' + ic('paper') + '</span><span>' + esc(d.title) + (d.year ? '<br><span class="small muted">' + esc(d.year) + '</span>' : '') + '</span></a></li>'; }).join('') + '</ul>' : '') + '</div>';
      }).join('') +
      (sent.length ? '<div class="card"><h2 style="margin-top:0">Sent in by members</h2><div class="ggrid">' + sent.map(function (g) { return thumbBox(g); }).join('') + '</div></div>' : '') + missingBox();
      loadFiles(v);
    }
    draw(got ? '' : 'Getting the list…');
    getDocs().then(function (changed) { if (route().page === 'docs' && (changed || !got)) draw(docsAll().length ? '' : 'Nothing here yet.'); })
      .catch(function (e) { if (route().page === 'docs' && !got) draw(e.message === 'pin' ? 'Please sign in again.' : 'No signal. The list needs signal the first time.'); });
  }
  var pdfjs = null;
  async function loadPdfjs() {
    if (!pdfjs) {
      var m = await import(new URL('vendor/pdf.min.mjs', location.href).href);
      m.GlobalWorkerOptions.workerSrc = new URL('vendor/pdf.worker.min.mjs', location.href).href; pdfjs = m;
    }
    return pdfjs;
  }
  async function docPage(v, r) {
    var d = docsAll().filter(function (x) { return x.id === r.id; })[0];
    if (!d) { v.innerHTML = '<p class="empty">Open it from the list. <a href="#/docs">Documents</a></p>'; return; }
    var list = sameSection(d), i = list.map(function (x) { return x.id; }).indexOf(d.id), prev = list[i - 1], next = list[i + 1];
    var nav = '<div class="row docnav">' + (prev ? '<a class="btn sm ghost" href="#/doc/' + esc(prev.id) + '">← Older</a>' : '<span></span>') + (next ? '<a class="btn sm ghost" href="#/doc/' + esc(next.id) + '">Newer →</a>' : '<span></span>') + '</div>';
    v.innerHTML = '<p><a href="#/docs">← Documents</a></p><div class="row" style="justify-content:space-between"><h1 style="margin:0">' + esc(d.title) + '</h1><button class="btn sm" id="dsave" disabled>Save or share</button></div>' +
      nav + '<div id="dpages"><p class="empty">Opening…</p></div>' + nav;
    var box = $('#dpages', v), blob, pdf;
    function here() { return document.body.contains(box); } // they may have moved on while it loaded
    try { blob = await Api.doc(d.id, S.adminPin || S.pin); } catch (e) { if (here()) box.innerHTML = '<p class="empty">' + esc(e.message) + '</p>'; return; }
    if (!here()) return;
    $('#dsave', v).disabled = false;
    $('#dsave', v).onclick = function () { saveFile('Longhorns_' + d.title.replace(/[^\w]+/g, '-') + '.pdf', blob, 'application/pdf'); };
    try {
      var lib = await loadPdfjs();
      pdf = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()), isEvalSupported: false }).promise;
      if (!here()) { pdf.destroy(); return; }
      box.innerHTML = '';
      for (var n = 1; n <= pdf.numPages; n++) {
        var page = await pdf.getPage(n), one = page.getViewport({ scale: 1 }), c = document.createElement('canvas');
        if (!here()) break;
        // sharp enough to pinch in on, without using too much of the phone's memory
        var vp = page.getViewport({ scale: Math.min(1700, Math.max(1100, box.clientWidth * (window.devicePixelRatio || 1) * 1.4)) / one.width });
        c.width = Math.floor(vp.width); c.height = Math.floor(vp.height); c.className = 'dpage'; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'Page ' + n + ' of ' + pdf.numPages);
        box.appendChild(c);
        await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise; page.cleanup();
      }
      pdf.destroy();
    } catch (e) { if (here()) box.innerHTML = '<p class="empty">This phone could not show it here. Tap <b>Save or share</b> to open it.</p>'; }
  }

  /* ---------- The 70th archive (gallery) ----------
     Files are private in the committee's Drive; Api.files() fetches them (after the PIN check) and keeps copies on the phone. */
  var DECADES = ['1950s', '1960s', '1970s', '1980s', '1990s', '2000s', '2010s', '2020s'];
  function photos() { return (st().photos || []).slice().sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); }); }
  function photosOf(pid) { return photos().filter(function (g) { return (g.tags || []).indexOf(pid) >= 0; }); }
  /* Likes: one per phone, tap again to take it back. 'lh-likes' = what the server has from this phone,
     'lh-likes-wait' = taps still to send (so liking works with no signal). The server only ever tells us the number. */
  function liked(id) { var w = store.get('lh-likes-wait', {}); return id in w ? w[id] : !!store.get('lh-likes', {})[id]; }
  function likesOf(g) { return Math.max(0, (g.likes || 0) + (liked(g.id) ? 1 : 0) - (store.get('lh-likes', {})[g.id] ? 1 : 0)); }
  function likeBtn(g) { return '<button type="button" class="likebtn" data-like="' + esc(g.id) + '">' + ic('heart') + ' <span></span></button>'; }
  function paintLikes(el) {
    $$('[data-like]', el).forEach(function (b) {
      var g = Core.photo(st(), b.dataset.like); if (!g) return;
      var n = likesOf(g), on = liked(g.id);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      $('span', b).textContent = n ? n + ' like' + (n > 1 ? 's' : '') : 'Like';
      b.setAttribute('aria-label', (on ? 'You like this. ' : 'Like this. ') + n + ' like' + (n === 1 ? '' : 's'));
    });
    $$('[data-likes]', el).forEach(function (b) {
      var g = Core.photo(st(), b.dataset.likes), n = g ? likesOf(g) : 0;
      b.hidden = !n; $('b', b).textContent = n; b.title = n + ' like' + (n === 1 ? '' : 's');
    });
  }
  function byLikes(list) { return list.map(function (g) { return { g: g, n: likesOf(g) }; }).filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; }).map(function (x) { return x.g; }); }
  // The most liked, at the top of the archive (public photos only)
  function drawFavs() {
    var box = $('#favs'); if (!box) return;
    var top = byLikes(photos().filter(function (g) { return !g.shareId; }));
    var key = top.slice(0, 6).map(function (g) { return g.id; }).join() + '|' + top.length;
    if (box.dataset.key === key) return;
    box.dataset.key = key;
    box.innerHTML = '<h2 style="margin-top:0">' + ic('heart') + ' Favourites</h2>' + (top.length
      ? '<p class="small muted">The most liked photos. Tap the heart on any photo to add yours.</p><div class="ggrid">' + top.slice(0, 6).map(function (g) { return thumbBox(g); }).join('') + '</div>' +
        (top.length > 6 ? '<a class="btn sm ghost" href="#/gallery?top=1">See all ' + top.length + ' liked photos</a>' : '')
      : '<p class="small muted" style="margin-bottom:0">Open a photo and tap the heart if you like it. The most liked ones show up here.</p>');
    paintLikes(box); loadFiles(box);
  }
  function likePhone() { var h = store.get('lh-phone', ''); if (!h) { h = Core.uid('h').replace(/^h_/, 'h_' + Math.random().toString(36).slice(2, 8)); store.set('lh-phone', h); } return h; }
  var likeTimer, likeSending = false;
  function toggleLike(id) {
    var w = store.get('lh-likes-wait', {}); w[id] = !liked(id); store.set('lh-likes-wait', w);
    paintLikes(document); drawFavs();
    clearTimeout(likeTimer); likeTimer = setTimeout(sendLikes, 800); // a few quick taps go up together
  }
  async function sendLikes() {
    var w = store.get('lh-likes-wait', {}), ids = Object.keys(w).slice(0, 50), sent = {};
    if (likeSending || !ids.length || !S.pin || !navigator.onLine) return;
    likeSending = true; ids.forEach(function (id) { sent[id] = w[id]; });
    var ok = false;
    try {
      var res = await Api.call({ action: 'like', pin: S.pin, phone: likePhone(), likes: sent });
      if (res && res.ok && res.likes) {
        ok = true;
        var now = store.get('lh-likes-wait', {}), mine = store.get('lh-likes', {});
        ids.forEach(function (id) {
          if (now[id] === sent[id]) delete now[id]; // unless it was tapped again meanwhile
          if (sent[id] && id in res.likes) mine[id] = 1; else delete mine[id];
          var g = Core.photo(st(), id); if (g && id in res.likes) g.likes = res.likes[id];
        });
        store.set('lh-likes-wait', now); store.set('lh-likes', mine); store.set('lh-cache', S.data);
        paintLikes(document); drawFavs();
      }
    } catch (e) { /* no signal: they stay on the phone and go next time */ }
    likeSending = false;
    if (ok && Object.keys(store.get('lh-likes-wait', {})).length) sendLikes();
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-like]'); if (b) toggleLike(b.dataset.like);
  });
  function thumbBox(g, noLink) {
    var inner = g.thumbId ? '<img data-file="' + esc(g.thumbId) + '" alt="">' : '<span class="gicon">' + ic(g.kind === 'pdf' ? 'paper' : g.kind === 'video' ? 'film' : 'camera') + '<small>' + esc(g.caption || g.name || '') + '</small></span>';
    return noLink ? '<span class="gthumb">' + inner + '</span>' : '<a class="gthumb" href="#/photo/' + esc(g.id) + '">' + inner + '<span class="glikes" data-likes="' + esc(g.id) + '" hidden>' + ic('heart') + '<b></b></span></a>';
  }
  async function loadFiles(el) {
    paintLikes(el);
    var imgs = $$('img[data-file]', el).filter(function (i) { return !i.src; });
    if (!imgs.length) return;
    // A dozen at a time, three lots at once, so pictures appear as they arrive
    var lots = [], next = 0;
    for (var k = 0; k < imgs.length; k += 12) lots.push(imgs.slice(k, k + 12));
    async function lane() {
      while (next < lots.length) {
        var lot = lots[next++].filter(function (i) { return i.isConnected; }); // moved to another page: don't bother
        if (!lot.length) continue;
        var ids = lot.map(function (i) { return i.dataset.file; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
        var map = await Api.files(ids, S.adminPin || S.pin);
        lot.forEach(function (i) { if (map[i.dataset.file]) i.src = map[i.dataset.file]; else i.classList.add('nofile'); });
      }
    }
    await Promise.all([lane(), lane(), lane()]);
  }
  function photoStrip(p) {
    var gp = photosOf(p.id); if (!gp.length) return '';
    return '<div class="card"><h2 style="margin-top:0">Photos (' + gp.length + ')</h2><div class="ggrid">' + gp.slice(0, 12).map(function (g) { return thumbBox(g); }).join('') + '</div>' +
      (gp.length > 12 ? '<a class="btn sm ghost" href="#/gallery?who=' + p.id + '">See all ' + gp.length + '</a>' : '') + '</div>';
  }
  function yearText(y) { return y ? esc(y) : ''; }
  // From a collection, and nobody has told us the year yet
  function yearNeeded(g) { return !!g.credit && (!g.year || g.guess === g.year); }

  /* Gallery: newest first, filter by decade and album, search by name or nickname */
  /* Private albums: a box at the top of the archive, and a page for each one */
  function myShares() { return (st().shares || []).filter(function (s) { return !s.inbox; }).sort(byName); }
  function shareBadge(g) {
    var sh = g.shareId && Core.share(st(), g.shareId);
    return sh ? '<a class="badge priv" href="#/gallery?share=' + esc(sh.id) + '">' + ic('lock') + ' ' + esc(sh.name) + '</a>' : '';
  }
  function sharesBox() {
    var meId = verifiedId(), box = meId && inboxOf(meId), list = myShares();
    if (box && photos().some(function (g) { return g.shareId === box.id; })) list.unshift(box);
    var html = '<div class="card"><h2 style="margin-top:0">' + ic('lock') + ' Private albums</h2>';
    if (!meId) return html + '<p class="small">Albums shared with just the people you pick. Enter your personal PIN to see yours or make one.</p>' +
      '<button class="btn sm" id="shpin">Enter my PIN</button></div>';
    html += list.length ? '<ul class="plist">' + list.map(function (sh) {
      var n = photos().filter(function (g) { return g.shareId === sh.id; }).length;
      return '<li><a href="#/gallery?share=' + esc(sh.id) + '"><span class="avatar">' + ic('lock') + '</span><span><b>' + esc(sh.name) + '</b><br><span class="small muted">' + n + ' photo' + (n === 1 ? '' : 's') +
        ' · ' + (sh.inbox ? 'only you' : (1 + (sh.members || []).length) + ((sh.members || []).length ? ' people' : ' person')) + (sh.ownerId === meId ? ' · yours' : ' · made by ' + esc(Core.nameOf(st(), sh.ownerId))) + '</span></span></a></li>';
    }).join('') + '</ul>' : '<p class="small muted">None yet. Make one and pick who can see it.</p>';
    return html + '<button class="btn sm ghost" id="shnew">+ New private album</button></div>';
  }
  function wireShares(v) {
    if ($('#shpin', v)) $('#shpin', v).onclick = function () { requirePin('', function () { render(); }); };
    if ($('#shnew', v)) $('#shnew', v).onclick = function () { requirePin('', function () { shareEdit(null); }); };
  }
  // Make a private album, or (the owner) change its name and who can see it
  function shareEdit(sh) {
    var meId = verifiedId(), picked = sh ? (sh.members || []).slice() : [];
    var people = st().people.filter(function (p) { return p.id !== meId && !p.deceased; }).sort(byName);
    var box = modal('<h2>' + (sh && sh.inbox ? 'Share these with others' : sh ? 'Change the album' : 'New private album') + '</h2>' +
      '<label for="shname">Album name</label><input id="shname" type="text" maxlength="60" placeholder="e.g. 1994 Tathra tour" value="' + esc(sh && !sh.inbox ? sh.name : '') + '">' +
      '<label>Who can see it?</label><p class="small muted">Only these people (and the committee, who check every photo). You can change it later. Anyone with "no PIN yet" picks one the first time they open it.</p>' +
      '<input id="shq" type="search" placeholder="Search a name or nickname"><div id="shpicked" class="small" style="margin:6px 0"></div><div id="shlist" class="shlist"></div>' +
      '<div class="row" style="margin-top:12px"><button class="btn" id="shsave">Save</button><button class="btn ghost" id="cancel">Cancel</button></div>');
    function draw() {
      var q = $('#shq', box).value;
      $('#shpicked', box).innerHTML = picked.length ? '<b>' + picked.length + ' picked:</b> ' + picked.map(function (id) { return esc(shortName(P(id))); }).join(', ') : 'Nobody picked yet.';
      $('#shlist', box).innerHTML = people.filter(function (p) { return matches(p, q); }).slice(0, 80).map(function (p) {
        return '<label class="check"><input type="checkbox" data-pid="' + p.id + '"' + (picked.indexOf(p.id) >= 0 ? ' checked' : '') + '> <span>' + esc(shortName(p)) +
          (hasPin(p.id) ? '' : ' <span class="small muted">· no PIN yet</span>') + '</span></label>';
      }).join('') || '<p class="small muted">Nobody by that name.</p>';
      $$('[data-pid]', box).forEach(function (c) {
        c.onchange = function () { var id = c.dataset.pid; picked = picked.filter(function (x) { return x !== id; }); if (c.checked) picked.push(id); draw(); };
      });
    }
    $('#shq', box).oninput = draw; draw();
    $('#cancel').onclick = closeModal;
    $('#shsave').onclick = function () {
      var name = $('#shname', box).value.trim(); if (!name) return toast('Give the album a name');
      var me = P(meId); if (!me) return toast('Enter your personal PIN first');
      var id = sh ? sh.id : Core.uid('a');
      closeModal();
      var back = S.upReturn; S.upReturn = false; // made from the Share photos screen: go back there with it picked
      sendSubs([{ type: 'share', by: me.name, byId: me.id, data: { id: id, name: name, members: picked } }], function () {
        if (!Core.share(st(), id)) return toast('Saved on this phone. The album appears once it has sent.', 5000);
        if (back) { S.upShare = id; location.hash = '#/upload'; } else location.hash = '#/gallery?share=' + id;
        render();
      });
    };
  }

  function galleryPage(v, r) {
    var sh = r.q.share ? Core.share(st(), r.q.share) : null;
    if (r.q.share && !sh) { v.innerHTML = '<p class="empty">That private album is not open on this phone. <a href="#/gallery">Back to the archive</a></p>'; return; }
    // The main archive shows public photos; each private album shows its own
    var top = !!r.q.top && !sh; // "See all liked photos"
    var who = r.q.who ? P(r.q.who) : null; // "See all" of one person's photos includes the private ones you can see
    var all = photos().filter(function (g) { return sh ? g.shareId === sh.id : (who || !g.shareId); });
    if (top) all = byLikes(all);
    var nSec = all.filter(function (g) { return (g.suggestions || []).length; }).length;
    v.innerHTML = (sh
      ? '<p><a href="#/gallery">← The archive</a></p><div class="row" style="justify-content:space-between"><h1 style="margin:0">' + ic('lock') + ' ' + esc(sh.name) + '</h1>' + (sh.inbox ? '' : '<a class="btn sm" href="#/upload?share=' + esc(sh.id) + '">' + ic('send') + ' Add photos</a>') + '</div>' +
        (sh.inbox ? '<p class="small">The committee sent these back: better suited to a private album than the public archive. Only <b>' + esc(shortName(P(sh.ownerId))) + '</b> and the committee can see them.</p>' +
          (sh.ownerId === verifiedId() && all.length ? '<div class="row"><button class="btn sm" id="shedit">' + ic('members') + ' Share with people I pick</button><button class="btn sm danger" id="shdel">Delete all ' + all.length + '</button></div><p class="small muted">Tap a photo to delete just that one, or move it to another album.</p>' : '') :
        '<p class="small">Private album made by <b>' + esc(Core.nameOf(st(), sh.ownerId)) + '</b>. Only these people can see it: ' +
        [sh.ownerId].concat(sh.members || []).map(function (id) { return esc(shortName(P(id))); }).join(', ') + ' (and the committee).</p>' +
        (sh.ownerId === verifiedId() ? '<button class="btn sm ghost" id="shedit">Change name or who can see it</button>' : ''))
      : top ? '<p><a href="#/gallery">← The archive</a></p><h1 style="margin:0">' + ic('heart') + ' Favourites</h1><p class="muted small">Every photo with a like, most liked first.</p>'
      : '<div class="row" style="justify-content:space-between"><h1 style="margin:0">The 70th archive</h1><a class="btn sm" href="#/upload">' + ic('send') + ' Share photos</a></div>' +
        '<p class="muted small">Old photos, clippings, team sheets and stories from 70 years of Vikings rugby. Tap one to see it big.</p>' + (who ? '' : '<div class="card" id="favs"></div>') + sharesBox()) +
      '<input id="gq" type="search" placeholder="Search a name or nickname" value="' + esc(who ? shortName(who) : '') + '">' +
      '<div class="row" style="margin:8px 0"><select id="gdec"><option value="">Any decade</option>' + DECADES.map(function (d) { return '<option' + (r.q.decade === d ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select>' +
      '<select id="galb"><option value="">Any album</option>' + Core.ALBUMS.map(function (a) { return '<option' + (r.q.album === a ? ' selected' : '') + '>' + esc(a) + '</option>'; }).join('') + '</select></div>' +
      (nSec ? '<label class="check"><input type="checkbox" id="gsec"' + (r.q.second ? ' checked' : '') + '> Needs a second opinion (' + nSec + ')</label>' : '') +
      '<div id="gcount" class="small muted"></div><div class="ggrid big" id="ggrid"></div><button class="btn ghost" id="gmore" style="width:100%;margin:12px 0" hidden></button>';
    drawFavs();
    var whoId = who ? who.id : '';
    function draw() {
      var q = $('#gq').value.trim(), dec = $('#gdec').value, alb = $('#galb').value, ids = null, sec = $('#gsec') && $('#gsec').checked;
      if (q && !(who && q === shortName(who))) { whoId = ''; ids = st().people.filter(function (p) { return matches(p, q); }).map(function (p) { return p.id; }); }
      var list = all.filter(function (g) {
        if (dec && Core.decadeOf(g.year) !== dec) return false;
        if (alb && g.album !== alb) return false;
        if (sec && !(g.suggestions || []).length) return false;
        if (whoId && (g.tags || []).indexOf(whoId) < 0) return false;
        if (ids && !(g.tags || []).some(function (t) { return ids.indexOf(t) >= 0; }) && Core.norm(g.caption + ' ' + g.story).indexOf(Core.norm(q)) < 0) return false;
        return true;
      });
      $('#gcount').textContent = list.length + ' of ' + all.length;
      S.gOrder = list.map(function (g) { return g.id; }); // swiping on a photo follows what is shown here
      // 60 at a time. Coming back from a photo keeps as many as were showing.
      var key = [r.q.share, top, whoId, q, dec, alb, sec].join('|'), STEP = 60;
      if (S.gKey !== key) { S.gKey = key; S.gShown = STEP; }
      function more() {
        var b = $('#gmore'), left = list.length - S.gShown;
        b.hidden = left <= 0; b.textContent = 'Show more (' + left + ' to go)';
        b.onclick = function () {
          $('#ggrid').insertAdjacentHTML('beforeend', list.slice(S.gShown, S.gShown + STEP).map(function (g) { return thumbBox(g); }).join(''));
          S.gShown += STEP; more(); loadFiles($('#ggrid'));
        };
      }
      more();
      $('#ggrid').innerHTML = list.length ? list.slice(0, S.gShown).map(function (g) { return thumbBox(g); }).join('') :
        '<p class="empty">' + (all.length ? 'Nothing matches that.' : top ? 'No likes yet. Open a photo and tap the heart.' : sh && sh.inbox ? 'Nothing here any more.' : sh ? 'No photos in this album yet. <a href="#/upload?share=' + esc(sh.id) + '">Add some</a>.' : 'Nothing in the archive yet. Be the first: <a href="#/upload">share some photos</a>.') + '</p>';
      loadFiles($('#ggrid'));
    }
    $('#gq').oninput = draw; $('#gdec').onchange = draw; $('#galb').onchange = draw; if ($('#gsec')) $('#gsec').onchange = draw; draw();
    wireShares(v);
    if ($('#shedit')) $('#shedit').onclick = function () { shareEdit(sh); };
    if ($('#shdel')) $('#shdel').onclick = function () { deletePhotos(all.map(function (g) { return g.id; }), function () { location.hash = '#/gallery'; render(); }); };
  }

  /* Full-screen photo viewer: pinch or double-tap to zoom, drag to look around, swipe for the next one.
     It sits over the page, and the phone's Back closes it. */
  var pv = null; // the open viewer: { ids, at, page (opened from the photo's own page), s, x, y (zoom and position) }
  function openViewer(ids, id, page) {
    ids = ids.filter(function (x) { var g = Core.photo(st(), x); return g && g.kind === 'photo'; });
    if (pv || ids.indexOf(id) < 0) return;
    pv = { ids: ids, at: ids.indexOf(id), page: page, s: 1, x: 0, y: 0, focus: document.activeElement };
    var el = document.createElement('div');
    el.id = 'pv'; el.className = 'pv'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Photo');
    el.innerHTML = '<div class="pv-top"><span id="pvn"></span><button id="pvx" aria-label="Close photo">✕</button></div>' +
      '<div class="pv-stage" id="pvs"><img id="pvi" alt="" draggable="false"></div>' +
      '<button class="garrow prev" id="pvp" aria-label="Previous photo">‹</button><button class="garrow next" id="pvf" aria-label="Next photo">›</button>' +
      '<div class="pv-foot"><div id="pvc"></div><div id="pvm" class="small"></div><div class="pv-btns"><span id="pvl"></span><button class="btn sm ghost" id="pvd">Names and details</button></div></div>';
    document.body.appendChild(el); document.documentElement.classList.add('pv-open');
    history.pushState({ pv: 1 }, '');
    $('#pvx').onclick = closeViewer;
    $('#pvp').onclick = function () { pvStep(-1); }; $('#pvf').onclick = function () { pvStep(1); };
    $('#pvd').onclick = function () {
      if (pv.page) return closeViewer();
      var to = '#/photo/' + pv.ids[pv.at]; dropViewer(); location.replace(to); // Back then goes to the archive
    };
    pvGestures($('#pvs')); pvShow(); $('#pvx').focus();
  }
  function dropViewer() {
    var f = pv.focus; pv = null; $('#pv').remove(); document.documentElement.classList.remove('pv-open');
    if (f && f.isConnected) f.focus({ preventScroll: true });
  }
  function closeViewer() { if (pv) history.back(); } // popstate does the closing, same as the phone's Back
  window.addEventListener('popstate', function () {
    if (!pv) return;
    var id = pv.ids[pv.at], page = pv.page; dropViewer();
    if (page && page !== id) location.replace('#/photo/' + id); // swiped on: show the page of the photo they ended at
  });
  function pvStep(n) { if (pv && pv.ids[pv.at + n]) { pv.at += n; pvShow(); } }
  function pvShow() {
    var id = pv.ids[pv.at], g = Core.photo(st(), id), img = $('#pvi'), pin = S.adminPin || S.pin;
    pv.s = 1; pv.x = pv.y = 0; pvPlace();
    $('#pvn').textContent = pv.ids.length > 1 ? (pv.at + 1) + ' of ' + pv.ids.length : '';
    $('#pvc').textContent = [g.caption || g.name || '', g.year || ''].filter(Boolean).join(' · ');
    if ($('#pvl').dataset.id !== id) { $('#pvl').dataset.id = id; $('#pvl').innerHTML = likeBtn(g); } paintLikes($('#pvl'));
    $('#pvp').hidden = !pv.at; $('#pvf').hidden = pv.at >= pv.ids.length - 1;
    img.removeAttribute('src'); $('#pvm').textContent = 'Loading…';
    function here() { return pv && pv.ids[pv.at] === id; }
    var gotBig = false;
    if (g.thumbId) Api.files([g.thumbId], pin).then(function (m) { if (here() && !gotBig && m[g.thumbId]) img.src = m[g.thumbId]; }); // small copy straight away
    (g.fileId ? Api.files([g.fileId], pin) : Promise.resolve({})).then(function (m) {
      if (!here()) return;
      if (m[g.fileId]) { gotBig = true; img.src = m[g.fileId]; $('#pvm').textContent = ''; }
      else $('#pvm').textContent = navigator.onLine ? 'The large copy did not load. Try again in a moment.' : 'No signal, so this is the small copy.';
    });
  }
  function pvPlace() {
    var st = $('#pvs'), img = $('#pvi'), W = st.clientWidth, H = st.clientHeight, nw = img.naturalWidth || W, nh = img.naturalHeight || H, fit = Math.min(W / nw, H / nh);
    pv.s = Math.max(1, Math.min(6, pv.s));
    var mx = Math.max(0, (nw * fit * pv.s - W) / 2), my = Math.max(0, (nh * fit * pv.s - H) / 2); // never drag it off the screen
    pv.x = Math.max(-mx, Math.min(mx, pv.x)); pv.y = Math.max(-my, Math.min(my, pv.y));
    img.style.transform = 'translate(' + pv.x + 'px,' + pv.y + 'px) scale(' + pv.s + ')';
  }
  // Zoom by k, keeping the point (fx, fy, measured from the middle) under the finger
  function pvZoom(k, fx, fy) {
    var s = Math.max(1, Math.min(6, pv.s * k)); k = s / pv.s;
    pv.x = fx - (fx - pv.x) * k; pv.y = fy - (fy - pv.y) * k; pv.s = s; pvPlace();
  }
  function pvGestures(el) {
    var pts = {}, last = null, start = null, tap = null, pinched = false;
    function mid() {
      var a = Object.keys(pts).map(function (k) { return pts[k]; }), r = el.getBoundingClientRect(), b = a[1] || a[0];
      return { x: (a[0].x + b.x) / 2 - r.left - r.width / 2, y: (a[0].y + b.y) / 2 - r.top - r.height / 2, d: Math.hypot(a[0].x - b.x, a[0].y - b.y), n: a.length };
    }
    el.addEventListener('pointerdown', function (e) {
      if (!Object.keys(pts).length) { pinched = false; start = { x: e.clientX, y: e.clientY }; }
      pts[e.pointerId] = { x: e.clientX, y: e.clientY }; try { el.setPointerCapture(e.pointerId); } catch (x) {}
      last = mid(); if (last.n > 1) pinched = true;
    });
    el.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId] || !pv) return;
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var m = mid(); if (last && last.n === m.n) {
        pv.x += m.x - last.x; pv.y += m.y - last.y;
        if (m.n > 1 && last.d > 0) pvZoom(m.d / last.d, m.x, m.y); else pvPlace();
      }
      last = m;
    });
    function up(e) {
      if (!pts[e.pointerId]) return;
      delete pts[e.pointerId]; last = Object.keys(pts).length ? mid() : null;
      if (last || !pv || e.type === 'pointercancel' || pinched) { tap = null; return; }
      var dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) { // a tap: two quick ones zoom in or back out
        if (tap && Date.now() - tap.t < 350 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 40) {
          tap = null; var r = el.getBoundingClientRect();
          pvZoom(pv.s > 1.05 ? 0 : 2.5, e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2);
        } else tap = { t: Date.now(), x: e.clientX, y: e.clientY };
      } else { tap = null; if (pv.s <= 1.05 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) pvStep(dx < 0 ? 1 : -1); }
    }
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('wheel', function (e) { e.preventDefault(); var r = el.getBoundingClientRect(); pvZoom(e.deltaY < 0 ? 1.2 : 1 / 1.2, e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2); }, { passive: false });
    // Without this the browser thinks a fast swipe is still scrolling and ignores the next tap
    el.addEventListener('touchstart', function (e) { e.preventDefault(); }, { passive: false });
    ['gesturestart', 'gesturechange'].forEach(function (n) { el.addEventListener(n, function (e) { e.preventDefault(); }); }); // iPhone: zoom the photo, not the whole app
  }
  window.addEventListener('resize', function () { if (pv) pvPlace(); });
  document.addEventListener('keydown', function (e) {
    if (!pv) return;
    if (e.key === 'Escape') closeViewer(); else if (e.key === 'ArrowLeft') pvStep(-1); else if (e.key === 'ArrowRight') pvStep(1);
    else if (e.key === 'Tab') { // stay inside the viewer
      var b = $$('button', $('#pv')).filter(function (x) { return !x.hidden; }), i = b.indexOf(document.activeElement);
      b[(i + (e.shiftKey ? -1 : 1) + b.length) % b.length].focus(); e.preventDefault(); return;
    } else return;
    e.preventDefault(); e.stopImmediatePropagation();
  }, true);
  // Tapping any small photo opens it full screen (PDFs and videos still go to their page)
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a.gthumb'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    var id = a.getAttribute('href').replace('#/photo/', ''), g = Core.photo(st(), id); if (!g || g.kind !== 'photo') return;
    e.preventDefault();
    openViewer(a.closest('#ggrid') ? S.gOrder : $$('a.gthumb', a.closest('.ggrid') || document).map(function (x) { return x.getAttribute('href').replace('#/photo/', ''); }), id, '');
  });

  /* One photo, large, with who's in it and the buttons */
  function photoPage(v, r) {
    var g = Core.photo(st(), r.id);
    if (!g) { v.innerHTML = '<p class="empty">That photo is not in the archive (or is still waiting for approval). <a href="#/gallery">Back to the archive</a></p>'; return; }
    // Next / previous in the same order as the archive was showing (or the whole archive)
    var order = S.gOrder && S.gOrder.indexOf(g.id) >= 0 ? S.gOrder : photos().map(function (x) { return x.id; });
    var at = order.indexOf(g.id), prevId = at > 0 ? order[at - 1] : '', nextId = at >= 0 && at < order.length - 1 ? order[at + 1] : '';
    var meTagged = S.me && (g.tags || []).indexOf(S.me.id) >= 0;
    var tagged = (g.tags || []).map(function (id) { var p = P(id); return p ? '<a href="#/p/' + id + '">' + esc(shortName(p)) + '</a>' : ''; }).filter(Boolean);
    var sugTags = (g.suggestions || []).filter(function (sg) { return sg.kind === 'tag'; });
    sugTags.forEach(function (sg) {
      tagged.push('<button type="button" class="gtag-sug" data-tagsug="' + sg.id + '" title="Suggested by ' + esc(sg.by) + '. Tap if you know.">' +
        esc(sugName(sg)) + '?</button>');
    });
    if (g.others) tagged.push('and others');
    v.innerHTML = '<p class="row" style="justify-content:space-between"><a href="#/gallery">← The archive</a>' +
      (order.length > 1 && at >= 0 ? '<span class="small muted">' + (at + 1) + ' of ' + order.length + (window.matchMedia('(pointer:coarse)').matches ? ' · swipe for more' : '') + '</span>' : '') + '</p>' +
      '<div class="card gbig"><div class="gnav" id="gnav">' +
      (g.kind === 'photo' ? '<button type="button" class="gopen" id="gopen" aria-label="See the photo full screen"><img id="gimg" data-file="' + esc(g.thumbId) + '" alt=""><span>Tap to enlarge</span></button>' : '<div class="gicon big">' + ic(g.kind === 'pdf' ? 'paper' : 'film') + '</div>') +
      (prevId ? '<button class="garrow prev" id="gprev" aria-label="Previous photo">‹</button>' : '') +
      (nextId ? '<button class="garrow next" id="gnext" aria-label="Next photo">›</button>' : '') + '</div>' +
      '<p style="margin:10px 0 0">' + likeBtn(g) + '</p>' +
      '<h2>' + esc(g.caption || g.name || (g.kind === 'video' ? 'Video' : 'Photo')) + '</h2>' +
      '<div class="small muted">' + [yearText(g.year), esc(g.album || '')].filter(Boolean).join(' · ') + '</div>' +
      (g.shareId ? '<p>' + shareBadge(g) + ' <span class="small muted">Private: only the people in this album see it.</span></p>' : '') +
      (tagged.length ? '<p>In it: ' + tagged.join(', ') + '</p>' + (sugTags.length ? '<p class="small muted">Greyed-out names are suggestions. Tap one if you know whether it\'s right.</p>' : '') :
        '<p class="small muted">Nobody tagged yet. Know who\'s in it? Tap "Tag someone / add info".</p>') +
      (g.story ? '<p>' + esc(g.story).replace(/\n/g, '<br>') + '</p>' : '') +
      (yearNeeded(g) ? '<p class="small"><b>' + (g.year ? 'The date is our best guess.' : 'We don\'t know the year.') + '</b> Know when it was? Tap "Tag someone / add info".</p>' : '') +
      '<p class="small muted">' + (g.credit ? esc(g.credit) : 'Shared by ' + esc(g.by)) + '</p>' +
      (g.comments && g.comments.length ? '<div class="gcomments">' + g.comments.map(function (c) {
        return '<p><b>' + esc(c.by) + ':</b> ' + esc(c.text).replace(/\n/g, '<br>') + '</p>';
      }).join('') + '</div>' : '') +
      sugBlock(g) +
      '<button class="btn" id="ginfo" style="width:100%;margin:8px 0">' + ic('tag') + ' Tag someone / add info</button>' +
      '<div class="row">' +
      (g.kind === 'photo' ? '<button class="btn" id="gsave">Save to my phone</button>' : '') +
      (g.kind === 'pdf' ? '<button class="btn" id="gsave">Open the PDF</button>' : '') +
      (g.kind === 'video' ? '<a class="btn" href="' + esc(g.url) + '" target="_blank" rel="noopener noreferrer">▶ Watch the video</a>' : '') +
      (g.kind !== 'video' ? '<button class="btn ghost" id="gcopy">Ask for a better copy</button>' : '') +
      (meTagged ? '<button class="btn ghost" id="guntag">That\'s not me / take my tag off</button>' : '') +
      '<button class="btn danger" id="gremove">Ask to remove</button></div>' +
      (function () { // the person who shared it (or the album's owner) can move it between public and a private album
        var me = verifiedId(), sh = g.shareId && Core.share(st(), g.shareId);
        if (!me) return '';
        var others = myShares().filter(function (s) { return s.id !== g.shareId; }).length;
        if (sh && (g.byId === me || sh.ownerId === me)) return '<div class="row" style="margin-top:10px">' +
          (others ? '<button class="btn sm ghost" id="gprivate">' + ic('lock') + ' Move to another private album</button>' : '') +
          (sh.inbox ? '' : '<button class="btn sm ghost" id="gpublic">Make it public</button>') +
          (g.byId === me ? '<button class="btn sm danger" id="gdelete">Delete my photo</button>' : '') + '</div>' +
          (sh.inbox ? '' : '<p class="small muted">Making it public: the committee checks first.</p>');
        if (!g.shareId && g.byId === me && myShares().length) return '<p style="margin-top:10px"><button class="btn sm ghost" id="gprivate">' + ic('lock') + ' Move to a private album</button></p>';
        return '';
      })() +
      (S.adminPin ? '<div class="row" style="margin-top:10px"><button class="btn sm ghost" id="gfix">Admin: edit details</button>' + (g.shareId || g.credit ? '' : '<button class="btn sm ghost" id="gback">Admin: send back as private</button>') + '<button class="btn sm danger" id="gadel">Admin: remove now</button></div>' : '') +
      '</div>';
    loadFiles(v).then(function () {
      var img = $('#gimg'); if (!img || !g.fileId) return;
      Api.files([g.fileId], S.adminPin || S.pin).then(function (m) { if (m[g.fileId]) img.src = m[g.fileId]; }); // then the big one
    });
    if ($('#gopen')) $('#gopen').onclick = function () { openViewer(order, g.id, g.id); };
    if ($('#gsave')) $('#gsave').onclick = async function () {
      var b = this; b.disabled = true; b.textContent = 'Getting it…';
      var m = await Api.files([g.fileId], S.adminPin || S.pin); b.disabled = false; b.textContent = g.kind === 'pdf' ? 'Open the PDF' : 'Save to my phone';
      if (!m[g.fileId]) return toast('No signal - try again when you are online');
      var blob = await (await fetch(m[g.fileId])).blob();
      var name = 'Vikings_' + (g.year || '') + '_' + String(g.caption || g.name || g.id).replace(/[^\w]+/g, '-').slice(0, 40) + (g.kind === 'pdf' ? '.pdf' : '.jpg');
      saveFile(name, blob, g.kind === 'pdf' ? 'application/pdf' : 'image/jpeg');
    };
    if ($('#gcopy')) $('#gcopy').onclick = function () { askAbout(g, 'copyreq'); };
    function moveTo(shareId) {
      var me = P(verifiedId()); if (!me) return;
      sendSubs([{ type: 'move', by: me.name, byId: me.id, data: { photoId: g.id, shareId: shareId } }], function () {
        toast(shareId ? 'Moved. Only the people in that album see it now.' : 'Sent. It goes public once the committee has had a look.', 5000); render();
      });
    }
    if ($('#gpublic')) $('#gpublic').onclick = function () {
      if (confirm('Make this photo public? Everyone with the club PIN will see it, once the committee has had a look.')) moveTo('');
    };
    if ($('#gdelete')) $('#gdelete').onclick = function () { deletePhotos([g.id], function () { location.hash = '#/gallery?share=' + g.shareId; render(); }); };
    if ($('#gprivate')) $('#gprivate').onclick = function () {
      var box = modal('<h2>Move to a private album</h2><p class="small">Only the people in the album will see it.</p><select id="gmv">' +
        myShares().filter(function (s) { return s.id !== g.shareId; }).map(function (s) { return '<option value="' + esc(s.id) + '">🔒 ' + esc(s.name) + '</option>'; }).join('') + '</select>' +
        '<div class="row" style="margin-top:12px"><button class="btn" id="ok">Move it</button><button class="btn ghost" id="cancel">Cancel</button></div>');
      $('#cancel').onclick = closeModal;
      $('#ok').onclick = function () { var id = $('#gmv', box).value; closeModal(); moveTo(id); };
    };
    if ($('#gback')) $('#gback').onclick = async function () {
      if (!confirm('Take this out of the public archive and send it back to ' + g.by + ' as private?')) return;
      if (await adminCall({ action: 'sendBack', ids: [g.id] })) { toast('Sent back. Only ' + g.by + ' and the committee can see it now.', 5000); location.hash = '#/gallery'; }
    };
    $('#ginfo').onclick = function () { addInfo(g); };
    $$('[data-tagsug]', v).forEach(function (b) {
      b.onclick = function () {
        var sg = (g.suggestions || []).filter(function (x) { return x.id === b.dataset.tagsug; })[0]; if (!sg) return;
        var meId = S.me && S.me.id, mine = sg.byId === meId;
        modal('<h2>Is this ' + esc(sugName(sg)) + '?</h2><p class="small">Suggested by ' + esc(sg.by) + (sg.name ? ' (new to the tree)' : '') + '. ' +
          (mine ? 'Waiting for another member to agree.' : 'Once another member agrees, the tag sticks' + (sg.name ? ' and they\'re added to the tree.' : '.')) + '</p>' +
          '<div class="row" style="margin-top:12px">' + (mine ? '<button class="btn ghost" id="tno">Take my tag back</button>' :
            '<button class="btn" id="tyes">✓ Yes, that\'s them</button><button class="btn ghost" id="tno">✗ Not them</button>') +
          '<button class="btn ghost" id="cancel">Close</button></div>');
        $('#cancel').onclick = closeModal;
        var send = function (yes) {
          closeModal();
          if (!S.me) return pickMe(function () { send(yes); });
          sendSubs([{ type: 'vote', by: S.me.name, byId: S.me.id, data: { photoId: g.id, sugId: sg.id, yes: yes } }], function () { toast(yes ? 'Thanks. Tag agreed.' : 'Thanks. Noted.', 3000); render(); });
        };
        if ($('#tyes')) $('#tyes').onclick = function () { send(true); };
        $('#tno').onclick = function () { send(false); };
      };
    });
    $$('[data-vote]', v).forEach(function (b) {
      b.onclick = function () {
        if (!S.me) return pickMe(function () { b.onclick(); });
        var yes = b.dataset.vote === 'yes', sid = b.dataset.sug;
        sendSubs([{ type: 'vote', by: S.me.name, byId: S.me.id, data: { photoId: g.id, sugId: sid, yes: yes } }], function () {
          toast(yes ? 'Thanks. Seconded.' : 'Thanks. Noted.', 3000); render();
        });
      };
    });
    // Swipe left/right (phone) or the arrows / arrow keys (computer) to go through the photos.
    // replace() so the Back button goes straight back to the archive, not through every photo.
    function go(id) { if (id) { location.replace('#/photo/' + id); window.scrollTo(0, 0); } }
    if ($('#gprev')) $('#gprev').onclick = function () { go(prevId); };
    if ($('#gnext')) $('#gnext').onclick = function () { go(nextId); };
    S.photoKeys = { prev: prevId, next: nextId, go: go };
    var sx = 0, sy = 0, card = $('.gbig', v);
    card.addEventListener('touchstart', function (e) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
    card.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? nextId : prevId);
    }, { passive: true });
    $('#gremove').onclick = function () { askAbout(g, 'takedown'); };
    if ($('#guntag')) $('#guntag').onclick = function () {
      if (!confirm('Take your tag off this photo?')) return;
      sendSubs([{ type: 'untag', by: S.me.name, byId: S.me.id, data: { photoId: g.id, personId: S.me.id } }], function () { toast('Tag taken off'); render(); });
    };
    if ($('#gfix')) $('#gfix').onclick = async function () { if (!S.admin) await adminCall({ action: 'admin' }); if (S.admin) editPhoto(g.id); };
    if ($('#gadel')) $('#gadel').onclick = async function () {
      if (!confirm('Take this out of the archive? The file moves to the Removed folder in Drive.')) return;
      if (await adminCall({ action: 'removePhoto', id: g.id })) { toast('Removed'); location.hash = '#/gallery'; }
    };
  }
  /* Suggestions waiting for a second member. The person who suggested it can take it back. */
  function sugBlock(g) {
    var list = (g.suggestions || []).filter(function (sg) { return sg.kind !== 'tag'; }); if (!list.length) return ''; // tags show in the "In it" line
    var meId = S.me && S.me.id;
    return '<div class="gsug"><h3>Waiting for a second</h3><p class="small muted">Someone thinks this is right. If you know, say so. Once another member agrees, it sticks.</p>' +
      list.map(function (sg) {
        var mine = meId && sg.byId === meId, voted = meId && sg.yes.indexOf(meId) >= 0 && !mine, said = meId && sg.no.indexOf(meId) >= 0;
        return '<div class="gsug-item"><div>' + sugText(st(), sg) + '<div class="small muted">Suggested by ' + esc(sg.by) +
          (sg.yes.length > 1 ? ' · ' + (sg.yes.length - 1) + ' agree' : '') + (sg.no.length ? ' · ' + sg.no.length + ' not sure' : '') + '</div></div>' +
          '<div class="row">' + (mine ? '<span class="small muted">Waiting for someone to second it</span><button class="btn sm ghost" data-vote="no" data-sug="' + sg.id + '">Take it back</button>' :
            voted ? '<span class="small muted">You agreed</span>' : said ? '<span class="small muted">You said not right</span>' :
            '<button class="btn sm" data-vote="yes" data-sug="' + sg.id + '">✓ Yes, that\'s right</button><button class="btn sm ghost" data-vote="no" data-sug="' + sg.id + '">✗ Not right</button>') + '</div></div>';
      }).join('') + '</div>';
  }
  function askAbout(g, type) {
    var copy = type === 'copyreq';
    var box = modal('<h2>' + (copy ? 'Ask for a better copy' : 'Ask to remove this') + '</h2>' +
      '<p class="small">' + (copy ? 'The committee will ask the person who shared it for the original. Their details stay private.' :
        'The committee will have a look and take it out. Nothing is shown until they do.') + '</p>' + whoBlock() +
      '<label for="cmt">' + (copy ? 'Anything to add? (optional)' : 'Why? (optional)') + '</label><textarea id="cmt"></textarea>' +
      '<div class="row" style="margin-top:12px"><button class="btn' + (copy ? '' : ' danger') + '" id="ok">Send</button><button class="btn ghost" id="cancel">Cancel</button></div>');
    var who = wirePicker($('.picker', box), S.me);
    $('#cancel').onclick = closeModal;
    $('#ok').onclick = function () {
      var me = who.get(); if (!me) return toast('Pick who you are first');
      var extra = [], byId = resolveMe(me, extra);
      sendSubs(extra.concat([{ type: type, by: me.name, byId: byId, data: { photoId: g.id, comment: $('#cmt').value } }]), function () {
        toast(copy ? 'Sent. We\'ve asked the person who shared it.' : 'Sent to the committee. Thanks.', 5000);
      });
      closeModal();
    };
  }

  /* Anyone looking at a photo can say who is in it, when it was, the album, a caption or a memory.
     Members already in the tree: tags, year, album and caption go up as suggestions that another member
     seconds; tagging yourself and comments go straight in. New people still go to the committee. */
  function addInfo(g) {
    var box = modal('<h2>Tag someone / add info</h2>' +
      '<p class="small">What you add shows greyed out as a suggestion. Once another member agrees, it sticks. Someone not in the tree yet? Type their name and add them. Tagging yourself and comments show straight away.</p>' +
      whoBlock() + '<label>Who\'s in it?</label>' + tagsHtml() +
      '<label>When was it? ' + (g.year ? '(now says ' + esc(yearText(g.year)) + ')' : '') + '</label>' + yearPickers('') +
      '<label for="ialb">Album ' + (g.album ? '(now: ' + esc(g.album) + ')' : '') + '</label><select id="ialb"><option value="">' + (g.album ? 'Leave as is' : 'Not sure') + '</option>' +
      Core.ALBUMS.filter(function (a) { return a !== g.album; }).map(function (a) { return '<option>' + esc(a) + '</option>'; }).join('') + '</select>' +
      '<label for="icap">' + (g.caption ? 'A better caption? (now: "' + esc(g.caption) + '")' : 'Caption (optional)') + '</label><input type="text" id="icap" maxlength="200">' +
      '<label for="icmt">Comment or memory (optional)</label><textarea id="icmt" maxlength="600" placeholder="e.g. This was the night Blommy lost his shoe"></textarea>' +
      '<div class="row" style="margin-top:12px"><button class="btn" id="ok">Send</button><button class="btn ghost" id="cancel">Cancel</button></div>');
    var who = wirePicker($('.picker[data-key="who"]', box) || $('.picker', box), S.me);
    var tg = wireTags($('.tagbox', box), [], false);
    var yr = wireYear(box, '');
    $('#cancel').onclick = closeModal;
    $('#ok').onclick = function () {
      var me = who.get(); if (!me) return toast('Pick who you are first');
      var t = tg.get(), y = yr(), alb = $('#ialb').value, cap = $('#icap').value.trim(), cmt = $('#icmt').value.trim();
      t.tags = t.tags.filter(function (id) { return (g.tags || []).indexOf(id) < 0; });
      if (y === g.year) y = '';
      if (cap === g.caption) cap = '';
      if (!t.tags.length && !t.others && !y && !alb && !cap && !cmt) return toast('Add a name, the year, the album, a caption or a comment first');
      var extra = [], byId = resolveMe(me, extra), d = st();
      var isNew = function (id) { return !Core.person(d, id); }; // someone new to the tree (or just added on this phone)
      var newTags = t.tags.filter(isNew), oldTags = t.tags.filter(function (id) { return !isNew(id); });
      var out = [], sug = function (kind, value, name) { var x = { photoId: g.id, kind: kind, value: value }; if (name) x.name = name; out.push({ type: 'suggest', by: me.name, byId: byId, data: x }); };
      oldTags.forEach(function (id) { sug('tag', id); });
      newTags.forEach(function (id) { if (id !== byId) sug('tag', id, (tagNew[id] || {}).name); });
      if (y) sug('year', y); if (alb) sug('album', alb); if (cap) sug('caption', cap);
      if (t.others || cmt) out.push({ type: 'photoinfo', by: me.name, byId: byId, data: { photoId: g.id, tags: [], others: t.others, comment: cmt } });
      var selfOnly = oldTags.length === 1 && oldTags[0] === byId && out.length === 1;
      var toCommittee = t.others || !Core.person(d, byId);
      sendSubs(extra.concat(out), function () {
        toast(selfOnly ? 'You\'re tagged. Thanks!' : toCommittee ? 'Thanks! The committee has a quick look first, as you\'re new to the tree.' :
          'Thanks! It shows greyed out until another member agrees.', 5000);
        render();
      });
      closeModal();
    };
  }
  /* People tags: a name picker from the tree, plus "and others we don't know" */
  function tagsHtml() {
    return '<div class="tagbox"><div class="tag-chips"></div>' + pickerHtml('tag', "Who's in this? Type a name") +
      '<label class="check"><input type="checkbox" class="t-others"> And others we don\'t know</label></div>';
  }
  /* Someone not in the tree yet can still be tagged: they go to the committee as a new person with the tag,
     and approving one approves both (allowNew false for the committee's own Fix screen). */
  var tagNew = {}; // new people picked in tag boxes, by id, until sent
  function wireTags(box, tags, others, allowNew) {
    var chips = $('.tag-chips', box), pk, input = $('.pick-input', box);
    function label(id) { var p = P(id); return p ? esc(shortName(p)) : tagNew[id] ? esc(tagNew[id].name) + ' <span class="badge others">new</span>' : '?'; }
    function draw() {
      chips.innerHTML = tags.map(function (id) { return '<span class="tagchip">' + label(id) + ' <button type="button" aria-label="Take off" data-x="' + id + '">✕</button></span>'; }).join('');
      $$('[data-x]', chips).forEach(function (b) { b.onclick = function () { tags.splice(tags.indexOf(b.dataset.x), 1); draw(); }; });
    }
    function add(v) {
      if (!v) return;
      if (v.isNew && allowNew === false) toast('Only people already in the tree can be tagged here.', 5000);
      else if (tags.indexOf(v.id) < 0) {
        if (v.isNew) { tagNew[v.id] = v; toast(v.name + ' is new to the tree. They\'ll be added once the tag is agreed.', 5000); }
        tags.push(v.id);
      }
    }
    pk = wirePicker($('.picker', box), null, function (v) {
      add(v); if (!v) return;
      setTimeout(function () { pk.set(null); input.value = ''; draw(); }, 0);
    });
    $('.t-others', box).checked = !!others; draw();
    // Enter (or Go / Done on the phone keyboard) takes the typed name
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter' && input.value.trim().length >= 2 && !pk.peek()) { e.preventDefault(); pk.get(); } });
    return {
      get: function () {
        // A name typed but not picked from the list still counts
        if (input.value.trim().length >= 2 && !pk.peek()) { pk.get(); input.value = ''; }
        return { tags: tags.slice(), others: $('.t-others', box).checked };
      }
    };
  }
  // The "new person" submissions for any new people among these tags (sent before the tags themselves)
  function newTagPeople(tagLists, by, byId) {
    var out = [], seen = {};
    tagLists.forEach(function (list) {
      (list || []).forEach(function (id) {
        var v = tagNew[id]; if (!v || seen[id] || v.sent || id === byId) return;
        seen[id] = true; v.sent = true;
        out.push({ type: 'person', by: by, byId: byId, data: newPersonData(v) });
      });
    });
    return out;
  }
  function yearPickers(cur) {
    var dec = Core.decadeOf(cur), yr = /^\d{4}$/.test(cur || '') ? cur : '';
    return '<div class="row"><select class="y-dec"><option value="">Decade…</option>' + DECADES.map(function (d) { return '<option' + (d === dec ? ' selected' : '') + '>' + d + '</option>'; }).join('') + '</select>' +
      '<select class="y-yr"' + (yr ? '' : '') + '></select></div>';
  }
  function wireYear(box, cur) {
    var dec = $('.y-dec', box), yr = $('.y-yr', box), want = /^\d{4}$/.test(cur || '') ? cur : '';
    function fill() {
      var d = dec.value; yr.innerHTML = '<option value="">' + (d ? 'Not sure of the year' : 'Year') + '</option>';
      if (d) for (var y = +d.slice(0, 4); y < +d.slice(0, 4) + 10 && y <= new Date().getFullYear(); y++) yr.innerHTML += '<option' + (String(y) === want ? ' selected' : '') + '>' + y + '</option>';
      yr.disabled = !d;
    }
    dec.onchange = function () { want = ''; fill(); }; fill();
    return function () { return yr.value || dec.value; };
  }

  /* Upload: up to 20 photos / PDFs / video links in one go. Photos are shrunk on the phone first;
     with no signal they wait on the phone and send themselves later. */
  function shrinkTo(img, size, maxLen) { // img: a loaded picture, or a canvas
    var q = 0.82;
    for (var i = 0; i < 14; i++) {
      var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, s = Math.min(1, size / Math.max(w, h));
      var c = document.createElement('canvas'); c.width = Math.round(w * s); c.height = Math.round(h * s);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      var url = c.toDataURL('image/jpeg', q);
      // A phone that runs short of memory hands back an empty picture instead of an error
      if (url.indexOf('data:image/jpeg') !== 0 || url.length < 400) throw new Error('The phone ran short of memory');
      c.width = c.height = 0; // iPhones hold on to canvas memory unless it is emptied
      if (url.length <= maxLen) return url;
      if (q > 0.6) q -= 0.07; else size = Math.round(size * 0.85);
    }
    throw new Error('Could not make that photo small enough');
  }
  function readAsDataUrl(file) { return new Promise(function (res, rej) { var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = rej; r.readAsDataURL(file); }); }
  var upItems = []; // what's been picked on the Upload screen (kept while the app is open)
  function uploadPage(v, r) {
    var me = S.me && P(S.me.id);
    if (r && r.q.share) S.upShare = r.q.share;
    if (!me) {
      v.innerHTML = '<h1>Share photos</h1><div class="card"><h2 style="margin-top:0">First, who are you?</h2>' +
        '<p>Every photo shows who shared it, so the committee can ask you for a better copy if someone wants one. Pick yourself in the tree.</p>' +
        whoBlock() + '<button class="btn block" id="umeok">That\'s me</button>' +
        '<p class="small muted">Not in the tree yet? <a href="#/add">Add yourself first</a>. Once the committee approves you, come back here.</p></div>';
      var who = wirePicker($('.picker', v), null);
      $('#umeok').onclick = function () {
        var m = who.get(); if (!m) return toast('Pick who you are first');
        if (m.isNew) return toast('You need to be in the tree first. Tap "Add yourself first".', 5000);
        S.me = m; store.set('lh-me', m); render();
      };
      return;
    }
    var mine = (st().photoStatus || []).filter(function (g) { return g.byId === me.id; });
    var mineOk = photos().filter(function (g) { return g.byId === me.id; });
    v.innerHTML = '<h1>Share photos</h1>' + sentBackCard(me.id) + '<p class="muted">Old photos, clippings, team sheets, newsletters and stories for the 70th archive. The committee checks everything before it shows.</p>' +
      '<div class="card"><label for="ufiles" class="btn block">' + ic('camera') + ' Pick photos or PDFs (up to 20)</label><input id="ufiles" type="file" accept="image/*,application/pdf" multiple hidden>' +
      '<div class="row"><input id="uvid" type="url" placeholder="Or paste a video link (YouTube, Facebook…)" style="flex:1"><button class="btn sm ghost" id="uvidadd" type="button">Add</button></div>' +
      '<div id="uitems"></div></div>' +
      '<div class="card"><h2 style="margin-top:0">About this lot</h2>' +
      '<label>When? (required)</label>' + yearPickers('') +
      '<label for="ualb">Album</label><select id="ualb"><option value="">Pick one (optional)</option>' + Core.ALBUMS.map(function (a) { return '<option' + (r && r.q.album === a ? ' selected' : '') + '>' + esc(a) + '</option>'; }).join('') + '</select>' +
      '<label for="ustory">The story behind them (optional)</label><textarea id="ustory" placeholder="Who, where, what happened…"></textarea>' +
      '<label for="ushare">Who can see them?</label><select id="ushare"><option value="">Everyone: the public archive</option>' +
      (isVerified(me.id) ? myShares() : []).map(function (s) { return '<option value="' + esc(s.id) + '"' + (S.upShare === s.id ? ' selected' : '') + '>🔒 Only the private album "' + esc(s.name) + '"</option>'; }).join('') +
      '<option value="new">🔒 A new private album…</option></select>' +
      (isVerified(me.id) ? '' : '<p class="small muted">For a private album you\'ll be asked for your personal PIN.</p>') +
      '<label class="check"><input type="checkbox" id="ujun"> There are no recognisable current juniors (under 18) in these</label>' +
      '<p class="small muted">Shared by <b>' + esc(shortName(me)) + '</b>. Photos are made smaller on your phone (good for screens, not for printing). If someone wants a better copy, the committee will ask you.</p>' +
      '<button class="btn block" id="usend">Send to the committee</button></div>' +
      (mine.length || mineOk.length ? '<div class="card"><h2 style="margin-top:0">My uploads</h2>' +
        (mineOk.length ? '<p>✔ ' + mineOk.length + ' in the archive. <a href="#/gallery">See them</a></p>' : '') +
        mine.slice(-20).reverse().map(function (g) {
          return '<div class="small" style="padding:4px 0">' + (g.status === 'pending' ? 'Waiting for approval' : g.status === 'rejected' ? '✕ Not approved' + (g.reason ? ': ' + esc(g.reason) : '') : '✕ Removed') +
            ' · ' + esc(g.caption || ({ pdf: 'PDF', video: 'Video link' }[g.kind] || 'Photo')) + '</div>';
        }).join('') + '</div>' : '');
    wireSentBack(v); loadFiles(v);
    var getYear = wireYear(v, '');
    function drawItems() {
      var box = $('#uitems');
      box.innerHTML = upItems.map(function (it, i) {
        return '<div class="upitem" data-i="' + i + '"><div class="row" style="align-items:flex-start">' +
          (it.kind === 'photo' ? '<img class="thumb" src="' + it.thumb + '" alt="" style="max-width:110px;margin:0">' : '<span class="gicon">' + ic(it.kind === 'pdf' ? 'paper' : 'film') + '<small>' + esc(it.name || it.url) + '</small></span>') +
          '<div style="flex:1;min-width:160px"><input type="text" class="u-cap" placeholder="Caption (optional)" value="' + esc(it.caption || '') + '">' + tagsHtml() + '</div>' +
          '<button type="button" class="btn sm danger" data-del="' + i + '">✕</button></div></div>';
      }).join('') + (upItems.length ? '<p class="small muted">' + upItems.length + ' of 20</p>' : '');
      $$('.upitem', box).forEach(function (el) {
        var it = upItems[+el.dataset.i];
        it.tagger = wireTags($('.tagbox', el), it.tags || (it.tags = []), it.others);
        $('.u-cap', el).oninput = function () { it.caption = this.value; };
        $('.t-others', el).onchange = function () { it.others = this.checked; };
      });
      $$('[data-del]', box).forEach(function (b) { b.onclick = function () { upItems.splice(+b.dataset.del, 1); drawItems(); }; });
    }
    /* iPhones drop the picked files as soon as the picker is cleared, so read every one first and clear it last.
       One bad file is skipped and named; it never stops the rest. */
    $('#ufiles').onchange = async function () {
      var input = this, list = Array.prototype.slice.call(input.files || []), bad = 0, big = 0, added = 0, over = false;
      if (!list.length || S.picking) return;
      if (upItems.length + list.length > 20) { over = true; list = list.slice(0, 20 - upItems.length); }
      S.picking = true;
      try {
        for (var i = 0; i < list.length; i++) {
          var f = list[i], label = 'Getting ' + (i + 1) + ' of ' + list.length + ' ready…';
          toast(label + ' Keep the app open.', 120000);
          if ($('#usend')) { $('#usend').disabled = true; $('#usend').textContent = label; }
          await new Promise(function (r) { setTimeout(r, 30); }); // let the screen show it
          try {
            if (/pdf$/i.test(f.type) || /\.pdf$/i.test(f.name)) {
              if (f.size > 10 * 1024 * 1024) { big++; continue; }
              upItems.push({ kind: 'pdf', name: f.name.replace(/\.pdf$/i, ''), full: await readAsDataUrl(new File([await f.arrayBuffer()], f.name, { type: 'application/pdf' })) });
            } else {
              var img = await loadImage(f), full = shrinkTo(img, 2000, 560000);
              upItems.push({ kind: 'photo', full: full, thumb: shrinkTo(img, 360, 40000) });
              if (img.close) img.close(); else img.src = '';
            }
            added++;
          } catch (e) { bad++; }
        }
      } finally {
        S.picking = false; input.value = '';
        if ($('#usend')) { $('#usend').disabled = false; $('#usend').textContent = 'Send to the committee'; }
        if ($('#uitems')) drawItems();
      }
      var msg = added + ' ready.' + (bad ? ' ' + bad + ' could not be read: open ' + (bad > 1 ? 'them' : 'it') + ' in Photos first so the phone downloads the full picture, then pick again.' : '') +
        (big ? ' ' + big + ' PDF over 10 MB: email it to the committee instead.' : '') + (over ? ' Up to 20 at a time: send these, then do the next lot.' : '');
      toast(msg + (bad || big || over ? '' : ' Now fill in when, then tap Send at the bottom.'), bad || big || over ? 12000 : 5000);
    };
    $('#uvidadd').onclick = function () {
      var u = $('#uvid').value.trim(); if (!u) return;
      if (!/^https:\/\/\S+$/.test(u)) return toast('Paste the whole link, starting with https://');
      if (upItems.length >= 20) return toast('Up to 20 at a time');
      upItems.push({ kind: 'video', url: u, name: 'Video link' }); $('#uvid').value = ''; drawItems();
    };
    drawItems();
    // Picking a private album needs the personal PIN; "a new private album" makes one first, then comes back here
    $('#ushare').onchange = function () {
      var val = this.value, sel = this;
      if (!val) { S.upShare = ''; return; }
      sel.value = S.upShare && isVerified(me.id) ? S.upShare : '';
      requirePin('', function () {
        if (val === 'new') { S.upReturn = true; shareEdit(null); }
        else { S.upShare = val; render(); }
      });
    };
    $('#usend').onclick = async function () {
      if (S.picking) return toast('Still getting your photos ready. Give it a moment.');
      if (!upItems.length) return toast('Pick some photos first');
      var year = getYear(); if (!year) return toast('Pick the decade (and the year if you know it)');
      if (!$('#ujun').checked) return toast('Tick the box to say there are no recognisable current juniors in these', 5000);
      var shareId = $('#ushare').value;
      if (shareId === 'new') return toast('Make the new album first');
      if (shareId && !isVerified(me.id)) return requirePin('', function () { render(); });
      var batch = Core.uid('b'), album = $('#ualb').value, story = $('#ustory').value.trim(), btn = this;
      var items = upItems.map(function (it) {
        var tg = it.tagger ? it.tagger.get() : { tags: it.tags || [], others: !!it.others };
        return { id: Core.uid('g'), batch: batch, kind: it.kind, full: it.full || null, thumb: it.thumb || null, url: it.url || '', name: it.name || '',
          year: year, album: album, caption: it.caption || '', story: story, tags: tg.tags, others: tg.others, by: me.name, byId: me.id, shareId: shareId || '' };
      });
      var shName = shareId ? (Core.share(st(), shareId) || {}).name : '';
      btn.disabled = true; btn.textContent = 'Saving…';
      var newbies = newTagPeople(items.map(function (x) { return x.tags; }), me.name, me.id);
      if (newbies.length) Api.queue(newbies);
      try {
        await Api.queuePhotos({ batch: batch, items: items, sub: { type: 'photos', by: me.name, byId: me.id, data: { batch: batch, ids: items.map(function (x) { return x.id; }), juniorsOk: true } } });
      } catch (e) { btn.disabled = false; btn.textContent = 'Send to the committee'; return toast('Could not save them on this phone: ' + e.message, 6000); }
      upItems = []; updateChip();
      v.innerHTML = '<div class="card" style="text-align:center">' + doneLogo + '<h1>Thanks, ' + esc(me.name.split(' ')[0]) + '!</h1>' +
        '<p>' + (navigator.onLine ? 'Sending now. ' : 'Saved on this phone. They send when you have signal. ') +
          (shName ? 'They show in your private album "' + esc(shName) + '" once the committee has had a look. Only the people in it will see them.' : 'They show in the archive once the committee has had a look.') + '</p>' +
        '<p class="small muted">Keep the app open until "waiting to send" goes from the top of the screen.</p>' +
        '<a class="btn block" href="#/upload">Share more</a><a class="btn block ghost" href="#/gallery">See the archive</a></div>';
      flush();
    };
  }

  /* Committee: fix a photo's details before (or after) approving */
  function wireFixPhotos(el) {
    $$('[data-fixphoto]', el).forEach(function (b) { b.onclick = async function () { if (!S.admin) await adminCall({ action: 'admin' }); if (S.admin) editPhoto(b.dataset.fixphoto); }; });
  }
  function editPhoto(id) {
    var d = S.admin, g = Core.photo(d, id); if (!g) return;
    var box = modal('<h2>Edit details</h2>' + thumbBox(g, true) +
      '<label>Caption</label><input id="p-cap" type="text" value="' + esc(g.caption || g.name || '') + '">' +
      '<label>When</label>' + yearPickers(g.year) +
      '<label>Album</label><select id="p-alb"><option value="">None</option>' + Core.ALBUMS.map(function (a) { return '<option' + (g.album === a ? ' selected' : '') + '>' + esc(a) + '</option>'; }).join('') + '</select>' +
      '<label>Story</label><textarea id="p-story">' + esc(g.story || '') + '</textarea>' +
      '<label>Who\'s in it</label>' + tagsHtml() +
      '<div class="row" style="margin-top:14px"><button class="btn" id="p-save">Save</button><button class="btn ghost" id="p-cancel">Cancel</button></div>');
    loadFiles(box);
    var getYear = wireYear(box, g.year), tagger = wireTags($('.tagbox', box), (g.tags || []).slice(), g.others, false);
    $('#p-cancel', box).onclick = closeModal;
    $('#p-save', box).onclick = async function () {
      var tg = tagger.get(), f = { caption: $('#p-cap', box).value, year: getYear(), album: $('#p-alb', box).value, story: $('#p-story', box).value, tags: tg.tags, others: tg.others };
      if (g.kind === 'pdf') f.name = f.caption;
      if (await adminCall({ action: 'editPhoto', id: id, fields: f })) { toast('Saved'); closeModal(); render(); }
    };
  }

  /* ---------- start ---------- */
  window.addEventListener('hashchange', render);
  window.addEventListener('online', function () { updateChip(); flush(); refresh(true, true); });
  window.addEventListener('offline', updateChip);
  document.addEventListener('keydown', function (e) {
    if (!/^#\/photo\//.test(location.hash) || !S.photoKeys || !$('#modal').hidden || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName)) return;
    if (e.key === 'ArrowLeft') S.photoKeys.go(S.photoKeys.prev);
    if (e.key === 'ArrowRight') S.photoKeys.go(S.photoKeys.next);
  });
  /* Coming back to the app (e.g. after checking email) finishes any sending and fetches the latest,
     without having to close and reopen it. At most every 30 seconds. */
  var lastBack = 0;
  document.addEventListener('visibilitychange', function () {
    if (document.hidden || !S.pin || !navigator.onLine || Date.now() - lastBack < 30000) return;
    lastBack = Date.now(); flush().then(function () { refresh(true, true); updateChip(); });
  });
  /* Updates: every time the app opens with signal it checks for a new version. If one arrives while the app is
     still opening (nobody has typed anything yet) it switches over by itself. Later on, a bar says
     "New version ready - tap to update" so nobody loses a half-filled form. */
  var swReg = null, autoUpdate = true;
  setTimeout(function () { autoUpdate = false; }, 10000);
  document.addEventListener('input', function () { autoUpdate = false; }, true);
  function showUpdateBar() {
    if ($('#updbar')) return;
    var b = document.createElement('button');
    b.id = 'updbar'; b.className = 'updbar'; b.textContent = 'New version ready - tap to update';
    b.onclick = function () { location.reload(); };
    document.body.appendChild(b);
  }
  function checkForUpdate() { if (swReg && navigator.onLine) swReg.update().catch(function () {}); }
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    var hadController = !!navigator.serviceWorker.controller;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController) { hadController = true; return; } // first install, nothing to update
      if (autoUpdate) location.reload(); else showUpdateBar();
    });
    navigator.serviceWorker.register('sw.js').then(function (r) { swReg = r; checkForUpdate(); }).catch(function () {});
    document.addEventListener('visibilitychange', function () { if (!document.hidden) checkForUpdate(); });
  }
  window.LH_checkForUpdate = async function () {
    if (!swReg) { location.reload(); return; }
    toast('Checking for a new version…');
    autoUpdate = true; // tapped on purpose, so switch straight over if there is one
    try { await swReg.update(); } catch (e) {}
    setTimeout(function () { if (!swReg.installing && !swReg.waiting) { autoUpdate = false; toast('You have the latest version (' + CONFIG.version + ')'); } }, 2500);
  };
  $('#demo-banner').hidden = !Api.isDemo;
  render();
  if (S.pin) { refresh(true); flush(); }
})();
