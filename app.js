(function () {
  var app = document.getElementById('app'), dlg = document.getElementById('dialog');
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var MIN = 60000, TARGET = { 1: 150, 2: 250 }, ADVICE = { 1: 20, 2: 40 };
  var MODES = { full: { parts: [1, 2], mins: 60, name: 'Full mock' }, t1: { parts: [1], mins: 20, name: 'Task 1 only' }, t2: { parts: [2], mins: 40, name: 'Task 2 only' } };
  var ticker, now = null; // now = the attempt being written

  /* ---------- Storage (this browser only) ---------- */
  function load(k, d) { try { return JSON.parse(localStorage.getItem('aw.' + k)) || d; } catch (e) { return d; } }
  function save(k, v) {
    try { localStorage.setItem('aw.' + k, JSON.stringify(v)); return true; }
    catch (e) { toast('This browser could not save. Copy your work somewhere safe.'); return false; }
  }
  var settings = load('settings', { theme: 'bw', size: 'm' });
  function applySettings() { document.documentElement.dataset.theme = settings.theme; document.documentElement.dataset.size = settings.size; }
  applySettings();

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function words(t) { return t.split(/\s+/).filter(function (w) { return /[\p{L}\p{N}]/u.test(w); }).length; }
  function paras(t) { return t.split(/\n+/).filter(function (p) { return p.trim(); }).length; }
  function toast(m) { var t = $('#toast'); t.textContent = m; t.className = 'on'; clearTimeout(toast.t); toast.t = setTimeout(function () { t.className = ''; }, 3200); }
  function day(t) { return new Date(t).toLocaleString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); }
  function ask(html, buttons) { // each button: [label, what it does, is it the main one]
    dlg.innerHTML = html + '<div class="actions">' + buttons.map(function (b, i) { return '<button data-i="' + i + '"' + (b[2] ? ' class="primary"' : '') + '>' + b[0] + '</button>'; }).join('') + '</div>';
    $$('.actions button', dlg).forEach(function (el) { el.onclick = function () { var f = buttons[el.dataset.i][1]; dlg.close(); if (f) f(); }; });
    if (!dlg.open) dlg.showModal();
  }

  function customOf(id) { return load('custom', []).find(function (c) { return c.id === id; }); }
  function allMocks() {
    return MOCKS.map(function (m, i) { m.title = 'Mock ' + (i + 1); return m; }).concat(load('custom', []).map(function (c) {
      return { id: c.id, title: esc(c.title), custom: true,
        t1: c.p1 || c.img ? { kind: 'Your question', prompt: esc(c.p1), ask: SUMMARISE, figure: c.img ? '<img alt="Task 1 figure" src="' + esc(c.img) + '">' : '', points: [] } : null,
        t2: c.p2 ? { kind: 'Your question', topic: esc(c.p2), ask: '', points: [] } : null };
    }));
  }
  function mockOf(id) { return allMocks().find(function (m) { return m.id === id; }); }
  function show(html) { clearInterval(ticker); hideMenu(); app.innerHTML = html; scrollTo(0, 0); }

  /* ---------- Home ---------- */
  function home() {
    now = null;
    var past = load('history', []), done = {};
    past.forEach(function (h) { done[h.mock] = true; });
    show('<main class="page"><h1>Academic Writing mocks</h1><p class="soft">Two tasks, 60 minutes, one clock that does not pause. Write at least 150 words for Task 1 and 250 for Task 2.</p>' +
      '<h2>Choose a mock</h2><ul class="rows">' + allMocks().reverse().map(function (m) {
        return '<li><div class="grow"><b>' + m.title + (done[m.id] ? ' (taken)' : '') + '</b><span class="soft">' +
          [m.t1 && 'Task 1: ' + m.t1.kind, m.t2 && 'Task 2: ' + m.t2.kind].filter(Boolean).join(' · ') + '</span></div><div class="actions">' +
          (m.t1 ? '<button data-go="t1" data-id="' + m.id + '">Task 1 only</button>' : '') + (m.t2 ? '<button data-go="t2" data-id="' + m.id + '">Task 2 only</button>' : '') +
          (m.t1 && m.t2 ? '<button class="primary" data-go="full" data-id="' + m.id + '">Start full mock</button>' : '') +
          (m.custom ? '<button data-drop="' + m.id + '">Delete</button>' : '') + '</div></li>';
      }).join('') + '</ul>' +
      '<details class="form"><summary>Add your own questions</summary><p class="soft">Use questions from your practice book. They stay in this browser.</p>' +
      '<label>Name<input id="c-title" maxlength="60" placeholder="Practice book, Test 2"></label>' +
      '<label>Task 1 question<textarea id="c-p1"></textarea></label><label>Task 1 chart or diagram (image)<input id="c-img" type="file" accept="image/*"></label>' +
      '<label>Task 2 question<textarea id="c-p2"></textarea></label><div class="actions"><button class="primary" id="c-add">Add mock</button></div></details>' +
      '<h2>Your attempts</h2>' + (past.length ? '<ul class="rows">' + past.map(function (h) {
        var b = overall(h);
        return '<li><div class="grow"><b>' + esc(h.title) + ', ' + MODES[h.mode].name.toLowerCase() + '</b><span class="soft">' + day(h.end) + ' · ' +
          MODES[h.mode].parts.map(function (p) { return 'Task ' + p + ': ' + words(h.text[p]) + ' words'; }).join(' · ') + (b ? ' · Self-rated ' + b : '') + '</span></div>' +
          '<div class="actions"><button data-open="' + h.id + '">Review</button><button data-del="' + h.id + '">Delete</button></div></li>';
      }).join('') + '</ul>' : '<p class="soft">Nothing yet. Finished mocks are kept here, in this browser.</p>') +
      '<footer>Independent practice tool with original questions and invented data. Not connected to or endorsed by the organisations that run IELTS.</footer></main>');
    $$('[data-go]').forEach(function (b) { b.onclick = function () { details(b.dataset.id, b.dataset.go); }; });
    $$('[data-open]').forEach(function (b) { b.onclick = function () { review(b.dataset.open); }; });
    $$('[data-del]').forEach(function (b) { b.onclick = function () {
      ask('<h2>Delete this attempt?</h2><p>Your answers will be gone for good.</p>', [['Keep it'], ['Delete', function () { save('history', load('history', []).filter(function (h) { return h.id !== b.dataset.del; })); home(); }, 1]]);
    }; });
    $$('[data-drop]').forEach(function (b) { b.onclick = function () {
      ask('<h2>Delete these questions?</h2><p>Attempts you already made are kept, without the image.</p>', [['Keep them'], ['Delete', function () { save('custom', load('custom', []).filter(function (c) { return c.id !== b.dataset.drop; })); home(); }, 1]]);
    }; });
    $('#c-add').onclick = addCustom;
  }
  function addCustom() {
    var c = { id: 'c' + Date.now(), title: $('#c-title').value.trim() || 'My mock', p1: $('#c-p1').value.trim(), p2: $('#c-p2').value.trim() }, f = $('#c-img').files[0];
    if (!c.p1 && !c.p2 && !f) return toast('Add a Task 1 or Task 2 question first.');
    function store() { if (save('custom', load('custom', []).concat(c))) { home(); toast('Mock added.'); } }
    if (!f) return store();
    var img = new Image();
    img.onload = function () { // shrink it so it fits in browser storage
      var k = Math.min(1, 1200 / img.width, 1600 / img.height), cv = document.createElement('canvas'), x = cv.getContext('2d');
      cv.width = img.width * k; cv.height = img.height * k;
      x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0, cv.width, cv.height);
      c.img = cv.toDataURL('image/jpeg', .85); URL.revokeObjectURL(img.src); store();
    };
    img.onerror = function () { toast('That file could not be read as an image.'); };
    img.src = URL.createObjectURL(f);
  }

  /* ---------- Before the test ---------- */
  function details(id, mode) {
    var who = load('who', { name: '', num: '' });
    show('<main class="card"><header>Confirm your details</header><div><label>Name<input id="w-name" maxlength="60" autocomplete="name" value="' + esc(who.name) + '"></label>' +
      '<label>Candidate number (make one up)<input id="w-num" maxlength="12" value="' + esc(who.num || '012345') + '"></label>' +
      '<div class="actions"><button class="primary" id="ok">My details are correct</button><button id="back">Back</button></div></div></main>');
    $('#back').onclick = home;
    $('#ok').onclick = function () {
      who = { name: $('#w-name').value.trim(), num: $('#w-num').value.trim() };
      save('who', who); instructions(id, mode, who);
    };
  }
  function instructions(id, mode, who) {
    var M = MODES[mode], both = M.parts.length > 1;
    show('<main class="card"><header>Academic Writing</header><div><p><b>Time: ' + (M.mins === 60 ? '1 hour' : M.mins + ' minutes') + '</b></p><h3>Instructions</h3><ul>' +
      '<li>' + (both ? 'Answer <b>both</b> parts. You can move between them at any time.' : 'Answer the question.') + '</li><li>The test clock will show you when there are 10 minutes and 5 minutes remaining.</li>' +
      '<li>Select text in the question and right-click to highlight it or add a note.</li><li>There is no spelling or grammar check.</li></ul><h3>Information</h3><ul>' +
      (both ? '<li>There are two parts. Part 2 contributes twice as much as Part 1 to the Writing score.</li>' : '') +
      '<li>The clock cannot be paused, even if you close this page. Your answers are saved as you type.</li><li>When the time ends, your answers are submitted automatically.</li></ul>' +
      '<div class="actions"><button class="primary" id="go">Start test</button><button id="back">Back</button></div></div></main>');
    $('#back').onclick = home;
    $('#go').onclick = function () {
      var t = Date.now(), c = customOf(id);
      now = { id: 'a' + t, mock: id, title: c ? c.title : mockOf(id).title, mode: mode, who: who, start: t, deadline: t + M.mins * MIN, part: M.parts[0], text: { 1: '', 2: '' }, spent: { 1: 0, 2: 0 }, q: {} };
      save('current', now); exam();
    };
  }

  /* ---------- The test ---------- */
  function questionHTML(m, p) {
    var t = m['t' + p];
    return p === 1 ? '<div class="qtext" data-k="1"><p>' + t.prompt + '</p><p class="ask">' + t.ask + '</p></div>' + (t.figure ? '<div class="figure">' + t.figure + '</div>' : '')
      : '<div class="qtext" data-k="2"><p>Write about the following topic:</p><p class="topic">' + t.topic + '</p>' + (t.ask ? '<p class="ask">' + t.ask + '</p>' : '') +
        '<p>Give reasons for your answer and include any relevant examples from your own knowledge or experience.</p></div>';
  }
  function exam() {
    var m = mockOf(now.mock), parts = MODES[now.mode].parts;
    show('<div class="exam"><header class="top"><div class="who">' + esc([now.who.name, now.who.num].filter(Boolean).join(' – ')) + '</div><button class="clock" id="clock" title="Click to hide or show the time"></button>' +
      '<div class="tools"><button id="help">Help</button><button id="set">Settings</button><button id="full">Full screen</button></div></header>' +
      '<div class="rubric" id="rubric"></div><div class="split">' +
      parts.map(function (p) { return '<div class="q" data-p="' + p + '" tabindex="0" role="region" aria-label="Question for Part ' + p + '">' + questionHTML(m, p) + '</div>'; }).join('') +
      '<div class="divider" role="separator" tabindex="0" aria-orientation="vertical" aria-label="Resize panels"></div><div class="a">' +
      parts.map(function (p) { return '<textarea data-p="' + p + '" aria-label="Your answer for Part ' + p + '" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off" data-gramm="false" data-gramm_editor="false" data-enable-grammarly="false"></textarea>'; }).join('') +
      '<div class="count" id="count"></div></div></div><nav class="nav">' + parts.map(function (p) { return '<button class="part" data-p="' + p + '">Part ' + p + '<span></span></button>'; }).join('') +
      '<button class="primary" id="finish">Finish test</button></nav></div>');
    $$('.qtext').forEach(function (q) { if (now.q[q.dataset.k]) q.innerHTML = now.q[q.dataset.k]; });
    $$('textarea', app).forEach(function (t) {
      t.value = now.text[t.dataset.p];
      t.oninput = function () { now.text[t.dataset.p] = t.value; save('current', now); counts(); };
    });
    $$('.part').forEach(function (b) { b.onclick = function () { go(+b.dataset.p); }; });
    $('#finish').onclick = function () {
      var low = parts.filter(function (p) { return words(now.text[p]) < TARGET[p]; });
      ask('<h2>Finish the test?</h2><p>You cannot change your answers after this.' + low.map(function (p) { return ' Part ' + p + ' has ' + words(now.text[p]) + ' of ' + TARGET[p] + ' words.'; }).join('') + '</p><p class="soft">In the real test you stay until the time ends, so use what is left to check your work.</p>',
        [['Finish test', function () { submit(false); }], ['Keep writing', null, 1]]);
    };
    $('#help').onclick = function () { ask('<h2>Help</h2><ul><li>Use the Part buttons at the bottom to change task.</li><li>Drag the bar between the panels to resize them.</li><li>Select question text, then right-click to highlight it or add a note. Click a highlight to change it.</li><li>Click the clock to hide or show the time.</li><li>Cut, copy, paste and undo work with Ctrl + X, C, V and Z.</li></ul>', [['Close', null, 1]]); };
    $('#set').onclick = settingsBox;
    $('#full').onclick = function () {
      if (document.fullscreenElement) return document.exitFullscreen();
      var r = document.documentElement.requestFullscreen && document.documentElement.requestFullscreen();
      if (r) r.catch(function () { toast('Full screen is not available here.'); }); else toast('Full screen is not available here.');
    };
    $('#clock').onclick = function () { now.hide = !now.hide; tick(); };
    divider(); highlights(); go(now.part);
    now.last = Math.min(Date.now(), now.deadline); tick();
    if (now) ticker = setInterval(tick, 500); // the time may already be up after a reload
  }
  function go(p) {
    now.part = p; save('current', now); hideMenu();
    $$('.q,.a textarea').forEach(function (e) { e.hidden = +e.dataset.p !== p; });
    $$('.part').forEach(function (b) { b.setAttribute('aria-current', +b.dataset.p === p); });
    $('#rubric').innerHTML = '<b>Part ' + p + '</b><br>You should spend about ' + ADVICE[p] + ' minutes on this task. Write at least ' + TARGET[p] + ' words.';
    counts(); $('.a textarea[data-p="' + p + '"]').focus();
  }
  function counts() {
    $('#count').textContent = 'Words: ' + words(now.text[now.part]);
    $$('.part').forEach(function (b) { $('span', b).textContent = words(now.text[b.dataset.p]) + ' words'; });
  }
  function tick() {
    var t = Date.now(), left = now.deadline - t, c = $('#clock'), mins = Math.ceil(left / MIN);
    now.spent[now.part] += Math.max(0, Math.min(t, now.deadline) - now.last); now.last = t;
    if (left <= 0) return submit(true);
    if (t - (tick.saved || 0) > 5000) { tick.saved = t; save('current', now); }
    c.textContent = now.hide && mins > 5 ? 'Time hidden' : left < MIN ? 'Less than 1 minute left' : mins + (mins === 1 ? ' minute' : ' minutes') + ' left';
    var stage = left <= 5 * MIN ? 5 : left <= 10 * MIN ? 10 : 0;
    c.classList.toggle('warn', !!stage);
    if (stage && now.stage !== stage) { now.stage = stage; c.classList.remove('flash'); void c.offsetWidth; c.classList.add('flash'); }
  }
  function submit(auto) {
    clearInterval(ticker);
    if (dlg.open) dlg.close();
    var a = now, c = customOf(a.mock), h = { id: a.id, mock: a.mock, title: a.title, mode: a.mode, start: a.start, end: Math.min(Date.now(), a.deadline), text: a.text, spent: a.spent, checks: {}, rate: {} };
    if (c) h.own = { p1: c.p1, p2: c.p2 }; // so it can be reviewed even if the questions are deleted
    if (!save('history', [h].concat(load('history', [])))) {
      ask('<h2>Could not save this attempt</h2><p>Browser storage is full. Copy your answers now, then delete old attempts.</p><textarea readonly>' + esc(a.text[1] + '\n\n' + a.text[2]) + '</textarea>', [['Close', home, 1]]);
      return;
    }
    localStorage.removeItem('aw.current'); now = null;
    if (document.fullscreenElement) document.exitFullscreen();
    show('<main class="card"><header>' + (auto ? 'Your time has ended' : 'Test finished') + '</header><div><p>Your answers have been saved. Take a short break before you review them. Mistakes are easier to spot with fresh eyes.</p><div class="actions"><button class="primary" id="rv">Review my answers</button><button id="hm">All mocks</button></div></div></main>');
    $('#rv').onclick = function () { review(h.id); };
    $('#hm').onclick = home;
  }
  function settingsBox() {
    function sel(id, opts, v) { return '<select id="' + id + '">' + opts.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; }
    ask('<h2>Settings</h2><label>Text size' + sel('s-size', [['m', 'Regular'], ['l', 'Large'], ['xl', 'Extra large']], settings.size) + '</label><label>Colours' +
      sel('s-theme', [['bw', 'Black on white'], ['wb', 'White on black'], ['yb', 'Yellow on black']], settings.theme) + '</label>', [['Done', null, 1]]);
    $('#s-size').onchange = $('#s-theme').onchange = function () { settings = { size: $('#s-size').value, theme: $('#s-theme').value }; save('settings', settings); applySettings(); };
  }
  function divider() {
    var d = $('.divider'), s = $('.split'), w = 50;
    function put(v) { w = Math.max(25, Math.min(72, v)); $$('.q').forEach(function (q) { q.style.width = w + '%'; }); }
    d.onpointerdown = function (e) { d.setPointerCapture(e.pointerId); e.preventDefault(); };
    d.onpointermove = function (e) { if (d.hasPointerCapture(e.pointerId)) { var r = s.getBoundingClientRect(); put((e.clientX - r.left) / r.width * 100); } };
    d.onkeydown = function (e) { if (e.key === 'ArrowLeft') put(w - 3); if (e.key === 'ArrowRight') put(w + 3); };
  }

  /* ---------- Highlights and notes ---------- */
  function hideMenu() { var m = $('#menu'); if (m) m.remove(); }
  function menu(x, y, items) {
    hideMenu();
    var m = document.createElement('div'); m.id = 'menu';
    items.forEach(function (i) {
      var b = document.createElement('button'); b.textContent = i[0];
      b.onmousedown = function (e) { e.preventDefault(); };
      b.onclick = function () { hideMenu(); i[1](); };
      m.appendChild(b);
    });
    document.body.appendChild(m);
    m.style.left = Math.max(4, Math.min(x, innerWidth - m.offsetWidth - 8)) + 'px';
    m.style.top = Math.max(4, Math.min(y, innerHeight - m.offsetHeight - 8)) + 'px';
  }
  function keep(q) { now.q[q.dataset.k] = q.innerHTML; save('current', now); }
  function clearMarks(q, id) {
    $$('mark', q).forEach(function (k) { if (!id || k.dataset.g === id) k.replaceWith.apply(k, Array.prototype.slice.call(k.childNodes)); });
    q.normalize(); keep(q);
  }
  function wrap(q, r) {
    var id = 'g' + Date.now(), w = document.createTreeWalker(q, NodeFilter.SHOW_TEXT), list = [], n;
    while ((n = w.nextNode())) if (r.intersectsNode(n)) list.push([n, n === r.startContainer ? r.startOffset : 0, n === r.endContainer ? r.endOffset : n.length]);
    list.forEach(function (x) {
      if (x[2] <= x[1]) return;
      var t = x[0].splitText(x[1]); t.splitText(x[2] - x[1]);
      var k = document.createElement('mark'); k.dataset.g = id; t.replaceWith(k); k.appendChild(t);
    });
    getSelection().removeAllRanges(); keep(q);
    return id;
  }
  function note(q, id) {
    var ks = $$('mark', q).filter(function (k) { return k.dataset.g === id; });
    if (!ks.length) return;
    ask('<h2>Note</h2><textarea id="nt" aria-label="Note"></textarea>', [['Remove', function () { clearMarks(q, id); }], ['Save', function () {
      var v = $('#nt').value.trim();
      ks.forEach(function (k) { k.title = v; k.classList.toggle('note', !!v); });
      keep(q);
    }, 1]]);
    $('#nt').value = ks[0].title; $('#nt').focus();
  }
  function highlights() {
    $$('.qtext').forEach(function (q) {
      function edit(k) { return [['Edit note', function () { note(q, k.dataset.g); }], ['Clear', function () { clearMarks(q, k.dataset.g); }]]; }
      q.oncontextmenu = function (e) {
        e.preventDefault();
        var s = getSelection(), r = s.rangeCount && !s.isCollapsed && s.getRangeAt(0), k = e.target.closest('mark'), items = [];
        if (r && q.contains(r.commonAncestorContainer)) items.push(['Highlight', function () { wrap(q, r); }], ['Note', function () { note(q, wrap(q, r)); }]);
        if (k) items = items.concat(edit(k));
        if ($('mark', q)) items.push(['Clear all', function () { clearMarks(q); }]);
        if (items.length) menu(e.clientX, e.clientY, items); else hideMenu();
      };
      q.onclick = function (e) { var k = e.target.closest('mark'); if (k && getSelection().isCollapsed) menu(e.clientX, e.clientY, edit(k)); };
    });
  }
  document.addEventListener('mousedown', function (e) { if (!e.target.closest('#menu')) hideMenu(); });

  /* ---------- Review ---------- */
  var SHARED = [['Coherence and Cohesion', 'Logical paragraphs, clear progression, linking that feels natural.'], ['Lexical Resource', 'Range and accuracy of vocabulary and spelling.'], ['Grammatical Range and Accuracy', 'Variety of structures, and how many sentences are error-free.']];
  var CRITERIA = {
    1: [['Task Achievement', 'Clear overview, the key features chosen, figures accurate.']].concat(SHARED),
    2: [['Task Response', 'Every part answered, a clear position, ideas developed.']].concat(SHARED)
  };
  function taskBand(h, p) { var r = h.rate[p] || []; return [0, 1, 2, 3].every(function (i) { return r[i]; }) ? (r[0] + r[1] + r[2] + r[3]) / 4 : 0; }
  function overall(h) {
    var ps = MODES[h.mode].parts, b = ps.map(function (p) { return taskBand(h, p); });
    if (b.some(function (x) { return !x; })) return '';
    return (Math.round((ps.length > 1 ? (b[0] + 2 * b[1]) / 3 : b[0]) * 2) / 2).toFixed(1);
  }
  function plain(html) { var d = document.createElement('div'); d.innerHTML = html; return d.textContent; }
  function spentText(ms) { var s = Math.round(ms / 1000); return Math.floor(s / 60) + ' min ' + s % 60 + ' s'; }
  function remarks(p, text) {
    var n = words(text), out = [], count = {}, short = TARGET[p] - n, ps = paras(text);
    if (!n) return ['<span class="bad">No answer was written.</span>'];
    if (short > 0) out.push('<span class="bad">' + short + ' words under the minimum. This will cost marks.</span>');
    if (p === 1 && n > 230) out.push('Long for Task 1. The time may be better spent on Task 2.');
    if (ps < (p === 1 ? 3 : 4)) out.push('Only ' + ps + ' paragraph' + (ps === 1 ? '' : 's') + '. Most strong answers have ' + (p === 1 ? '3 or 4' : '4 or 5') + '.');
    if (p === 1 && !/\b(overall|in general|generally|it is clear|it can be seen|in summary|to summari[sz]e)\b/i.test(text)) out.push('No overview phrase found. Check that you summarise the main trend or change.');
    (text.toLowerCase().match(/[a-z]{5,}/g) || []).forEach(function (w) { count[w] = (count[w] || 0) + 1; });
    var rep = Object.keys(count).filter(function (w) { return count[w] >= 5 && !/^(there|their|these|those|which|would|should|could|about|other|people|because|between)$/.test(w); })
      .sort(function (a, b) { return count[b] - count[a]; }).slice(0, 5);
    if (rep.length) out.push('Words you repeat most: ' + rep.map(function (w) { return w + ' (' + count[w] + ')'; }).join(', ') + '.');
    return out.length ? out : ['Length and paragraphing look fine.'];
  }
  function review(id) {
    var all = load('history', []), h = all.find(function (x) { return x.id === id; }), parts = MODES[h.mode].parts, m = mockOf(h.mock);
    if (!m) m = { t1: { prompt: esc(h.own ? h.own.p1 : ''), ask: SUMMARISE, points: [] }, t2: { topic: esc(h.own ? h.own.p2 : ''), ask: '', points: [] } };
    function store() {
      save('history', all);
      var b = overall(h);
      $('#band').innerHTML = b ? '<p><span class="band">' + b + '</span> your own estimate' + (parts.length > 1 ? ', with Task 2 counting twice as much as Task 1' : '') + '</p>' : '<p class="soft">Rate every criterion above to see your estimated band.</p>';
    }
    show('<main class="page review"><button class="link" id="hm">All mocks</button><h1>' + esc(h.title) + ', ' + MODES[h.mode].name.toLowerCase() + '</h1><p class="soft">' + day(h.end) + '</p>' +
      '<div class="actions copybar"><button class="primary" id="copy">Copy for feedback</button><button id="dl">Download answers</button></div>' +
      '<p class="soft">“Copy for feedback” copies your questions, answers and a marking request. Paste it to a teacher or an AI assistant.</p>' +
      parts.map(function (p) {
        var t = m['t' + p], r = h.rate[p] || [], ck = h.checks[p] || [];
        return '<section><h2>Task ' + p + '</h2><div class="facts"><span><b>' + words(h.text[p]) + '</b>words</span><span><b>' + paras(h.text[p]) + '</b>paragraph' + (paras(h.text[p]) === 1 ? '' : 's') + '</span><span><b>' + spentText(h.spent[p]) + '</b>of about ' + ADVICE[p] + ' min</span></div>' +
          '<ul>' + remarks(p, h.text[p]).map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' +
          '<details><summary>Show the question</summary>' + questionHTML(m, p) + (t.rows && !t.isTable ? '<h3>The numbers</h3>' + tableHTML(t.rows) : '') + '</details>' +
          '<h3>Your answer</h3><div class="answer">' + (esc(h.text[p]) || '<span class="soft">Blank</span>') + '</div>' +
          (t.points.length ? '<h3>Did your answer do this?</h3><ul class="checks">' + t.points.map(function (x, i) { return '<li><label><input type="checkbox" data-c="' + p + ',' + i + '"' + (ck[i] ? ' checked' : '') + '><span>' + x + '</span></label></li>'; }).join('') + '</ul>' : '') +
          '<h3>Rate yourself</h3>' + CRITERIA[p].map(function (c, i) {
            var o = '<option value="">Band</option>';
            for (var b = 9; b >= 1; b--) o += '<option' + (r[i] === b ? ' selected' : '') + '>' + b + '</option>';
            return '<label class="crit"><span>' + c[0] + '<small>' + c[1] + '</small></span><select data-r="' + p + ',' + i + '">' + o + '</select></label>';
          }).join('') + '</section>';
      }).join('') + '<section><h2>Estimated band</h2><div id="band"></div></section></main>');
    $('#hm').onclick = home;
    $$('[data-c]').forEach(function (e) { e.onchange = function () { var k = e.dataset.c.split(','); (h.checks[k[0]] = h.checks[k[0]] || [])[k[1]] = e.checked; store(); }; });
    $$('[data-r]').forEach(function (e) { e.onchange = function () { var k = e.dataset.r.split(','); (h.rate[k[0]] = h.rate[k[0]] || [])[k[1]] = +e.value || 0; store(); }; });
    store();
    var body = parts.map(function (p) {
      var t = m['t' + p], info = '';
      if (p === 1) info = '\n\n' + (t.rows ? 'Data in the figure:\n' + t.rows.map(function (r) { return r.join(' | '); }).join('\n') : t.desc ? 'The figure shows: ' + t.desc : '(The figure is an image, attached separately.)');
      return 'TASK ' + p + ' QUESTION\n' + plain(p === 1 ? t.prompt + ' ' + t.ask : t.topic + ' ' + t.ask) + info + '\n\nTASK ' + p + ' ANSWER (' + words(h.text[p]) + ' words)\n' + (h.text[p] || '(blank)');
    }).join('\n\n----------\n\n');
    $('#dl').onclick = function () {
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'text/plain;charset=utf-8' }));
      a.download = 'writing-' + new Date(h.end).toISOString().slice(0, 10) + '.txt'; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    };
    $('#copy').onclick = function () {
      var text = 'Please mark my IELTS Academic Writing practice strictly, as an examiner would. For each task, give a band for each of the four criteria (Task Achievement or Task Response, Coherence and Cohesion, Lexical Resource, Grammatical Range and Accuracy) with a reason and a quote from my answer. Then list my errors with corrections, and the three changes that would raise my score most.' + (parts.length > 1 ? ' Finish with an overall Writing band, counting Task 2 twice as much as Task 1.' : '') + '\n\n' + body;
      function manual() { ask('<h2>Copy this text</h2><textarea id="cp" readonly>' + esc(text) + '</textarea>', [['Close', null, 1]]); $('#cp').select(); }
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('Copied. Paste it wherever you want feedback.'); }, manual); else manual();
    };
  }

  /* ---------- Start, or carry on with a test that was interrupted ---------- */
  now = load('current', null);
  if (now && mockOf(now.mock)) exam(); else home();
})();
