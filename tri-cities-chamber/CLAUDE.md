@AGENTS.md

## Development Process

- TDD: red (write a failing test first), green (smallest code to pass), refactor (clean up, re-run).
- Commands: /sync (preflight), /phase (plan the next phase), /done (validate and open PR), /landed (post-merge).
- Never commit to dev or main. Branch from dev as features/<name>, open a PR into dev, a teammate reviews it.
- Read docs/DECISIONS.md and docs/IMPLEMENTATION_PLAN.md before work. Docs map: docs/INFORMATION.md.
- DECISIONS.md is append-only: add a dated entry, never edit or delete old ones.
- Do not edit AGENTS.md (next dev rewrites it).
- Ask before adding dependencies or changing shared config (package.json, .claude/*).
- Dev server: npm run dev. Lint: npm run lint. Build: npm run build. Tests: npm test (Vitest, *.test.ts next to the code).
- Core agents in .claude/agents: code-quality-validator, test-coverage-validator, pr-writer, code-reviewer, docs-updater. Optional: security-auditor, refactoring-specialist, acceptance-criteria-validator.

## Architecture rules (see ARCHITECTURE.md)

- Read data with usePlannerData(); change it only through store functions in hooks/use-planner-store.ts.
- Small components only show what their parent passes in.
- Pure logic goes in lib/planner/*, so it is easy to test.
- Data lives in Supabase (see DECISIONS.md 2026-11-13). The browser never queries it directly: the store calls server actions in lib/db/actions.ts, which check the session and call lib/db/planner-repo.ts.

## Security

- Runtime: work only inside this project folder; never use sudo or admin rights.
- Scanning: for OWASP checks, the optional security-auditor agent can help.
- Secrets: never commit .env, keys, or tokens (use .env.local).

## Code Style

- Types: required (TypeScript, strict mode).
- Components: functional components + hooks only.
- Comments: plain-language comment on every function, matching the existing files.
- Formatting: no special Unicode in code/output.

## Brand and landing page context

### Product summary

Tu-Do (always written with the hyphen) is a contract reader that turns sponsorship agreements into tasks. Staff upload a signed contract, check what Tu-Do found (partner, event, amount, payment dates), and every payment becomes a reminder on a shared calendar and task list. Each contract keeps a history of who changed what, so anyone on the team, including a new intern, can see what is due and why. It is built for the Tri-Cities Chamber of Commerce and is still in development.

### Audience and the core problem

- Audience: chamber of commerce staff who manage sponsorships, and the short-term interns who help them. Many are not very tech-savvy.
- The problem, in their words: "Entering a contract takes forever, and once it's in, payments and promises get lost in e-blasts and spreadsheets. Our interns don't know where anything is."

### Brand tokens

- Colors:
  - Navy `#262B68` (logo ring, primary calls to action)
  - Cyan-blue `#0084BD` (logo checkmark, links and secondary buttons)
  - App navy `#1D3A5E` (main buttons inside the app)
  - White `#FFFFFF` (backgrounds)
  - Do not use peach (the old hero color `#FFCDBD`) anywhere.
- Font: Public Sans for everything (loaded in `app/layout.tsx` via `next/font/google`).
- Logo: `public/tudo-logo-light.png` (navy "TU-DO" with a yellow checkmark in a blue circle, for light mode) and `public/tudo-logo-dark.png` (cream version, for dark mode). Use `components/app-shell/tudo-logo.tsx`, which swaps them by theme. App icon: `app/icon.png`.

### Tone of voice

Plain and friendly. Short sentences, everyday words, talk to the reader as "you". Explain what happens, not how clever it is.

Examples that sound like us:
- "Upload your contract. We'll pull out the dates and amounts so you don't have to type them."
- "Every payment shows up on your calendar, so nothing slips through the cracks."
- "New to the team? Everything that's due this week is on one page."

### Rules for marketing copy

- Never invent statistics, customer names, customer logos or testimonials. Use `[PLACEHOLDER]` instead.
- Only state claims listed in `content/facts.md`, with their source. If a claim is not there, use `[PLACEHOLDER]`.
- Do not say "AI-powered" or imply AI reads the contract (the reader is simulated for now).
- Do not say "secure", "never lose data" or anything similar (no backend yet; data lives in the browser).
- Do not use "Trusted by..." or name any chamber or partner as a customer.
- Avoid jargon such as "synergy", "leverage" or "seamless".
