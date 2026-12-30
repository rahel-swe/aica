# Architecture

Aica supports two starting points.

```text
Guest → try a task → local notebook → optional sign-in
Account → answer questions or explore → review a career → save and compare
Optional AI → explain a match, create a plan or ask Advisor
```

## Packages

### `packages/client`

React application built with Vite, Tailwind CSS, shadcn/ui and React Query. The client should render focused user guidance surfaces and keep business rules light.

### `packages/server`

Bun and Express API server. The server owns persistence, recommendation scoring, roadmap generation, authentication, and LLM prompt orchestration.

### `packages/contracts`

Shared Zod schemas and TypeScript types. Request and response shapes that cross package boundaries should live here when they become part of the app contract.

## Data Flow

- The client collects user input through guided forms.
- The server validates and stores structured profile data.
- Recommendation services score active pathways against match profiles.
- Roadmap services use selected pathway data plus setup preferences.
- Advisor services answer only inside AICA context.

## Design Principles

- Keep recommendations explainable.
- Keep roadmap timelines honest.
- Prefer structured pathway data over free-form generation.
- Keep LLM output grounded in app data.
- Avoid sending large dashboard payloads when the client needs only next action, progress, and compact insight.

## Guest discovery and handoff

The public career lab at `/` and `/try/:id` uses the small cases in `packages/client/src/trials/cases.json`. The client calculates completion rates and bus coverage. The account service can supply a session for navigation, but the work samples do not need one. The browser notebook stores only a role and one of three reactions in `aica.trials.v1`. It is device-local, visible across accounts in that browser, and independent of authenticated bookmarks. The login handoff resolves a known trial ID to a catalog slug. It never accepts an arbitrary redirect URL.

The profile form groups the existing nine API fields into three chapters. A successful profile save is followed by recommendation generation. If generation fails, the learner can retry from the current form without repeating the successful save. Editing an answer requires a fresh save. Unsaved answers live only in the mounted form.


## Account and provider boundaries

Each signed-in account gets its own query cache. Signing out clears conversation state and search filters. The server checks both Workers AI credentials before creating a provider client. The profile endpoint tells the UI whether AI, prior conversations and saved plans are available. A missing or incomplete pair disables generation. Authenticated requests for new output receive HTTP 503 with `AI_UNAVAILABLE`. Cached explanations are returned after an ownership check.

The standalone MongoDB workflow validates a new batch before updating recommendations by account and career. It removes stale entries after the writes succeed. Each update is atomic. An interrupted batch can leave mixed ranks until retry. A new answer set invalidates the old generated explanation. A failed plan generation leaves the previous plan intact. Advisor checks ownership and the last message before persisting a replacement reply.

Better Auth handles account deletion. The existing deletion policy does not purge separate career records or the device notebook. Review retention and cleanup before a public launch. No migration or bulk cleanup runs at startup.
