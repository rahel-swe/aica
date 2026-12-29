# Aica working board · Try a career before choosing a path

**Audience** Students facing their first study decision, including those who have never met someone working in a field. They may have a phone, limited connectivity and no résumé. The immediate question is “Would I like doing this kind of work?”

**Bet** Let someone make a consequential choice in a small work sample before requesting an email. Keep a record of what they enjoyed. Offer a longer assessment and an actual study route when they want to go deeper. A short exercise cannot measure aptitude.

## Research board

| Observation | What to borrow | Where Aica should differ |
| --- | --- | --- |
| [OECD](https://www.oecd.org/en/publications/the-state-of-global-teenage-career-preparation_d5f8e3f2-en.html) reports career uncertainty and gaps between expectations and opportunities. | Encourage exploration of unfamiliar roles. | Each trial should suggest an offline follow-up. A simulation cannot stand in for experience with an employer. |
| [My Next Move](https://www.mynextmove.org/) offers keyword, industry and interest entry points. | Give undecided people a starting point. | Use the task itself as the introduction to unfamiliar job titles. |
| [CareerExplorer](https://www.careerexplorer.com/career-test/) describes a roughly 30-minute assessment covering fit from multiple angles. | Keep a structured profile for deeper guidance. | Make the first useful action possible without completing a profile. |
| [Forage](https://www.theforage.com/) offers self-paced employer simulations with registration, tasks and certificates. | Use a brief, tools and feedback. | Offer original, very short, multilingual cases without a recruiter, account gate or certificate. |
| [BLS](https://www.bls.gov/ooh/) organizes occupations by education and training. | Retain the existing comparison of practical barriers. | Avoid imported US pay expectations or universal licensing advice. |

These are product observations and published research. We have no evidence yet about which experience Aica users prefer. The first release should test the idea cheaply.

## Commit plan

| Order | Decision | Value / cost | Evidence to ship |
| --- | --- | --- | --- |
| 1 | Replace unsupported marketing metrics, testimonials and duplicate landing implementations with an illustrated career lab. | High / medium | New visitor can try a role on a phone without authentication. |
| 2 | Author three cases against existing catalog slugs. Design a transit ticket screen, investigate completion rates, and site two public facilities. | High / medium | Test the logic, wrong answers and recovery. Use actual interactions with visible effects. |
| 3 | Keep an optional browser-local reaction per trial and offer an offline follow-up. | High / low | Revisit, change, remove and handle unavailable storage. No cloud upload. |
| 4 | Consolidate the 11-screen assessment into three chapters. Keep the scoring inputs, repair submission order and simplify the dashboard. | High / medium | Test chapter limits, failed requests and a successful handoff to recommendations. |
| 5 | Run browser scenarios and inspect the production layouts. | High / medium | English, Dari and Pashto, mobile and desktop. Preserve old links and core roadmap access. |

## Keep, cut, defer

Keep saved comparisons, the localized pathway catalog, roadmaps and scoped Advisor. Remove the welcome and recap gates, repeated form instances, dead landing pages and the dashboard tile that always calls recommendations complete. Defer AI grading, points, social profiles and expanding to every occupation. Three different work samples give us enough variety to learn from without a new backend or a content maintenance burden across 188 paths.

## Decision after launch

Observe five first-time learners completing a trial without coaching. Ask them to describe the trade-off, name one task they liked or disliked, and choose a next step. Aim for four who can do all three. Ask a week later which offline step they actually tried. If the exercise is fun but teaches little, revise the scenario before adding careers. Ask bilingual educators to review wording and accessibility before promotion.

## Review build

[Career Lab](screenshots/lab.png) · [Bus stop exercise](screenshots/bus.png) · [Dari](screenshots/lab-fa.png) · [Pashto](screenshots/lab-ps.png) · [Sign in](screenshots/sign-in.png) · [Profile](screenshots/profile.png) · [Dashboard](screenshots/dashboard.png)

The branch passed 19 client and 22 server tests. Chromium exercised the production client against simulated API responses, including an initial generation failure and a successful retry with a single profile save. The screenshots use a fictional account. Live authentication, database writes and AI output still need integration checks. Anyone sharing the same browser profile can see notebook reactions. Learners can skip saving or remove them.

Vite estimated the gzip size of the entry script at 401.19 kB, down from 520.22 kB in the comparison build. This excludes other chunks, fonts and styles. The large chunk and Lottie eval warnings remain. Measure real startup time on a low-end phone before further optimization.
