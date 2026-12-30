# Aica review · A clearer way to choose a career

**Goal.** A first-time learner should be able to say where they are, what they can try and how to get back. A returning learner should be able to open saved work even when no AI provider is configured. Keep the same three trials, nine assessment inputs, scoring model and existing records. Add no new product features.

## Research board

| Evidence | What to apply |
| --- | --- |
| [My Next Move](https://www.mynextmove.org/) starts with a learner's question. The [National Careers Service](https://nationalcareers.service.gov.uk/) uses named tasks such as Explore careers and Skills assessment. | Name each destination in words. Give the trial cards a concrete task and duration. Remove internal taxonomy terms from the decisions a learner must make. |
| [W3C on clear words](https://www.w3.org/WAI/WCAG2/supplemental/patterns/o3p01-clear-words/) and [descriptive labels](https://www.w3.org/WAI/WCAG22/Understanding/headings-and-labels.html) | Use familiar verbs, explicit destinations and consistent back links. Explain unavailable actions in the learner's language. |
| [GOV.UK button guidance](https://design-system.service.gov.uk/components/button/) advises one primary action. [W3C contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html) specifies 4.5 to 1 for regular text. | A single next step per decision. Keep visible focus indicators and light, dark and system preferences. Pair every trial color with a label and a distinct shape. |
| [Cloudflare REST setup](https://developers.cloudflare.com/workers-ai/get-started/rest-api/) requires an account ID and token to run a model. The code scores matches from the catalog without a model. | Require credentials only for new AI output. Check permission and ownership before returning saved content. No fake replies, model substitutes or secret values in browser configuration. |
| [Addy Osmani's workflow](https://addyosmani.com/blog/ai-coding-workflow/) | Write the scope first, make small reviewable changes, exercise failure paths and inspect the rendered UI. |

These are source reviews and code observations. Adoption and comprehension require direct testing with learners.

## Audit and delivery order

| Area | What the review found | Decision and acceptance check |
| --- | --- | --- |
| 1. Server, auth and storage | Missing Workers AI credentials throw at import. Placeholder admin actions report writes that never happened. The seed script clears collections. | Test startup with missing or partial configuration. Keep authorization and cached reads, return an explicit unavailable response before streaming or writing, remove the placeholder routes. Use an isolated local MongoDB and protect existing catalog IDs. |
| 2. Contracts, data and matching | 188 paths and 188 matching profiles use 197 taxonomy entries in three languages. Dashboard next steps ignore provider availability. Selecting a match submits placeholder setup data as complete. | Check slugs, references, translations and real scoring. Keep the contract shared. Guide learners to usable actions. Save setup only when submitted. |
| 3. First visit, trial, notebook, sign-in, profile questions | The public pages use a separate cream and blue palette, different from the black dashboard. | Use the same trial symbols in the catalog and task instructions. Use the same theme in forms, feedback and saved reactions. Test wrong answers, retry, return and removal. |
| 4. Home, explore, detail, saved comparison and settings | Desktop and phone navigation differ. Important destinations use lone icons. Settings show a sample account and switches that never persist. | Provide stable, labeled navigation. Keep real profile, password, theme, language and account actions. Drop simulated saves. Test with two users. |
| 5. Matches, roadmap and Advisor | Several screens lead to generation or an extra celebration. Old roadmaps and chats remain useful without credentials. | Simplify selection, remove the detour, preserve old links and history. Avoid requests for unavailable generation. Verify configured behavior separately with provider doubles. |
| 6. Local run and verification | Prior browser coverage intercepted API calls. | Run Bun tests, builds, browser regression, accessibility checks and a real local browser → API → MongoDB journey. Inspect English, Dari and Pashto on phone and desktop. Document what remains unverified. |

**Stop rule.** No new scoring signals, cloud sync, extra questionnaires, analytics, hosted deployment or fabricated local AI. Before expanding scope, observe learners trying a job, finding a match, saving it and returning to it without coaching.

## What shipped for review

The first decision is whether to try a job or answer career questions. The returning learner sees one next step and can get back to saved careers. We kept the three trials, assessment and scoring weights. We removed the three-stage match selection, celebration, inactive settings, duplicate menus, placeholder admin writes and unnecessary dependencies.

### Visual direction for review

The supplied reference replaces the earlier cocoa direction. Ink, lavender, sunflower yellow and off-white carry through the public and signed-in screens. The three portraits depict fictional teenage boys generated for this design. They appear together to avoid suggesting that any one student represents a particular career. The imagery reflects a creative preference. Its effect on how welcome different learners feel needs testing.

The portraits share one 232 KB WebP file and use SVG masks. The job titles and actions remain readable without images. Locally served Outfit replaces two Latin font families. Vazirmatn remains in place for Dari and Pashto.

| Journey | Review the screen |
| --- | --- |
| Choose a task without signing in | [English](screenshots/lab.png) · [Dari](screenshots/lab-fa.png) · [Pashto](screenshots/lab-ps.png) |
| Review a ranked choice | [Home](screenshots/home.png) · [Matches](screenshots/real-matches.png) |
| Compare training and credentials | [Desktop](screenshots/en-desktop.png) · [Phone](screenshots/real-saved-phone.png) · [Dari](screenshots/fa-mobile.png) · [Pashto](screenshots/ps-mobile.png) |
| Reopen saved work | [Plan on Home](screenshots/dashboard.png) · [Conversation with generation off](screenshots/chat-history.png) |

The plan and conversation pictures use fictional browser fixtures. The ranking and comparison examples come from the local app and MongoDB.

## Verification and trade-offs

- 27 server tests and 20 client tests passed. The local suite passed all seven cases and 180 assertions. The browser created two accounts, answered questions, saved and removed careers, compared choices, changed the name, theme and password, canceled deletion and returned after signing out. It made no generation requests for AI content.
- The local API tests covered provider configuration, all 188 catalog entries, localized search, stable seed references, cached explanations, cross-account boundaries and failed replacements. The first catalog traversal returned 174 of 188 careers. The corrected cursor returns each of the 188 once.
- All five production browser scenarios passed with HTTP fixtures. We exercised configured generation with test doubles. No live Cloudflare request or hosted deployment was needed.
- The first portrait layout crowded the Pashto title on the urban planner card. A grid now separates the title from the artwork. A Chromium check found no text collisions at 14 widths from 320 to 1536 pixels in each language.
- Automated axe checks and visual review covered desktop and phone layouts, including right-to-left pages. Two Dari screens failed the accessible-name check for Save on the first pass. Both passed after using the visible wording in the button name. Native-language review and screen-reader testing remain open.
- Builds, type checks and lint passed. The Vite entry estimate fell from 401.19 kB gzip in the [previous review](discovery-board.md) to 309.00 kB. Vite still flags two chunks above 500 kB uncompressed. Measure startup on a slower phone before investing in more splitting.
- A standalone MongoDB supports local development. A failed batch can leave mixed recommendation ranks until a retry. Existing account deletion does not erase separate career records. Review the retention policy before any public launch.

The next research session should ask learners to pick a task, explain why a career appears in the list, compare two careers and find their saved choice again. Record where they hesitate or need coaching. Treat repeat use as a hypothesis until that work is done.
