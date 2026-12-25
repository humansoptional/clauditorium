# Clauditorium: notes for Claude Code
- Static PWA, no build step, no external requests, no accounts or tracking. Progress is in localStorage under one key and saves on every change. The web origin is shared with other sites, so never call `localStorage.clear()`.
- Use classic scripts, not ES modules, so that `index.html` opens by double-click.
- Questions: `Q(tags, stem, right[], wrong[], why, example)` in `data/q-*.js`. Tag `RF1@2` means exam RF, domain 1, scenario 2.
- Options are shuffled, so explanations must never mention letters. Single-answer: 4 options. "Which TWO": 5 options.
- Keep the right answer from being the longest option. Every question needs a reason and an example.
- Original questions only. Never add dumps or real exam items. Check facts against official docs.
- Question ids are hashes of the stem. Editing a stem resets saved progress for that question.
- After any change: run `node tests/engine.test.js` and change `VERSION` in `sw.js`.
- Keep the "unofficial" and "estimated score" wording. Ask the owner before publishing.
