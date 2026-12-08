# Developer Console: frontend take-home

Thank you for taking the time. This is a small copy of the kind of work we do
every day: an existing code base, a few tickets, an API contract, more than one
brand, and CI that has to stay green.

## The product

A white-label console for an AI platform. Providers resell the platform under
their own brand, and their customers use this console to manage API keys, look
at usage, members and billing.

One code base is built once per brand. This repository has two made-up brands:

| Brand           | Local URL             | Notes                              |
| --------------- | --------------------- | ---------------------------------- |
| Polarfox AI     | http://localhost:5173 | sells prepaid credits              |
| Brickyard Cloud | http://localhost:5174 | invoices offline, no Billing page  |

## Run it

Node 20.19 or newer.

```bash
npm install
npx playwright install chromium   # once, for the e2e tests
npm run dev                       # mock API + both brands
```

There is no sign-in page. Use the **Demo user** menu in the header to open the
console as another member of the organization.

### Demo users

| Brand     | User          | Role       | Id         |
| --------- | ------------- | ---------- | ---------- |
| Polarfox  | Olivia Hart   | Owner      | `u_olivia` |
| Polarfox  | Adam Reyes    | Admin      | `u_adam`   |
| Polarfox  | Dana Kim      | Developer  | `u_dana`   |
| Polarfox  | Victor Mills  | Viewer     | `u_victor` |
| Brickyard | Bea Lindqvist | Owner      | `u_bea`    |
| Brickyard | Marco Silva   | Maintainer | `u_marco`  |
| Brickyard | Mina Okafor   | Member     | `u_mina`   |
| Brickyard | Arlo Novak    | Auditor    | `u_arlo`   |

Without a chosen user the console opens as the Owner.

```bash
npm run check   # what CI runs: typecheck, lint, unit tests, build, e2e on both brands
```

## Your task

Three tickets, in [`tickets/`](tickets/). They are written the way tickets are
usually written: short, and not every detail is there.

1. [DEV-101](tickets/DEV-101-admin-cannot-create-key.md): a bug from QA
2. [DEV-102](tickets/DEV-102-key-spend-limit.md): a small feature
3. [DEV-103](tickets/DEV-103-flaky-keys-search-test.md): a flaky e2e test

## Ground rules

- **Use AI tools the way you normally do.** We do too. You own what you send:
  on the call we may ask about any line of it.
- **The backend is not yours to change.** `contract/openapi.yaml` is the API
  contract and `mock-api/` stands in for the real backend. Another team owns
  both, so leave them as they are. If you think the contract or the service
  is wrong or something is missing, that is a finding. Tell us.
- **Both brands, light and dark theme, desktop and a 390 px wide phone.**
- **`npm run check` is CI.** We merge only when it is green.
- **Questions are welcome.** If a ticket is unclear, ask your contact at the
  company, as you would ask a teammate. Or make a decision yourself and tell
  us what you assumed.
- **Can't finish everything?** That is fine. We would rather see less work
  that you have verified than everything half done. Be ready to say what is
  left.

## Send it back

Clone this repository and work in your own copy. Then send us a link to your
repository (private is fine) or an archive, whatever is easier. Please keep the
git history, so that your work sits on top of the starter commit, and don't
open a pull request here.

## The call

60 minutes, no live coding. We will go through your changes together:

- what the cause of each problem was and how you found it;
- how you checked that your change works, and that nothing else broke;
- where the AI was wrong and how you noticed;
- what you would ask product and backend;
- what you would do next.

## Where things are

```
contract/openapi.yaml   API contract (read-only)
mock-api/               mock backend (read-only)
src/api/                fetch client, endpoint functions, types
src/brands/<id>/        brand pack: name, logo, colours, feature switches
src/components/         app shell, shared pieces, ui/ primitives
src/hooks/, src/lib/    hooks; money, dates and error text helpers
src/pages/<area>/       one folder per screen
e2e/                    Playwright specs, run against both brands
tickets/                your tickets
```

## Conventions

- Colours come from semantic tokens (`bg-background`, `text-muted-foreground`,
  `bg-primary`, …). No palette classes, no hex values in components.
- User-facing text lives in a copy object (`*.copy.ts` or the `copy` constant
  of the page), not inline in the markup.
- Money is nano-USD in a string and never goes through `number`.
- Timestamps are UTC and are shown in UTC.
- Customers never see a raw error code.
- Imports use the `@/` alias, or `./` inside one folder.
