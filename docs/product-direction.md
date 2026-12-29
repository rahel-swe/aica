# Aica helps students choose a next step

This document covers the original saved-path work. The [discovery board](discovery-board.md) moves a three-role trial pilot forward for review. Learner validation is still pending.
Serve learners weighing a first study or career choice, especially those comparing formal training with skills-based routes in English, Dari or Pashto. The question after getting matches is “Which of these can I realistically pursue?” The long-term goal is to let a learner explore, test a choice in the real world, and revise their plan as constraints change.

## What we know

* The [OECD's 2025 review](https://www.oecd.org/en/publications/the-state-of-global-teenage-career-preparation_d5f8e3f2-en.html) reports high career uncertainty and a gap between expectations and work opportunities. It supports exploration, but does not validate demand for this interface.
* [My Next Move](https://www.mynextmove.org/) offers interest-led discovery. The [Occupational Outlook Handbook](https://www.bls.gov/ooh/) makes entry education and training searchable. Borrow their structured facts and keep Aica's explainable matches. US pay data would be misleading without a local source.
* Our React client funnels learners toward individual details, generated roadmaps and scoped chat. The README promises comparison, yet Saved repeats commitment twice per card and calls pagination “Enroll”. Explore hydrates a shared browser store, so direct visits to Saved can show incorrect bookmark states. Express already resolves localized facts from MongoDB through a shared pathway shape. Keep that boundary.
* There were no open issues to establish frequency. These are workflow observations and hypotheses, not interviews or retention data.

## Roadmap and decision rules

1. High value, low cost. Use authenticated saved data consistently and remove the duplicate browser store. Keep bookmarks usable by keyboard and failures recoverable.
2. High value, moderate cost. Compare two saved options inline, even at phone width. Place degree, licensing, full duration and skills side by side. Separate the first roadmap window from the full journey. Keep the list and detail links available. No extra comparison request, inferred winner, schema migration or generated claims.
3. Validate before adding more. Ask five learners across the supported languages to save two choices, identify the less restrictive route, explain time to completion versus the first plan, and open a choice. Target four unaided completions and zero timeline misunderstandings. Review terminology with native speakers. Check after a week whether they revisited the shortlist or completed a first action. No tracking of private choices.
4. If learners understand the trade-offs but still cannot decide, pilot one small real-world trial per popular pathway with educators. Only expand if follow-up shows trials help learners commit or rule out a choice. Local credential verification needs a named source, region and review date before expansion.

Return value should come from a saved decision and progress on a real plan. Avoid an engagement feed, generic chatbot, opaque rankings, and promises of enrollment. Defer a platform rewrite and more model calls. Follow [Addy Osmani's workflow](https://addyosmani.com/blog/ai-coding-workflow/) with a written scope, small changes and independent checks.

## Shipped for review

[Desktop comparison](screenshots/en-desktop.png) · [Pashto on mobile](screenshots/ps-mobile.png) · [Persian on mobile](screenshots/fa-mobile.png)

Captured from the production client with catalog fixtures and a simulated account. Bookmarks persist on the server. The comparison starts with the latest two saves and keeps the chosen pair only while the page is mounted. Use Load More to include older saves.

The production entry script fell from 841.59 to 520.22 kB gzip by deferring Advisor and the celebration screen. These are Vite build estimates on this branch before and after route splitting. They exclude fonts, CSS and API data. The next performance check should measure load time on a low-end phone before splitting further.
