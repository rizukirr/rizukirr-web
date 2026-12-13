# rizukirr-web

My personal website: who I am, the projects I have published, and my blog. It looks and works like a terminal.

**[rizukirr.vercel.app](https://rizukirr.vercel.app)**

Built with [Astro](https://astro.build) as a static site and hosted on Vercel.

## Run it

It needs Node 26 or later.

```sh
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | Starts the site locally, drafts included |
| `npm run build` | Checks types and builds the site into `dist/` |
| `npm run preview` | Serves the built site |
| `npm test` | Runs the tests |
| `npm run size` | Checks every built page against its size limit. Build first |
| `npm run snapshot` | Refreshes the saved data in `src/data/` |
| `npm run new` | Creates a blog post |

Set `GITHUB_TOKEN` when building or refreshing the data. It is optional, but without it GitHub allows 60 requests an hour.

## Write a post

```sh
npm run new -- --title "Some title" --tags "linux, c" --summary "One sentence."
```

This creates a draft in `src/content/notes/`. Drafts show up in `npm run dev` but not in the built site. Set `draft: false` to publish, which needs at least one tag and a summary.

Add `--series folder-name` to make the post the next part of a series. The series' name and description are in its `init.md`.

Images go in `public/images/notes/<post>/`.

## Add a published project

1. Add it to `shipped` in `src/data/profile.ts`. Its `npm`, `crate`, `jitpack`, `pub`, `pypi` and `flathub` fields say where its downloads are counted. GitHub release downloads always are.
2. Give it a category in `src/data/categories.ts`.
3. Run `npm run snapshot`.

## Where the numbers come from

Stars, releases and download counts are fetched when the site is built. Downloads are counted with [dlcount](https://github.com/rizukirr/dlcount). If a source cannot be reached, the build uses the last saved numbers in `src/data/`.

A GitHub workflow refreshes the saved data every Monday.

## Layout

| Path | Contents |
|---|---|
| `src/pages/` | The routes |
| `src/components/`, `src/layouts/` | The page parts |
| `src/content/notes/` | Blog posts, with one folder per series |
| `src/data/` | Profile, projects and saved data |
| `src/lib/` | Logic, with its tests next to it |
| `src/scripts/` | Code that runs in the browser |
| `scripts/` | Command line tools for the repo |
