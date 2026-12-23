# Course Tracker

A web app for working through one course: every Module in order, with what is Done and how far you've got. Your data is stored only in your browser.

Open it at <https://marcoslopez1.github.io/ai-dlc/>.

## Commands

Needs Node 22.12 or later. Run `npm install` once first.

| To | Run |
| --- | --- |
| Start the app | `npm run dev` |
| Check types and run all tests | `npm run check` |
| Run the browser tests | `npm run test:e2e` |
| Run the unit tests | `npm run test:unit` |
| Check types | `npm run typecheck` |
| Build the static site into `dist` | `npm run build` |

The browser tests build the app and start it themselves. They need Playwright's Chromium: install it once with `npx playwright install chromium`.

## Publishing

### Sharing the course

Everyone starts with the course in `src/course.json`. The repo and the site are public, and old versions stay in the repo's history, so add Content only when its author has agreed to that. Until then, the course keeps its seven Modules without Content.

1. Prepare the Modules in the app, in Settings. Correct a Module by editing it: a Module added in its place counts as a new one for learners.
2. Choose **Export course**. It downloads `course.json` with every Module's title, Content and order, without Notes and Done marks.
3. Open the file and check that it holds only what everyone should see. To leave a Module out, remove its whole entry. Never change an `id`: it connects the Module to each learner's Notes and Done mark.
4. Replace `src/course.json` with it, run `npm run check` and push to `main`.

Learners get the change the next time they open the app. Modules that they edited stay as they are, and so do all Notes and Done marks. A new order only reaches people who open the app for the first time, because learners keep their own. A Module that is no longer in the file disappears for learners who never used it, and becomes the others' own.

### On GitHub

Every push to another branch runs `npm run check` on GitHub (`.github/workflows/check.yml`).

Every push to `main` runs it too, then builds the app and publishes it to GitHub Pages (`.github/workflows/publish.yml`). If a check fails, the published version stays as it was. After publishing, the workflow waits for the new version and tests it at the real address. If its `live` job fails, the new version is already out, so look at the app. To publish again without a change, run the Publish workflow from the repo's Actions tab.

This needs two repo settings: `main` as the default branch, and **Settings > Pages > Source** set to **GitHub Actions**.

Your data is tied to the address. Renaming the repo or the GitHub account changes the address, so the app would open empty there. To move your data, export a Backup in Settings at the old address and import it at the new one.

## Where things are

- `src/tracker.ts`: the tracker logic, with no knowledge of the screen or browser
- `src/useTracker.ts`: holds the current data; every change goes through it, so every change is saved
- `src/useTheme.ts`: light or dark; `index.html` sets the first one before the app starts
- `src/draft.ts`: what is being typed on the edit page, and whether it has changed or can be saved
- `src/contentFormats.ts`: the formats that Content can hold, and the cleaning that limits any HTML to them
- `src/course.json`: the Originals, which everyone starts with
- `src/courseFile.ts`: loads that file, and downloads a new one
- `src/download.ts`: downloads data as a JSON file
- `src/backupFile.ts`: downloads a Backup as a file, and reads one back
- `src/storage.ts`: loads and saves the data in the browser ([ADR-0002](docs/adr/0002-originals-in-the-app-learner-data-in-the-browser.md))
- `src/components/ui`: shadcn/ui components
- `e2e`: browser tests. They replace `src/course.json` with a made-up course
- `e2e/fixtures/sample-email.html`: a made-up, messy lesson email for testing paste

Terms are defined in [GLOSSARY.md](GLOSSARY.md). Changes are reviewed against [CODING_STANDARDS.md](CODING_STANDARDS.md).
