# Build Plan

**Project:** Online Ordering System for Abu Khaled Restaurant (مطعم أبو خالد)
**Based on:** `srs.md` version 1.3 and `design.md`
**Last updated:** 25 December 2026

## How to use this file

- Do the tasks in order, one at a time. Tick a task only when its "Done when" line is true.
- **Agent** tasks are done by the AI agent and reviewed by the human. **Human** tasks need an account, a secret, the database, or a real device.
- Every agent task also requires that tests, lint, and type check pass.
- `AC`, `US`, `D`, and `Q` numbers refer to `srs.md`. US5, US13, and US14 have no acceptance criteria, so their tasks refer to decisions instead.
- The human creates the git tag at the end of each stage, after everything in it is committed.
- **If time runs short:** after tag `v0.3-build-must`, go straight to stage 4. Should and Could can follow after launch.

| Stage | Content | Tag |
| --- | --- | --- |
| 1 | Setup | `v0.1-setup` |
| 2 | Database | `v0.2-database` |
| 3A | Build: Must | `v0.3-build-must` |
| 3B | Build: Should | `v0.4-build-should` |
| 3C | Build: Could | `v0.5-build-could` |
| 4 | Testing | `v0.6-tested` |
| 5 | Deployment | `v1.0-launch` |

## Stage 1: Setup

- [x] **T1.1 Create the project** (Human)
  - Do: run `create-next-app` with the recommended defaults. Then add the `docs` folder.
  - Done when: the starter page opens locally, and the first commit exists.
- [x] **T1.2 Add the agent rules** (Human)
  - Do: `create-next-app` already creates an `AGENTS.md`. Keep its generated blocks and add the project rules below them. If you use Claude Code, make sure `CLAUDE.md` exists and contains the line `@AGENTS.md`.
  - Done when: a new agent session can say which rules apply to `.env` files and the database.
- [ ] **T1.3 Packages and test tools** (Agent)
  - Do: add `@supabase/supabase-js`, `@supabase/ssr`, `zod`, `server-only`, and `vitest`. These are approved. Add the scripts `test` (one run, no watching) and `typecheck`. Make `server-only` importable inside Vitest.
  - Done when: one sample test passes, and `lint`, `typecheck`, and `build` pass.
- [ ] **T1.4 Arabic base layout** (Agent)
  - Do: set the page language to Arabic and the direction to right to left. Replace the starter page with an empty layout that suits a phone and a tablet.
  - Done when: text and layout run right to left at phone and tablet widths (SRS section 6).
- [x] **T1.5 Supabase project** (Human)
  - Do: create a project on the Free plan, in a region near the restaurant. Turn off public sign-up. Put the three environment variables in `.env.local`.
  - Done when: the file exists, git ignores it, and nobody can create an account on their own (AC12.1).
- [ ] **T1.6 Supabase clients** (Agent)
  - Do: create a session client for staff login, and the admin client in `lib/supabase/admin.ts`, the only file that reads the secret key.
  - Done when: importing the admin client into a browser component makes the build fail. Try it once, then undo it.

**Tag:** `v0.1-setup`

## Stage 2: Database

The agent writes SQL files. The human runs them, in order.

- [ ] **T2.1 Tables** (Agent)
  - Do: write the tables in `design.md` section 3, with limits for statuses, order types, cancel reasons, and quantity 1 to 20, and unique values for the order number, tracking token, and idempotency key.
  - Done when: every field in the diagram exists, and the limits cover AC2.2 and AC4.3.
- [ ] **T2.2 Close direct access** (Agent)
  - Do: enable row-level security on every table with no policies. Remove table access and function access from the public roles. New functions are open to everyone by default, so repeat this for each function.
  - Done when: the file covers every table and function (AC12.1, AC12.2).
- [ ] **T2.3 Function: record an order** (Agent)
  - Do: save the order, its items, and the first history entry together. A known key returns the original order. Check again that each item is available, that its price matches, and that its combined quantity is at most 20.
  - Done when: the file handles AC2.2, AC2.3, AC2.4, AC4.2, and AC4.3, with a short comment for each case.
- [ ] **T2.4 Function: change a status** (Agent)
  - Do: move or cancel an order only if it is still in the expected status, and write the history entry in the same step.
  - Done when: the file handles AC8.4, AC8.5, and AC8.6, and nothing can leave `delivered` or `cancelled` (AC19.6).
- [ ] **T2.5 Sample data and staff roles** (Agent)
  - Do: write one file with 4 categories and 16 invented items, and one file that sets the `kitchen` or `manager` role in `app_metadata`, with placeholder emails.
  - Done when: both files are ready, and no real email or phone number is in the repository.
- [ ] **T2.6 Run the files** (Human)
  - Do: create one kitchen account and one manager account in Supabase. Put the real emails in the role file only when running it, not in the repository. Run all files in order.
  - Done when: the tables and sample data are visible in the dashboard, and both accounts have the right role.
- [ ] **T2.7 Check that access is closed** (Human)
  - Do: try to read each table and call each function with the publishable key only, logged out and then logged in as the kitchen.
  - Done when: every attempt is refused (AC12.1, AC12.2).
- [ ] **T2.8 Database types** (Agent)
  - Do: write TypeScript types that match the SQL files.
  - Done when: the type check passes, and the statuses and cancel reasons are defined in one place.

**Tag:** `v0.2-database`

## Stage 3A: Build, Must

### Rules without screens

- [ ] **T3.1 Cart and price rules** (Agent)
  - Do: write plain functions for the total, the combined quantity limit, the large-order check, and detecting a changed price.
  - Done when: tests cover AC2.2, AC2.4, AC7.5, and AC7.6, including 20 and 21 across two lines, and totals of exactly 200 and just above it.
- [ ] **T3.2 Status and cancel rules** (Agent)
  - Do: write plain functions that say who may move an order, who may cancel it, and with which reasons.
  - Done when: tests cover every combination of role, status, and reason (AC8.4, AC9.2, AC9.3, AC19.4 to AC19.7).
- [ ] **T3.3 Order views** (Agent)
  - Do: build separate replies for the customer, the kitchen, and the manager, each from its own list of allowed fields.
  - Done when: tests prove that the kitchen reply has no phone number or family name (AC7.4, AC12.2), that the manager reply has both (AC12.4), and that the customer reply hides the reason for `fake_order` and `no_show` (AC3.4).

### Customer

- [ ] **T3.4 Menu page** (Agent)
  - Do: show available items by category, with name, price, and short description.
  - Done when: AC1.1, AC1.2, and AC1.3 pass, and an item hidden in the database is gone after a page refresh.
- [ ] **T3.5 Cart** (Agent)
  - Do: add, change, and remove items, with a note for each line.
  - Done when: AC2.2 passes on the screen, including the same item on two lines.
- [ ] **T3.6 Submit an order on the server** (Agent)
  - Do: check the request in the order given in `design.md` section 5, then record it with the function from T2.3.
  - Done when: tests cover AC2.1, AC2.3, AC2.4, AC2.6, and AC4.2. Require the names and phone number, but add no other format rules.
- [ ] **T3.7 Checkout page** (Agent)
  - Do: collect first name, family name, phone number, and «هنا» or «سفري». Show the messages for a hidden item, a changed price, and missing fields.
  - Done when: AC2.1, AC2.3, AC2.4, and AC2.6 pass on the screen.
- [ ] **T3.8 Safe retry** (Agent)
  - Do: keep the cart and the key in the browser until the order is confirmed. Reuse the key on every retry. Show the items that were actually recorded.
  - Done when: AC4.1, AC4.2, and AC4.3 pass, including after a page reload.
- [ ] **T3.9 Tracking page** (Agent)
  - Do: show the order number, items, total, and status, opened by the tracking token. Above 200 shekels, show «قد يتصل بك المطعم للتأكد».
  - Done when: AC2.5, AC3.2, AC3.3, and AC3.4 pass, and an order number in the address does not open an order.
- [ ] **T3.10 Customer polling** (Agent)
  - Do: refresh every 3 seconds, pause in the background, refresh at once on return, and stop at a final status.
  - Done when: AC3.1 passes, and the browser network panel shows no requests while the page is in the background (D32).

### Staff access

- [ ] **T3.11 Login and roles** (Agent)
  - Do: build the login page, one role check used by every staff action and route, and `proxy.ts` to refresh the session.
  - Done when: AC12.1 and AC12.3 pass. For AC12.5, a disabled account cannot log in, and its open session stops working too. Explain in the plan how this is checked, because a valid token alone does not prove that the account is still active.

### Kitchen

- [ ] **T3.12 Kitchen orders screen** (Agent)
  - Do: list active orders with number, first name, items, quantities, notes, order type, total, and the «طلب كبير» badge.
  - Done when: AC7.4, AC7.5, and AC7.6 pass, and the content of AC7.1 is complete.
- [ ] **T3.13 Kitchen polling, sound, and offline warning** (Agent)
  - Do: refresh every 3 seconds without pausing, play a sound for a new order, and warn when offline. Browsers block sound until someone taps the page, so show clearly when sound is off.
  - Done when: AC7.1, AC7.2, and AC7.3 pass.
- [ ] **T3.14 Move the status** (Agent)
  - Do: one button for the next status, using the function from T2.4.
  - Done when: AC8.1 to AC8.6 pass.
- [ ] **T3.15 Kitchen cancel** (Agent)
  - Do: cancel with the reason «نفدت وجبة».
  - Done when: AC9.1, AC9.2, and AC9.3 pass.
- [ ] **T3.16 Hide and restore items** (Agent)
  - Do: build the kitchen items page.
  - Done when: AC10.1, AC10.2, and AC10.3 pass, and the page cannot change a price (AC11.3).

### Manager

- [ ] **T3.17 Manager orders screen** (Agent)
  - Do: list all orders, newest first and in pages, with names, phone numbers, statuses, and the «طلب كبير» badge. Refresh every 3 seconds while open.
  - Done when: AC12.4, AC19.1, AC20.1, and AC20.2 pass.
- [ ] **T3.18 Manager cancel** (Agent)
  - Do: offer only the reasons allowed at the current status. In the kitchen, a cancelled order must be shown as «ملغي» with its reason and a sound, not simply disappear.
  - Done when: AC7.7, AC19.2 to AC19.7, and AC20.3 pass.
- [ ] **T3.19 Manager prices and availability** (Agent)
  - Do: edit prices, and hide and restore items.
  - Done when: AC10.1, AC10.2, AC11.1, AC11.2, and AC11.3 pass.

**Tag:** `v0.3-build-must`

## Stage 3B: Build, Should

- [ ] **T3.20 Ready banner** (Agent)
  - Do: show a large «طلبك جاهز» banner on the tracking page.
  - Done when: it appears within 5 seconds while the page is open, and at once when the customer returns to it (US5, D27).
- [ ] **T3.21 Add and edit items** (Agent)
  - Do: let the manager add and edit an item: name, price, optional short description, and an existing category. No photos and no deleting.
  - Done when: a new item appears in the menu, a kitchen account is refused, and recorded orders do not change (US13, D31, D43).

**Tag:** `v0.4-build-should`

## Stage 3C: Build, Could

- [ ] **T3.22 Summary calculation** (Agent)
  - Do: compute the number of orders, sales, and the 5 most-ordered items for one day, by restaurant local time. Ask the human for the time zone name first.
  - Done when: tests prove that only `delivered` orders count, and that orders just before and after midnight fall on the right day (US14, D29, D34, D40).
- [ ] **T3.23 Summary page** (Agent)
  - Do: show the summary to the manager only.
  - Done when: the figures match a day counted by hand, and a kitchen account is refused (US14).

**Tag:** `v0.5-build-could`

## Stage 4: Testing

- [ ] **T4.1 Coverage list** (Agent)
  - Do: write `docs/test-checklist.md`, listing every AC with its automated test or the manual steps to check it.
  - Done when: no AC in `srs.md` is missing from the list.
- [ ] **T4.2 Permission tests** (Agent)
  - Do: test every staff action and route as a visitor, as the kitchen, and as the manager.
  - Done when: AC11.3, AC12.1, AC12.2, AC12.3, AC19.5, and AC19.6 pass for every one of them.
- [ ] **T4.3 Security review** (Agent)
  - Do: without changing code, look for the secret key outside its file, phone numbers in logs or kitchen replies, staff actions without a role check, and cached order data.
  - Done when: a short report lists each finding, or says that there are none. Each finding becomes its own task.
- [ ] **T4.4 Interface text check** (Agent)
  - Do: compare all Arabic text on the screens with `srs.md` and `design.md`.
  - Done when: every agreed text matches exactly, and any other text is listed for the human to approve.
- [ ] **T4.5 Internet drops** (Human)
  - Do: cut the connection before submitting, right after submitting, and on the kitchen screen.
  - Done when: AC4.1, AC4.2, AC7.2, and AC7.3 pass.
- [ ] **T4.6 Simultaneous actions** (Human)
  - Do: change one order from the kitchen and the manager at the same moment. Tap submit several times quickly.
  - Done when: AC4.3 and AC8.6 pass.
- [ ] **T4.7 Full run** (Human)
  - Do: with a phone, a kitchen screen, and a manager screen, complete one normal order, one large order, and one cancellation for each reason. Time the updates.
  - Done when: every change appears within 5 seconds (AC3.1, AC7.1, AC7.7, AC9.1, AC19.2), and every customer text matches `design.md` section 7.

**Tag:** `v0.6-tested`

## Stage 5: Deployment

### Trial: Vercel Pro and Supabase Free (D41)

- [ ] **T5.1 Deploy the trial** (Human)
  - Do: create the project on Vercel Pro, add the three environment variables, and choose a function region close to the Supabase region.
  - Done when: the customer, kitchen, and manager pages work at the trial address.
- [ ] **T5.2 Try it in the restaurant** (Human)
  - Do: use the real tablet on the restaurant internet for a full lunch period, with invented names and phone numbers. Keep the screen on and plugged in.
  - Done when: AC7.1, AC7.2, and AC7.3 pass on that tablet, the sound is loud enough, and Abu Khaled has listed his remarks.
  - Note: the workshop demo deploy runs on Vercel Hobby (educational, no real customers). Move the project to Vercel Pro before this task, as D41 and ADR-008 require.
- [ ] **T5.3 Fix the remarks** (Agent)
  - Do: fix one remark at a time. A remark that asks for something new goes to `srs.md` first.
  - Done when: each remark is fixed or recorded as out of scope, and all tests still pass.

### Launch: Vercel Pro and Supabase Pro (D36)

- [ ] **T5.4 Settle the retention period** (Human)
  - Do: agree with Abu Khaled on how long phone numbers are kept [? Q16]. Update `srs.md` and `design.md`.
  - Done when: Q16 is closed, and a new task is added here for whatever it requires.
- [ ] **T5.5 Move Supabase to Pro** (Human)
  - Done when: the project is on the Pro plan, and the first daily backup is visible in the dashboard.
- [ ] **T5.6 Clear the trial data** (Agent writes, Human runs)
  - Do: write a SQL file that removes the trial orders with their items and history. The human checks the file and runs it. Deleting cannot be undone.
  - Done when: no trial orders remain, and the menu and staff accounts are untouched.
- [ ] **T5.7 Real menu and accounts** (Human)
  - Do: enter the real categories, items, and prices. Create the real staff accounts with their roles, and disable the trial accounts.
  - Done when: Abu Khaled has checked every item and price, and AC12.5 passes for a disabled trial account.
- [ ] **T5.8 Launch check** (Human)
  - Do: on the live address, place one order and take it to «تم التسليم», and cancel another. Then share the link with customers.
  - Done when: both orders behave as in `design.md` sections 6 and 7, and the launch is within one month of the client's approval (D26).

**Tag:** `v1.0-launch`
