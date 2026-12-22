# Store data in the browser

The tracker has one learner using one browser, so all Modules, Content, Notes and Done marks are stored in that browser, with no server, database or login. We chose this over an online database because it is simpler to build and run and keeps private Notes off the network, and we accept that Progress does not sync between devices.

## Consequences

- Clearing the browser's site data erases everything, so Backup export and import is an essential feature, not an extra.
- Browser storage is tied to the app's web address. Changing the address means moving the data with a Backup, so choose a fixed address before entering real Notes.
