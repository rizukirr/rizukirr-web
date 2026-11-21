---
title: rizukirr-web portfolio and blog
date: 2026-11-19
status: approved
---

# rizukirr-web portfolio and blog: Design

## Problem

Rizki Rakasiwi is applying for Senior Android Engineer roles. The resume shows the Android career, but none of the low-level and open source work (C, Rust, CUDA, developer tools) that makes up most of the GitHub profile. There is no site that shows both sides, and no place to publish writing.

## Goals

1. A recruiter landing on the home page sees the role ("senior Android engineer"), seven years of experience, and a resume download without scrolling at 1280x800. Check: screenshot at 1280x800 shows the NAME section, the summary sentence and the `--resume` action.
2. The site shows both sides of the work. Check: the home page renders the EXPERIENCE and EXPERTISE sections (android and systems columns) and lists all public own repos of `rizukirr` and `muslimtify-org`, excluding forks and `*-web` sites (35 repos as of 2026-11-19).
3. Visitors can find any project by search or category. Check: the picker filters by name, description and topic, combined with one of the categories all, mobile, systems, ai, dev tools, linux, muslimtify, other, and the count reads `matches/total` (searching "denois" in mobile gives 2/6). Covered by unit tests.
4. Repo data shown on the site is real. Check: stars, forks, language, topics and last push come from the GitHub API at build time, with `src/data/repos.json` as the fallback when the fetch fails.
5. A blog with an index, post pages and RSS. Check: `/notes`, `/notes/<slug>` and `/rss.xml` build from Markdown files in `src/content/notes`, posts show reading time and a contents pane, and drafts are excluded from production.
6. Lightweight pages. Check: a post-build script fails if any page exceeds 30KB HTML, 6KB JS or 15KB CSS (fonts and the photo counted separately). Lighthouse mobile scores accessibility 100 and performance 95 or higher on `/` and one post.
7. Works without JavaScript. Check: with scripting disabled, the home page lists all repos and every link works.
8. Keyboard shortcuts work and never fire while typing. Check: `r` resume, `e` email, `g` GitHub, `/` focus search, `h` help dialog, `q` back to notes (posts only), and in the picker `tab` cycles categories, arrows move, `enter` opens the repo, `esc` clears. None fire while the search input has focus.
9. The site matches the approved design. Check: compared against page "v4 terminal (rethink)" in `~/Projects/Designs/rizukirr-web/portfolio.figcraft`, frames Terminal Desktop and Mobile, Notes index Desktop and Mobile, Post Desktop and Mobile.
10. An HR reader can see that the work ships and is used. Check: the home page has a `shipped` pane after the repo ticker and before the project picker, laid out as tmux windows (design "shipped A (tmux, numbers)" in the Figcraft file, approved by the user on 2026-11-20, replacing the swimlanes). A header line gives the project count and totals of downloads, stars, forks and releases. A tab bar lists eleven tabs in this order: now, dunia, audx, droid, muslimtify, apic, ccompose, libterm, no-vibe, vibekit, hyprsimple (droid-nvim, ccompose and vibekit added at the user's request on 2026-11-20). The section has the same top spacing as the other sections, also at the user's request. Each open source tab shows its name, side, description, a release-history timeline for the 12 months before the build date, site and repo links, the install line, a large headline number (GitHub release downloads when there are any, otherwise npm downloads for projects published on npm, otherwise JitPack downloads from the last month for audx-android (`com.github.rizukirr/audx-android`, added on 2026-11-22, labelled "downloads last month" and kept out of the all-time downloads total because JitPack only reports week and month counts, with `src/data/jitpack.json` as the fallback), otherwise stars. no-vibe is the npm package `no-vibe` and vibekit is `@rizukirr/vibekit`, both maintained by the user, added on 2026-11-22. npm counts come from api.npmjs.org at build time over a 530-day window, with `src/data/npm.json` as the fallback, and add to the downloads total) and a stat list of stars, forks, releases, latest version and date, and tests passing or failing when the repo has CI. Each work-app tab shows its description, a headline phrase, details (where, scope, live on Google Play) and a Google Play link, using only facts the user gave. Numbers come from GitHub at build time. Without JavaScript every panel is shown in order. With JavaScript one panel shows at a time, switched by the tabs, arrow keys, Home and End in the tab bar, prev and next buttons, or the digit keys 1 to 9 (tabs 10 and 11 by arrows or prev and next). Covered by unit tests for the stat rules, totals and tab navigation.

## Non-goals

- A CMS or admin. Posts are Markdown files committed to the repo.
- Client-side GitHub API calls. Data is fetched only at build time.
- Analytics, comments, newsletter or contact forms.
- A light theme. The design is dark only.
- A custom domain. The site ships on `rizukirr.vercel.app`.
- Translations. English only.

## Constraints

- Astro, static output, TypeScript in strict mode (`astro/tsconfigs/strict`). No UI framework integration. Interactive parts are plain `<script>` tags.
- Runtime dependencies: `astro`, `@astrojs/rss`, `@astrojs/sitemap`, `@fontsource/jetbrains-mono`. Dev dependencies: `typescript`, `@astrojs/check`, `vitest`. Adding anything else needs a reason in the plan.
- Build command `astro check && astro build`. A type error or a frontmatter schema error fails the build.
- Palette is the user's Ghostty theme: bg `#0B0F19`, raised `#0F1422`, line `#2A3150`, selection `#1E2437`, fg `#D8D9F7`, bright `#F1F5FF`, dim `#828CB4` (lightened from Ghostty's `#5C6589` on 2026-11-22, approved by the user, because the original measured 3.35:1 and failed WCAG AA. `#828CB4` measures 5.8:1 on bg, 5.56:1 on raised and 4.67:1 on selection), blue `#7AA2F7`, green `#8BD5A8`, magenta `#B49CF5`, yellow `#F2C47E`, cyan `#38BDF8`, red `#F27A9B`. All colours go through CSS variables in `src/styles/tokens.css`.
- One font family: JetBrains Mono, Regular and Bold, Latin subset, woff2, `font-display: swap`. Star and fork marks are plain Unicode, not Nerd Font glyphs.
- Square corners. One breakpoint at 760px. Desktop container max 1440px with 48px gutters. Post body 16px, line height 1.75, max 72ch.
- Motion uses `transform` and colour only. The ticker loop is about 60s. Under `prefers-reduced-motion: reduce` the ticker stops and becomes a horizontally scrollable row and transitions are instant.
- Accessibility: semantic elements, the picker follows the listbox pattern with a labelled input and a polite live region for the count, the help panel is a `<dialog>` that restores focus, visible focus on every control, body text contrast at least WCAG AA.
- Repo is private on GitHub (`rizukirr/rizukirr-web`). Nothing on the site links to the repo itself.
- Commit messages carry no `Co-Authored-By` or other attribution trailer.
- Deploy on Vercel with the Astro preset, output `dist`. Preview deployments on pull requests, production on `main`. A weekly scheduled GitHub Action (Mondays 00:00 UTC, also runnable by hand) runs `npm run snapshot` with the Actions token, and when the data files changed it commits them to `main`, which makes Vercel redeploy. The commit uses the user's GitHub noreply identity, because Vercel's Hobby plan blocks deployments of a private repo from commit authors it cannot match to the account owner. This replaced the deploy hook plan on 2026-11-22, so no hook or Vercel secret is needed. To refresh by hand, run `npm run snapshot` locally and commit, or start the workflow from the Actions tab.

## Approach

Pushback was given on the original "futuristic and interactive" framing (recommend smaller, no heavy 3D). The user accepted, later explored a galaxy and a minimal design, and finally approved the terminal rethink, which keeps interaction to a ticker, a picker, shortcuts and a contents pane. Stack options offered were Zola, Astro and hand-rolled. Zola was recommended as the lightest toolchain. The user chose Astro and added TypeScript.

Structure:

```
src/
  pages/index.astro          home: TmuxBar, ManPage, Ticker, Picker, writing list, SEE ALSO, Pager
  pages/notes/index.astro    notes index with search and tag chips
  pages/notes/[slug].astro   post with ContentsPane and progress Pager
  pages/rss.xml.ts           RSS feed
  layouts/Terminal.astro     <head>, font, tokens, TmuxBar, Pager, help dialog
  components/                TmuxBar, ManPage, Ticker, Picker, NoteRow, ContentsPane, Pager, HelpDialog
  content.config.ts          notes collection schema: title, date, tag ("mobile" | "systems"), summary, draft
  content/notes/*.md         posts
  data/profile.ts            name, summary, roles, dates, expertise rows with evidence, links
  data/categories.ts         repo name to category
  data/repos.json            fallback snapshot of repo data
  lib/github.ts              build-time fetch, filtering, category join (typed Repo)
  lib/filter.ts              pure picker filter used by picker.ts and by tests
  lib/progress.ts            pure "lines x-y/n z%" calculation
  scripts/picker.ts          picker behaviour
  scripts/keys.ts            global shortcuts and the clock
  styles/tokens.css, styles/base.css, styles/ghostty-shiki.json
public/resume.pdf, public/rizki.png, public/rizki-terminal.png
```

Data flow: `lib/github.ts` fetches public repos of both accounts, drops forks and names ending in `-web` plus the `rizukirr` profile repo, `.github` and the muslimtify-org `web` site repo (user confirmed 2026-11-19), joins categories (unknown names become "other"), and returns `Repo[]`. On fetch failure it reads `repos.json` and logs a warning. Ticker takes the top 14 by stars. Picker renders the full list as HTML and embeds the same data as inline JSON for filtering.

Shipped section (added 2026-11-19 at the user's request, so HR can see projects are real and working). Pushback offered hand-written numbers as the smaller option. The user chose build-time fetching so dates never go stale. Approaches offered were build-time fetch, shields.io badges and browser-side fetch. The user chose build-time fetch.

- `data/profile.ts` gains a `shipped` list. Each entry holds the name, side, plain sentence, proof words for work apps, the get-it line and, for GitHub projects, the repo path (`rizukirr/audx-android`, `muslimtify-org/muslimtify`, `rizukirr/apic`, `rizukirr/no-vibe`).
- Work apps are hand-written and never fetched, because the Play Store page has no server-readable data. NOW by BCA Life: "built from scratch", live on Google Play, link `https://play.google.com/store/apps/details?id=com.bcalife.now`. Dunia Games: "UI revamp", "XML to Jetpack Compose", live on Google Play, link `https://play.google.com/store/apps/details?id=id.co.duniagames`. Both carry the note "work at SALT". No install counts or ratings are shown.
- GitHub proof comes from two calls per repo at build time: `GET /repos/{repo}/releases?per_page=100` (count, latest tag and date, summed asset downloads) and `GET /repos/{repo}/actions/runs?branch=main&status=completed&per_page=1` (latest conclusion). Stars come from the existing repo data. On any failure the build logs a warning and reads `src/data/proof.json`, which `npm run snapshot` refreshes. A `shipped` repo path that is not in the fetched repo list fails the build.
- A pure `proofFacts()` function turns the data into the displayed facts, so the omission rules are unit tested.
- The section is static HTML with no JavaScript.

The EXPERIENCE entry for SALT names the apps the way the user described them: NOW by BCA Life (built from scratch) and Dunia Games by Telkom (UI revamp, XML to Compose migration).

Content source of truth: role titles and dates follow the 2026 "NEW" resume (SALT Sep 2022 to now, WTDI 2021 to 2022, freelance 2019 to 2021) until the user confirms otherwise.

## Alternatives considered

- Zola: lightest toolchain (single binary, built-in TOC, reading time, RSS, taxonomies). Rejected by the user in favour of Astro and the npm ecosystem.
- Hand-rolled HTML with a cmark or pandoc build script: fewest dependencies, but RSS, TOC, highlighting, reading time and filtering would all be custom code.
- Designs v1 terminal (fake window chrome, neon accents), v2 galaxy (three.js hero) and v3 minimal (light, then dark, single family): kept in the design file as rejected alternatives.

## Testing

- `npm run build` runs `astro check && astro build`. It fails on type errors, frontmatter schema errors, missing `public/resume.pdf` or `public/rizki.png`, missing font files, or a `categories.ts` entry naming a repo absent from the fetched data.
- `npm test` (Vitest) covers `lib/filter.ts` (name, description and topic matching, category combination, counts including "denois" in mobile = 2/6), `lib/github.ts` (fork and `-web` exclusion, fallback to `repos.json`, unknown repo to "other") and `lib/progress.ts`.
- `npm test` also covers `proofFacts()`: a repo with downloads, releases and passing CI, a repo with no CI and no downloads, a failing CI run, and a repo with no releases, plus the fallback to `proof.json` when GitHub fails.
- `npm run size` checks per-page budgets on `dist` (HTML 30KB, JS 6KB, CSS 15KB).
- Manual before release: Lighthouse mobile on `/` and one post, a pass with JavaScript disabled, a keyboard-only pass through every shortcut and the picker, and a side-by-side check against the design frames at 1440 and 390 widths.

## Open questions

- Which resume dates are correct (WTDI 2020 or 2021 start, freelance end 2020 or 2021) and the exact university name. The site uses the NEW resume until confirmed.
- The three post titles, dates and bodies in the design are sample text. Real posts will replace them before launch.
- Repo categories were assigned by Claude. The user may regroup any repo in `categories.ts`.
