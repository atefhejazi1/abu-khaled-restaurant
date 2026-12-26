# Architecture Decision Records

**Project:** Online Ordering System for Abu Khaled Restaurant (مطعم أبو خالد)
**Based on:** `srs.md` version 1.3
**Last updated:** 25 December 2026

How to read this file:

- `US`, `AC`, `D`, and `Q` numbers refer to `srs.md`. `ADR` numbers refer to this file.
- **[?]** marks a point that is not settled. Only Q16 is still open.
- An option marked † was not discussed when the decision was made. It was added here for completeness.

| ADR | Decision | Status |
| --- | --- | --- |
| ADR-001 | A single Next.js application | Accepted |
| ADR-002 | Supabase and Vercel instead of our own server | Accepted |
| ADR-003 | Poll every 3 seconds, paused in the background for customers | Accepted |
| ADR-004 | The phone number never reaches the kitchen | Accepted |
| ADR-005 | Prices are computed on the server | Accepted |
| ADR-006 | Duplicate-order protection | Accepted |
| ADR-007 | Two staff roles | Accepted |
| ADR-008 | Vercel Pro and Supabase Free for the trial, both paid at launch | Accepted |

## ADR-001: A single Next.js application

**Related:** D8, SRS section 7

**Context.** One developer, a small budget, and a launch within one month of client approval. The front end must use React or Next.js. The load is light: 80 to 150 orders per day, one branch.

**Options considered**

| Option | For | Against |
| --- | --- | --- |
| A. One Next.js application for pages and server logic | One project and one deployment; fastest to build | Business logic can get mixed into the pages; separating it later takes work |
| B. React front end with a separate API | Clear separation; the API could serve a mobile app or a point-of-sale system | Two projects to set up, deploy, and secure; slower for one developer |

**Decision.** Option A.

**Consequences**

- One codebase, one deployment, and one place for permission checks.
- Business rules must live in server modules, not in page components. `design.md` section 2 lists the modules.
- Another client, such as a mobile app, cannot be added without first exposing an API.

**When to revisit.** A native app, a point-of-sale integration, or a second team becomes a real requirement.

## ADR-002: Supabase and Vercel instead of our own server

**Related:** D9, D10

**Context.** The first proposal was PostgreSQL on a small server that we run. One developer would then have to maintain the server, manage backups, and build a login system.

**Options considered**

| Option | For | Against |
| --- | --- | --- |
| A. Own server with PostgreSQL | Fixed price; full control | Server upkeep, backups, and login are all our work |
| B. Supabase for the database and staff login, Vercel for the application | Managed database, ready-made login, and simple deployment | Two monthly subscriptions; usage limits; dependence on two providers |

**Decision.** Option B. Staff use Supabase Auth accounts, so there is no users table and no stored passwords in our schema.

**Consequences**

- Daily backups come with the paid Supabase plan only. See ADR-008.
- The database is standard PostgreSQL, so the data can be moved. Staff login would have to be replaced.
- The application and the database should run in regions close to each other. Vercel functions run in one default region unless this is changed.

**When to revisit.** The monthly cost grows well beyond the approved amount, or a provider becomes unavailable or unsuitable for the restaurant.

## ADR-003: Poll every 3 seconds, paused in the background for customers

**Related:** D11, D17, D32, US3, US7

**Context.** An order or status change must appear within 5 seconds. The internet sometimes drops briefly, and missed orders must appear when it returns.

**Options considered**

| Option | For | Against |
| --- | --- | --- |
| A. Poll the server every 3 seconds | Simple; recovers by itself after a drop, because each reply holds the current state | Many small requests, most with no change |
| B. WebSocket | Instant updates; fewer requests | Reconnecting and catching up on missed orders must be built and tested |
| C. Supabase Realtime † | Instant updates without our own socket server | The browser would listen to the database directly, which conflicts with ADR-004 unless extra protection is added |

**Decision.** Option A, with these rules:

- **Kitchen screen:** polls every 3 seconds and never pauses.
- **Manager screens:** poll every 3 seconds while open.
- **Customer tracking page:** polls every 3 seconds. It pauses while in the background, polls again as soon as it returns to the front, and stops when the order is «تم التسليم» or «ملغي».

**Consequences**

- Each kitchen reply must contain all active orders, not only new ones. This is what makes recovery after a drop automatic.
- A customer whose page is in the background sees «طلبك جاهز» only after returning to the page.
- The 5-second limit leaves about 2 seconds for the request itself, so replies must stay small and fast.
- Without the background pause, usage is estimated at about 2.7 million requests per month. This assumes 12 opening hours, 150 orders per day, and 20 minutes of tracking per order. The pause lowers it.

**When to revisit.** Request cost becomes significant, 5 seconds is no longer fast enough, or more branches are added.

## ADR-004: The phone number never reaches the kitchen

**Related:** D12, D18, D35, US12, AC7.4, AC12.2

**Context.** The client does not want customer phone numbers visible to all staff. Only the manager needs them, to call about large orders.

**Options considered**

| Option | For | Against |
| --- | --- | --- |
| A. Hide the number in the kitchen interface | Very little work | The number still reaches the tablet and can be read there; this is not protection |
| B. Row-level security in the database only | Enforced by the database | It controls rows, not columns, so it cannot hide one field of an order |
| C. Remove the number on the server before replying | The number never leaves the server for a kitchen account | Every read must go through our server |

**Decision.** Option C. All reads and writes go through the Next.js server. The browser has no direct access to any table.

**Consequences**

- Row-level security is enabled on every table, with no policy that lets a browser in. Default access grants for public roles are removed.
- The kitchen reply is built from an explicit list of allowed fields. A new column is therefore hidden until someone adds it on purpose.
- The kitchen receives the first name only. The family name is removed in the same way.
- The server uses a privileged database key that bypasses row-level security. The key must never reach the browser, and each server action must check the role itself.
- Phone numbers must also stay out of logs and error messages.

**When to revisit.** A new role is added, or the browser needs direct database access. The retention period for phone numbers is still open [? Q16].

## ADR-005: Prices are computed on the server

**Related:** D13, D20, US2, US11, AC2.3, AC2.4, AC11.2

**Context.** Prices change often, and items run out almost every day. A customer may submit a cart that holds an old price or a hidden item. Anything sent from a browser can also be altered.

**Options considered**

| Option | For | Against |
| --- | --- | --- |
| A. Accept the total sent by the browser | Simplest | Wrong or altered prices would be accepted |
| B. Compute on the server and silently apply the new price | Always correct | The customer pays a price they never saw |
| C. Compute on the server and ask the customer to confirm any change | Correct and fair | One extra step when a price changes |

**Decision.** Option C. The browser sends the items, quantities, notes, and the prices the customer saw. The server reads the current prices, compares, and computes the total. The prices sent by the browser are used only to detect a change.

**Consequences**

- If a price changed, no order is recorded until the customer confirms the new price.
- If an item is hidden, no order is recorded until the customer removes it.
- The order keeps a copy of each item name and price, so later price changes do not affect it.
- The 200-shekel check uses the total computed by the server.

**When to revisit.** Discounts, sizes, add-ons, or electronic payment are introduced.

## ADR-006: Duplicate-order protection

**Related:** US4, AC4.1, AC4.2, AC4.3

**Context.** The internet sometimes drops for a short time. An order may arrive while its confirmation does not, so the customer submits again. There is no prepayment, so a duplicate would be cooked and wasted.

**Options considered**

| Option | For | Against |
| --- | --- | --- |
| A. Disable the submit button after the first tap | Very little work | Does not help when the confirmation is lost or the page is reloaded |
| B. Reject similar orders from the same phone number within a few minutes † | No extra data needed | Blocks real repeat orders; "similar" is a guess |
| C. A unique key for each order attempt, enforced by the database | Exact; covers lost confirmations and repeated taps | The key must be kept in the browser until the order is confirmed |

**Decision.** Option C, together with disabling the button as a convenience.

**Consequences**

- The key is created once per order attempt and reused on every retry. It is replaced only after the customer sees the confirmation.
- When a known key arrives again, the server returns the original order and records nothing new.
- If the first attempt did arrive and the customer then edited the cart before retrying, the original order still stands. The confirmation must therefore show the items that were actually recorded.
- This protects the customer's submission only. Two staff members changing one order at the same moment is a separate rule (D42), described in `design.md` section 8.
- Two orders placed on purpose have different keys, so both are accepted.

**When to revisit.** Duplicates still appear in practice, or orders start arriving from another channel.

## ADR-007: Two staff roles

**Related:** D3, D10, D16, D24, D33, D39, D43, US12

**Context.** The restaurant has a kitchen team and a manager. There is no separate cashier and no driver. Only the manager may edit prices, see phone numbers, cancel a «جاهز» order, or choose the reason «الزبون طلب الإلغاء».

**Options considered**

| Option | For | Against |
| --- | --- | --- |
| A. One shared staff account | No role logic | Breaks the privacy and price rules |
| B. Two fixed roles, stored in the account | Matches how the restaurant works | A new role needs a code change |
| C. Configurable roles and permissions † | Flexible | More to build than one branch needs |

**Decision.** Option B, with the roles `kitchen` and `manager`. The role is stored in `app_metadata` of the Supabase account. It must not be stored in `user_metadata`, because users can edit that themselves.

**Consequences**

- The server checks the role on every staff request. Hiding a button is not a permission check.
- When an employee leaves, the account is disabled, not deleted, so the status history keeps its author.
- If the kitchen shares one account on the tablet, the history shows that account and not the individual person.
- There is no screen for managing staff accounts (D43). They are created and disabled in the Supabase dashboard.

**When to revisit.** A cashier, driver, or second branch is added, or the client needs to know which person made each change.

## ADR-008: Vercel Pro and Supabase Free for the trial, both paid at launch

**Related:** D9, D25, D36, D41, SRS section 7

**Context.** The budget is small. The client approved about 45 US dollars per month at launch. The first plan was to run the whole trial on free plans (D36). The Vercel terms then turned out to allow the free Hobby plan for personal or non-commercial use only. Vercel's guidelines, as quoted in its community forum, count paid development work as commercial, so a trial for this restaurant probably falls outside them. Prices and limits below were checked on 25 December 2026.

| | Free plan | Paid plan |
| --- | --- | --- |
| Supabase | May pause after a week of low activity; no daily backups | Pro, 25 US dollars per month: no pausing, daily backups kept for 7 days |
| Vercel | 1 million function requests per month; personal or non-commercial use only | Pro, 20 US dollars per month for one developer seat, including 20 dollars of usage credit |

**Options considered**

| Option | For | Against |
| --- | --- | --- |
| A. Free plans throughout | No cost | Outside the Vercel terms; no daily backups, possible pausing, and a request limit below the estimated real usage |
| B. Both paid from the first day | No limits to watch | Supabase cost before the client has seen a working system |
| C. Free plans for the trial, both paid at launch | Cost starts at launch | Outside the Vercel terms during the trial |
| D. Supabase Free, with the application on the developer's machine for the trial | No cost | The restaurant cannot test it on its own |
| E. Vercel Pro from the trial, Supabase Free until launch | Within the terms; the kitchen can test on its real tablet | About 20 dollars per month during the trial |

**Decision.** Option E. It replaces option C, which was chosen first.

| Stage | Vercel | Supabase | Base cost per month |
| --- | --- | --- | --- |
| Trial | Pro | Free | 20 US dollars |
| Launch | Pro | Pro | 45 US dollars |

**Consequences**

- Supabase must move to Pro before the first real customer order.
- During the trial there are no daily backups, and the database may pause after a week of low activity.
- Use invented customer names and phone numbers during the trial.
- The amounts are base prices. Taxes and extra usage are added to them.

**When to revisit.** At launch, after the first full month of real usage, and whenever either provider changes its prices.

**Sources**

- Supabase pricing: https://supabase.com/pricing
- Supabase project pausing: https://supabase.com/kb/faqs/platform/free-project-pausing
- Vercel Hobby plan: https://vercel.com/docs/plans/hobby
- Vercel terms, section 4: https://vercel.com/legal/terms
- Vercel community answer quoting the definition of commercial use: https://community.vercel.com/t/question-about-commercial-usage/23321
- Vercel function pricing: https://vercel.com/docs/functions/usage-and-pricing
