# Course Tracker

A personal web app for working through one course: every Module in order, with what is Done and how far you've got. Everything is stored in your browser.

## Commands

Needs Node 22.12 or later. Run `npm install` once first.

| To | Run |
| --- | --- |
| Start the app | `npm run dev` |
| Run the browser tests | `npm run test:e2e` |
| Run the unit tests | `npm run test:unit` |
| Check types | `npm run typecheck` |
| Build the static site into `dist` | `npm run build` |

The browser tests build the app and start it themselves. They need Playwright's Chromium: install it once with `npx playwright install chromium`.

## Where things are

- `src/tracker.ts`: the tracker logic, with no knowledge of the screen or browser
- `src/storage.ts`: loads and saves the data in the browser ([ADR-0001](docs/adr/0001-store-data-in-the-browser.md))
- `src/components/ui`: shadcn/ui components
- `e2e`: browser tests
- `e2e/fixtures/sample-email.html`: a made-up, messy lesson email for testing paste

Terms are defined in [GLOSSARY.md](GLOSSARY.md).
