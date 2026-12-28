# Graftwork test app

The canary for the Graftwork design system, created from [`app-template`](https://github.com/graftwork-studio/app-template). Renovate brings each design-system release here an hour after it's published, and the release merges itself once every check passes. Real apps use the same setup with a 3-day delay.

## What's set up

- **Next.js** (App Router) with strict TypeScript.
- **Components:** `@graftwork/ui`, with its stylesheet and Geist, imported in `app/globals.css`.
- **Theme toggle:** in the header. Light, dark and high contrast follow the operating system until the user chooses.
- **Sample page:** `app/(site)/page.tsx`, which uses every component. Its `ComponentShowcase` comes from `@graftwork/ui/showcase`, so new components appear when the package updates.
- **Project screen:** `app/projects/[project]`, at `/projects/atlas`. A realistic page with a sidebar, breadcrumb menus, row menus, toasts with Undo, a form in a sheet, a confirmation dialog and a data table. Its sample data is in `app/projects/data.ts` and resets on reload. `tests/project.spec.ts` uses it the way a person would, so a release that breaks any of these fails here before it reaches other apps. Update those tests when a release changes behaviour on purpose.
- **Work queue:** `app/queue`, at `/queue`. A data table of 500 rows and 20 columns with a pinned column, filters, resizable columns, collapsible groups and hidden columns. Each customer opens a review page that compares their details with the last review. Its sample data is in `app/queue/data.ts`, and `tests/queue.spec.ts` guards it.
- **Checks on every pull request:** lint (including `jsx-a11y` and the design-system rules), build, type-check, Playwright journeys with axe, and visual snapshots at 320, 768 and 1280px in every theme.
- **Renovate:** extends the shared preset from the design system. Design-system releases arrive as one pull request, and minor and patch updates merge themselves when checks pass. On that pull request, a workflow refreshes the visual snapshots, because design-system visual changes are reviewed in the design-system repo. The refreshed images are attached to the run for anyone who wants to look.
- **`CLAUDE.md`:** the rules for building with the design system.

## After creating a repository from this template

1. **Protect `main`:** require pull requests and these checks: `Build and type-check` and `End-to-end, axe and visual snapshots`.
2. **Turn on auto-merge:** Settings → General → **Allow auto-merge**, so Renovate can merge its own pull requests.
3. **Create the label:** add an `update-snapshots` label.

## See it online

Vercel builds this app on every push, so nobody needs to run it on their own computer to look at it. `main` has one lasting link, and each pull request gets its own preview, linked in a comment from Vercel.

- **Private:** every link asks for a Vercel login. In the Vercel project, Deployment Protection has to stay on **All Deployments**, because the default leaves the main link public.
- **pnpm version:** the project sets `ENABLE_EXPERIMENTAL_COREPACK=1`, so Vercel uses the version in `package.json`.
- **Plan:** Vercel's free Hobby plan, which is for personal or non-commercial use and can't build private repositories owned by an organisation. A business app, or a private repository, needs the Pro plan.

## Working on it

```bash
pnpm install
```

```bash
pnpm dev
```

```bash
pnpm build && pnpm test:e2e
```
