# Coding standards

For reviewing changes. `npm run check` already covers types and tests.

## Tests

- Test at two places only: the running app in a browser (`e2e/`), and the tracker logic (`src/tracker.test.ts`).
- Check what the learner sees. Read stored data only when the test is about storage.
- Break the code on purpose, and confirm that the new test goes red. A test that stays green proves nothing: fix it or delete it.
- After an action, wait for the result with `expect(locator)` or `expect.poll`. The app updates a moment after a click or a change of the system's theme, so a value read once can be the old one.
- Use made-up lessons. The course's text belongs to its author.
