# ZUS refund flow

An order page and refund flow for back-office staff: select items, review, confirm. There is no backend, so a mock API answers the app's requests in the browser.

**Live app:** TODO: add the GitHub Pages link

## Run it

Needs Node 22.12+, 24 or 26+.

```bash
npm install
npm run dev        # start the app
npm test           # run all tests
npm run lint       # ESLint and Prettier
npm run typecheck
npm run build
```

Every push to `main` runs the checks and deploys to GitHub Pages (repository settings → Pages → source: GitHub Actions).

### See it slow or failing

Normal responses take 0.3 to 0.9 seconds and don't fail at random. Add one of these to the URL to see a specific case. Failures clear after the first error, so you can also see the recovery.

| URL                 | What happens                                                                                                             |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `?mock=slow`        | Every response takes 4 seconds                                                                                           |
| `?mock=fail-order`  | The order doesn't load                                                                                                   |
| `?mock=fail-quote`  | Next fails in step 1                                                                                                     |
| `?mock=fail-submit` | The refund fails with a server error                                                                                     |
| `?mock=timeout`     | The refund goes through but the answer is lost. The app gives up after 10 seconds, and trying again doesn't refund twice |
| `?mock=conflict`    | A colleague refunds one of the selected items first                                                                      |
| `?mock=reset`       | Restores the original order                                                                                              |

Refunds are kept until you close the browser tab.

## a) API endpoints

The mock covers all three. Amounts are decimals, as in the sample order.

### `GET /api/orders/:orderId`

Returns the order in the same shape as the sample JSON.

### `POST /api/orders/:orderId/refunds/quote`

Prices a selection without changing anything.

```jsonc
// Request
{
  "selection": {
    "units": ["L1-2"],                                // brings its paid add-ons
    "addons": [{ "unitId": "L2-2", "addonId": "A2" }], // add-ons refunded on their own
    "deliveryFee": false
  }
}

// 200
{
  "currency": "MYR",
  "amount": 17.4,
  "lines": [
    { "type": "unit", "unitId": "L1-2", "name": "Iced Spanish Latte", "amount": 13.9 },
    { "type": "addon", "unitId": "L1-2", "addonId": "A1", "name": "Extra Shot", "itemName": "Iced Spanish Latte", "amount": 2 },
    { "type": "addon", "unitId": "L2-2", "addonId": "A2", "name": "Oat Milk", "itemName": "Hazelnut Americano with Oat Milk and Brown Sugar Syrup", "amount": 1.5 }
    // a delivery fee is { "type": "delivery_fee", "amount": 5 }
  ]
}
```

### `POST /api/orders/:orderId/refunds`

Needs an `Idempotency-Key` header. Repeating a request with the same key returns the first result instead of refunding again.

```jsonc
// Request
{
  "selection": { "units": ["L1-2"], "addons": [], "deliveryFee": false },
  "reason": "quality_issue",   // wrong_item | missing_item | quality_issue | late_delivery | other
  "channel": "in_app_credit",  // original_payment_method | in_app_credit
  "expectedAmount": 15.9       // the quoted amount staff confirmed
}

// 201
{ "refundId": "RF-1", "amount": 15.9, "currency": "MYR", "order": { /* the updated order */ } }
```

### Errors

All errors look like `{ "code": "ALREADY_REFUNDED", "message": "…" }`.

| Status | Code                                                             |
| ------ | ---------------------------------------------------------------- |
| 400    | `IDEMPOTENCY_KEY_REQUIRED`                                       |
| 404    | `ORDER_NOT_FOUND`                                                |
| 409    | `ALREADY_REFUNDED`, `AMOUNT_MISMATCH`                            |
| 422    | `INVALID_REQUEST`, `INVALID_SELECTION`, `IDEMPOTENCY_KEY_REUSED` |
| 500    | `INTERNAL_ERROR`                                                 |

## b) Refund calculation

**The backend decides the amount. The frontend only estimates it.**

1. **Step 1** adds up the selection in the browser, so the total updates instantly.
2. **Next** asks the backend for a quote. Step 2 and the confirmation show that amount, not the estimate.
3. **Confirming** sends the quoted amount as `expectedAmount`. The backend prices the refund again and answers 409 if the amount or the items' status has changed. The app then reloads the order and returns staff to step 1 with an explanation.

So staff either refund exactly the amount they confirmed, or nothing is refunded and they are told why.

Both sides add up whole sen rather than decimals, which avoids rounding errors. The mock backend has its own pricing code, and a test compares it with the frontend's for every possible selection on the sample order.

## c) Assumptions, questions and comments

**For the PM**

- **`L2-2` contradicts the add-on rule.** The drink is refunded but its Oat Milk and Brown Sugar Syrup are still `paid`. I let staff refund those two, because `paid` suggests the customer never got that RM 2.50 back. Is the data wrong, or can this happen?
- **Does a "full refund" include the delivery fee?** I assumed not: "Select all" covers items and add-ons, and delivery stays a separate, unticked choice. The screen says when a full refund leaves it out.
- **Which status should the order have?** The sample is `completed` although two units are already refunded, and I show it as sent. After a refund I use `partially_refunded`, or `refunded` once every item and add-on is refunded, even if the delivery fee was kept.
- **Can the delivery fee be refunded alone?** I allowed it, for example for a late delivery.
- **Are there discounts, vouchers or tax?** The data has none. If they exist, refunding list prices could pay back more than the customer paid.
- **Should "Other" need a note?** I kept to the dropdown in the brief.
- **Are there limits?** For example a refund time window, a maximum amount, or a manager's approval.
- **Can every customer receive in-app credit,** including guests?

**For the designer**

- Ticking a drink ticks and locks its add-ons, with the note "Included with item". Unticking the drink clears them.
- Reason and channel start empty, so staff always choose them deliberately.
- Clicking outside the modal does nothing, to avoid losing work by accident. X, Cancel and Esc close it and discard the selection, without asking first. Should it ask?

**Also assumed**

- Order times are shown in the order country's time zone, not the browser's.

## d) Key decisions and trade-offs

- **Refund rules are pure functions** ([selection.ts](src/features/refund/rules/selection.ts), [calculation.ts](src/features/refund/rules/calculation.ts)). The total and the "Full refund" label come from the same code, and the rules can be tested without rendering anything.
- **Imports go one way:** `app` uses features, and features use shared code. The order page lives in `app` because it combines orders and refunds. A lint rule enforces this. `refund` may still import from `order`, because a refund is always for an order.
- **Every part has one job.** In each feature, `rules` decides what is allowed, `api` talks to the backend, `hooks` holds what happens, and `components` shows it. This means more files, but each is short and easy to find.
- **The store holds only what staff ticked.** The order stays in TanStack Query, and amounts are worked out from the two. If the order changes, anything no longer refundable drops out of the selection by itself.
- **A quote costs an extra request and a short wait on Next.** In return, staff see the real amount before they confirm, not after.
- **Refunds are never retried automatically.** After a timeout nobody knows whether the refund went through, so staff decide. The same idempotency key is sent again, so it can't pay twice. When offline, a refund fails straight away instead of being sent later by itself.
- **MSW instead of a fake function.** Requests are real: they show in the Network tab and pass through axios, timeouts and error handling. The tests use the same mock. The cost is a service worker in the deployed app.
- **Responses are checked with Zod** and converted to whole sen in one place, so a wrong response fails clearly instead of showing a wrong amount.
- **TypeScript 6.0, not 7,** because `typescript-eslint` doesn't support 7 yet.

## e) Known limitations and next steps

**Not handled yet**

- The interface text is English only. Amounts and times do follow the order's country.
- Time zones are set up for Malaysia, Singapore, Brunei, the Philippines and Thailand. Others show UTC. A country with several time zones would need the store's time zone from the API.
- Only checked in Chromium, at desktop and tablet sizes. Not on Safari, Firefox or a real tablet.
- The app always opens order `ORD-10482`. The back office's router would supply the ID.
- There is no refund history, and no record of who made a refund.
- The idempotency key is lost if staff refresh the page after a timeout. The order reloads first, and the backend rejects anything already refunded.
- The mock needs service workers. If the browser blocks them, the order doesn't load.

**Next**

1. Browser tests of the full flow in CI, including Safari's engine.
2. Translations, once the languages are known.
3. Refund history on the order page.
4. Load the refund modal only when it is opened, to make the first load smaller.

**Time spent:** TODO

**AI tools:** Claude Code (Claude Opus 5.5) drafted the plan, the code, the tests and this README. It also ran a code review that found nine bugs, which are fixed and have tests. I made the four main product decisions (the `L2-2` add-ons, the delivery fee, the backend quote and MSW) and approved the plan. [CLAUDE.md](CLAUDE.md) holds the rules it followed.

TODO: describe what you reviewed and changed yourself.
