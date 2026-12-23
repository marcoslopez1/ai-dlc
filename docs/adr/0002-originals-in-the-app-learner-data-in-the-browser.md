# Ship the Originals in the app, keep each learner's data in their browser

Anyone with the link can use the app, and everyone starts with the same Originals, which are files in the repo published with the app. Each learner's Notes, Done marks and edits to Modules are stored only in their own browser, with no server, database or login. This keeps the app simple and free to run, keeps Notes private, and means that a stranger can't damage the course for others.

## Considered options

- **One shared version that anyone can edit.** It needs an online database, and a way to undo vandalism.
- **Sign-in for a chosen group.** It would allow private Content, but it needs accounts and different hosting.
- **Content only in each learner's browser.** We did this first, for a single learner, and dropped it because everyone had to paste in every lesson email by hand.

## Consequences

- The repo and the site are public, and old versions stay in the repo's history. The course's real Content needs the author's permission before it is added.
- Only someone who can change the repo can change an Original. Edits in Settings affect only that learner.
- Clearing the browser's site data erases a learner's work, so Backup export and import is an essential feature, not an extra. Nothing syncs between devices.
- Browser storage is tied to the app's web address. Changing the address means moving the data with a Backup.
