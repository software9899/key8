# Repository workflow

The owner has enabled automatic publishing of completed implementation updates
for `software9899/key8` via remote `origin`.

After finishing an authorized code update, use the installed
`git-auto-push-merge` skill (`~/.codex/skills/git-auto-push-merge/SKILL.md`) to
commit the task changes, push a task branch, and merge into the agreed target.
Do not request routine commit/push/merge confirmation again. Respect required
checks, protected branches, execution permissions and unrelated local work.
This Git authorization does not itself authorize production deployment.

The owner means the repository's primary/default branch, not a literal branch
named `master`. For `software9899/key8`, the confirmed target is `main` on
`origin`. Use `main` for subsequent updates without asking again. If the remote
default is intentionally changed later, follow the new primary branch after
verifying that change; do not create a separate `master` branch.
