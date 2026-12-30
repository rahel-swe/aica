# AICA

Aica lets learners try a piece of a job before choosing a career. Design a transit ticket screen, compare course outcomes or place bus stops for a neighborhood. Each short exercise gives feedback and a practical follow-up. Try them in English, Dari or Pashto without an account.

![Aica Career Lab with three interactive job trials](docs/screenshots/lab.png)

[Whole-app plan and verification](docs/whole-app-plan.md) · [Research and decision board](docs/discovery-board.md) · [Pathway strategy](docs/product-direction.md)

The project is built as a Bun monorepo with a React client, an Express API server, and shared TypeScript contracts.

## What AICA Does

- Keeps optional trial reactions on this browser. Anyone using the browser can see them and remove them in My notebook.
- Uses nine profile questions in three chapters for personalized guidance. Trial results never change the matching score.
- Compares two saved pathways by the full journey, first roadmap window, degree, licensing and skills.
- Recommends study, career, and hybrid pathways using explainable matching logic.
- Optionally generates plans that separate immediate action windows from long professional journeys.
- Optionally provides an Advisor for pathway and roadmap guidance.
- Keeps schemas and API types shared through the contracts package.

## Repository Structure

```text
packages/
  client/      React, Vite, Tailwind CSS, shadcn/ui
  server/      Bun, Express, MongoDB, Better Auth
  contracts/   Shared Zod schemas and TypeScript types
```

## Run locally

Use Bun 1.x and a running MongoDB. The commands below assume a fresh checkout. Keep any existing local configuration.

```sh
bun install --frozen-lockfile
cp -n packages/server/.env.example packages/server/.env
cp -n packages/client/.env.example packages/client/.env
openssl rand -hex 32
```

Set `BETTER_AUTH_SECRET` in the server file to the random value. Check `MONGODB_URI` before seeding. The default targets the local `aica` database on port 27017. The seed command updates catalog entries by slug and keeps existing identifiers. It validates the input first and leaves unrelated records alone.

```sh
(cd packages/server && bun run seed:pathways)
bun dev
```

Open `http://localhost:5173`. The API listens on port 5000. Check `http://localhost:5000/health` if it does not respond.

**Cloudflare is optional.** Leave both Cloudflare credentials blank. Guest tasks, signup, matching, search, saved comparisons, settings, reading previous advice and updating existing plan steps work locally. Aica hides unavailable generation actions.

To enable new Advisor replies, generated explanations and plans, set both `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` on the server and restart it. This sends relevant career information and user input to Workers AI. The optional `CLOUDFLARE_AI_MODEL` override needs streaming and tool calling. `TAVILY_API_KEY` is optional for web search. Production mode also requires `ARCJET_KEY`. Keep secrets out of Vite variables and version control.

## Verify

Run from the repository root. The browser suites need Node.js 22.12+ and Chromium. Use `(cd packages/client && bun x playwright install chromium)` or set `CHROMIUM_PATH` to an installed executable.

```sh
bun run test
(cd packages/contracts && bun run build)
(cd packages/server && bun x tsc --noEmit && bun run build)
(cd packages/client && bun run lint && bun run build && bun run test:browser)
(cd packages/server && bun run test:journey)
```

The production browser suite uses simulated HTTP responses on port 4291. It covers trials, error recovery, RTL layouts and both AI modes. The journey suite runs the actual client on 4292, an ephemeral API and a fresh random database on 127.0.0.1:27017. It creates fictional learners and drops only that test database. Provider calls in server tests are simulated. Run `bun run test:local` in the server package to run just the API integration tests. Set `AICA_SCREENSHOTS` to an output directory for browser captures.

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
