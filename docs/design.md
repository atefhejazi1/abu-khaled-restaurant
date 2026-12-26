# System Design

**Project:** Online Ordering System for Abu Khaled Restaurant (مطعم أبو خالد)
**Based on:** `srs.md` version 1.3 and `decisions.md`
**Last updated:** 25 December 2026

How to read this file:

- `US`, `AC`, `D`, and `Q` numbers refer to `srs.md`. `ADR` numbers refer to `decisions.md`.
- **[?]** marks a point that is not settled. Do not build on it until it is answered. Only Q16 is open; see section 10.
- Text in Arabic is interface text. Use it exactly as written.

## 1. Pages

| Page | Path | Who | Purpose | Stories |
| --- | --- | --- | --- | --- |
| Menu | `/` | Customer | Available items by category, with name, price, and short description; the cart | US1, US2 |
| Checkout | `/checkout` | Customer | First name, family name, phone number, «هنا» or «سفري», and submit | US2, US4 |
| Tracking | `/track/{token}` | Customer | Order number, items, total, status, and the «طلبك جاهز» banner | US3, US5 |
| Login | `/login` | Staff | Supabase Auth login; opens the right screen for the role | US12 |
| Kitchen orders | `/kitchen` | Kitchen | Active orders, next status, cancel, sound alert, and offline warning | US7, US8, US9, US20 |
| Kitchen items | `/kitchen/items` | Kitchen | Hide and restore items | US10 |
| Manager orders | `/manager/orders` | Manager | All orders with names and phone numbers, the «طلب كبير» badge, and cancel | US19, US20 |
| Manager menu | `/manager/menu` | Manager | Edit prices, hide and restore items, add and edit items | US10, US11, US13 |
| Daily summary | `/manager/summary` | Manager | Number of orders, sales, and the 5 most-ordered items | US14 |

- US5 and US13 are Should, and US14 is Could. Build the Must pages first.
- The manager orders for a caller through the same customer pages, using the customer's name and phone number, and then sends the customer the tracking link.
- All customer pages are designed for mobile phones. The kitchen pages are designed for a tablet. The interface is Arabic and right to left.

## 2. Main Modules

All modules below run on the server. Pages call modules, and only modules reach the database.

| Module | Responsibility | Decisions |
| --- | --- | --- |
| Menu | Read available items; hide, restore, add, and edit items; change prices | ADR-005 |
| Ordering | Check the cart, compute prices and the total, and record the order once | ADR-005, ADR-006 |
| Order lifecycle | The only place that changes a status or cancels an order; writes the status history | D14, D24, D33, D42 |
| Order views | Build a separate reply for the customer, the kitchen, and the manager, each with its own allowed fields | ADR-004 |
| Access | Identify the account, read its role, and reject anything the role may not do | ADR-007 |
| Reporting | The daily summary | D29, D34, D40 |

One part runs in the browser: **Polling**. It requests the current state every 3 seconds, pauses the customer page in the background, and shows the offline warning (ADR-003).

## 3. Data Model

```mermaid
erDiagram
    CATEGORIES ||--o{ MENU_ITEMS : contains
    MENU_ITEMS ||--o{ ORDER_ITEMS : "ordered as"
    ORDERS ||--|{ ORDER_ITEMS : includes
    ORDERS ||--|{ ORDER_STATUS_HISTORY : logs
    AUTH_USERS |o--o{ ORDER_STATUS_HISTORY : changes

    CATEGORIES {
        int id PK
        string name
        int sort_order
    }
    MENU_ITEMS {
        int id PK
        int category_id FK
        string name
        string description "optional, short"
        int price_agorot "agorot"
        boolean is_available "false = hidden"
    }
    ORDERS {
        int id PK
        int order_number UK "shown to customer and staff"
        string tracking_token UK "random, used in the link"
        string idempotency_key UK "one per order attempt"
        string customer_first_name
        string customer_family_name "manager only"
        string customer_phone "manager only"
        string order_type "dine_in, takeaway"
        string status "new, preparing, ready, delivered, cancelled"
        string cancel_reason "null, item_unavailable, customer_request, restaurant_closed, fake_order, no_show"
        int total_agorot "agorot, computed on the server"
        datetime created_at
    }
    ORDER_ITEMS {
        int id PK
        int order_id FK
        int menu_item_id FK
        string item_name "copy at order time"
        int unit_price_agorot "agorot, copy at order time"
        int quantity "1 to 20"
        string note "optional"
    }
    ORDER_STATUS_HISTORY {
        int id PK
        int order_id FK
        uuid changed_by FK "null when the customer places the order"
        string status
        datetime created_at
    }
    AUTH_USERS {
        uuid id PK "managed by Supabase"
        string email
        json app_metadata "role: kitchen or manager"
    }
```

Money is stored as integer agorot (1 shekel = 100 agorot) in the `_agorot` columns, never as decimals.

## 4. Permissions per Table

The browser has no direct access to any table (ADR-004). The table below is what the server allows for each user.

| Table | Customer | Kitchen | Manager |
| --- | --- | --- | --- |
| `CATEGORIES` | Read | Read | Read |
| `MENU_ITEMS` | Read available items only | Read all; change `is_available` only | Read all; change `is_available` and `price_agorot`; add and edit items |
| `ORDERS` | Create; read one order through its tracking token | Read, without `customer_phone` and `customer_family_name`; move to the next status; cancel within the limits in section 7 | Read all fields; cancel within the limits in section 7 |
| `ORDER_ITEMS` | Create with the order; read with that order | Read | Read |
| `ORDER_STATUS_HISTORY` | None | None | None |
| `AUTH_USERS` | None | Own login only | Own login only |

- The history is written by the Order lifecycle module on every change. No screen shows it in this version.
- Nobody can delete an order or edit its items after it is recorded.
- An item is hidden, not deleted, because recorded orders refer to it.
- There is no screen for managing categories or staff accounts (D43). Both are managed in the Supabase dashboard.

## 5. Order Flow

1. The customer opens the menu and fills the cart. No account is needed.
2. At checkout, the customer enters the first name, family name, and phone number, and chooses «هنا» or «سفري». A unique key is created for this order attempt.
3. The customer submits. If the internet drops, the cart and the key are kept, and the customer is told that the order did not arrive.
4. The server checks the request in this order:
   1. If the key is already known, return the original order and stop.
   2. If a name or the phone number is missing, ask the customer to complete it.
   3. If an item is hidden, ask the customer to remove it.
   4. If an item has a combined quantity above 20, reject it and state the maximum.
   5. If a price differs from the one the customer saw, ask the customer to confirm the new price.
5. The server records the order, its items, and the first history entry together. Either all of them are saved or none.
6. The customer goes to the tracking page. For a total above 200 shekels, it shows «قد يتصل بك المطعم للتأكد».
7. Within 5 seconds the order appears in the kitchen with a sound. An order above 200 shekels also carries the «طلب كبير» badge, for the kitchen and the manager.
8. The kitchen starts immediately. For a large order, the manager calls the customer at the same time.
9. The kitchen moves the order through its statuses. When it becomes «جاهز», the tracking page shows «طلبك جاهز».
10. The employee collects the cash shown on the screen and taps «تم التسليم».

## 6. Order Statuses

| Code | Interface text | Next status | Who moves it forward | Who can cancel |
| --- | --- | --- | --- | --- |
| `new` | «جديد» | `preparing` | Kitchen | Kitchen, manager |
| `preparing` | «قيد التحضير» | `ready` | Kitchen | Kitchen, manager |
| `ready` | «جاهز» | `delivered` | Kitchen | Manager only |
| `delivered` | «تم التسليم» | None, final | – | Nobody |
| `cancelled` | «ملغي» | None, final | – | – |

- Statuses move forward one step at a time. There is no undo and no skipping.
- «تم التسليم» means that the cash was collected.

## 7. Cancel Reasons

A reason is required for every cancellation (AC9.2).

| Code | Staff text | Customer text | Who | Allowed from |
| --- | --- | --- | --- | --- |
| `item_unavailable` | «نفدت وجبة» | «ملغي» and the reason «نفدت وجبة» | Kitchen, manager | `new`, `preparing` |
| `customer_request` | «الزبون طلب الإلغاء» | «ملغي» and the reason «الزبون طلب الإلغاء» | Manager | `new`, `preparing` |
| `restaurant_closed` | «المطعم مسكّر» | «ملغي» and the reason «المطعم مسكّر» | Manager | `new`, `preparing` |
| `fake_order` | «طلب وهمي» | «ملغي، تواصل مع المطعم» | Manager | `new`, `preparing`, `ready` |
| `no_show` | «الزبون ما إجا» | «ملغي، تواصل مع المطعم» | Manager | `ready` |

- The screen offers only the reasons that the role may use at the current status. For the kitchen this is always «نفدت وجبة» alone.
- For a «جاهز» order, the manager has only «طلب وهمي» and «الزبون ما إجا» (D33, D44).
- For `fake_order` and `no_show`, the server sends the customer only the customer text. The real reason must not appear anywhere in the reply.
- When the manager cancels an order that is «قيد التحضير», the kitchen hears an alert and sees «ملغي» with the staff text.

## 8. Rules Not Shown in the Diagram

**Orders**

- **Large order:** a total above 200 shekels. Exactly 200 is not a large order. It is computed from the total and not stored.
- **Quantity limit:** 20 per item per order. If the item appears on more than one line with different notes, the quantities are added together.
- **Total:** the sum of unit price times quantity over all lines. It never changes after the order is recorded.
- **Tracking link:** uses a random token. The order number must not open an order, because it is easy to guess.
- **Two people acting at once (D42, AC8.6):** a status change or cancellation succeeds only if the order is still in the status the employee saw. Otherwise nothing changes, and the screen shows the current status.

**Menu**

- Hiding an item affects new orders only. Recorded orders stay as they are.
- Items have no photos in this version.

**Privacy and access**

- The kitchen reply contains the first name and never the family name or the phone number.
- The role is read from `app_metadata` on the server for every staff request.
- A disabled account cannot log in (AC12.5). An open session must also stop working, so the server checks that the account is still active.

**Reporting**

- Sales, the number of orders, and the 5 most-ordered items all count only orders that are «تم التسليم» (D34, D40).
- The day starts and ends by local time at the restaurant, not by server time.

## 9. Risks

| Risk | Effect | Mitigation |
| --- | --- | --- |
| The tablet sleeps, or its browser is in the background | Polling slows or stops, and orders are missed | Keep the screen on and plugged in, with the kitchen page always in front; test on the real tablet |
| The browser blocks sound until someone taps the page | The first order arrives silently | The employee taps once to enable sound at the start of each shift; show clearly when sound is off |
| A long internet outage at the restaurant | The kitchen sees no orders while customers keep ordering | The offline warning shows at once; missed orders appear when the connection returns. The SRS covers short drops only |
| Fake orders, since there is no prepayment | Wasted food | The «طلب كبير» badge and the manager's call. Orders of 200 shekels or less are not checked |
| An order arrives while the restaurant is closed | The customer waits for an order nobody is preparing | The manager cancels it with «المطعم مسكّر». This depends on the manager noticing it |
| A wrong tap on a status | The customer sees a wrong status, and it cannot be undone | Keep the status and cancel buttons large and well apart |
| The privileged database key leaks, or a role check is missing | Phone numbers are exposed or prices changed | Keep the key on the server only; put role checks in the Access module; test every action with a kitchen account |
| Supabase is still on the free plan at launch | No daily backups, and the database may be paused | Make the move to Supabase Pro a launch condition (ADR-008) |
| 12 Must stories, one developer, one month | Late launch | Build the core first: order, kitchen screen, and tracking. Then the other Must stories, and Should only after that |

## 10. Open Points

| No. | Question | Proposal |
| --- | --- | --- |
| [?] Q16 | How long are customer phone numbers kept? To be settled before launch | None |

Q23 to Q26 were answered and are recorded in `srs.md` as D38 to D41.
