<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Project Rules for AI Coding Agents

Online ordering system for Abu Khaled Restaurant (مطعم أبو خالد): one branch, pickup only, cash only.
The interface is Arabic, right to left. Code, comments, commits, and technical files are in English.

> `create-next-app` and `next dev` write their own blocks into this file. Keep those blocks. If they conflict with the rules below, the rules below win.

## Read first

1. `docs/srs.md`: what to build. User stories (US), acceptance criteria (AC), decisions (D).
2. `docs/design.md`: pages, data model, permissions, order flow, cancel reasons.
3. `docs/decisions.md`: why it is built this way (ADR).
4. `docs/tasks.md`: the plan. Work on the task you were given and nothing else.

If two files disagree, or something is marked **[?]**, stop and ask. Do not add requirements.

## Stack

- Next.js (App Router), TypeScript, Tailwind CSS, npm. Import alias `@/*`, no `src/` folder.
- Supabase through `@supabase/supabase-js` and `@supabase/ssr`. Zod for input. Vitest for tests.
- Hosting: Vercel.
- Next.js 16 uses `proxy.ts`, not `middleware.ts`. Before using a Next.js API, read its guide in `node_modules/next/dist/docs/`.

## Environment variables

| Name | Where it may be used |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Anywhere |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Staff login and session only, never to read or write tables |
| `SUPABASE_SECRET_KEY` | Server only |

- Read `SUPABASE_SECRET_KEY` in one file only, `lib/supabase/admin.ts`. That file starts with `import "server-only"`.
- Never give the secret key a `NEXT_PUBLIC_` name, log it, or return it.

## Architecture rules

- The browser never reaches the database. All reads and writes go through server modules.
- Pages and route handlers call modules. Only modules call the database.
- Keep business rules in plain functions with no database or Next.js imports, so Vitest can test them.
- Shared test helpers go in `tests/helpers/`, never in `lib/`.
- Validate all input on the server with Zod.
- Check the staff role on the server in every staff action and route. `proxy.ts` and hidden buttons are not permission checks.
- Read the role from `app_metadata`, never from `user_metadata`. Never trust `getSession()` on the server.
- Never cache menu, order, or staff data. Cache Components is on by default, so do not put `use cache` on code that reads them.
- Changes that belong together (order, items, history) go in one Postgres function, so all are saved or none.

## Domain rules

- **Statuses:** `new` → `preparing` → `ready` → `delivered`, one step at a time, no undo. Only the kitchen moves them forward.
- **Cancel:** a reason is always required. `delivered` and `cancelled` are final.

| Reason | Who | From |
| --- | --- | --- |
| `item_unavailable` | Kitchen, manager | `new`, `preparing` |
| `customer_request` | Manager | `new`, `preparing` |
| `restaurant_closed` | Manager | `new`, `preparing` |
| `fake_order` | Manager | `new`, `preparing`, `ready` |
| `no_show` | Manager | `ready` |

- For `fake_order` and `no_show`, the customer sees only «ملغي، تواصل مع المطعم». Never send the real reason to the customer.
- **Privacy:** never send `customer_phone` or `customer_family_name` to the kitchen. Build each reply from a list of allowed fields. Keep both out of logs.
- **Prices:** the server computes the total from current prices. If a price changed, the customer confirms first. Orders keep a copy of item names and prices. Calculate in agorot (whole numbers), not decimals.
- **Quantity:** at most 20 of one item per order, added across lines with different notes.
- **Large order:** total above 200 shekels, not 200 exactly. It gets the «طلب كبير» badge and never blocks the kitchen.
- **Duplicates:** one `idempotency_key` per order attempt. A known key returns the original order.
- **Simultaneous changes:** a change succeeds only if the order is still in the status the employee saw.
- **Polling:** every 3 seconds. The customer page pauses in the background and stops at a final status. The kitchen screen never pauses.
- **Tracking link:** open orders by `tracking_token`, never by order number.
- Use Arabic interface text exactly as written in `docs/`. If a text you need is not there, propose it and ask.

## Workflow

1. Read the task and its AC numbers. Write a short plan and ask about anything unclear. Wait for approval before editing.
2. Do one task at a time. Do not touch unrelated files.
3. Add or update tests for the AC numbers in the task.
4. After each change, run `npm test`, `npm run lint`, and `npm run typecheck`. Fix what fails.
5. Explain briefly what changed, which ACs are covered, and what the human must check by hand.
6. Suggest a commit message. The human reviews the diff and commits.

## Never

- Never read or edit `.env` files of any kind.
- Never add or upgrade a package without asking first.
- Never run commands against the database. Write SQL files in `supabase/migrations/`; the human runs them. Never change a file that has already been run; add a new one.
- Never deploy, push, commit, or tag.
- Never change a test's expected value just to make it pass. If the test looks wrong, explain why and ask.
