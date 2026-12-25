# Clauditorium

Practice for the five Claude certifications: study notes, flashcards, untimed practice and timed mock exams.
Unofficial. Not affiliated with or endorsed by Anthropic or Pearson.

## Open it
Double-click `index.html`. To install it on a phone or use it offline there, it must be hosted on an `https://` address.

## What the mocks copy from the real exams
Question counts, 120 minutes, domain weights, "Select TWO" items, unscored items (full mocks only), and the 720 pass mark on a 100 to 1,000 scale.

The clock stops when you pause, leave the exam or are inactive for 5 minutes. The real exam does not pause.

## What is estimated
- The raw-to-scaled conversion is not published. The app uses `100 + 900 x share correct`.
- Partial credit is not published. The app gives a mark only when every selection is right.
- Developer Professional (CCDV-P) weights come from one unofficial copy of the guide.
- The real Architect Foundations exam draws 4 of 6 scenarios. The full mock covers all six.

## Questions
All questions are original. Exam dumps are not used. Each exam has two full mocks (Set 1 and Set 2) with no question in common, and three half mocks. A random mix prefers questions you have not seen.
`data/q-hard.js` holds harder questions for the two Professional exams. Practice has a "Hard set" button for them.
A "!" marks an answer that depends on judgment or on features that may change. The reasons are at the end of `data/q-extra.js`.

## Files
- `data/` holds the exam blueprints, questions and concept cards
- `engine.js` picks questions and scores exams; `app.js` draws the pages
- `sw.js` provides offline use. Change `VERSION` in it whenever any file changes
- `node tests/engine.test.js` checks the question bank and scoring
