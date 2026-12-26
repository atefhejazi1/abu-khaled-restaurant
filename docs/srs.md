# Software Requirements Specification (SRS)

**Online Ordering System for Abu Khaled Restaurant (مطعم أبو خالد)**

| Item | Value |
| --- | --- |
| Version | 1.3, pending client approval |
| Date | 25 December 2026 |
| Restaurant name | Abu Khaled Restaurant (مطعم أبو خالد) |

The mark **[?]** means a point is undecided, or is a proposal the client has not confirmed. The number beside it, such as [? Q16], refers to the question in section 10.

The system interface is in Arabic. Interface text appears in this document in Arabic, with the English meaning beside it. Use the Arabic text in the interface exactly as written.

## 1. System Purpose

A mobile website where customers place their own orders, the order reaches the kitchen immediately, and the customer follows its status without calling. The system solves three existing problems:

- Orders get lost at busy times.
- Many calls ask “Where is my order?”
- Orders are passed to the kitchen verbally, by the cashier calling them out.

**Minimum version acceptable for launch:** the customer orders, the kitchen sees the order immediately, and the customer follows its status.

## 2. Users and Roles

| User | Can do | Cannot do |
| --- | --- | --- |
| Customer | Browse the menu, place an order, and follow its status. | Edit or cancel the order in the system; the customer calls the restaurant. |
| Kitchen (tablet) | See orders, change their status, cancel an order when a dish has run out, hide an item that has run out and restore it, and collect the cash on handover. | See customer phone numbers (only the first name is shown) or edit prices. |
| Manager | Edit prices, hide and restore items, see all orders with customer phone numbers, cancel an order at any stage before delivery, call to check large orders, and order on behalf of a caller through the same link. | — |

There is no separate cashier role and no driver role.

**Order statuses:** «جديد» (New), then «قيد التحضير» (Preparing), then «جاهز» (Ready), then «تم التسليم» (Delivered). The kitchen and the manager can change an order to «ملغي» (Cancelled) from «جديد» or «قيد التحضير», and only the manager can do so from «جاهز». A status cannot be undone.

## 3. User Stories by Priority

### 3.1 Must: Required for launch

| ID | Story |
| --- | --- |
| US1 | **As a** customer, **I want** to browse available items and their prices by category, **so that** I can choose without calling. |
| US2 | **As a** customer, **I want** to place an order with quantities and a note for each item, choosing «هنا» (Dine-in) or «سفري» (Takeaway), **so that** my order arrives correctly. |
| US3 | **As a** customer, **I want** to follow the status of my order, **so that** I do not have to call and ask about it. |
| US4 | **As a** customer, **I want** my order not to be lost or duplicated if the internet drops, **so that** I am sure it arrived exactly once. |
| US7 | **As a** kitchen employee, **I want** new orders to appear immediately with a sound, **so that** no order is lost at busy times. |
| US8 | **As a** kitchen employee, **I want** to change the order status with one tap, with «تم التسليم» (Delivered) meaning that I collected the cash, **so that** the customer knows where the order stands and the payment is recorded. |
| US9 | **As a** kitchen employee, **I want** to cancel an order whose dish has run out, giving the reason, **so that** the customer knows immediately. |
| US10 | **As a** kitchen employee or manager, **I want** to hide an item as soon as it runs out and restore it when it is available again, **so that** nobody orders an unavailable item. |
| US11 | **As a** manager, **I want** to edit prices myself, **so that** the menu stays correct. |
| US12 | **As a** manager, **I want** a login with permissions for each role, **so that** nobody but me sees customer phone numbers. |
| US19 | **As a** manager, **I want** to see all orders with customer phone numbers and cancel an order before it is delivered, giving the reason, **so that** I can act when a customer calls. |
| US20 | **As a** manager, **I want** a clear «طلب كبير» (Large order) badge, shown to me and the kitchen, on every order above 200 shekels, **so that** I can call to check while preparation continues. |

### 3.2 Should: Important, but launch is possible without them

| ID | Story |
| --- | --- |
| US5 | **As a** customer, **I want** a large «طلبك جاهز» (Your order is ready) banner on the tracking page when my order is ready, **so that** I arrive at the right time. |
| US13 | **As a** manager, **I want** to add and edit items, **so that** I do not need a developer. |

### 3.3 Could: Extra, if time allows

| ID | Story |
| --- | --- |
| US14 | **As a** manager, **I want** a daily summary of the number of orders, sales, and the 5 most-ordered items, counting only orders that are «تم التسليم» (Delivered), **so that** I know what is ordered most. |

### 3.4 Won't: Not in this version

| ID | Story |
| --- | --- |
| US6 | **As a** customer, **I want** an estimated preparation time, **so that** I can plan my arrival. |
| US15 | **As a** customer, **I want** my order delivered, **so that** I do not have to come to the restaurant. |
| US16 | **As a** customer, **I want** to pay electronically, **so that** I do not have to carry cash. |
| US17 | **As a** customer, **I want** to choose sizes and add-ons, **so that** I can customise my meal. |
| US18 | **As a** customer, **I want** to edit or cancel my order, **so that** I do not have to call the restaurant. |

**Menu limits** (US1 and US2): currently 16 items in 4 categories; the maximum quantity of one item per order is 20. Each item has a name, a price, and an optional short description, with no photos.

## 4. MoSCoW Prioritisation

| Priority | Stories | Meaning |
| --- | --- | --- |
| Must | US1, US2, US3, US4, US7, US8, US9, US10, US11, US12, US19, US20 | Required for launch |
| Should | US5, US13 | Important, but launch is possible without them |
| Could | US14 | Extra, if time allows |
| Won't | US6, US15, US16, US17, US18 | Not in this version |

## 5. Acceptance Criteria

The criteria below cover all Must stories.

### US1: Browse the menu

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC1.1 | Items are available | The customer opens the menu | The items appear by category, each with its name, price, and short description if there is one. |
| AC1.2 | An item is hidden | The customer opens the menu | The item does not appear. |
| AC1.3 | The customer has no account | The customer opens the site link | The customer can browse and order without logging in. |

### US2: Place an order

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC2.1 | The cart contains available items | The customer enters a first name, family name, and phone number and submits | The order is recorded as «جديد» (New), and the customer sees the order number and total, with no prepayment. |
| AC2.2 | The quantity of an item is 20 | The customer tries to increase it | The system prevents it and states the maximum. |
| AC2.3 | An item was hidden while in the cart | The customer submits the order | The order is not recorded, and the customer is asked to remove the item. |
| AC2.4 | The price of an item in the cart has changed | The customer submits the order | The customer sees the new price and confirms it before the order is recorded. |
| AC2.5 | The order total is above 200 shekels | The customer submits it | It is accepted immediately like any other order, and the customer sees «قد يتصل بك المطعم للتأكد» (The restaurant may call you to check). |
| AC2.6 | The first name, family name, or phone number is empty | The customer submits the order | The order is not recorded, and the customer is asked to complete what is missing. |

### US3: Follow the order status

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC3.1 | The tracking page is open | The kitchen changes the status | The page updates within 5 seconds without reloading. |
| AC3.2 | The kitchen or manager cancelled the order for a reason other than «طلب وهمي» (Fake order) or «الزبون ما إجا» (Customer did not come) | The customer opens the tracking page | The customer sees «ملغي» (Cancelled) and the reason. |
| AC3.3 | The customer closed the page | The customer reopens the order link | The customer sees the latest status. |
| AC3.4 | The order was cancelled with the reason «طلب وهمي» (Fake order) or «الزبون ما إجا» (Customer did not come) | The customer opens the tracking page | The customer sees «ملغي، تواصل مع المطعم» (Cancelled, contact the restaurant) without the reason. |

### US4: No lost or duplicate orders

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC4.1 | The internet dropped before the order arrived | The customer submits the order | The customer is told that the order did not arrive, and the cart stays as it was so it can be submitted again. |
| AC4.2 | The order arrived, but the internet dropped before the confirmation appeared | The customer submits again | No second order is recorded, and the customer sees the same order number. |
| AC4.3 | The customer is on the page for submitting the order | The customer taps the submit button more than once | Only one order is recorded. |

### US7: Order reaches the kitchen

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC7.1 | The tablet is online | An order is recorded | It appears within 5 seconds with a sound, showing its number, the customer first name, items, quantities, the note for each item, order type, and total. |
| AC7.2 | The tablet lost its connection | The connection returns | All missed orders appear without duplicates. |
| AC7.3 | The tablet is offline | The employee looks at the screen | A clear offline warning is shown. |
| AC7.4 | A kitchen employee has opened an order | The employee views its details | The customer phone number is not shown. |
| AC7.5 | An order total is above 200 shekels | The order arrives | The «طلب كبير» (Large order) badge appears for the kitchen and the manager, and preparation can start immediately. |
| AC7.6 | An order total is 200 shekels or less | The order arrives | It appears without the badge. |
| AC7.7 | The kitchen is preparing an order | The manager cancels it with the reason «طلب وهمي» (Fake order) | «ملغي» (Cancelled) appears with the reason and an alert sound within 5 seconds, so preparation stops. |

### US8: Change the order status

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC8.1 | The order is «جديد» (New) | The kitchen taps the next status | It becomes «قيد التحضير» (Preparing) with one tap. |
| AC8.2 | The order is «قيد التحضير» (Preparing) | The kitchen taps the next status | It becomes «جاهز» (Ready) with one tap. |
| AC8.3 | The order is «جاهز» (Ready) and its total is shown on the screen | The employee collects the cash and taps «تم التسليم» | It becomes «تم التسليم» (Delivered), which means the cash was collected. |
| AC8.4 | The order status has changed | The kitchen wants to return to the previous status | The system does not allow it. |
| AC8.5 | Any order | Its status changes | The change is logged in the status history with its time and the account that made it. |
| AC8.6 | The kitchen and the manager change the same order at the same moment | Both changes reach the system | Only the first succeeds, and the second person sees the current status. |

### US9: Kitchen cancels an order whose dish has run out

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC9.1 | The order is «جديد» (New) or «قيد التحضير» (Preparing), and one of its dishes has run out | The kitchen cancels it with the reason «نفدت وجبة» (A dish has run out) | It becomes «ملغي» (Cancelled), and the customer sees the reason «نفدت وجبة» on the tracking page within 5 seconds. |
| AC9.2 | The kitchen is cancelling an order | No reason is given | The order is not cancelled until a reason is given. |
| AC9.3 | The order is «جاهز» (Ready) or «تم التسليم» (Delivered) | The kitchen wants to cancel it | The system does not allow the kitchen to cancel it. |

### US10: Hide and restore an item

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC10.1 | The item is shown in the menu | The kitchen or manager hides it | It does not appear to anyone who opens the menu afterwards, and no new order containing it is accepted. |
| AC10.2 | The item is hidden | The kitchen or manager restores it | It appears in the menu and can be ordered. |
| AC10.3 | A recorded order contains the item | The item is hidden | The recorded order does not change. |

### US11: Edit prices

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC11.1 | The manager is logged in | The manager edits an item price | The new price appears in the menu and applies to new orders. |
| AC11.2 | An order was recorded before the change | The item price changes | The item price and total in that order stay as they were. |
| AC11.3 | The user has a kitchen account | The user tries to edit a price | The system rejects the change. |

### US12: Login and permissions

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC12.1 | The user is not logged in | The user opens the kitchen or manager screen | The user is asked to log in and sees no data. |
| AC12.2 | The user has a kitchen account | The user opens the orders | Only the first name is shown, and the server never sends the customer phone number. |
| AC12.3 | The user has a kitchen account | The user opens the manager screen | The system denies access. |
| AC12.4 | The user has a manager account | The user opens the orders | Customer names and phone numbers are shown. |
| AC12.5 | An employee account is disabled | The employee tries to log in | The system refuses the login. |

### US19: Manager handles orders

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC19.1 | The manager is logged in | The manager opens the orders | All orders and their statuses are shown with customer names and phone numbers. |
| AC19.2 | The order is «جديد» (New) or «قيد التحضير» (Preparing) | The manager cancels it and gives the reason | It becomes «ملغي» (Cancelled), and this appears to the kitchen and the customer within 5 seconds. |
| AC19.3 | An order arrived while the restaurant is closed | The manager cancels it with the reason «المطعم مسكّر» (Restaurant closed) | The customer sees «ملغي» and the reason «المطعم مسكّر». |
| AC19.4 | The order is «جاهز» (Ready) | The manager cancels it with the reason «طلب وهمي» (Fake order) or «الزبون ما إجا» (Customer did not come) | It becomes «ملغي» (Cancelled), and the customer sees the message in AC3.4. |
| AC19.5 | The order is «جاهز» (Ready) | The manager wants to cancel it | Only two reasons are available: «طلب وهمي» (Fake order) and «الزبون ما إجا» (Customer did not come). |
| AC19.6 | The order is «تم التسليم» (Delivered) | The manager wants to cancel it | The system does not allow it. |
| AC19.7 | The customer called to cancel an order that is «جديد» (New) or «قيد التحضير» (Preparing) | The manager cancels it with the reason «الزبون طلب الإلغاء» (Customer asked to cancel) | The customer sees «ملغي» and the reason «الزبون طلب الإلغاء». The kitchen is not offered this reason when cancelling. |

### US20: Large order badge

| ID | Given | When | Then |
| --- | --- | --- | --- |
| AC20.1 | An order total is above 200 shekels | The manager opens the orders | The «طلب كبير» (Large order) badge and the customer phone number are shown so the manager can call. |
| AC20.2 | The manager has not called the customer yet | The kitchen starts preparation | The system allows it without waiting. |
| AC20.3 | The order proves fake while it is «جديد» (New) or «قيد التحضير» (Preparing) | The manager cancels it with the reason «طلب وهمي» (Fake order) | Preparation stops as in AC7.7, and the customer sees the message in AC3.4. |

## 6. Non-Functional Requirements

| Area | Requirement |
| --- | --- |
| Language and devices | An Arabic website that works on mobile phones for customers and on a tablet for the kitchen. |
| Update speed | Screens poll the server every 3 seconds, and an order or status change appears within 5 seconds. The customer page stops polling while it is in the background or after the order is finished; the kitchen screen never stops. |
| Internet drops | A short outage does not lose or duplicate an order, and missed orders appear when the connection returns. |
| Privacy | Only the manager sees the customer phone number, and the server never sends it to the kitchen. The kitchen sees only the first name. How long numbers are kept is undecided [? Q16]. |
| Permissions | Staff log in with accounts, and each account has a role: manager or kitchen. Customers order without an account. |
| Workload | 80 to 150 orders per day, with the peak at lunchtime. |
| Record accuracy | Each order keeps the item name and price as they were when ordered, and every status change is logged. |

## 7. Constraints

- One developer and a small budget. Running cost is about 20 US dollars per month during the trial and about 45 US dollars per month at launch, before taxes and extra usage.
- Launch within one month of the client approving this document.
- One branch, with pickup at the restaurant only: dine-in or takeaway.
- Cash on pickup; orders are accepted without prepayment.
- Approved technology: a single Next.js application on Vercel, with Supabase for the database and staff login.

## 8. Out of Scope

The following are not in this version:

- Delivery and drivers (US15).
- Electronic payment (US16), and therefore refunds.
- Sizes and add-ons (US17); a free-text note for each item is used instead.
- Customers editing or cancelling their order in the system (US18).
- Integration with a point-of-sale system.
- More than one branch.
- Taking orders through WhatsApp.
- Estimated preparation time (US6).
- SMS messages.
- Item photos.
- Undoing an order status.
- Automatically blocking orders outside opening hours.
- Screens for managing staff accounts and categories; these are managed in Supabase.

## 9. Decisions Made During Review

| ID | Decision | Relates to |
| --- | --- | --- |
| D1 | Orders are no longer taken through WhatsApp. Callers are sent the link, and if they cannot use it, the manager orders for them through the same link. | US2 |
| D2 | The manager can cancel orders, not only the kitchen. The stages for cancelling are in D24 and D33. | US19 |
| D3 | The kitchen can hide an item that has run out. Prices are for the manager only. | US10, US11 |
| D4 | Whoever taps «تم التسليم» (Delivered) is the person who collects the cash. | US8 |
| D5 | A phone number is enough verification for now, and the manager personally calls to check orders above 200 shekels. | US20 |
| D6 | The kitchen does not wait for a large order to be confirmed and starts immediately. If it proves fake, the manager cancels it with the reason «طلب وهمي» (Fake order). | US20 |
| D7 | Notes are for each item, not for the whole order. | US2 |
| D8 | One Next.js application instead of a separate front end and API, because there is one developer and one month. | Constraints |
| D9 | Supabase and Vercel instead of a self-managed server, so the developer does not have to manage a server and backups or build a login system. | Constraints |
| D10 | Staff use Supabase Auth accounts, and there is no users table with passwords. The role is stored in `app_metadata` so employees cannot change it themselves. | US12 |
| D11 | Screens poll the server every 3 seconds. | US3, US7 |
| D12 | The customer phone number never reaches the kitchen: all reads and writes go through the Next.js server, with no direct table access from the browser. | US12 |
| D13 | Each order stores a copy of the item name and price. | US2, US11 |
| D14 | A status history is kept for every order. | US8 |
| D15 | If an item appears more than once in an order with different notes, the limit of 20 applies to its combined quantity. | US2 |
| D16 | The account of an employee who leaves is disabled, not deleted, so the status history stays correct. | US12 |
| D17 | An order or status change appears within 5 seconds at most. | US3, US7 |
| D18 | The customer name is required along with the phone number, and the kitchen sees only the first name. | US2, US7, US12 |
| D19 | The order total appears on the kitchen screen, so whoever hands over the order can collect the amount. | US7, US8 |
| D20 | If an item in the cart runs out, the customer is asked to remove it; if its price changes, the customer is asked to confirm the new price. | US2 |
| D21 | Large order message: «قد يتصل بك المطعم للتأكد» (The restaurant may call you to check). Fake order message: «ملغي، تواصل مع المطعم» (Cancelled, contact the restaurant). | US2, US3 |
| D22 | An alert sound plays in the kitchen when the manager cancels an order being prepared. | US7, US19 |
| D23 | Both the kitchen and the manager can restore an item. | US10 |
| D24 | A status cannot be undone in this version, and an order can be cancelled only from «جديد» (New) or «قيد التحضير» (Preparing), except as stated in D33. | US8, US9, US19 |
| D25 | The client approved a cost of about 45 US dollars per month at launch. The trial plans are in D41. | Constraints |
| D26 | Launch is within one month of the client approving the document. | Constraints |
| D27 | The ready alert is a large «طلبك جاهز» (Your order is ready) banner on the tracking page only. A customer who closed the page reopens the link, and there are no SMS messages. | US5 |
| D28 | Estimated preparation time is not in this version. | US6 |
| D29 | Daily summary: number of orders, sales, and the 5 most-ordered items. | US14 |
| D30 | Orders are always accepted. If one arrives while the restaurant is closed, the manager cancels it with the reason «المطعم مسكّر» (Restaurant closed). | US19 |
| D31 | Each item has a name, a price, and an optional short description, with no photos. | US1, US13 |
| D32 | The customer page stops updating in the background or after the order is finished, and the kitchen screen stays at every 3 seconds. | US3, US7 |
| D33 | Only the manager can cancel a «جاهز» (Ready) order, and only with the reason «طلب وهمي» (Fake order) or «الزبون ما إجا» (Customer did not come). The customer sees «ملغي، تواصل مع المطعم» (Cancelled, contact the restaurant). | US3, US19 |
| D34 | Sales count only orders that are «تم التسليم» (Delivered). | US14 |
| D35 | The name has two fields: first name and family name. The kitchen sees only the first name. | US2, US7, US12 |
| D36 | The launch is on the paid plans. The trial was to run on the free plans; D41 changed this. | Constraints |
| D37 | Criteria AC2.6, AC4.1, and AC9.2 are approved. | US2, US4, US9 |
| D38 | The cancel reason when a dish has run out is «نفدت وجبة» (A dish has run out), for staff and for the customer. | US9 |
| D39 | The reason «الزبون طلب الإلغاء» (Customer asked to cancel) is added, and only the manager can choose it. | US19 |
| D40 | The number of orders and the 5 most-ordered items count only orders that are «تم التسليم» (Delivered), as with sales. | US14 |
| D41 | The trial runs on Vercel Pro (about 20 US dollars per month) with Supabase Free until launch, because the free Vercel plan does not allow commercial use. | Constraints |
| D42 | If the kitchen and the manager change the same order at the same moment, only the first succeeds, and the second person sees the current status. | US8, US19 |
| D43 | There is no screen for managing staff accounts or categories. They are managed in Supabase. | US12, US13 |
| D44 | The reason «الزبون ما إجا» (Customer did not come) is available only for a «جاهز» (Ready) order. | US19 |

## 10. Open Questions

One question remains open. The other questions from Q1 to Q26 are answered, and the answers are among the decisions in section 9 (D17 to D44). No retention period is final until the client sets it.

| ID | Question | Current assumption | Relates to |
| --- | --- | --- | --- |
| [?] Q16 | How long are customer phone numbers kept? To be settled before launch. | None | US19 |

## 11. Change Log

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | 25 December 2026 | Initial requirements after the client’s answers: US1 to US18, acceptance criteria, and MoSCoW. |
| 0.2 | 25 December 2026 | US8 and US10 changed; US19 and US20 added. |
| 0.3 | 25 December 2026 | US20 simplified to a badge only: the kitchen does not wait for the manager’s confirmation. |
| 0.4 | 25 December 2026 | Single Next.js application with Supabase and Vercel approved; notes set for each item. |
| 1.0 | 25 December 2026 | All of the above combined in this document for presentation to the client. |
| 1.1 | 25 December 2026 | Restaurant name and client answers added (D17 to D32); acceptance criteria written for all Must stories; US6 moved to Won't; questions Q19 to Q22 added. |
| 1.2 | 25 December 2026 | Answers to Q19 to Q22 (D33 to D37): the manager can cancel a «جاهز» (Ready) order, sales are defined, the name has two fields, and launch is on the paid plans. Q16 remains open. |
| 1.3 | 25 December 2026 | Answers to the design questions Q23 to Q26 (D38 to D44): the reasons «نفدت وجبة» (A dish has run out) and «الزبون طلب الإلغاء» (Customer asked to cancel), how the daily summary counts, the trial plans, and simultaneous changes. AC8.6 and AC19.7 added. |

## 12. Client Approval

By signing below, the client approves the content of this version, except the points marked [?] until they are settled.

| Item | Completed by the client |
| --- | --- |
| Decision | ☐ Approved     ☐ Approved with comments     ☐ Not approved |
| Name | ____________________ |
| Position | ____________________ |
| Signature | ____________________ |
| Date | ____________________ |
| Comments | ____________________ |
