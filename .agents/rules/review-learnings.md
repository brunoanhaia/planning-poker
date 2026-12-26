# Review Learnings

Reusable engineering rules distilled from CodeRabbit reviews.
Read automatically by OpenCode CLI (via `opencode.jsonc`) and kept in sync with `.opencodereview/rule.json`.

## Learned from PR #153 (2026-12-26)

- **[correctness]** (`.github/workflows/**`) For comment-triggered workflows, explicitly resolve PR refs (head/base SHA or ref) before checking out or reviewing; do not rely on implicit event refs.
- **[correctness]** (`.github/workflows/**`) When deduplicating workflow runs or comments, key the check to the current head SHA so later pushes are not skipped by stale duplicate detection.
- **[security]** (`.github/workflows/**`) Pin third-party CLI/tool versions to an exact release in workflow inputs; never allow `latest` to resolve at runtime in jobs with secrets or tokens.
- **[architecture]** (`AGENTS.md`) Update AGENTS.md whenever review workflows, commands, or automation handoffs change, documenting new commands and generated artifacts.
