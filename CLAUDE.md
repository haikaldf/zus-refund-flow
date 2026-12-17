# ZUS refund flow

Order page and refund flow for a back office used by operations staff in several countries, on desktop and tablet. There is no backend: the API is mocked.

## How we work

- The developer makes the decisions, reviews every change and commits it. Claude never commits, pushes or deploys.
- Build in small slices, one commit each. Run every check before a slice counts as done, and keep each slice reviewable on its own.
- If a requirement is unclear or a new decision comes up, ask. Don't pick silently.
- Add a dependency only in the slice that first uses it.

## Commands

- `npm run dev`: start the app
- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`: all must pass before a slice is done
- `npm run format`: fix formatting

## Stack

React, TypeScript, Vite, Tailwind CSS, Radix UI, npm. TanStack Query for server state, Zustand for client state, axios for HTTP, React Hook Form with Zod for forms, Vitest for tests, MSW for the mock API.

TypeScript stays on 6.0.x until `typescript-eslint` supports 7.

## Structure

The developer chose this structure. Follow it for new code, and ask before changing it.

```text
src/
  app/              Pages. Puts the features together
  features/
    order/          The order itself
      api/          Loads the order and checks the response
      rules/        Order totals and unit positions
      components/   Header, item list, totals, loading and error states
    refund/         Refunding an order
      api/          Quote and refund requests, idempotency keys
      rules/        What can be refunded, and for how much
      hooks/        What happens when staff tick, continue and confirm
      components/   The modal, its steps and the confirmation
      store.ts      The current step and what staff ticked
      details.ts    The reason and channel form
  components/ui/    Shared UI, built on Radix
  lib/              Shared helpers: money, dates, HTTP, query client
  mocks/            The mock backend
  test/             Test helpers
```

### Imports go one way

`app` → `features` → `components/ui` and `lib`

- `refund` may import from `order`, because a refund is always for an order. Never the other way round.
- Shared code never imports from a feature.
- Only `components/ui` uses Radix directly.
- ESLint enforces all of this. Import files directly, without `index.ts` barrel files.

### Where new code goes

| The code                                    | Goes in                           |
| ------------------------------------------- | --------------------------------- |
| Sends a request or checks a response        | `api`                             |
| Decides what is allowed, or how much it is  | `rules`: pure functions, no React |
| Handles what staff do, using state or `api` | `hooks`                           |
| Shows something                             | `components`                      |
| Isn't about one feature                     | `components/ui` or `lib`          |
| Puts two features together                  | `app`                             |

- A new feature gets its own folder, named in the singular, with only the subfolders it needs.
- Component files use `PascalCase`, all other files `camelCase`.
- Keep a test next to the file it tests, and tests of a whole flow at the top of the feature.

## Writing React

- **One job each.** A component shows something, a hook holds what happens, a rule decides what is allowed. Split when jobs mix, not because a file is long.
- **Extend from outside.** Pass props or elements in, as `OrderHeader` takes its `action`. Don't add a flag for each place that uses it.
- **Ask for little.** `formatMoney` needs a currency and a country, not an order.
- **Depend on hooks and props.** Only `api` sends requests.
- **Keep little state.** Work out what can be worked out while rendering. Use an effect only to sync with something outside React.
- **Some repetition is fine.** Share code when the copies have to change together.

## Rules

- **Money:** whole minor units (sen) inside the app. The API uses decimals; convert once, at the API boundary. Never do arithmetic on decimal prices.
- **Add-on identity:** an `addonId` repeats across units. Always pair it with its `unitId`.
- **Refund rules:** they live in pure functions with unit tests, not in components. Totals, previews and labels all come from the same function.
- **Final amount:** the backend's quote is the amount staff confirm. The frontend total in step 1 is an estimate.
- **State:** never copy server data into Zustand. Store only what staff chose and derive the rest.
- **Mock API:** it has its own pricing code and must not import the frontend calculation.
- **Tests:** find elements by role and label, and test behaviour rather than implementation.

## Refund rules

- Refunding a drink also refunds its add-ons that are still `paid`. An add-on can be refunded alone.
- An add-on that is still `paid` on an already refunded drink can be refunded (see `L2-2`).
- "Select all" covers items and add-ons. The delivery fee is always a separate choice.
- The order becomes `refunded` when no item or add-on is still `paid`, even if the delivery fee was kept. Otherwise a refund makes it `partially_refunded`.
