// Pure exam logic: no page access, so it can be tested with Node (see tests/engine.test.js).
(function (root) {
  "use strict";
  function inDomain(item, exam, d) { // d is 1-based; 0 means any domain
    return item.tags.split(" ").some(function (t) {
      var k = t.split("@")[0];
      return d ? k === exam + d : k.slice(0, -1) === exam;
    });
  }
  function domainOf(item, exam) {
    var t = item.tags.split(" ").find(function (x) { return x.split("@")[0].slice(0, -1) === exam; });
    return t ? +t.split("@")[0].slice(-1) : 0;
  }
  function scenarioOf(item, exam) {
    var t = item.tags.split(" ").find(function (x) { return x.indexOf("@") > 0 && x.slice(0, 2) === exam; });
    return t ? +t.split("@")[1] : 0;
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }
  // Largest-remainder split of n questions across domain weights.
  function quotas(exam, n) {
    if (n === exam.items) return exam.d.map(function (d) { return d[2]; });
    var raw = exam.d.map(function (d) { return d[1] * n / 100; });
    var q = raw.map(Math.floor), left = n - q.reduce(function (a, b) { return a + b; }, 0);
    raw.map(function (r, i) { return [r - q[i], i]; }).sort(function (a, b) { return b[0] - a[0]; })
      .slice(0, left).forEach(function (x) { q[x[1]]++; });
    return q;
  }
  // seen: { id: { n: times answered } }. Least-seen questions are preferred so repeat mocks vary.
  function pick(pool, n, seen) {
    return shuffle(pool).sort(function (a, b) { return ((seen[a.id] || {}).n || 0) - ((seen[b.id] || {}).n || 0); }).slice(0, n);
  }
  function layout(q) { // option order: indexes into right.concat(wrong)
    return shuffle(q.r.concat(q.w).map(function (_, i) { return i; }));
  }
  function buildExam(key, exam, questions, n, seen) {
    var qs = [];
    quotas(exam, n).forEach(function (c, i) {
      qs = qs.concat(pick(questions.filter(function (q) { return inDomain(q, key, i + 1); }), c, seen));
    });
    return seat(key, exam, qs);
  }
  // How many mocks of n questions fit in the bank with no question in common.
  function setCount(key, exam, questions, n) {
    return Math.min.apply(null, quotas(exam, n).map(function (c, i) { return Math.floor(questions.filter(function (q) { return inDomain(q, key, i + 1); }).length / c); }));
  }
  // The fixed question list of numbered set s (from 1) out of total. Hard questions are spread evenly, the rest follow file order.
  function setList(key, exam, questions, n, s, total) {
    var out = [];
    quotas(exam, n).forEach(function (c, i) {
      var pool = questions.filter(function (q) { return inDomain(q, key, i + 1); }), sets = [], j;
      for (j = 0; j < total; j++) sets.push([]);
      var rest = pool.filter(function (q) { return !q.hard; });
      pool.filter(function (q) { return q.hard; }).forEach(function (q, x) { if (sets[x % total].length < c) sets[x % total].push(q); else rest.push(q); });
      rest.forEach(function (q) { var open = sets.find(function (z) { return z.length < c; }); if (open) open.push(q); });
      out = out.concat(sets[s - 1]);
    });
    return out;
  }
  // Turns a question list into a fresh exam: new order, new option order, no answers.
  function seat(key, exam, qs) {
    var n = qs.length;
    qs = shuffle(qs);
    if (key === "RF") { // keep scenario questions together, as in the real exam
      var order = shuffle([1, 2, 3, 4, 5, 6]);
      qs.sort(function (a, b) { return order.indexOf(scenarioOf(a, key)) - order.indexOf(scenarioOf(b, key)); });
    }
    var un = n === exam.items ? exam.unscored : 0; // only full mocks have unscored questions
    var unscored = shuffle(qs.map(function (q) { return q.id; })).slice(0, un);
    return qs.map(function (q) { return { id: q.id, o: layout(q), a: [], f: false, u: unscored.indexOf(q.id) >= 0 }; });
  }
  function isRight(q, picked) { // all-or-nothing: exactly the right options
    return picked.length === q.r.length && picked.every(function (i) { return i < q.r.length; });
  }
  // The real raw-to-scaled conversion is not published. This is a straight line from 100 to 1,000.
  function scaled(right, total) { return total ? Math.round(100 + 900 * right / total) : 100; }
  function grade(key, exam, items, byId) {
    var full = items.length === exam.items; // shorter mocks from before 1.4.0 may carry unscored marks: ignore them
    var r = { right: 0, scored: 0, unscored: 0, unscoredRight: 0, d: exam.d.map(function () { return [0, 0]; }) };
    items.forEach(function (it) {
      var q = byId[it.id], ok = isRight(q, it.a), d = domainOf(q, key) - 1;
      if (it.u && full) { r.unscored++; if (ok) r.unscoredRight++; return; }
      r.scored++; r.d[d][1]++;
      if (ok) { r.right++; r.d[d][0]++; }
    });
    r.score = scaled(r.right, r.scored); r.pass = r.score >= 720;
    return r;
  }
  root.Engine = { inDomain: inDomain, domainOf: domainOf, scenarioOf: scenarioOf, shuffle: shuffle, quotas: quotas, pick: pick, layout: layout, buildExam: buildExam, setCount: setCount, setList: setList, seat: seat, isRight: isRight, scaled: scaled, grade: grade };
})(typeof window !== "undefined" ? window : globalThis);
