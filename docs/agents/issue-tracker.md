# Issue tracker: GitHub

Issues and specs for this repo live as GitHub issues in `marcoslopez1/ai-dlc`.

**Use `gh api` (REST) for all operations.** Claude Code cloud sessions refuse GitHub's GraphQL API, so `gh issue`, `gh pr`, `gh label` and `gh repo view` fail there. The `gh api` commands below work both in the cloud and on a local machine. When a skill names one of the refused commands, use the equivalent here.

## Conventions

Run these inside the clone: `gh` fills in `{owner}` and `{repo}` from the git remote. Replace `<...>` yourself. For lists, use `per_page=100&page=N` and increase N until a page comes back empty.

- **Create an issue**: `gh api repos/{owner}/{repo}/issues -f title="..." -F body=@<file> -f 'labels[]=<label>'`. Write multi-line bodies to a temporary file first, or use `-F body=@-` with a heredoc.
- **Read an issue**: `gh api repos/{owner}/{repo}/issues/<n>`, then `gh api 'repos/{owner}/{repo}/issues/<n>/comments?per_page=100'`.
- **List issues**: `gh api 'repos/{owner}/{repo}/issues?state=open&per_page=100' --jq '[.[] | select(.pull_request | not) | {number, title, body, labels: [.labels[].name]}]'`. Add `&labels=<label>` to filter. This endpoint also returns PRs, hence the `select`.
- **Edit an issue**: `gh api -X PATCH repos/{owner}/{repo}/issues/<n> -F body=@<file>`.
- **Get a database id**: `gh api repos/{owner}/{repo}/issues/<n> --jq .id`. The next two operations need this id, _not_ the `#number` or `node_id`.
- **Make an issue a sub-issue of a parent**: `gh api -X POST repos/{owner}/{repo}/issues/<parent>/sub_issues -F sub_issue_id=<child-db-id>`. If unavailable, put `Part of #<parent>` at the top of the child body.
- **Blocking**: `gh api -X POST repos/{owner}/{repo}/issues/<child>/dependencies/blocked_by -F issue_id=<blocker-db-id>`. If unavailable, put `Blocked by: #<n>, #<n>` at the top of the child body. A ticket is unblocked when every blocker is closed.
- **Count open blockers**: `gh api repos/{owner}/{repo}/issues/<n> --jq .issue_dependencies_summary.blocked_by` (0 means startable).
- **Comment on an issue**: `gh api repos/{owner}/{repo}/issues/<n>/comments -F body=@<file>`.
- **Apply a label**: `gh api repos/{owner}/{repo}/issues/<n>/labels -f 'labels[]=<label>'`.
- **Remove a label**: `gh api -X DELETE repos/{owner}/{repo}/issues/<n>/labels/<label>`.
- **Create a label**: `gh api repos/{owner}/{repo}/labels -f name=<label> -f color=<hex> -f description="..."`.
- **Close**: comment with the explanation, then `gh api -X PATCH repos/{owner}/{repo}/issues/<n> -f state=closed -f state_reason=completed` (or `not_planned` for `wontfix`).

File issues only into this repo. Never file into `mattpocock/skills`, where these skills come from.

## Pull requests as a triage surface

**PRs as a request surface: no.** _(Set to `yes` if this repo treats external PRs as feature requests; `/triage` reads this flag.)_

When set to `yes`, PRs run through the same labels and states as issues. Commenting, labelling and closing use the issue commands above, since a PR shares its number with an issue.

- **Read a PR**: `gh api repos/{owner}/{repo}/pulls/<n>`, comments as for an issue, and `gh api repos/{owner}/{repo}/pulls/<n> -H 'Accept: application/vnd.github.diff'` for the diff.
- **List external PRs for triage**: `gh api 'repos/{owner}/{repo}/pulls?state=open&per_page=100' --jq '.[] | select(.author_association | IN("OWNER","MEMBER","COLLABORATOR") | not) | {number, title, author: .user.login, author_association, labels: [.labels[].name]}'`.

A bare `#42` may be an issue or a PR: read it as an issue, and it is a PR if the result has a `pull_request` field.

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## When a skill says "fetch the relevant ticket"

Read it as in **Read an issue** above.

## Wayfinding operations

Used by `/wayfinder`. The **map** is a single issue with **child** issues as tickets.

- **Map**: a single issue labelled `wayfinder:map`, holding the Notes / Decisions-so-far / Fog body.
- **Child ticket**: a sub-issue of the map, labelled `wayfinder:<type>` (`research`/`prototype`/`grilling`/`task`). If sub-issues are unavailable, add it to a task list in the map body and put `Part of #<map>` at the top of the child body. Once claimed, the ticket is assigned to the driving dev.
- **Blocking**: see **Blocking** under Conventions.
- **Frontier query**: list the map's open sub-issues with no assignee and no open blocker, in map order; the first wins. `gh api 'repos/{owner}/{repo}/issues/<map>/sub_issues?per_page=100' --jq '.[] | select(.state == "open" and (.assignees | length) == 0 and .issue_dependencies_summary.blocked_by == 0) | "#\(.number) \(.title)"'`. Without sub-issues, read the children from the map's task list and drop any with an assignee or an open issue in its `Blocked by` line.
- **Claim**: `gh api repos/{owner}/{repo}/issues/<n>/assignees -f "assignees[]=$(gh api user --jq .login)"`, the session's first write.
- **Resolve**: comment with the answer, close the issue, then add a context pointer (gist + link) under the map's `## Decisions so far` heading.
