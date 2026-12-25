// Run: node tests/engine.test.js
const assert = require("assert"), path = require("path"); global.window = global;
["data/blueprint", "data/q-associate", "data/q-agents", "data/q-build", "data/q-operate", "data/q-extra", "data/q-hard", "data/q-more", "data/cards", "engine"].forEach(f => require(path.join(__dirname, "..", f + ".js")));
const E = Engine, byId = Object.fromEntries(QUESTIONS.map(q => [q.id, q]));
assert.equal(Object.keys(byId).length, QUESTIONS.length, "question ids are unique");
assert.equal(new Set(CARDS.map(c => c.id)).size, CARDS.length, "card ids are unique");
QUESTIONS.forEach(q => { const k = q.tags.split(" ").map(t => t.slice(0, 2)); assert.equal(new Set(k).size, k.length, "one domain per exam: " + q.q); });
QUESTIONS.forEach(q => { assert(q.why && q.ex, q.q); assert.equal(q.r.length + q.w.length, q.r.length > 1 ? 5 : 4, q.q); assert.equal(q.r.length === 2, /\bTWO\b/.test(q.q), q.q); });
for (const [k, e] of Object.entries(EXAMS)) {
  assert.equal(e.d.reduce((a, d) => a + d[1], 0), 100); assert.equal(e.d.reduce((a, d) => a + d[2], 0), e.items);
  e.d.forEach((d, i) => { assert(CARDS.some(c => E.inDomain(c, k, i + 1)), "cards for " + k + (i + 1)); d[4].forEach(l => assert(LINKS[l], l)); });
  for (const n of [e.items, e.items / 2, 15]) for (let t = 0; t < 50; t++) {
    const x = E.buildExam(k, e, QUESTIONS, n, {});
    assert.equal(x.length, n); assert.equal(new Set(x.map(i => i.id)).size, n, "no repeats");
    const got = e.d.map((_, i) => x.filter(it => E.domainOf(byId[it.id], k) === i + 1).length);
    assert.deepEqual(got, E.quotas(e, n)); assert.equal(x.filter(i => i.u).length, n === e.items ? e.unscored : 0);
    x.forEach(i => { i.a = byId[i.id].r.map((_, j) => j); });
    assert.equal(E.grade(k, e, x, byId).score, 1000);
    x.forEach(i => { i.a = []; }); assert.equal(E.grade(k, e, x, byId).score, 100);
  }
}
for (const [k, e] of Object.entries(EXAMS)) { // numbered sets: right size and domain mix, and no question in common
  assert(E.setCount(k, e, QUESTIONS, e.items) >= 2, k + " has two full mocks"); assert(E.setCount(k, e, QUESTIONS, e.items / 2) >= 3, k + " has three half mocks");
  for (const [n, t] of [[e.items, 2], [e.items / 2, 3]]) {
    const all = []; for (let s = 1; s <= t; s++) {
      const l = E.setList(k, e, QUESTIONS, n, s, t); all.push(...l.map(q => q.id));
      assert.deepEqual(e.d.map((_, i) => l.filter(q => E.domainOf(q, k) === i + 1).length), E.quotas(e, n)); assert.deepEqual(l, E.setList(k, e, QUESTIONS, n, s, t));
      const x = E.seat(k, e, l); assert.equal(x.length, n); assert.equal(x.filter(i => i.u).length, n === e.items ? e.unscored : 0);
      if (k === "RF") assert.equal(new Set(l.map(q => E.scenarioOf(q, k))).size, 6, "all scenarios");
    }
    assert.equal(new Set(all).size, n * t, "no question in two sets");
  }
}
{ // a 15-question mock saved by an old version, with 2 unscored marks and 1 miss, now counts all 15
  const e = EXAMS.RP, x = E.buildExam("RP", e, QUESTIONS, 15, {}); x.forEach((i, n) => { i.u = n < 2; i.a = n ? byId[i.id].r.map((_, j) => j) : []; });
  const g = E.grade("RP", e, x, byId); assert.deepEqual([g.right, g.scored, g.unscored, g.score], [14, 15, 0, 940]);
  const f = E.buildExam("RP", e, QUESTIONS, 70, {}); f.forEach(i => { i.a = i.u ? [] : byId[i.id].r.map((_, j) => j); });
  const h = E.grade("RP", e, f, byId); assert.deepEqual([h.right, h.scored, h.unscoredRight, h.unscored, h.score], [60, 60, 0, 10, 1000]);
}
{ // a "~" tag keeps old results readable, and no new exam or practice set uses the question
  const old = QUESTIONS.filter(q => /~/.test(q.tags)); assert(old.length);
  old.forEach(q => q.tags.split(" ").filter(t => t.endsWith("~")).forEach(t => { const k = t.slice(0, 2); assert.equal(E.domainOf(q, k), +t[2]); assert(!E.inDomain(q, k, 0) && !E.inDomain(q, k, +t[2])); }));
}
const two = QUESTIONS.find(q => q.r.length === 2);
assert(E.isRight(two, [1, 0])); assert(!E.isRight(two, [0])); assert(!E.isRight(two, [0, 2]));
assert(E.scaled(41, 60) < 720 && E.scaled(42, 60) >= 720);
assert(!global.NOTE_ERRORS, "notes match one question each: " + global.NOTE_ERRORS);
assert.equal(new Set(QUESTIONS.map(q => q.q)).size, QUESTIONS.length, "no repeated questions");
QUESTIONS.forEach(q => assert.equal(new Set(q.r.concat(q.w)).size, q.r.length + q.w.length, "no repeated options: " + q.q));
const british = /\b(practis|organis|summaris|recognis|randomis|standardis|normalis|synthesis(e|ing)|analys(e|ed|ing)\b|behaviour|favour|colour|judgement|labell|cancell(ed|ing)|catalogue|licence|defence|towards|afterwards)/i;
["README.md", "app.js", "index.html", "manifest.webmanifest"].concat(require("fs").readdirSync(path.join(__dirname, "../data")).map(f => "data/" + f))
  .forEach(f => { const m = require("fs").readFileSync(path.join(__dirname, "..", f), "utf8").match(british); assert(!m, "US spelling in " + f + ": " + (m && m[0])); });
console.log("All checks passed:", QUESTIONS.length, "questions,", CARDS.length, "cards");
