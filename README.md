# AICA

Aica lets learners try a piece of a job before choosing a career. Design a transit ticket screen, compare course outcomes or place bus stops for a neighborhood. Each short exercise gives feedback and a practical follow-up. Try them in English, Dari or Pashto without an account.

![Aica Career Lab with three interactive job trials](docs/screenshots/lab.png)

[Research and decision board](docs/discovery-board.md) · [Pathway strategy](docs/product-direction.md)

The project is built as a Bun monorepo with a React client, an Express API server, and shared TypeScript contracts.

## What AICA Does

- Keeps optional trial reactions on this browser. Anyone using the browser can see them and remove them in My notebook.
- Uses nine profile questions in three chapters for personalized guidance. Trial results never change the matching score.
- Compares two saved pathways by the full journey, first roadmap window, degree, licensing and skills.
- Recommends study, career, and hybrid pathways using explainable matching logic.
- Generates roadmap plans that separate immediate action windows from long professional journeys.
- Provides a scoped Advisor experience for pathway and roadmap guidance.
- Keeps schemas and API types shared through the contracts package.

## Repository Structure

```text
packages/
  client/      React, Vite, Tailwind CSS, shadcn/ui
  server/      Bun, Express, MongoDB, Better Auth
  contracts/   Shared Zod schemas and TypeScript types
```

## Requirements

- Bun 1.x
- MongoDB, local or hosted

## Setup

Install dependencies from the repository root:

```bash
bun install
```

Create environment files:

```bash
cp packages/server/.env.example packages/server/.env
cp packages/client/.env.example packages/client/.env
```

Update the values in those local `.env` files. Do not commit secrets.

The server uses Cloudflare Workers AI for Advisor chat, recommendation explanations,
and roadmap generation. Set `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` in
`packages/server/.env`. Use a token with Workers AI access to that account. You can
copy both values from **Workers AI → Use REST API** in the Cloudflare dashboard.
`CLOUDFLARE_AI_MODEL` optionally overrides the default
`@cf/meta/llama-3.3-70b-instruct-fp8-fast`; choose a model supporting streaming and
function calling for Advisor chat.

Seed pathway data when needed:

```bash
cd packages/server
bun run seed:pathways
```

## Development

Run the full workspace from the repository root:

```bash
bun dev
```

Or run packages separately:

```bash
cd packages/server
bun dev
```

```bash
cd packages/client
bun dev
```

Default local URLs:

- Client: `http://localhost:5173`
- Server: `http://localhost:5000`
- MongoDB: `mongodb://localhost:27017/aica`

## Useful Commands

```bash
bun --filter '*' test
bun --filter '*' dev
bun --filter '*' start
bun run format
```

Package-specific commands:

```bash
cd packages/client && bun run build
cd packages/server && bun run build
cd packages/contracts && bun run build
```

## Run the career lab tests

From the repository root, run `bun run test` for the client and server suites. To test the production client in Chromium, use Node.js 22.12+ and Bun.

```bash
cd packages/client
bun run build
bun x playwright install chromium
bun run test:browser
```

Set `CHROMIUM_PATH` to use an existing browser instead of installing one. The browser test starts a local Vite preview on port 4291 and intercepts API responses. Set `AICA_SCREENSHOTS` to an output directory for visual review. The scenarios include a simulated recommendation failure after a successful profile save. Live MongoDB persistence, email login and AI generation require separate integration checks.

## Product Boundaries

AICA is a focused guidance product, not a general-purpose chatbot. Contributions should preserve these boundaries:

- Recommendations must remain explainable.
- Advisor responses must stay grounded in AICA context.
- Roadmaps should be practical and honest about long regulated careers.
- Seed data should favor structured, high-confidence pathways over noisy volume.
- Client screens should show useful decision state, not oversized analytics.

## Contributing

Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.

## Security

Please read [SECURITY.md](SECURITY.md) before reporting vulnerabilities.

## License

This project is licensed under `Apache-2.0`. See [LICENSE](LICENSE),
[NOTICE](NOTICE), and [docs/LICENSING.md](docs/LICENSING.md).
