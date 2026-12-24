/* Vikings Longhorns Hub - shared rules.
   This same file runs in the app (demo mode) and in Google Apps Script (paste it in as Core.gs),
   so the checks and approvals behave the same in both places.
   State: { people: [], links: [], subs: [] }
     person: { id, name, nickname, blurb, photo, email, phone, showContact, deceased, removed, createdBy, createdAt }
     link:   { id, seniorId, fresherId, year, note, addedBy, confirmed, createdAt }   (one senior per fresher)
     sub:    { id, type, by, byId, data, status: pending|approved|rejected, createdAt, reviewedAt } */
var Core = (function () {
  var TYPES = ['person', 'profile', 'link', 'confirm', 'dispute', 'remove', 'join', 'photos', 'untag', 'copyreq', 'takedown', 'photoinfo', 'suggest', 'vote', 'share', 'move', 'delphoto', 'paid'];
  // Gallery albums. Only the committee adds new ones (change them here; the app and the backend both use this list).
  var ALBUMS = ['Early years', 'Long Lunch', 'Tathra', 'Eastwood', 'First Friday', 'Premiership year', 'Tours', 'Juniors history', 'Documents', 'Other'];
  var MAX_PHOTO = 60000; // characters of a data: URL (about 45 KB of JPEG)

  function uid(prefix) { return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function empty() { return { people: [], links: [], subs: [], photos: [], shares: [] }; }
  function norm(s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim(); }

  function lev(a, b) {
    var m = a.length, n = b.length, prev = [], cur, i, j;
    for (j = 0; j <= n; j++) prev[j] = j;
    for (i = 1; i <= m; i++) {
      cur = [i];
      for (j = 1; j <= n; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = cur;
    }
    return prev[n];
  }
  function similar(a, b) {
    a = norm(a); b = norm(b);
    if (!a || !b) return false;
    if (a === b) return true;
    if (Math.min(a.length, b.length) >= 5 && (a.indexOf(b) >= 0 || b.indexOf(a) >= 0)) return true;
    return lev(a, b) <= (Math.max(a.length, b.length) > 8 ? 2 : 1);
  }

  function person(st, id) { for (var i = 0; i < st.people.length; i++) if (st.people[i].id === id) return st.people[i]; return null; }
  function link(st, id) { for (var i = 0; i < st.links.length; i++) if (st.links[i].id === id) return st.links[i]; return null; }
  function photo(st, id) { var l = st.photos || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function sub(st, id) { for (var i = 0; i < st.subs.length; i++) if (st.subs[i].id === id) return st.subs[i]; return null; }
  /* ---------- private albums and personal PINs ----------
     share (a private album): { id: a_..., name, ownerId, members: [personId], createdAt }
     inbox: true = photos the committee sent back to the person who shared them. Only they (and the committee) see it, until
     they share it with others, which makes it an ordinary private album.
     A photo with shareId is seen only by the album's owner and members (and the committee).
     "who" is the person whose personal PIN this phone has entered (checked by the server); '' if none. */
  function share(st, id) { var l = st.shares || []; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
  function inShare(sh, who) { return !!sh && !!who && (sh.ownerId === who || (sh.members || []).indexOf(who) >= 0); }
  function canSee(st, g, who) { return !g.shareId || inShare(share(st, g.shareId), who); }
  // A personal PIN: 4 numbers, not an easy one to guess
  function pinProblem(pin) {
    pin = String(pin == null ? '' : pin);
    if (!/^\d{4}$/.test(pin)) return 'Your PIN needs to be 4 numbers';
    if (/^(\d)\1{3}$/.test(pin) || '0123456789'.indexOf(pin) >= 0 || '9876543210'.indexOf(pin) >= 0 || pin === '1122' || pin === '1212' || pin === '6969')
      return 'That one is too easy to guess. Pick another.';
    return '';
  }
  function seniorLink(st, id) { for (var i = 0; i < st.links.length; i++) if (st.links[i].fresherId === id) return st.links[i]; return null; }
  function fresherLinks(st, id) { return st.links.filter(function (l) { return l.seniorId === id; }); }
  function pendingPerson(st, id) {
    return (st.subs || []).filter(function (s) { return s.type === 'person' && s.status === 'pending' && s.data.id === id; })[0] || null;
  }
  // A person can have several nicknames, kept in one field separated by commas: "Walshy, Walsh"
  function nicks(p) { return String((p && p.nickname) || '').split(/\s*[,;/]\s*/).filter(Boolean); }
  function displayName(p) {
    if (!p) return 'Unknown';
    var n = nicks(p);
    return n.length ? p.name + ' "' + n.join('", "') + '"' : p.name;
  }
  function nameOf(st, id) {
    var p = person(st, id); if (p) return displayName(p);
    var s = pendingPerson(st, id); return s ? s.data.name + ' (new)' : 'Unknown person';
  }
  // Is `id` somewhere below `topId` in the tree?
  function isBelow(st, topId, id) {
    var seen = {}, stack = [topId];
    while (stack.length) {
      var cur = stack.pop(); if (seen[cur]) continue; seen[cur] = true;
      var fl = fresherLinks(st, cur);
      for (var i = 0; i < fl.length; i++) { if (fl[i].fresherId === id) return true; stack.push(fl[i].fresherId); }
    }
    return false;
  }
  function countBelow(st, id) {
    var n = 0, stack = [id], seen = {};
    while (stack.length) {
      var cur = stack.pop(); if (seen[cur]) continue; seen[cur] = true;
      fresherLinks(st, cur).forEach(function (l) { n++; stack.push(l.fresherId); });
    }
    return n;
  }

  /* ---------- cleaning what comes in from the app ---------- */
  function str(v, n) { return String(v == null ? '' : v).slice(0, n).trim(); }
  var PROFILE = { name: 80, nickname: 150, blurb: 800, email: 120, phone: 40 };
  function cleanProfile(d, c) {
    Object.keys(PROFILE).forEach(function (k) { if (d[k] !== undefined) c[k] = str(d[k], PROFILE[k]); });
    if (c.nickname) c.nickname = nicks(c).join(', ');
    ['showContact', 'deceased'].forEach(function (k) { if (d[k] !== undefined) c[k] = !!d[k]; });
    // seniorState: '' | 'looking' (no senior yet, wants one) | 'unknown' (an orphan: had one, nobody knows who)
    // freshersState: '' | 'none' (no freshers yet) | 'open' (keen to take a fresher)
    if (d.seniorState !== undefined) c.seniorState = ['looking', 'unknown'].indexOf(d.seniorState) >= 0 ? d.seniorState : '';
    if (d.freshersState !== undefined) c.freshersState = ['none', 'open'].indexOf(d.freshersState) >= 0 ? d.freshersState : '';
    if (d.photo !== undefined && d.photo !== '') {
      var p = String(d.photo);
      if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p) || p.length > MAX_PHOTO) throw new Error('Photo is not a small JPEG');
      if (!d.photoConsent) throw new Error('Photo needs the "I have their OK" tick');
      c.photo = p;
    }
    if (c.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.email)) throw new Error('Email does not look right: ' + c.email);
    return c;
  }
  // Email and phone come only through the membership form (the treasurer's register), never from the tree
  function noContact(c) { delete c.email; delete c.phone; delete c.showContact; return c; }
  function cleanId(v, prefix) {
    var s = str(v, 40);
    if (!new RegExp('^' + prefix + '_[a-z0-9]+$').test(s)) throw new Error('Bad id');
    return s;
  }
  function clean(raw) {
    raw = raw || {};
    if (TYPES.indexOf(raw.type) < 0) throw new Error('Unknown kind of submission');
    var d = raw.data || {}, c = {};
    switch (raw.type) {
      case 'person': c.id = cleanId(d.id, 'p'); cleanProfile(d, c); noContact(c); if (!c.name) throw new Error('A name is needed'); break;
      case 'profile': c.personId = cleanId(d.personId, 'p'); cleanProfile(d, c); noContact(c); break;
      case 'link': c.seniorId = cleanId(d.seniorId, 'p'); c.fresherId = cleanId(d.fresherId, 'p'); c.year = str(d.year, 20); c.note = str(d.note, 300); break;
      case 'confirm': c.linkId = cleanId(d.linkId, 'l'); break;
      case 'dispute': c.linkId = cleanId(d.linkId, 'l'); c.comment = str(d.comment, 300); break;
      case 'remove': c.personId = cleanId(d.personId, 'p'); c.comment = str(d.comment, 300); break;
      case 'paid': // someone on the members list says they have paid: a note for the treasurer, it changes nothing by itself
        c.name = str(d.name, 80); c.amount = str(d.amount, 20); c.comment = str(d.comment, 300);
        if (!c.name) throw new Error('A name is needed');
        break;
      case 'join':
        c.name = str(d.name, 80); c.email = str(d.email, 120); c.phone = str(d.phone, 40); c.comment = str(d.comment, 300);
        if (d.personId) c.personId = cleanId(d.personId, 'p');
        if (!c.name) throw new Error('A name is needed');
        if (!c.email && !c.phone) throw new Error('Leave an email or phone so the treasurer can reach you');
        break;
      case 'photos':
        c.batch = str(d.batch, 40); if (!/^b_[a-z0-9]+$/.test(c.batch)) throw new Error('Bad batch');
        if (!Array.isArray(d.ids) || !d.ids.length || d.ids.length > 20) throw new Error('Up to 20 photos at a time');
        c.ids = d.ids.map(function (x) { return cleanId(x, 'g'); });
        if (d.juniorsOk !== true) throw new Error('Tick the box to say there are no recognisable current juniors');
        c.juniorsOk = true; break;
      case 'untag': c.photoId = cleanId(d.photoId, 'g'); c.personId = cleanId(d.personId, 'p'); break;
      case 'copyreq': case 'takedown': c.photoId = cleanId(d.photoId, 'g'); c.comment = str(d.comment, 300); break;
      case 'suggest': // "I think that's Joe Blogs / 1984 / Tathra / ..." - sticks once another member seconds it
        c.photoId = cleanId(d.photoId, 'g'); c.kind = SUG_KINDS.indexOf(d.kind) >= 0 ? d.kind : '';
        if (!c.kind) throw new Error('Unknown kind of suggestion');
        if (c.kind === 'tag') { c.value = cleanId(d.value, 'p'); if (d.name) c.name = str(d.name, 80); } // name: someone not in the tree yet
        else if (c.kind === 'year') c.value = cleanPhotoMeta({ year: d.value }).year;
        else if (c.kind === 'album') { c.value = str(d.value, 40); if (ALBUMS.indexOf(c.value) < 0) throw new Error('Pick an album from the list'); }
        else { c.value = str(d.value, 200); if (!c.value) throw new Error('Type the caption first'); }
        break;
      case 'vote': // "Yes, that's right" / "No, that's not right" on someone's suggestion
        c.photoId = cleanId(d.photoId, 'g'); c.sugId = cleanId(d.sugId, 'x'); c.yes = d.yes === true; break;
      case 'photoinfo': // someone viewing a photo adds people, a caption, the year or a memory
        c.photoId = cleanId(d.photoId, 'g');
        cleanPhotoMeta({ tags: d.tags || [], year: d.year || undefined, caption: d.caption || undefined }, c);
        if (d.others) c.others = true;
        c.comment = str(d.comment, 600);
        if (!c.tags.length && !c.year && !c.caption && !c.comment && !c.others) throw new Error('Add a name, the year, a caption or a comment first');
        break;
      case 'share': // make a private album, or change its name or who is in it (the owner only)
        c.id = cleanId(d.id, 'a'); c.name = str(d.name, 60);
        if (!c.name) throw new Error('Give the album a name');
        if (!Array.isArray(d.members) || d.members.length > 150) throw new Error('Pick who can see it');
        c.members = d.members.map(function (x) { return cleanId(x, 'p'); }).filter(function (x, i, a) { return a.indexOf(x) === i; });
        break;
      case 'move': // a photo between public and a private album
        c.photoId = cleanId(d.photoId, 'g'); c.shareId = d.shareId ? cleanId(d.shareId, 'a') : ''; break;
      case 'delphoto': // the person who shared them deletes their own private photos
        if (!Array.isArray(d.ids) || !d.ids.length || d.ids.length > 100) throw new Error('Pick up to 100 photos to delete');
        c.ids = d.ids.map(function (x) { return cleanId(x, 'g'); }); break;
    }
    if (TYPES.indexOf(raw.type) >= 7 && !raw.byId) throw new Error('Pick who you are first');
    return { type: raw.type, by: str(raw.by, 80) || 'Someone', byId: raw.byId ? cleanId(raw.byId, 'p') : '', data: c };
  }

  /* ---------- gallery ----------
     photo: { id, batch, kind: photo|pdf|video, fileId, thumbId, url, name, year, album, caption, story, tags: [personId], others,
              by, byId, status: sending|pending|approved|rejected|removed, reason, createdAt, reviewedAt } */
  function decadeOf(y) { var m = /^(\d{3})/.exec(String(y || '')); return m ? m[1] + '0s' : ''; }
  function cleanPhotoMeta(d, c) {
    d = d || {}; c = c || {};
    if (d.year !== undefined) {
      c.year = str(d.year, 6);
      if (!/^(19[5-9]|20[0-3])\d$|^(19[5-9]|20[0-3])0s$/.test(c.year)) throw new Error('Pick the year or the decade');
    }
    if (d.album !== undefined) { c.album = str(d.album, 40); if (c.album && ALBUMS.indexOf(c.album) < 0) c.album = 'Other'; }
    if (d.caption !== undefined) c.caption = str(d.caption, 200);
    if (d.story !== undefined) c.story = str(d.story, 1500);
    if (d.name !== undefined) c.name = str(d.name, 120);
    if (d.tags !== undefined) {
      if (!Array.isArray(d.tags) || d.tags.length > 40) throw new Error('Too many people tagged');
      c.tags = d.tags.map(function (x) { return cleanId(x, 'p'); }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    }
    if (d.others !== undefined) c.others = !!d.others;
    return c;
  }
  // One photo, PDF or video link arriving from the app (the file itself is stored separately by the backend)
  function cleanUpload(raw) {
    raw = raw || {};
    var c = cleanPhotoMeta({ year: raw.year, album: raw.album, caption: raw.caption, story: raw.story, name: raw.name, tags: raw.tags || [], others: raw.others }, {});
    c.id = cleanId(raw.id, 'g'); c.batch = str(raw.batch, 40);
    if (!/^b_[a-z0-9]+$/.test(c.batch)) throw new Error('Bad batch');
    c.kind = ['photo', 'pdf', 'video'].indexOf(raw.kind) >= 0 ? raw.kind : '';
    if (!c.kind) throw new Error('Unknown kind of file');
    if (c.kind === 'video') { c.url = str(raw.url, 500); if (!/^https:\/\/\S+$/.test(c.url)) throw new Error('A video link must start with https://'); }
    c.by = str(raw.by, 80) || 'Someone'; c.byId = cleanId(raw.byId, 'p');
    if (raw.shareId) c.shareId = cleanId(raw.shareId, 'a');
    return c;
  }
  var NEED_PIN = 'Enter your personal PIN on this phone first (More > Your personal PIN)';
  function addUpload(st, c, now, who) {
    st.photos = st.photos || [];
    var ex = photo(st, c.id); if (ex) return ex; // sent twice (patchy signal): keep the first
    if (!person(st, c.byId)) throw new Error('Pick yourself in the tree before sharing photos');
    if (c.shareId) {
      if (!share(st, c.shareId)) throw new Error('That private album is no longer there');
      if (who !== c.byId || !inShare(share(st, c.shareId), who)) throw new Error(NEED_PIN);
    }
    c.status = 'sending'; c.createdAt = now; st.photos.push(c); return c;
  }
  /* A whole collection at once (such as Storky's photos), picked and checked before it is loaded.
     info: { by, credit }; rows: [{ id, year, album, caption, guess }]; files: { 'g_x.jpg': fileId, 'g_x_small.jpg': fileId }.
     Goes straight in as approved. Anything already there is left alone, so it is safe to run again.
     guess: the year was estimated, so the app asks people to put it right. */
  function addCollection(st, info, rows, files, now) {
    var by = str(info && info.by, 80), credit = str(info && info.credit, 200), added = 0, skipped = 0;
    if (!by || !credit) throw new Error('The collection needs a name and a credit');
    if (!Array.isArray(rows) || !rows.length) throw new Error('The collection is empty');
    st.photos = st.photos || [];
    var ready = rows.map(function (r) { // check every one first: all go in or none do
      var c = cleanPhotoMeta({ year: r.year || undefined, album: r.album, caption: r.caption, tags: [] }, { id: cleanId(r.id, 'g'), kind: 'photo' });
      c.fileId = files[c.id + '.jpg']; c.thumbId = files[c.id + '_small.jpg'];
      if (!c.fileId || !c.thumbId) throw new Error('Picture missing for ' + c.id);
      if (r.guess && c.year) c.guess = c.year;
      c.by = by; c.byId = ''; c.credit = credit; c.others = false; c.status = 'approved'; c.createdAt = now;
      return c;
    });
    ready.forEach(function (c) { if (photo(st, c.id)) skipped++; else { st.photos.push(c); added++; } });
    return { added: added, skipped: skipped };
  }
  // A tag can name someone still waiting to be added: approving the tag approves them too.
  // Returns false if they were rejected or deleted (then the tag is dropped).
  function tagReady(st, id, now) {
    if (person(st, id)) return true;
    var ps = pendingPerson(st, id); if (!ps) return false;
    try { approve(st, ps.id, now); return !!person(st, id); } catch (e) { return false; }
  }
  function newInTags(st, ids) {
    return (ids || []).filter(function (id) { return !person(st, id) && pendingPerson(st, id); }).map(function (id) { return pendingPerson(st, id).data.name; });
  }
  /* ---------- suggest and second ----------
     photo.suggestions: [{ id, kind: tag|year|album|caption, value, by, byId, at, yes: [personId], no: [personId] }]
     The person suggesting counts as the first yes. It sticks when yes is 2 ahead of no (one other member
     seconds it). It comes off when no catches up with yes ("that's not him"). Tagging yourself sticks at once. */
  var SUG_KINDS = ['tag', 'year', 'album', 'caption'];
  function current(ph, kind, value) {
    if (kind === 'tag') return (ph.tags || []).indexOf(value) >= 0;
    return String(ph[kind] || '') === String(value);
  }
  function suggest(st, ph, s, now) {
    var d = s.data;
    if (current(ph, d.kind, d.value)) return; // already says that
    if (d.kind === 'tag' && d.value === s.byId && person(st, s.byId)) { (ph.tags = ph.tags || []).push(d.value); return; } // tagging yourself
    if (d.kind === 'tag' && !person(st, d.value) && !pendingPerson(st, d.value) && !d.name) throw new Error('Unknown person');
    ph.suggestions = ph.suggestions || [];
    var sg = ph.suggestions.filter(function (x) { return x.kind === d.kind && String(x.value) === String(d.value); })[0];
    if (!sg) { sg = { id: uid('x'), kind: d.kind, value: d.value, by: s.by, byId: s.byId, at: now, yes: [], no: [] }; if (d.name && !person(st, d.value)) sg.name = d.name; ph.suggestions.push(sg); }
    castVote(sg, s.byId, true); settle(st, ph, sg, now);
  }
  function castVote(sg, who, yes) {
    sg.yes = (sg.yes || []).filter(function (x) { return x !== who; }); sg.no = (sg.no || []).filter(function (x) { return x !== who; });
    (yes ? sg.yes : sg.no).push(who);
  }
  function settle(st, ph, sg, now) {
    var drop = function () { ph.suggestions = (ph.suggestions || []).filter(function (x) { return x !== sg; }); };
    if (sg.yes.length - sg.no.length >= 2) {
      if (sg.kind === 'tag') {
        if (!person(st, sg.value)) { // someone new: seconding the tag adds them to the tree (the committee can fix it later)
          try {
            if (!pendingPerson(st, sg.value) && sg.name) addSubs(st, [{ type: 'person', by: sg.by, byId: sg.byId, data: { id: sg.value, name: sg.name } }], now);
            if (pendingPerson(st, sg.value)) approve(st, pendingPerson(st, sg.value).id, now);
          } catch (e) { /* fall through */ }
          if (!person(st, sg.value)) { drop(); return; }
        }
        if ((ph.tags || []).indexOf(sg.value) < 0) (ph.tags = ph.tags || []).push(sg.value);
      }
      else {
        ph[sg.kind] = sg.value;
        // the other ideas for the same thing (another year, another caption) are settled too
        ph.suggestions = ph.suggestions.filter(function (x) { return x === sg || x.kind !== sg.kind; });
      }
      (ph.confirmed = ph.confirmed || []).push({ kind: sg.kind, value: sg.value, by: sg.by, yes: sg.yes.slice(), at: now });
      if (ph.confirmed.length > 30) ph.confirmed = ph.confirmed.slice(-30);
      drop();
    } else if (sg.no.length >= sg.yes.length) drop();
  }

  function batchPhotos(st, d) { return (st.photos || []).filter(function (p) { return d.ids.indexOf(p.id) >= 0; }); }

  function addSubs(st, list, now, who) {
    if (!Array.isArray(list) || !list.length) throw new Error('Nothing to send');
    if (list.length > 40) throw new Error('Too many items in one go');
    var cleaned = list.map(clean); // check everything before saving anything
    cleaned.forEach(function (s) {
      // "verified": sent from a phone that has entered this person's own PIN, so it really is them
      s.verified = !!who && s.byId === who;
      if (s.type === 'person' && (person(st, s.data.id) || pendingPerson(st, s.data.id))) throw new Error('Duplicate id');
      var d = s.data, g = d.photoId ? photo(st, d.photoId) : null;
      // Nobody can do anything with a private photo unless they are in its album
      if (g && !canSee(st, g, s.verified ? who : '')) throw new Error('That photo is in a private album');
      if (s.type === 'share') {
        if (!s.verified) throw new Error(NEED_PIN);
        var sh = share(st, d.id);
        if (sh && sh.ownerId !== s.byId) throw new Error('Only the person who made the album can change it');
      }
      if (s.type === 'delphoto') {
        if (!s.verified) throw new Error(NEED_PIN);
        d.ids.forEach(function (id) {
          var dg = photo(st, id);
          if (!dg || dg.byId !== who || !dg.shareId) throw new Error('You can only delete private photos you shared yourself');
        });
      }
      if (s.type === 'move') {
        if (!s.verified) throw new Error(NEED_PIN);
        if (!g) throw new Error('That photo is no longer there');
        var from = g.shareId ? share(st, g.shareId) : null;
        if (g.byId !== s.byId && !(from && from.ownerId === s.byId)) throw new Error('Only the person who shared it, or the album owner, can move it');
        if (d.shareId && !inShare(share(st, d.shareId), who)) throw new Error('You can only move it into an album you are in');
        if ((g.shareId || '') === d.shareId) throw new Error('It is already there');
      }
    });
    // The same thing sent again while the first is still waiting (a double tap, a resend) is ignored
    function same(a, b) { return a.type === b.type && a.byId === b.byId && a.by === b.by && JSON.stringify(a.data) === JSON.stringify(b.data); }
    var ids = [];
    cleaned.forEach(function (s) {
      if (st.subs.some(function (o) { return o.status === 'pending' && same(o, s); })) return;
      // A photo batch the server already has (the phone missed the reply and sent it again) is ignored too,
      // even after the committee has dealt with it
      if (s.type === 'photos' && st.subs.some(function (o) { return o.type === 'photos' && o.data && o.data.batch === s.data.batch; })) return;
      if (s.type === 'photos') {
        var got = batchPhotos(st, s.data);
        if (!got.length) throw new Error('The photos did not arrive. Try again with signal.');
        s.data.ids = got.map(function (p) { return p.id; });
        got.forEach(function (p) { if (p.status === 'sending') p.status = 'pending'; });
      }
      if (['untag', 'copyreq', 'takedown', 'photoinfo', 'suggest', 'vote'].indexOf(s.type) >= 0 && !photo(st, s.data.photoId)) throw new Error('That photo is no longer there');
      s.id = uid('s'); s.status = 'pending'; s.createdAt = now; st.subs.push(s); ids.push(s.id);
    });
    return ids;
  }

  /* ---------- checks shown to the admin ---------- */
  function flags(st, s) {
    var f = [], d = s.data;
    function add(level, text) { f.push({ level: level, text: text }); }
    function knownOrPending(id) { return person(st, id) || pendingPerson(st, id); }
    // New people named in tags: pass on their "could be the same as..." warnings
    var warned = {};
    function lookalikes(ids) {
      (ids || []).forEach(function (id) {
        var ps = !person(st, id) && pendingPerson(st, id); if (!ps || warned[id]) return; warned[id] = true;
        flags(st, ps).forEach(function (x) { if (x.level === 'amber') add('amber', ps.data.name + ': ' + x.text.charAt(0).toLowerCase() + x.text.slice(1)); });
      });
    }
    if (s.type === 'person' || s.type === 'join') {
      st.people.forEach(function (p) {
        if (p.id === d.personId) return;
        var pn = nicks(p).map(norm), dn = nicks(d).map(norm);
        if (similar(p.name, d.name) || nicks(p).some(function (n) { return similar(n, d.name); }) ||
            dn.some(function (n) { return pn.indexOf(n) >= 0; }))
          add('amber', 'Could be the same as ' + displayName(p) + ' who is already in');
      });
      st.subs.forEach(function (o) {
        if (o.id !== s.id && o.status === 'pending' && o.type === 'person' && similar(o.data.name, d.name))
          add('amber', 'Another waiting new person has a similar name: ' + o.data.name);
      });
    }
    if (s.type === 'person') add('info', 'New person');
    if (s.type === 'link') {
      var sn = nameOf(st, d.seniorId), fr = nameOf(st, d.fresherId);
      [d.seniorId, d.fresherId].forEach(function (id) { if (!knownOrPending(id)) add('red', 'Refers to a person who was rejected or deleted'); });
      if (d.seniorId === d.fresherId) add('red', 'Senior and fresher are the same person');
      var ex = seniorLink(st, d.fresherId);
      if (ex && ex.seniorId === d.seniorId) add('info', 'Already in the tree - approving adds this as another vouch');
      else if (ex) add('red', fr + ' already has ' + nameOf(st, ex.seniorId) + ' as senior. Approving replaces that.');
      if (isBelow(st, d.fresherId, d.seniorId)) add('red', 'Loop: ' + sn + ' is already below ' + fr + ' in the tree');
      // A rival waiting claim matters only when this one would set the senior (not when it just adds a year to the one there)
      if (!(ex && ex.seniorId === d.seniorId)) st.subs.forEach(function (o) {
        if (o.id !== s.id && o.status === 'pending' && o.type === 'link' && o.data.fresherId === d.fresherId && o.data.seniorId !== d.seniorId && knownOrPending(o.data.seniorId))
          add('amber', 'Another waiting submission says ' + fr + "'s senior is " + nameOf(st, o.data.seniorId));
      });
      var part = s.byId && (s.byId === d.seniorId || s.byId === d.fresherId);
      add(part ? 'good' : 'info', part ? 'Sent by one of the pair - will show as Confirmed' : 'Sent by someone else - will show "Added by ' + s.by + '"');
    }
    if (s.type === 'confirm' || s.type === 'dispute') {
      var l = link(st, d.linkId);
      if (!l) add('red', 'That link is no longer in the tree');
      else if (s.type === 'confirm' && s.byId !== l.seniorId && s.byId !== l.fresherId) add('amber', 'Not sent by the senior or fresher, so it will not mark it Confirmed');
    }
    if (s.type === 'profile' && !knownOrPending(d.personId)) add('red', 'That person is no longer in the tree');
    if (s.type === 'profile' && d.photo) add('info', 'Includes a photo - check it before approving');
    if (s.type === 'remove') add('amber', 'Approving wipes their photo, blurb, nickname and contact details. Their name stays in the tree.');
    if (s.type === 'join') add('info', 'Membership: add to the register once their $30 (or $50) arrives');
    if (s.type === 'paid') add('info', 'Check the bank. Their name turns black once the register and the Members tab are updated.');
    if (s.type === 'move') {
      var gm = photo(st, d.photoId), fm = gm && gm.shareId ? share(st, gm.shareId) : null;
      if (!gm) add('red', 'That photo is no longer there');
      else if (!d.shareId) add('amber', 'Makes a photo from the private album "' + (fm ? fm.name : '?') + '" public: everyone with the club PIN will see it');
    }
    if (s.type === 'profile' && s.byId === d.personId && !s.verified) add('info', 'Their own details, but sent from a phone that has not entered their personal PIN');
    if (s.type === 'photos') {
      add('amber', 'Check there are no recognisable current juniors (under 18)');
      var sp = batchPhotos(st, d)[0], spa = sp && sp.shareId ? share(st, sp.shareId) : null;
      if (spa) add('info', 'For the private album "' + spa.name + '" (' + (1 + (spa.members || []).length) + ' people can see it)');
      var nb = []; batchPhotos(st, d).forEach(function (g) { newInTags(st, g.tags).forEach(function (n) { if (nb.indexOf(n) < 0) nb.push(n); }); });
      batchPhotos(st, d).forEach(function (g) { lookalikes(g.tags); });
      if (nb.length) add('info', 'Approving also adds ' + nb.length + ' new ' + (nb.length > 1 ? 'people' : 'person') + ' tagged in them: ' + nb.join(', '));
    }
    if (s.type === 'copyreq') add('info', 'Ask the person who shared it for the original, then tap Done');
    if (s.type === 'takedown') add('amber', 'Agreeing takes it out of the app. The file moves to the Removed folder in Drive.');
    if (['untag', 'copyreq', 'takedown', 'photoinfo', 'suggest', 'vote'].indexOf(s.type) >= 0 && !photo(st, d.photoId)) add('red', 'That photo is no longer there');
    if ((s.type === 'suggest' || s.type === 'vote') && !person(st, s.byId)) add('info', 'From someone new to the tree, so it waits for you. Members in the tree go straight in.');
    if (s.type === 'suggest' && d.kind === 'tag') { lookalikes([d.value]); var ns = newInTags(st, [d.value]); if (ns.length) add('info', 'Tags someone new to the tree: ' + ns.join(', ') + ' (approve them separately)'); }
    if (s.type === 'photoinfo') {
      var gi = photo(st, d.photoId) || {};
      (d.tags || []).forEach(function (id) { if (!person(st, id) && !pendingPerson(st, id)) add('red', 'Tags a person who is no longer in the tree'); });
      var ni = newInTags(st, d.tags); if (ni.length) add('info', 'Approving also adds new to the tree: ' + ni.join(', '));
      lookalikes(d.tags);
      if (d.caption && gi.caption && d.caption !== gi.caption) add('amber', 'Replaces the caption "' + gi.caption + '"');
      if (d.year && gi.year && d.year !== gi.year) add('info', 'Changes the year from ' + gi.year + ' to ' + d.year);
      if (d.comment) add('info', 'The comment shows under the photo once approved');
    }
    return f;
  }

  /* ---------- admin actions ---------- */
  function applyProfile(p, d) {
    delete p.email; delete p.phone; delete p.showContact; // never kept on people in the tree
    ['name', 'nickname', 'blurb', 'photo', 'deceased', 'seniorState', 'freshersState'].forEach(function (k) {
      if (d[k] !== undefined && !(k === 'name' && !d[k])) p[k] = d[k];
    });
  }
  function approve(st, id, now) {
    var s = sub(st, id);
    if (!s || s.status !== 'pending') throw new Error('That item has already been dealt with');
    var d = s.data, l, p;
    switch (s.type) {
      case 'person':
        if (person(st, d.id)) throw new Error('Already added');
        p = { id: d.id, createdBy: s.by, createdAt: now };
        applyProfile(p, d); st.people.push(p); break;
      case 'profile':
        if (!person(st, d.personId) && pendingPerson(st, d.personId)) approve(st, pendingPerson(st, d.personId).id, now);
        p = person(st, d.personId); if (!p) throw new Error('That person is no longer in the tree');
        applyProfile(p, d); p.removed = false; break;
      case 'link':
        [d.seniorId, d.fresherId].forEach(function (pid) {
          if (person(st, pid)) return;
          var ps = pendingPerson(st, pid);
          if (!ps) throw new Error('This link refers to a person who was rejected or deleted');
          approve(st, ps.id, now); // approving the link approves the new person it brought with it
        });
        if (d.seniorId === d.fresherId) throw new Error('Senior and fresher are the same person');
        if (isBelow(st, d.fresherId, d.seniorId)) throw new Error('That would make a loop in the tree');
        var part = !!s.byId && (s.byId === d.seniorId || s.byId === d.fresherId);
        l = seniorLink(st, d.fresherId);
        if (l && l.seniorId === d.seniorId) {
          if (part) l.confirmed = true;
          if (d.year && (!l.year || part)) l.year = d.year; // anyone can fill a missing year; only the pair can change one
          if (!l.note && d.note) l.note = d.note;
        } else {
          if (l) st.links.splice(st.links.indexOf(l), 1);
          st.links.push({ id: uid('l'), seniorId: d.seniorId, fresherId: d.fresherId, year: d.year, note: d.note, addedBy: s.by, confirmed: part, createdAt: now });
        }
        // A senior has been found / a fresher taken, so the "looking" notes no longer apply
        person(st, d.fresherId).seniorState = '';
        person(st, d.seniorId).freshersState = '';
        break;
      case 'confirm':
        l = link(st, d.linkId); if (!l) throw new Error('That link is no longer in the tree');
        if (s.byId === l.seniorId || s.byId === l.fresherId) l.confirmed = true;
        break;
      case 'dispute': // approving a dispute = agree it is wrong = take the link out
        l = link(st, d.linkId); if (l) st.links.splice(st.links.indexOf(l), 1);
        break;
      case 'remove':
        p = person(st, d.personId); if (!p) throw new Error('That person is no longer in the tree');
        p.photo = ''; p.blurb = ''; p.nickname = ''; delete p.email; delete p.phone; delete p.showContact; p.removed = true;
        break;
      case 'join':
        p = d.personId ? person(st, d.personId) : null;
        if (!p) { p = { id: uid('p'), name: d.name, createdBy: s.by, createdAt: now }; st.people.push(p); }
        // Their email and phone stay on the application itself (the treasurer's register), not on the tree
        p.joinedAt = now;
        break;
      case 'photos':
        batchPhotos(st, d).forEach(function (ph) {
          if (ph.status !== 'pending') return;
          ph.tags = (ph.tags || []).filter(function (id) { return tagReady(st, id, now); });
          ph.status = 'approved'; ph.reviewedAt = now;
        });
        break;
      case 'untag':
        ph = photo(st, d.photoId); if (ph) ph.tags = (ph.tags || []).filter(function (x) { return x !== d.personId; });
        break;
      case 'paid': break; // the name turns black when the register is updated from the bank
      case 'copyreq': break; // the committee asks the person who shared it
      case 'suggest':
        ph = photo(st, d.photoId); if (!ph) throw new Error('That photo is no longer there');
        suggest(st, ph, s, now); break;
      case 'vote':
        ph = photo(st, d.photoId); if (!ph) throw new Error('That photo is no longer there');
        var sg = (ph.suggestions || []).filter(function (x) { return x.id === d.sugId; })[0];
        if (sg) { castVote(sg, s.byId, d.yes); settle(st, ph, sg, now); } // already settled: nothing to do
        break;
      case 'photoinfo':
        ph = photo(st, d.photoId); if (!ph) throw new Error('That photo is no longer there');
        (d.tags || []).forEach(function (id) { if (tagReady(st, id, now) && (ph.tags || []).indexOf(id) < 0) (ph.tags = ph.tags || []).push(id); });
        if (d.others) ph.others = true;
        if (d.year) ph.year = d.year;
        if (d.caption) ph.caption = d.caption;
        if (d.comment) (ph.comments = ph.comments || []).push({ by: s.by, byId: s.byId, text: d.comment, at: now });
        break;
      case 'takedown':
        ph = photo(st, d.photoId); if (ph) { ph.status = 'removed'; ph.reviewedAt = now; }
        break;
      case 'share':
        st.shares = st.shares || [];
        var sh = share(st, d.id);
        var mem = d.members.filter(function (x) { return !!person(st, x) && x !== (sh ? sh.ownerId : s.byId); });
        if (sh) { sh.name = d.name; sh.members = mem; sh.changedAt = now; delete sh.inbox; }
        else st.shares.push({ id: d.id, name: d.name, ownerId: s.byId, members: mem, createdAt: now });
        break;
      case 'move':
        ph = photo(st, d.photoId); if (!ph) throw new Error('That photo is no longer there');
        if (d.shareId && !share(st, d.shareId)) throw new Error('That private album is no longer there');
        if (d.shareId) ph.shareId = d.shareId; else delete ph.shareId;
        break;
      case 'delphoto':
        d.ids.forEach(function (id) { var x = photo(st, id); if (x && x.byId === s.byId && x.shareId) { x.status = 'removed'; x.reviewedAt = now; } });
        break;
    }
    s.status = 'approved'; s.reviewedAt = now;
  }
  var ph;
  function reject(st, id, now, reason) {
    var s = sub(st, id);
    if (!s || s.status !== 'pending') throw new Error('That item has already been dealt with');
    if (s.type === 'photos') batchPhotos(st, s.data).forEach(function (p) {
      if (p.status === 'pending') { p.status = 'rejected'; p.reviewedAt = now; if (reason) p.reason = str(reason, 200); }
    });
    s.status = 'rejected'; s.reviewedAt = now;
    // Turning down a new person also turns down the waiting links that needed them, so nothing is left stuck
    if (s.type === 'person') (st.subs || []).forEach(function (o) {
      if (o.status === 'pending' && o.type === 'link' && (o.data.seniorId === s.data.id || o.data.fresherId === s.data.id) && !person(st, s.data.id)) {
        o.status = 'rejected'; o.reviewedAt = now;
      }
    });
  }
  function hasLevel(st, s, level) { return flags(st, s).some(function (f) { return f.level === level; }); }
  /* What goes straight in, so the committee only has to look at photos and changes to other people's details:
     - adding a new person (yourself or anyone else), unless it has a photo or a look-alike name is already in
     - fixing your own details (not a photo)
     - a senior / fresher link, unless it clashes with what's there (a different senior, a loop) or brings in
       someone who still needs a look
     - "yes, that's right" on a link, and "that's wrong" from the senior or fresher themselves
     Waiting for the committee: photos, changes to someone else's details, removing someone's details,
     "that's wrong" from someone outside the pair, and membership. Returns the ids that went straight in. */
  function cleanFlags(st, s) { return !hasLevel(st, s, 'amber') && !hasLevel(st, s, 'red'); }
  function personOk(st, pid) { // in the tree, or waiting with nothing that needs a look
    if (person(st, pid)) return true;
    var ps = pendingPerson(st, pid);
    return !!ps && !ps.data.photo && cleanFlags(st, ps);
  }
  function autoApprove(st, ids, now) {
    var done = [];
    (ids || []).forEach(function (id) {
      var s = sub(st, id); if (!s || s.status !== 'pending' || !s.byId) return;
      var d = s.data, l, safe = false;
      var inTree = !!person(st, s.byId) || s.byId === (s.type === 'person' ? d.id : '');
      if (s.type === 'person') safe = !d.photo && cleanFlags(st, s) && (inTree || d.id === s.byId);
      // your own details go straight in only from a phone that has entered your personal PIN
      else if (s.type === 'profile') safe = d.personId === s.byId && !!s.verified && !d.photo && !!person(st, d.personId);
      else if (s.type === 'share') safe = !!s.verified; // checked in addSubs: a new album, or the owner changing theirs
      else if (s.type === 'move') safe = !!s.verified && !!d.shareId; // into a private album; making one public waits for the committee
      else if (s.type === 'delphoto') safe = !!s.verified; // checked in addSubs: their own private photos only
      else if (s.type === 'link') safe = inTree && !hasLevel(st, s, 'red') && !hasLevel(st, s, 'amber') && personOk(st, d.seniorId) && personOk(st, d.fresherId);
      else if (s.type === 'confirm') safe = inTree && !!link(st, d.linkId);
      else if (s.type === 'dispute') { l = link(st, d.linkId); safe = !!l && (s.byId === l.seniorId || s.byId === l.fresherId); }
      else if (s.type === 'photoinfo') // tagging yourself, or a comment, from a member in the tree
        safe = !!photo(st, d.photoId) && !!person(st, s.byId) && !d.year && !d.caption && !d.others &&
          ((d.tags || []).length === 0 ? !!d.comment : (d.tags.length === 1 && d.tags[0] === s.byId && !d.comment));
      else if (s.type === 'suggest' || s.type === 'vote') // members check each other; the committee only sees ones from new people
        safe = !!photo(st, d.photoId) && !!person(st, s.byId);
      else if (s.type === 'untag') { var g = photo(st, d.photoId); safe = !!g && s.byId === d.personId && (g.tags || []).indexOf(d.personId) >= 0; }
      if (!safe) return;
      try { approve(st, id, now); s.auto = true; done.push(id); } catch (e) { /* leave it for the committee */ }
    });
    return done;
  }
  // Approve everything waiting that has no red warning, oldest first. Returns how many went in.
  function approveAll(st, now) {
    var n = 0;
    st.subs.filter(function (s) { return s.status === 'pending'; }).forEach(function (s) {
      if (s.status !== 'pending' || hasLevel(st, s, 'red')) return; // may have been approved along with a link
      if (s.type === 'takedown' || s.type === 'copyreq') return; // these need a person to look
      try { approve(st, s.id, now); n++; } catch (e) { /* leave it */ }
    });
    return n;
  }
  // Not for the public archive, but fine to keep: goes to a private folder only the person who shared it (and the committee) sees
  function sendBack(st, ids, now) {
    if (!Array.isArray(ids) || !ids.length || ids.length > 40) throw new Error('Pick the photos to send back');
    var list = ids.map(function (id) {
      var g = photo(st, id);
      if (!g || (g.status !== 'pending' && g.status !== 'approved')) throw new Error('Photo not found');
      if (g.shareId) throw new Error('That photo is already private');
      if (g.credit) throw new Error('That one is from a collection, not a member. Use "remove now" instead');
      if (!person(st, g.byId)) throw new Error('The person who shared it is no longer in the tree');
      return g;
    });
    st.shares = st.shares || [];
    list.forEach(function (g) {
      var box = st.shares.filter(function (x) { return x.inbox && x.ownerId === g.byId; })[0];
      if (!box) { box = { id: uid('a'), name: 'Sent back photos', ownerId: g.byId, members: [], inbox: true, createdAt: now }; st.shares.push(box); }
      g.shareId = box.id; g.status = 'approved'; g.reviewedAt = now;
      g.tags = (g.tags || []).filter(function (id) { return !!person(st, id); });
    });
    return list.length;
  }
  function adminAction(st, req, now) {
    var p;
    switch (req.action) {
      case 'approve': approve(st, req.id, now); break;
      case 'reject': reject(st, req.id, now, req.reason); break;
      case 'editPhoto':
        var g = photo(st, req.id); if (!g) throw new Error('Photo not found');
        var f = cleanPhotoMeta(req.fields, {}); Object.keys(f).forEach(function (k) { g[k] = f[k]; }); break;
      case 'removePhoto':
        g = photo(st, req.id); if (!g) throw new Error('Photo not found');
        g.status = 'removed'; g.reviewedAt = now; break;
      case 'sendBack': return sendBack(st, req.ids, now);
      case 'approveAll': return approveAll(st, now);
      case 'editPerson':
        p = person(st, req.id); if (!p) throw new Error('Person not found');
        var c = cleanProfile(Object.assign({}, req.fields, { photoConsent: true }), {});
        if (req.fields && req.fields.photo === '') c.photo = '';
        if (!c.name) delete c.name;
        applyProfile(p, c); break;
      case 'deletePerson':
        p = person(st, req.id); if (!p) throw new Error('Person not found');
        if (seniorLink(st, p.id) || fresherLinks(st, p.id).length) throw new Error('Take their links out of the tree first');
        st.people.splice(st.people.indexOf(p), 1); break;
      case 'deleteLink':
        var l = link(st, req.id); if (!l) throw new Error('Link not found');
        st.links.splice(st.links.indexOf(l), 1); break;
      default: throw new Error('Unknown action');
    }
  }

  /* ---------- the members list (from the membership register) ----------
     rows: [member no., first name, surname, type, paid to, also known as]; cfg: { year, updated, goalYear, goal }
     The app gets names, black or red, and the year only when paid ahead: never how far behind anyone is. */
  function members(rows, cfg) {
    var year = +cfg.year, goalYear = +cfg.goalYear || 0;
    if (!year) return null;
    var out = { year: year, updated: str(cfg.updated, 40), goalYear: goalYear, goal: +cfg.goal || 0, paid: 0, due: 0, lapsed: 0, goalPaid: 0, list: [] };
    (rows || []).forEach(function (r) {
      var first = str(r[1], 40), sur = str(r[2], 40), type = str(r[3], 20).toLowerCase(), to = +r[4] || 0;
      if (!first && !sur) return;
      // Counted the same way as the register and the treasurer's report: everyone paid for the year
      if (to >= year) out.paid++;
      if (goalYear && to >= goalYear) out.goalPaid++;
      if (type === 'deceased' || type === 'resigned') return;
      var m = { f: first, s: sur };
      if (str(r[5], 60)) m.a = str(r[5], 60);
      if (type === 'honorary') m.h = 1;
      else if (to >= year) { m.ok = 1; if (to > year) m.to = to; }
      else if (to === year - 1) out.due++;
      else out.lapsed++;
      out.list.push(m);
    });
    out.list.sort(function (a, b) { return (a.s + ' ' + a.f).localeCompare(b.s + ' ' + b.f); });
    return out;
  }

  /* ---------- what each kind of user gets to see ---------- */
  function view(st, admin, who) {
    var copy = JSON.parse(JSON.stringify(st));
    copy.photos = copy.photos || []; copy.shares = copy.shares || [];
    // Nobody sees contact details on people in the tree, the committee included (they are in the membership register)
    copy.people.forEach(function (p) { delete p.email; delete p.phone; delete p.showContact; });
    copy.subs.forEach(function (s) { if (s.type !== 'join' && s.data) { delete s.data.email; delete s.data.phone; delete s.data.showContact; } });
    if (admin) {
      copy.photos = copy.photos.filter(function (g) { return g.status !== 'sending'; });
      var reviewed = copy.subs.filter(function (s) { return s.status !== 'pending'; }).slice(-150);
      copy.subs = copy.subs.filter(function (s) { return s.status === 'pending'; }).concat(reviewed);
      copy.subs.forEach(function (s) { if (s.status === 'pending') s.flags = flags(st, s); });
      return copy;
    }
    copy.people.forEach(function (p) { // contact details are for the committee only
      delete p.email; delete p.phone; delete p.showContact;
      delete p.joinedAt;
    });
    delete copy.pinInfo; // when, and from which phone, PINs were set: committee only
    // Who has photos sent back to them (just who, nothing about the photos), so their own phone can tell them to look
    copy.sentBackFor = copy.shares.filter(function (sh) { return sh.inbox && copy.photos.some(function (g) { return g.shareId === sh.id && g.status === 'approved'; }); }).map(function (sh) { return sh.ownerId; });
    // Private albums: only the people in them see them, or their photos (the committee sees everything)
    copy.photos = copy.photos.filter(function (g) { return canSee(st, g, who); });
    copy.shares = copy.shares.filter(function (sh) { return inShare(sh, who); });
    // Members see approved photos only; for "My uploads" they get the status of the others, without the files
    copy.photoStatus = copy.photos.filter(function (g) { return g.status !== 'approved' && g.status !== 'sending'; }).map(function (g) {
      return { id: g.id, byId: g.byId, status: g.status, reason: g.reason || '', kind: g.kind, caption: g.caption || g.name || '', createdAt: g.createdAt };
    });
    copy.photos = copy.photos.filter(function (g) { return g.status === 'approved'; });
    copy.photos.forEach(function (g) { delete g.reason; });
    copy.pending = copy.subs.filter(function (s) { return s.status === 'pending'; }).length; // just a number, for the committee banner
    delete copy.subs;
    return copy;
  }

  /* ---------- likes ----------
     Kept apart from the photos: rows = { photoId: [phone, ...] }, one like per phone. Only the number ever reaches the app.
     wants = { photoId: true (like) or false (take it back) }. Photos this person can't see are skipped. Gives back the ids it dealt with. */
  function setLikes(rows, st, who, phone, wants) {
    phone = String(phone || '');
    if (!/^h_[a-z0-9]{8,30}$/.test(phone)) throw new Error('That like did not come through properly');
    return Object.keys(wants || {}).slice(0, 50).filter(function (id) {
      var g = photo(st, id); if (!g || g.status !== 'approved' || !canSee(st, g, who)) return false;
      var list = (Object.prototype.hasOwnProperty.call(rows, id) ? rows[id] : []).filter(function (x) { return x !== phone; });
      if (wants[id] === true && list.length < 3000) list.push(phone);
      rows[id] = list; return true;
    });
  }
  function addLikes(v, rows) { (v.photos || []).forEach(function (g) { var l = rows[g.id]; if (l && l.length) g.likes = l.length; else delete g.likes; }); return v; }

  /* Documents: PDFs in Drive, one folder per section. The file name says what each one is:
     2016_Longhorns_Newsletter_No3.pdf, 1991-08-03_Longhorns_Foundation-Meeting_Minutes.pdf */
  function docFrom(id, section, file) {
    var base = String(file || "").replace(/\.pdf$/i, ""), m = /^(\d{4})(?:-(\d\d))?(?:-(\d\d))?_(.+)$/.exec(base);
    var d = { id: String(id), section: String(section), year: m ? m[1] : "", date: m && m[3] ? m[1] + "-" + m[2] + "-" + m[3] : "" };
    var rest = (m ? m[4] : base.replace(/^Undated_/i, "")).replace(/^(Longhorns|Vikings)_/i, "");
    var n = /^Newsletter_No(\d+)$/i.exec(rest);
    if (n && d.year) { d.no = +n[1]; d.title = "Newsletter No. " + d.no + ", " + d.year; }
    else d.title = rest.replace(/_/g, ", ").replace(/-/g, " ") || "Document";
    return d;
  }

  return {
    docFrom: docFrom, setLikes: setLikes, addLikes: addLikes,
    uid: uid, empty: empty, norm: norm, similar: similar, nicks: nicks, person: person, link: link, seniorLink: seniorLink,
    fresherLinks: fresherLinks, displayName: displayName, nameOf: nameOf, pendingPerson: pendingPerson, isBelow: isBelow, countBelow: countBelow,
    clean: clean, addSubs: addSubs, flags: flags, approve: approve, reject: reject, adminAction: adminAction, view: view, members: members,
    autoApprove: autoApprove, approveAll: approveAll,
    share: share, inShare: inShare, canSee: canSee, pinProblem: pinProblem,
    photo: photo, decadeOf: decadeOf, SUG_KINDS: SUG_KINDS, cleanPhotoMeta: cleanPhotoMeta, cleanUpload: cleanUpload, addUpload: addUpload, addCollection: addCollection, ALBUMS: ALBUMS,
    MAX_PHOTO: MAX_PHOTO
  };
})();
if (typeof module !== 'undefined') module.exports = Core;
