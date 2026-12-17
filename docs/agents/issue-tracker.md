# Issue tracker: GitHub

Issues and specs for this repository live in GitHub Issues. Use the `gh` CLI for all issue operations.

## Conventions

- **Create an issue**: `gh issue create --title "..." --body "..."`
- **Read an issue**: `gh issue view <number> --json number,title,body,labels,comments`
- **List issues**: `gh issue list --state open --json number,title,body,labels,comments`
- **Comment on an issue**: `gh issue comment <number> --body "..."`
- **Apply or remove labels**: `gh issue edit <number> --add-label "..."` / `--remove-label "..."`
- **Close an issue**: post the explanation with `gh issue comment <number> --body "..."`, then `gh issue close <number>`

Infer the repository from `git remote -v`; `gh` does this automatically inside this clone.

File issues only into `pwang313-canada/MushroomIdentifier`. Before the first issue operation in a session, confirm the target repository with:

```bash
gh repo view --json nameWithOwner
```

## Pull requests as a triage surface

**PRs as a request surface: no.**

Set this flag to `yes` only if external pull requests should be handled as feature requests by triage workflows.

## When a skill says "publish to the issue tracker"

Create a GitHub issue.

## When a skill says "fetch the relevant ticket"

Read it as a GitHub issue.
