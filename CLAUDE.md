# Tabibi Go — rules for Claude Code

## Project
- Monorepo: apps/client/web (Next.js 16, JavaScript/JSX only), apps/client/api (Express + MongoDB), apps/admin/web, apps/admin/api.
- Docs: docs/client-frontend/ARCHITECTURE.md and docs/client-frontend/DESIGN_SYSTEM.md. Read only the section you need.
- Never TypeScript: no .ts, .tsx or tsconfig files.

## Work fast, keep context small
- Start writing code early. Before the first edit, read only the files the task names plus the files you will change (about 8 at most). No full-repo exploration.
- Search before reading: find the exact file and lines with Grep/Glob, then Read with offset/limit. Never read more than ~400 lines of one file at once.
- Never read node_modules, .next, dist, build, lock files, logs, minified files or .env files.
- Trim long command output: `npm run build 2>&1 | tail -40` (PowerShell: `| Select-Object -Last 40`), `npm install --silent`, `git diff --stat` before any full diff.
- Never start a dev server in the foreground. Check with a build, a lint or a single request, then move on.
- Small steps: edit -> build or lint -> one-line result. Don't re-read files you just wrote.
- Use at most one subagent, and only for a large read-only search.
- Never read or write .env files. Add new variables to .env.example and tell me which values to set.
- I test APIs myself in Postman. Don't write test files unless the task asks for them.

## Large tasks
- Do only the phase you are given.
- At the end of a phase, write a handoff of at most 40 lines to docs/progress/<feature>.md: what was done, files changed, endpoints with request/response shapes, what's next.

# Compact instructions
When compacting, keep: the current phase and its remaining steps, files changed, API endpoints with their request/response shapes, and unresolved errors. Drop file contents and command output.
