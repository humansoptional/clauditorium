(function () {
  "use strict";
  var E = window.Engine, EX = window.EXAMS, QS = window.QUESTIONS, CARDS = window.CARDS, KEY = "clauditorium.v1", BEAT = "clauditorium.beat", DAY = 864e5, IDLE = 3e5, GAP = 3e4;
  var byId = {}; QS.forEach(function (q) { byId[q.id] = q; });
  var $ = function (s) { return document.querySelector(s); };
  var app = $("#app"), tick = null, deck = null, installEvt = null, swReg = null, updateReady = false, memoryOnly = false, lastBeat = 0, lastInput = Date.now();

  // ---------- saved data ----------
  function clean(d) { // also used on imported backups, so never trust the shape
    d = d && typeof d === "object" ? d : {};
    var o = { exam: EX[d.exam] ? d.exam : "AF", theme: ["light", "dark"].indexOf(d.theme) >= 0 ? d.theme : "auto", q: {}, c: {}, dates: {}, hist: [], active: null, prac: null, backup: Math.min(Date.now(), +d.backup || 0), snooze: Math.min(Date.now() + 3 * DAY, +d.snooze || 0) };
    Object.keys(d.q || {}).forEach(function (k) { if (byId[k]) o.q[k] = { n: +d.q[k].n || 0, ok: d.q[k].ok ? 1 : 0 }; });
    CARDS.concat(QS).forEach(function (c) { var x = (d.c || {})[c.id]; if (x) o.c[c.id] = { b: Math.min(5, Math.max(0, +x.b || 0)), due: +x.due || 0 }; });
    Object.keys(EX).forEach(function (k) { var v = (d.dates || {})[k]; if (/^\d{4}-\d\d-\d\d$/.test(v)) o.dates[k] = v; });
    var okItems = function (a) {
      return Array.isArray(a) && a.length > 0 && a.every(function (i) {
        var q = i && byId[i.id]; if (!q || !Array.isArray(i.o) || !Array.isArray(i.a)) return false;
        var n = q.r.length + q.w.length;
        return i.o.length === n && i.o.slice().sort().every(function (v, j) { return v === j; }) && i.a.every(function (v) { return Number.isInteger(v) && v >= 0 && v < n; });
      });
    };
    var item = function (i) { return { id: i.id, o: i.o, a: i.a, f: !!i.f, u: !!i.u }; };
    var fits = function (k, items) { return EX[k] && okItems(items) && items.every(function (i) { return E.domainOf(byId[i.id], k); }); };
    (Array.isArray(d.hist) ? d.hist : []).forEach(function (h) { if (h && fits(h.k, h.items)) o.hist.push({ k: h.k, at: +h.at || 0, used: +h.used || 0, late: !!h.late, set: +h.set || 0, items: h.items.map(item) }); });
    if (d.active && fits(d.active.k, d.active.items)) o.active = { k: d.active.k, start: +d.active.start || 0, end: +d.active.end || 0, left: Math.max(0, +d.active.left || 0), why: d.active.why === "idle" || d.active.why === "left" ? d.active.why : "", set: +d.active.set || 0, i: Math.min(d.active.items.length - 1, Math.max(0, +d.active.i || 0)), items: d.active.items.map(item) };
    if (d.prac && fits(d.prac.k, d.prac.items)) o.prac = { k: d.prac.k, i: Math.min(d.prac.items.length, Math.max(0, +d.prac.i || 0)), right: +d.prac.right || 0, done: !!d.prac.done, items: d.prac.items.map(item) };
    return o;
  }
  var S;
  try { S = clean(JSON.parse(localStorage.getItem(KEY) || "{}")); } catch (e) { S = clean({}); }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(S)); }
    catch (e) { if (!memoryOnly) { memoryOnly = true; toast("Progress can't be saved in this browser"); } }
  }

  // ---------- exam clock ----------
  // A small time stamp, apart from the main data, shows when the exam was last on screen. If the browser was closed or asleep, the clock stops there.
  function beat() { lastBeat = Date.now(); try { localStorage.setItem(BEAT, lastBeat); } catch (e) { /* storage unavailable */ } }
  function lastSeen() { var b = 0; try { b = +localStorage.getItem(BEAT) || 0; } catch (e) { /* storage unavailable */ } return Math.max(b, lastBeat); }
  function running() { return !!S.active && !S.active.left; }
  function halt(why, at) { // stop the clock and save; false if the time had already run out
    var A = S.active, l = A.end - (at || Date.now()); if (l <= 0) return false;
    A.left = l; A.why = why; save(); if ($("#dlg").open) $("#dlg").close(); return true;
  }
  function catchUp() { // returns true if the exam was on screen until a while ago, and is now paused from that moment
    if (!running()) return false;
    var at = lastSeen(); return at >= S.active.start && Date.now() - at > GAP && halt("left", at);
  }
  function minutes(k, n) { return n === EX[k].items ? EX[k].minutes : Math.round(n * EX[k].minutes / EX[k].items); }
  function begin(k, items, set) {
    var now = Date.now(); S.active = { k: k, start: now, end: now + minutes(k, items.length) * 6e4, left: 0, why: "", set: set, i: 0, items: items };
    lastInput = now; beat(); save(); go("#/run");
  }
  function again(k, items, set) { begin(k, E.seat(k, EX[k], items.map(function (i) { return byId[i.id]; })), set); }
  function kind(k, n, set) { return (n === EX[k].items ? "Full mock" : n === EX[k].items / 2 ? "Half mock" : "Quick check") + (set ? ", set " + set : ""); }

  // ---------- helpers ----------
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function md(s) { return esc(s).replace(/`([^`]+)`/g, "<code>$1</code>"); }
  function toast(m) { var t = $("#toast"); t.textContent = m; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(function () { t.classList.remove("on"); }, 2600); }
  function clock(ms) { var s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); s %= 60; return (h ? h + ":" : "") + String(m).padStart(2, "0") + ":" + String(s).padStart(2, "0"); }
  function pct(a, b) { return b ? Math.round(100 * a / b) : 0; }
  function pool(k, d) { return QS.filter(function (q) { return E.inDomain(q, k, d); }); }
  function mastery(k, d) { var p = pool(k, d), ok = p.filter(function (q) { return (S.q[q.id] || {}).ok; }).length; return { ok: ok, n: p.length, seen: p.filter(function (q) { return S.q[q.id]; }).length, pct: pct(ok, p.length) }; }
  function mark(q, ok) { var s = S.q[q.id] || (S.q[q.id] = { n: 0, ok: 0 }); s.n++; s.ok = ok ? 1 : 0; }
  function bar(p, label) { return '<div class="bar" role="img" aria-label="' + esc(label) + '"><i style="width:' + p + '%"></i></div>'; }
  function go(h) { if (location.hash === h) render(); else location.hash = h; }
  function ask(title, body, yes, no, fn, danger) {
    var d = $("#dlg");
    d.innerHTML = "<h2>" + esc(title) + "</h2><p>" + esc(body) + '</p><div class="row end"><button class="btn" value="n">' + esc(no) + '</button><button class="btn ' + (danger ? "danger" : "main") + '" value="y">' + esc(yes) + "</button></div>";
    d.querySelectorAll("button").forEach(function (b) { b.onclick = function () { d.close(); if (b.value === "y") fn(); }; });
    d.showModal();
  }
  function picker(route) {
    return '<div class="tabs" role="group" aria-label="Certification">' + Object.keys(EX).map(function (k) {
      return '<button data-act="exam" data-k="' + k + '" data-r="' + route + '" aria-pressed="' + (S.exam === k) + '">' + EX[k].code + "</button>";
    }).join("") + '</div><p class="sub"><b>' + EX[S.exam].name + ", " + EX[S.exam].level + "</b> · guide " + EX[S.exam].guide + "</p>";
  }

  // ---------- pages ----------
  function resumeCard() {
    var A = S.active; if (!A) return "";
    return '<a class="card resume" href="#/run" data-act="resume"><b>' + (A.left ? "Exam paused" : "Exam in progress") + "</b><span>" + EX[A.k].code + " · " + A.items.filter(function (i) { return i.a.length; }).length + " of " + A.items.length + " answered · " + (A.left ? clock(A.left) + " left" : "the clock is still running") + "</span><span class=go>Resume</span></a>";
  }
  function pausedPage() {
    var A = S.active;
    return '<div class="card center"><h1>Exam paused</h1><p class="big">' + clock(A.left) + "</p><p>" + EX[A.k].code + " · " + kind(A.k, A.items.length, A.set) + " · question " + (A.i + 1) + " of " + A.items.length + "</p>" + (A.why ? "<p><b>" + (A.why === "idle" ? "Paused after 5 minutes without activity." : "Paused because you left the exam.") + "</b></p>" : "") + '<p>The clock has stopped and your answers are saved. You can close the page and come back later in this browser.</p><div class="row mid"><button class="btn main" data-act="resume">Resume exam</button><a class="btn" href="#/">Home</a></div><hr><div class="row mid"><button class="btn" data-act="restart">Start over</button><button class="btn danger" data-act="discard">Discard exam</button></div></div>';
  }
  function isIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1); }
  function unsaved() { return S.hist.filter(function (h) { return h.at > S.backup; }); }
  function lastBackup() { return S.backup ? "Last backup: " + new Date(S.backup).toLocaleDateString() : "No backup yet"; }
  function backupReminder() { // three results, or one that is three days old, without a backup
    var u = unsaved(), now = Date.now();
    if (now < S.snooze || !(u.length >= 3 || u.some(function (h) { return now - h.at > 3 * DAY; }))) return "";
    return '<section class="card remind" id="remind"><h2>Back up your progress</h2><p>' + (u.length === 1 ? "1 exam result is" : u.length + " exam results are") + " saved only on this device. " + lastBackup() + '.</p><div class="row"><button class="btn main" data-act="export">Save backup</button><button class="btn" data-act="snooze">Not now</button></div></section>';
  }
  function iosHelp() {
    if (!isIOS() || navigator.standalone) return "";
    return '<details class="card" id="ios"><summary><b>Add this app to your Home Screen</b></summary><ol><li>Open this page in <b>Safari</b>. A link opened inside another app may not show the option.</li><li>Tap <b>Share</b> (a square with an arrow pointing up). If you don\'t see it, tap the <b>•••</b> button by the address bar, then <b>Share</b>.</li><li>Scroll down the list and tap <b>Add to Home Screen</b>. If it is missing, tap <b>More</b> or <b>Edit Actions</b> and look there.</li><li>Tap <b>Add</b>.</li></ol><p class="sub">The Home Screen app keeps its own progress. To bring yours along, use Save backup and Restore backup on the Progress page.</p></details>';
  }
  function home() {
    var today = new Date(); today.setHours(0, 0, 0, 0);
    return '<section class="hero"><h1>Take your seat.</h1><p>Practice exams, flashcards and study notes for all five Claude certifications.</p></section>' +
      backupReminder() + iosHelp() + resumeCard() +
      (S.prac && S.prac.i < S.prac.items.length ? '<a class="card resume" href="#/practice"><b>Practice set in progress</b><span>' + EX[S.prac.k].code + " · question " + (S.prac.i + 1) + " of " + S.prac.items.length + "</span><span class=go>Continue</span></a>" : "") +
      Object.keys(EX).map(function (k) {
        var e = EX[k], m = mastery(k, 0), dt = S.dates[k], days = dt ? Math.round((new Date(dt + "T00:00:00") - today) / DAY) : null;
        var best = S.hist.filter(function (h) { return h.k === k; }).reduce(function (a, h) { return Math.max(a, E.grade(k, EX[k], h.items, byId).score); }, 0);
        return '<article class="card"><div class="split"><div><h2>' + e.name + " <small>" + e.level + "</small></h2><p class=sub>" + e.code + " · " + e.items + " questions · " + e.minutes + " min</p></div>" +
          (days === null ? "" : '<div class="days"><b>' + (days < 0 ? "✓" : days) + "</b><span>" + (days < 0 ? "date passed" : days === 1 ? "day to go" : "days to go") + "</span></div>") + "</div>" +
          bar(m.pct, m.pct + "% mastered") + '<p class="sub">' + m.ok + " of " + m.n + " questions mastered" + (best ? " · best mock " + best : "") + "</p>" +
          '<div class="row"><button class="btn main" data-act="exam" data-k="' + k + '" data-r="learn">Study</button><button class="btn" data-act="exam" data-k="' + k + '" data-r="exam">Mock exam</button>' +
          '<label class="date">Exam date <input type="date" data-date="' + k + '" value="' + (dt || "") + '"></label></div></article>';
      }).join("") + '<p class="fine">Your progress saves automatically in this browser, so you can close the page and come back. <button class="link" data-act="reset">Clear all progress</button></p><p class="fine">Independent study aid. Not affiliated with or endorsed by Anthropic or Pearson. Questions are original and are not real exam items.</p>';
  }
  function learn() {
    var e = EX[S.exam];
    return "<h1>Learn</h1>" + picker("learn") + '<div class="row"><a class="btn main" href="#/cards/c/0">Concept cards</a><a class="btn" href="#/cards/q/0">Question cards</a></div>' +
      "<p>" + esc(e.who) + "</p>" + e.d.map(function (d, i) {
        var m = mastery(S.exam, i + 1);
        return '<details class="card"' + (i ? "" : " open") + "><summary><span><b>" + esc(d[0]) + "</b><small>" + d[1] + "% of the exam · " + m.pct + "% mastered</small></span></summary><ul>" +
          d[3].map(function (n) { return "<li>" + md(n) + "</li>"; }).join("") + '</ul><div class="row"><a class="btn" href="#/cards/c/' + (i + 1) + '">Cards</a><button class="btn" data-act="practice" data-d="' + (i + 1) + '">Practice</button></div><p class="sub">Official reading: ' +
          d[4].map(function (l) { var x = window.LINKS[l]; return '<a target="_blank" rel="noopener noreferrer" href="' + x[1] + '">' + esc(x[0]) + "</a>"; }).join(" · ") + "</p></details>";
      }).join("");
  }
  function cardsPage(kind, d) {
    var sig = S.exam + kind + d;
    if (!deck || deck.sig !== sig) {
      var all = (kind === "c" ? CARDS : QS).filter(function (c) { return E.inDomain(c, S.exam, d); }), now = Date.now();
      var due = all.filter(function (c) { return !S.c[c.id] || S.c[c.id].due <= now; });
      deck = { sig: sig, list: E.shuffle(due), i: 0, flip: false, total: all.length };
    }
    var name = d ? EX[S.exam].d[d - 1][0] : "All domains", head = '<a class="back" href="#/learn">Learn</a><h1>' + (kind === "c" ? "Concept cards" : "Question cards") + '</h1><p class="sub">' + EX[S.exam].code + " · " + esc(name) + "</p>";
    var c = deck.list[deck.i];
    if (!c) return head + '<div class="card center"><h2>' + (deck.list.length ? "Deck finished" : "Nothing due right now") + "</h2><p>" + (deck.total ? "Cards come back when they are due: the better you know one, the longer it waits." : "No cards for this domain yet.") + '</p><div class="row mid"><button class="btn main" data-act="again-deck">Go through all ' + deck.total + '</button><a class="btn" href="#/learn">Back to Learn</a></div></div>';
    var front = kind === "c" ? c.front : c.q, back = kind === "c" ? "<p class=ans>" + md(c.back) + "</p>" : c.r.map(function (r) { return "<p class=ans>" + md(r) + "</p>"; }).join("") + "<p>" + md(c.why) + "</p>" + (c.note ? '<div class="note">' + unsure(c) + "<b>Less certain answer</b><p>" + md(c.note) + "</p></div>" : "");
    return head + '<p class="sub">Card ' + (deck.i + 1) + " of " + deck.list.length + "</p>" + bar(pct(deck.i, deck.list.length), "Deck progress") +
      '<div class="card flash"><h2>' + md(front) + "</h2>" + (deck.flip ? "<hr>" + back + '<div class="ex"><b>Example</b><p>' + md(c.ex) + "</p></div>" : "") + "</div>" +
      (deck.flip ? '<div class="row three"><button class="btn" data-act="rate" data-v="0">Again</button><button class="btn" data-act="rate" data-v="1">Got it</button><button class="btn" data-act="rate" data-v="2">Easy</button></div>'
        : '<button class="btn main wide" data-act="flip">Show answer</button>');
  }
  function practicePage() {
    if (S.prac) return practiceRun();
    var missed = pool(S.exam, 0).filter(function (q) { return S.q[q.id] && !S.q[q.id].ok; }).length;
    var hard = pool(S.exam, 0).filter(function (q) { return q.hard; }).length;
    return "<h1>Practice</h1>" + picker("practice") + "<p>Untimed. You see the answer, the reason and an example after each question.</p>" +
      '<div class="row"><button class="btn main" data-act="practice" data-d="0">Mixed set of 10</button><button class="btn" data-act="practice" data-d="missed"' + (missed ? "" : " disabled") + ">Missed questions (" + missed + ")</button>" + (hard ? '<button class="btn" data-act="practice" data-d="hard">Hard set of 10 (' + hard + " in all)</button>" : "") + "</div>" +
      "<h2>By domain</h2>" + EX[S.exam].d.map(function (d, i) {
        var m = mastery(S.exam, i + 1);
        return '<button class="card line" data-act="practice" data-d="' + (i + 1) + '"><span><b>' + esc(d[0]) + "</b><small>" + m.n + " questions · " + m.pct + "% mastered</small>" + bar(m.pct, m.pct + "% mastered") + "</span></button>";
      }).join("");
  }
  function options(q, it, mode) { // mode: live, checked
    var all = q.r.concat(q.w), multi = q.r.length > 1;
    return '<fieldset class="opts"><legend class="' + (multi ? "need" : "vh") + '">' + (multi ? "Select " + q.r.length + " answers" : "Select 1 answer") + "</legend>" + it.o.map(function (o, i) {
      var on = it.a.indexOf(o) >= 0, right = o < q.r.length, cls = mode === "checked" ? (right ? " good" : on ? " bad" : "") : "";
      var tag = mode === "checked" ? (right ? (on ? "Correct, your answer" : "Correct answer") : on ? "Your answer" : "") : "";
      return '<label class="opt' + cls + '"><input type="' + (multi ? "checkbox" : "radio") + '" name="opt" value="' + o + '"' + (on ? " checked" : "") + (mode === "checked" ? " disabled" : "") + '><span class="let">' + "ABCDE"[i] + "</span><span>" + md(all[o]) + (tag ? "<em>" + tag + "</em>" : "") + "</span></label>";
    }).join("") + "</fieldset>";
  }
  function scenario(q, k) { var n = k === "RF" ? E.scenarioOf(q, k) : 0, s = window.SCENARIOS[n]; return s ? '<details class="scen"><summary>Scenario: ' + esc(s[0]) + "</summary><p>" + esc(s[1]) + "</p></details>" : ""; }
  function unsure(q) { return q.note ? '<span class="warn" role="img" aria-label="Less certain answer">!</span> ' : ""; }
  function explain(q) { return (q.note ? '<div class="note">' + unsure(q) + "<b>Less certain answer</b><p>" + md(q.note) + "</p></div>" : "") + '<div class="why"><b>Why</b><p>' + md(q.why) + '</p></div><div class="ex"><b>Example</b><p>' + md(q.ex) + "</p></div>"; }
  function startPractice(d) {
    var p = d === "missed" ? pool(S.exam, 0).filter(function (q) { return S.q[q.id] && !S.q[q.id].ok; }) : d === "hard" ? pool(S.exam, 0).filter(function (q) { return q.hard; }) : pool(S.exam, +d);
    S.prac = { k: S.exam, i: 0, right: 0, done: false, items: E.pick(p, d === "0" || d === "hard" ? 10 : p.length, S.q).map(function (q) { return { id: q.id, o: E.layout(q), a: [] }; }) };
    save(); go("#/practice");
  }
  function practiceRun() {
    var P = S.prac, it = P.items[P.i];
    if (!it) return '<div class="card center"><h1>Set complete</h1><p class="big">' + P.right + " / " + P.items.length + '</p><p>Questions you missed are saved under "Missed questions".</p><button class="btn main" data-act="end-practice">Back to Practice</button></div>';
    var q = byId[it.id];
    return '<button class="back" data-act="end-practice">End set</button><p class="sub">Question ' + (P.i + 1) + " of " + P.items.length + " · " + EX[P.k].code + " · " + esc(EX[P.k].d[E.domainOf(q, P.k) - 1][0]) + (q.hard ? " · Hard" : "") + "</p>" + bar(pct(P.i, P.items.length), "Set progress") +
      scenario(q, P.k) + '<h2 class="stem">' + unsure(q) + md(q.q) + "</h2>" + options(q, it, P.done ? "checked" : "live") +
      (P.done ? '<p class="verdict ' + (E.isRight(q, it.a) ? "ok" : "no") + '">' + (E.isRight(q, it.a) ? "Correct" : "Not quite") + "</p>" + explain(q) + '<button class="btn main wide" data-act="next-practice">Next</button>'
        : '<button class="btn main wide" data-act="check" ' + (it.a.length === q.r.length ? "" : "disabled") + ">Check answer</button>");
  }
  function examPage() {
    var e = EX[S.exam], half = e.items / 2;
    return "<h1>Mock exam</h1>" + picker("exam") + resumeCard() + (S.active ? '<p class="sub">To start another exam, open this one and submit, or pause and discard it.</p>' : "") +
      '<div class="card"><h2>How it works</h2><ul><li>Questions follow the official domain weights.</li><li>You can skip, flag, go back and change answers until you submit.</li><li>Questions with more than one answer say how many to select. All must be right to score.</li>' +
      (e.unscored ? "<li>" + e.unscored + " of the " + e.items + " questions in the full mock are unscored and not identified, as in the real exam. Shorter mocks score every question.</li>" : "<li>Every question is scored.</li>") +
      (S.exam === "RF" ? "<li>The real exam uses 4 of 6 published scenarios. This mock covers all six.</li>" : "") +
      "<li>The clock stops when you tap Pause, leave the exam, switch apps or lock your phone, and after 5 minutes without activity. Your answers are kept, and you can resume or start over.</li><li>If the time runs out while you work, your exam is submitted.</li><li>For the most realistic practice, finish without pausing.</li><li>Pass mark: 720 on a scale of 100 to 1,000.</li></ul></div>" +
      [[e.items, "Full mocks"], [half, "Half mocks"], [15, "Quick checks"]].map(function (m) {
        var n = m[0], off = S.active ? " disabled" : "", rows = "", s, t = sets(n);
        for (s = 1; s <= t; s++) rows += '<button class="card line" data-act="start" data-n="' + n + '" data-s="' + s + '"' + off + "><span><b>Set " + s + "</b><small>" + setStatus(n, s) + "</small></span></button>";
        return "<h2>" + m[1] + '</h2><p class="sub">' + n + " questions · " + minutes(S.exam, n) + " minutes" + (t ? " · no question repeats between these " + t + " sets" : "") + "</p>" + rows +
          '<button class="card line" data-act="start" data-n="' + n + '" data-s="0"' + off + "><span><b>Random mix</b><small>A new selection each time, unseen questions first</small></span></button>";
      }).join("") + '<p class="fine">Full mocks, half mocks and random mixes draw on the same questions, so a set of one length shares questions with the others.</p>';
  }
  function sets(n) { return n === 15 ? 0 : Math.min(3, E.setCount(S.exam, EX[S.exam], QS, n)); }
  function setStatus(n, s) {
    var h = S.hist.filter(function (x) { return x.k === S.exam && x.set === s && x.items.length === n; });
    if (!h.length) return "Not taken yet";
    return "Taken " + (h.length === 1 ? "once" : h.length + " times") + " · best " + Math.max.apply(null, h.map(function (x) { return E.grade(x.k, EX[x.k], x.items, byId).score; }));
  }
  function runPage() {
    var A = S.active; if (!A) { go("#/exam"); return ""; }
    var it = A.items[A.i], q = byId[it.id], last = A.i === A.items.length - 1;
    return '<div class="exbar"><span>' + (A.i + 1) + " / " + A.items.length + '</span><b id="clock" role="timer" aria-label="Time left">' + clock(A.end - Date.now()) + '</b><button class="btn small" data-act="pause">Pause</button><button class="btn small" data-act="flag" aria-pressed="' + it.f + '">' + (it.f ? "⚑ Flagged" : "⚐ Flag") + "</button></div>" +
      scenario(q, A.k) + '<h2 class="stem">' + md(q.q) + "</h2>" + options(q, it, "live") +
      '<div class="row three"><button class="btn" data-act="step" data-v="-1"' + (A.i ? "" : " disabled") + '>Previous</button><a class="btn" href="#/overview">Overview</a><button class="btn main" data-act="step" data-v="1">' + (last ? "Review" : it.a.length ? "Next" : "Skip") + "</button></div>";
  }
  function overview() {
    var A = S.active; if (!A) { go("#/exam"); return ""; }
    var need = function (i) { return byId[i.id].r.length; };
    var open = A.items.filter(function (i) { return i.a.length < need(i); }).length, fl = A.items.filter(function (i) { return i.f; }).length;
    return '<div class="exbar"><span>Overview</span><b id="clock" role="timer" aria-label="Time left">' + clock(A.end - Date.now()) + '</b><button class="btn small" data-act="pause">Pause</button></div><p>' + open + " unanswered or incomplete · " + fl + ' flagged</p><div class="grid">' + A.items.map(function (i, n) {
      var st = i.a.length === need(i) ? "done" : i.a.length ? "part" : "";
      return '<button class="' + st + (i.f ? " flag" : "") + '" data-act="jump" data-v="' + n + '" aria-label="Question ' + (n + 1) + (st === "done" ? ", answered" : st ? ", incomplete" : ", not answered") + (i.f ? ", flagged" : "") + '">' + (n + 1) + "</button>";
    }).join("") + '</div><div class="row"><a class="btn" href="#/run">Back to questions</a><button class="btn main" data-act="submit">Submit exam</button></div>';
  }
  function finish(auto) {
    var A = S.active; if (!A) return;
    A.items.forEach(function (i) { mark(byId[i.id], E.isRight(byId[i.id], i.a)); });
    S.hist.unshift({ k: A.k, at: Date.now(), used: Math.min(Date.now(), A.end) - A.start, late: !!auto, set: A.set, items: A.items });
    S.hist = S.hist.slice(0, 40); S.active = null; save();
    if (auto) setTimeout(function () { toast("Time is up. Your exam was submitted."); }, 100);
    go("#/result/0/wrong");
  }
  function result(n, f) {
    var h = S.hist[n]; if (!h) { go("#/progress"); return ""; }
    var e = EX[h.k], g = E.grade(h.k, e, h.items, byId);
    var show = h.items.map(function (i, x) { return [i, x]; }).filter(function (p) { return f === "all" || (f === "flagged" ? p[0].f : !E.isRight(byId[p[0].id], p[0].a)); });
    return '<a class="back" href="#/progress">Progress</a><section class="score ' + (g.pass ? "pass" : "fail") + '"><p>' + e.code + " · " + kind(h.k, h.items.length, h.set) + " · " + new Date(h.at).toLocaleDateString() + "</p><p class=big>" + g.score + "</p><p><b>" + (g.pass ? "Pass" : "Below the pass mark") + "</b> · 720 needed</p><p>" + g.right + " of " + g.scored + (g.unscored ? " scored questions right, plus " + g.unscoredRight + " of " + g.unscored + " unscored" : " questions right") + " · " + clock(h.used) + " used" + (h.late ? " · time ran out" : "") + '</p></section><div class="row"><button class="btn" data-act="retake" data-v="' + n + '"' + (S.active ? " disabled" : "") + ">Retake this mock</button></div>" + (S.active ? '<p class="sub">Finish or discard your current exam before you retake this one.</p>' : "") +
      (h.at > S.backup ? '<div class="card" id="keep"><p><b>Keep this result</b><br>It is saved only on this device. ' + lastBackup() + '.</p><button class="btn main" data-act="export">Save backup</button></div>' : '<p class="sub">✓ Included in your last backup</p>') + '<p class="fine">The real conversion from raw to scaled marks is not published. This score is an estimate on a straight line, so aim well above 720.</p>' + (g.unscored ? '<p class="fine">Like the real exam, a full mock has ' + g.unscored + " unscored questions. They don't affect your score or the domain results, and are labeled below.</p>" : "") + '<h2>By domain</h2>' +
      e.d.map(function (d, i) { var p = pct(g.d[i][0], g.d[i][1]); return g.d[i][1] ? '<div class="dom"><div class="split"><span>' + esc(d[0]) + "</span><b>" + g.d[i][0] + "/" + g.d[i][1] + "</b></div>" + bar(p, p + "%") + "</div>" : ""; }).join("") +
      "<h2>Review answers</h2>" + '<div class="tabs" role="group" aria-label="Filter">' + [["wrong", "Missed"], ["flagged", "Flagged"], ["all", "All"]].map(function (x) { return '<a href="#/result/' + n + "/" + x[0] + '"' + (f === x[0] ? ' aria-current="true"' : "") + ">" + x[1] + "</a>"; }).join("") + "</div>" +
      (show.map(function (p) {
        var q = byId[p[0].id], ok = E.isRight(q, p[0].a);
        return '<details class="card"><summary><span><b class="' + (ok ? "ok" : "no") + '">' + (ok ? "✓" : p[0].a.length ? "✗" : "–") + " Question " + (p[1] + 1) + " " + unsure(q) + "</b>" + (p[0].u && g.unscored ? "<small>Unscored</small>" : "") + "<br>" + md(q.q) + "</span></summary>" + options(q, p[0], "checked").replace(/name="opt"/g, 'name="r' + p[1] + '"') + explain(q) + "</details>";
      }).join("") || '<p class="card center">Nothing here.</p>');
  }
  function progress() {
    var e = EX[S.exam], weak = e.d.map(function (d, i) { return [d[0], mastery(S.exam, i + 1), i + 1]; }).filter(function (w) { return w[1].seen; }).sort(function (a, b) { return a[1].ok / a[1].seen - b[1].ok / b[1].seen; })[0];
    return "<h1>Progress</h1>" + picker("progress") + (weak ? '<div class="card"><h2>Work on this next</h2><p><b>' + esc(weak[0]) + "</b>: " + weak[1].ok + " right of " + weak[1].seen + ' tried.</p><button class="btn main" data-act="practice" data-d="' + weak[2] + '">Practice it</button></div>' : "") +
      e.d.map(function (d, i) { var m = mastery(S.exam, i + 1); return '<div class="dom"><div class="split"><span>' + esc(d[0]) + "</span><b>" + m.pct + "%</b></div>" + bar(m.pct, m.pct + "% mastered") + "</div>"; }).join("") +
      "<h2>Past exams</h2>" + (S.hist.map(function (h, i) { var g = E.grade(h.k, EX[h.k], h.items, byId); return '<a class="card line" href="#/result/' + i + '/wrong"><span><b>' + EX[h.k].code + " · " + g.score + "</b><small>" + (g.pass ? "Pass" : "Below 720") + " · " + kind(h.k, h.items.length, h.set) + " · " + new Date(h.at).toLocaleDateString() + "</small></span></a>"; }).join("") || '<p class="sub">No exams yet.</p>') +
      '<h2>Settings</h2><div class="card"><label class="split">Appearance <select id="theme">' + ["auto", "light", "dark"].map(function (t) { return "<option" + (S.theme === t ? " selected" : "") + ">" + t + "</option>"; }).join("") + '</select></label><hr><p>Progress saves automatically, only in this browser. Use a backup to move it. On iPhone, add the app to your Home Screen: Safari can clear a website\'s saved data after 7 days without a visit.</p><p class="sub">' + lastBackup() + '</p><div class="row"><button class="btn" data-act="export">Save backup</button><label class="btn">Restore backup<input id="import" type="file" accept="application/json,.json" class="vh"></label></div><hr><p><b>Start again</b><br>Remove everything saved here, as if you had never visited.</p><button class="btn danger" data-act="reset">Clear all progress</button>' +
      (installEvt ? '<button class="btn main wide" data-act="install">Install app</button>' : '<p class="sub">To install: on iPhone, open this site in Safari and follow the steps on the Home page. On Android, use the browser menu.</p>') + "</div>" +
      '<h2>About</h2><p><b>Version ' + window.APP.version + '</b></p><button class="btn" data-act="update">Check for updates</button><p class="fine">' + window.APP.name + " " + window.APP.version + ". " + QS.length + " original questions and " + CARDS.length + " concept cards. A \"!\" marks an answer that depends on judgment or on features that may change. Blueprints checked " + window.APP.checked + '. Unofficial, and not affiliated with Anthropic or Pearson. Always confirm details in the official exam guide. <a target="_blank" rel="noopener noreferrer" href="' + window.LINKS.register[1] + '">Official exam page</a></p>';
  }

  // ---------- render ----------
  var NAV = [["", "Home"], ["learn", "Learn"], ["practice", "Practice"], ["exam", "Exam"], ["progress", "Progress"]];
  function render(keep) {
    catchUp();
    var h = location.hash.slice(2).split("/"), r = h[0] || "", paused = !!(S.active && S.active.left), live = (r === "run" || r === "overview") && !paused;
    if (S.active && !S.active.left && Date.now() >= S.active.end) return finish(true);
    var html = paused && (r === "run" || r === "overview") ? pausedPage() : r === "learn" ? learn() : r === "cards" ? cardsPage(h[1] === "q" ? "q" : "c", EX[S.exam].d[+h[2] - 1] ? +h[2] : 0) : r === "practice" ? practicePage() : r === "exam" ? examPage() :
      r === "run" ? runPage() : r === "overview" ? overview() : r === "result" ? result(+h[1] || 0, ["all", "flagged"].indexOf(h[2]) >= 0 ? h[2] : "wrong") : r === "progress" ? progress() : home();
    if (!html) return;
    if (!keep) $("#toast").classList.remove("on");
    app.innerHTML = html;
    document.body.classList.toggle("live", live); showUpdate();
    $("#top").innerHTML = '<a href="#/" class="brand"><img src="icons/icon.svg" alt="" width="28" height="28">' + window.APP.name + "</a>";
    var cur = r === "run" || r === "overview" ? "exam" : r === "cards" ? "learn" : r === "result" ? "progress" : r;
    $("#nav").innerHTML = NAV.map(function (n) { return '<a href="#/' + n[0] + '"' + (cur === n[0] ? ' aria-current="page"' : "") + ">" + n[1] + "</a>"; }).join("");
    clearInterval(tick);
    if (live) beat();
    if (live) tick = setInterval(function () {
      var A = S.active; if (!A) return clearInterval(tick);
      if (A.left || catchUp()) return render(); // the device was asleep
      var now = Date.now(), left = A.end - now, c = $("#clock"); if (left <= 0) return finish(true);
      if (now - lastInput > IDLE && halt("idle")) return render();
      if (now - lastBeat > 1e4) beat();
      if (c) { c.textContent = clock(left); c.classList.toggle("low", left < 3e5); }
    }, 500);
    if (!keep) { window.scrollTo(0, 0); app.focus({ preventScroll: true }); }
  }
  function showUpdate() { $("#update").hidden = !updateReady || document.body.classList.contains("live"); } // never during an exam
  function theme() { if (S.theme === "auto") delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = S.theme; }

  var ACT = {
    exam: function (b) { S.exam = b.dataset.k; deck = null; save(); go("#/" + b.dataset.r); },
    practice: function (b) { startPractice(b.dataset.d); },
    check: function () { var P = S.prac, it = P.items[P.i], q = byId[it.id], ok = E.isRight(q, it.a); P.done = true; if (ok) P.right++; mark(q, ok); save(); render(true); var v = $(".verdict"); if (v) v.scrollIntoView({ block: "center" }); },
    "next-practice": function () { S.prac.i++; S.prac.done = false; save(); render(); },
    "end-practice": function () { S.prac = null; save(); render(); },
    flip: function () { deck.flip = true; render(true); },
    rate: function (b) {
      var c = deck.list[deck.i], s = S.c[c.id] || { b: 0, due: 0 }, v = +b.dataset.v;
      s.b = v ? Math.min(5, s.b + v) : 0; s.due = v ? Date.now() + [0, 1, 3, 7, 14, 30][s.b] * DAY : 0;
      S.c[c.id] = s; if (!v) deck.list.push(c); deck.i++; deck.flip = false; save(); render();
    },
    "again-deck": function () { var p = location.hash.split("/"); deck.list = E.shuffle((p[2] === "q" ? QS : CARDS).filter(function (c) { return E.inDomain(c, S.exam, +p[3] || 0); })); deck.i = 0; deck.flip = false; render(); },
    start: function (b) {
      if (S.active) return;
      var k = S.exam, e = EX[k], n = +b.dataset.n, s = +b.dataset.s;
      begin(k, s ? E.seat(k, e, E.setList(k, e, QS, n, s, sets(n))) : E.buildExam(k, e, QS, n, S.q), s);
    },
    restart: function () {
      ask("Start this exam over?", "Your answers so far are removed, and the clock goes back to the full time. You get the same questions in a new order. Nothing is added to your results.", "Start over", "Cancel", function () { var A = S.active; if (A) { again(A.k, A.items, A.set); render(); } }, true);
    },
    discard: function () {
      ask("Discard this exam?", "Your answers in this exam are removed, and nothing is added to your results.", "Discard", "Cancel", function () { S.active = null; save(); go("#/exam"); }, true);
    },
    retake: function (b) { var h = S.hist[+b.dataset.v]; if (h && !S.active) again(h.k, h.items, h.set); },
    pause: function () { if (!halt("")) return finish(true); go("#/run"); render(); },
    resume: function () { // moving start as well keeps "time used" free of the break
      var A = S.active; if (A && A.left) { var end = Date.now() + A.left; A.start += end - A.end; A.end = end; A.left = 0; A.why = ""; lastInput = Date.now(); beat(); save(); }
      go("#/run");
    },
    flag: function () { var it = S.active.items[S.active.i]; it.f = !it.f; save(); render(true); },
    step: function (b) { var A = S.active, n = A.i + +b.dataset.v; if (n >= A.items.length) return go("#/overview"); if (n >= 0) { A.i = n; save(); render(); } },
    jump: function (b) { S.active.i = +b.dataset.v; save(); go("#/run"); },
    submit: function () {
      var o = S.active.items.filter(function (i) { return i.a.length < byId[i.id].r.length; }).length;
      ask("Submit your exam?", o ? o + (o === 1 ? " question is" : " questions are") + " unanswered or incomplete and will be marked wrong." : "You have answered every question. You can't change answers after this.", "Submit", "Keep working", function () { finish(false); });
    },
    export: function () {
      var now = Date.now(), d = new Date(now), pad = function (x) { return String(x).padStart(2, "0"); };
      var text = JSON.stringify(Object.assign({}, S, { backup: now, snooze: 0 }));
      var name = "clauditorium-backup-" + d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + ".json";
      var done = function () { S.backup = now; S.snooze = 0; save(); render(true); toast("Backup saved"); };
      var download = function () { var a = document.createElement("a"), u = URL.createObjectURL(new Blob([text], { type: "application/json" })); a.href = u; a.download = name; a.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 60000); done(); };
      var file = isIOS() && navigator.canShare && new File([text], name, { type: "application/json" });
      if (file && navigator.canShare({ files: [file] })) navigator.share({ files: [file] }).then(done).catch(function (e) { if (e && e.name === "AbortError") toast("Backup canceled"); else download(); });
      else download();
    },
    snooze: function () { S.snooze = Date.now() + 3 * DAY; save(); render(true); },
    reset: function () {
      ask("Clear all progress?", "This permanently removes your answers, flashcards, exam dates, past results, settings, and any exam or practice set in progress. The site will look as if you had never visited. It can't be undone. To keep a copy, cancel and use Save backup on the Progress page.", "Clear everything", "Cancel", function () {
        try { localStorage.removeItem(KEY); localStorage.removeItem(BEAT); } catch (e) { /* storage unavailable */ }
        S = clean({}); deck = null; theme(); go("#/"); setTimeout(function () { toast("All progress cleared"); }, 100);
      }, true);
    },
    refresh: function () { location.reload(); },
    update: function () {
      if (updateReady) return location.reload();
      if (!swReg) return toast("Updates aren't available in this browser");
      toast("Checking for updates…");
      swReg.update().then(function (r) { if (!r.installing && !r.waiting && !updateReady) toast("You have the latest version, " + window.APP.version); }).catch(function () { toast("Can't check right now. Are you online?"); });
    },
    install: function () { if (installEvt) { installEvt.prompt(); installEvt = null; render(true); } }
  };
  document.addEventListener("click", function (ev) { var b = ev.target.closest("[data-act]"); if (b && !b.disabled) ACT[b.dataset.act](b); });
  document.addEventListener("change", function (ev) {
    var t = ev.target;
    if (t.name === "opt") {
      var live = location.hash === "#/run", it = live ? S.active.items[S.active.i] : S.prac.items[S.prac.i], q = byId[it.id], v = +t.value;
      if (t.type === "radio") it.a = [v];
      else if (!t.checked) it.a = it.a.filter(function (x) { return x !== v; });
      else if (it.a.length >= q.r.length) { t.checked = false; return toast("Select only " + q.r.length + ". Clear one first."); }
      else it.a.push(v);
      if (live) { save(); var nx = $('[data-act=step][data-v="1"]'); if (nx && S.active.i < S.active.items.length - 1) nx.textContent = it.a.length ? "Next" : "Skip"; }
      else { save(); $("[data-act=check]").disabled = it.a.length !== q.r.length; }
    } else if (t.dataset.date) { if (t.value) S.dates[t.dataset.date] = t.value; else delete S.dates[t.dataset.date]; save(); render(true); }
    else if (t.id === "theme") { S.theme = t.value; save(); theme(); }
    else if (t.id === "import" && t.files[0]) t.files[0].text().then(function (x) {
      var d = JSON.parse(x); if (!d || typeof d !== "object" || !d.q || !Array.isArray(d.hist)) throw 0;
      ask("Restore this backup?", "It replaces the progress on this device.", "Restore", "Cancel", function () { S = clean(d); deck = null; save(); theme(); render(); toast("Backup restored"); });
    }).catch(function () { toast("That file is not a Clauditorium backup"); });
  });
  // Leaving the exam in any way pauses it. "live" is set only on the page that shows the running exam.
  function leave() { if (running() && document.body.classList.contains("live") && halt("left")) { clearInterval(tick); return true; } return false; }
  window.addEventListener("hashchange", function () { if (["#/run", "#/overview"].indexOf(location.hash) < 0) leave(); render(); });
  document.addEventListener("visibilitychange", function () { if (document.visibilityState === "hidden" && leave()) render(); });
  window.addEventListener("pagehide", function () { if (leave()) render(); });
  ["pointerdown", "keydown", "scroll", "input"].forEach(function (t) { window.addEventListener(t, function () { lastInput = Date.now(); }, { passive: true, capture: true }); });
  window.addEventListener("storage", function (e) { // another tab saved or cleared progress
    if (e.key !== KEY && e.key !== null) return;
    try { S = clean(JSON.parse(e.newValue || "{}")); } catch (x) { S = clean({}); }
    deck = null; theme(); render(true);
  });
  window.addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); installEvt = e; if (location.hash === "#/progress") render(true); });
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    var hadWorker = !!navigator.serviceWorker.controller, lastCheck = Date.now();
    navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(function (r) { swReg = r; }).catch(function () {});
    navigator.serviceWorker.addEventListener("controllerchange", function () { if (hadWorker) { updateReady = true; showUpdate(); } hadWorker = true; });
    var check = function () { if (swReg && document.visibilityState === "visible" && Date.now() - lastCheck > 6e4) { lastCheck = Date.now(); swReg.update().catch(function () {}); } };
    document.addEventListener("visibilitychange", check); // coming back to the app
    window.addEventListener("focus", check);
  }
  theme(); render();
})();
