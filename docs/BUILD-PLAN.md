# SiteTrack Albania — Build Plan
 
Pairs with `CONTEXT.md` (why/what) and `ARCHITECTURE.md` (how it's put together). This file is the
*what to build next*: the feature branches in order, each with a paste-ready Claude Code prompt.
 
**Method for every branch:** branch off `develop` (`feature/<name>`) → describe the one feature to
Claude Code → review the diffs → run locally → commit + push → ask Claude Code to log it to
`docs/worklog.md` → open a PR into `develop` → merge → delete the branch. One feature at a time.
 
Where we are now: Phase 0 and Phase 1 are done and merged. The designs decided so far are in
`docs/design/final-designs/`. Phase 1.5 (accounts: rename, login, team invites) is built and
merged. Phase 2 (the engineer dashboard) is designed and waiting for the go-ahead to build.
 
---
 
## Phase 0 — Infrastructure & workflow
 
Do the minimum to develop and push, then add the safety rails when you want them. Not feature
branches — this is setup.
 
**The minimum (unblocks development):**
1. Create the Supabase project (`sitetrack-adstar-dev`, Frankfurt) → get the connection string + URL + anon key.
2. Add `.env.local` with `DATABASE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (confirm it's gitignored).
3. `npx prisma migrate dev --name init` → creates the 6 tables.
4. `npm run dev` → confirm the app loads at localhost:3000.
5. Commit + push. You're now in the develop-and-push loop.
**Add when ready (not blocking):**
- Vercel: connect the repo → `develop` auto-deploys a preview URL (test on your phone).
- Branch protection on `main` and `develop` (require PR + approval).
- GitHub Actions CI (`.github/workflows/ci.yml`): install · lint · build on every PR.
Details and diagrams for all of this live in `ARCHITECTURE.md`.
 
---
 
## Phase 1 — Technician daily tool
 
Goal: the technician opens the app and lands directly on **today's log** for the one active
project — no project picker, since the pilot is one project at a time. Materials and labor are
tabs on the same screen, with a shared bar showing both subtotals and the day's total, and a
submit button. Persisted. This is the heart of the product.

Design direction settled in `docs/design/showcase/` (canvas: see the link in that folder's
`README.md`) — `DayIdeaB.dc.html` is the chosen screen (tabs + shared totals bar), picked over
two alternatives (stacked sections, one unified list) after comparing all three. Phone layout is
settled; the web/desktop layout for this combined screen hasn't been designed yet — only the
earlier materials-only web split-panel (`MaterialLogWeb.dc.html`) exists as a reference for the
"persistent panel instead of a modal" responsive principle to extend.

One branch per whole screen — build order inside the branch still goes UI (hardcoded data) first,
then wiring, per `CLAUDE.md`, but it all lands as a single PR/review/deploy instead of separate
branches per step.
 
1. **`feature/app-shell`** — layout, the `(engineer)` and `(pm)` route groups, basic nav, Albanian
   labels wired through `lib/labels.ts`. Everything hardcoded. A skeleton that runs.
   > "Read CLAUDE.md. Build the app shell: root layout + two route groups, (engineer) and (pm),
   > each with a placeholder page. Pull UI strings from lib/labels.ts in Albanian. No database yet."
2. **`feature/engineer-daily-log`** — the whole engineer screen, UI through persistence: tabs for
   Materiale and Fuqi punëtore, each with an add-flow (bottom sheet on phone) to pick a preset,
   set quantity, see the line cost; a shared bottom bar with both subtotals and the day total; a
   submit button. Mobile-first, matching `docs/design/showcase/DayIdeaB.dc.html`; extend
   responsively for web using the persistent-panel principle from `MaterialLogWeb.dc.html`,
   flagging anything that needs its own design pass. Wired end to end: real `Project`/`Material`/
   `LaborRole` catalogs seeded, `DailyLog`/`LogMaterial`/`LogLabor` saved via server actions, submit
   moves status `draft` → `submitted` with a `LogStatusBadge`.
   > "Build the engineer's daily-log screen at (engineer)/page.tsx: tabs for Materiale and Fuqi
   > punëtore. Each tab shows its logged line items with an add-flow (bottom sheet on phone) to
   > pick a preset, set a quantity, and see the computed line cost. A shared bottom bar always
   > shows the materials subtotal, the labor subtotal, and the combined day total. Submit button
   > below. Match docs/design/showcase/DayIdeaB.dc.html for the phone layout. All cost math in
   > lib/cost.ts. Build the UI first with hardcoded data to get the interaction right, then wire
   > it up: write prisma/seed.ts inserting one Project with its Material and LaborRole catalogs,
   > add server actions (actions/) that create the DailyLog and save LogMaterial/LogLabor rows via
   > Prisma as they're added, and a submit action setting status to submitted and stamping
   > submittedAt."

**Dropped for the pilot:** a `feature/projects-list` technician-facing picker screen — not needed
while there's only one project. Revisit if/when one technician needs to switch between several.

**Done** — `feature/app-shell` (PR #3) and `feature/engineer-daily-log` (PR #4) are merged; the screen
is live at `/`. Final design: `docs/design/final-designs/engineer-daily-log/`.
 
---
 
## Phase 1.5 — Accounts: roles, login, team

Goal: real people with real accounts. Three roles — Owner, Engineer, Technician (Pronar /
Inxhinier / Teknik) — each added only by the role above, and everyone logs in with an emailed link,
no password. See `docs/decisions/log.md` (2026-09-10). Everything after this — the Engineer's
dashboard, approvals — needs to know who is logged in.

Designs: `docs/design/final-designs/login/` and `docs/design/final-designs/invite/`
(exploration and the options not picked: `docs/design/login/`).

3. **`feature/rename-roles`** — the code and docs still use the old names, and "engineer" in the
   code currently means the on-site person, the opposite of its new meaning. Rename everything in
   one go before any auth work, with no change in behaviour: route group `(engineer)` →
   `(technician)` and `(pm)` → `(engineer)` (URLs stay `/` and `/dashboard`), `labels.engineer` →
   `labels.technician`, `DailyLog.engineerName` → `technicianName` (mapped onto the existing column
   with `@map`, so no database migration), and the
   wording in `CONTEXT.md`, `ARCHITECTURE.md` and this file.
   > "Read docs/decisions/log.md (2026-09-10, three roles). Rename the roles across the code and
   > docs: the on-site person is now the Technician, the project lead is the Engineer. Rename
   > app/(engineer) to app/(technician) and app/(pm) to app/(engineer), labels.engineer to
   > labels.technician, and DailyLog.engineerName to technicianName (keep the column via @map, no
   > migration). Update
   > CONTEXT.md, ARCHITECTURE.md and BUILD-PLAN.md to the new names. No behaviour changes."
4. **`feature/login`** — accounts and login by emailed link: a profile table tied to Supabase Auth,
   holding each person's name, role and project(s); the three login screens from the final design;
   after the link, each role lands on its own screen (technician → `/`, engineer → `/dashboard`,
   the owner → `/dashboard` until the owner overview exists). Every page and server action requires
   a logged-in user with the right role — today they're open to anyone with the URL — and each
   day's log records the logged-in technician instead of the fixed name. One Owner account is
   seeded, since nobody is above the Owner to invite them. Supabase's built-in email is fine while
   building; real use needs a proper email service connected.
   > "Read docs/decisions/log.md (2026-09-10) and docs/design/final-designs/login/. Add accounts: a
   > profile table linked to Supabase Auth with name, role (owner / engineer / technician) and
   > project membership. Build the Login, CheckEmail and LinkExpired screens to match the final
   > designs, logging in with Supabase email links — no passwords. After the link, send technicians
   > to /, engineers and the owner to /dashboard. Protect every page and server action so nothing
   > works without a logged-in user of the right role, and record the logged-in technician on each
   > DailyLog instead of the fixed name. Seed one Owner account. Use Supabase's built-in email for
   > now."
   **Built.** Before it works it needs a one-time setup — keys, redirect URLs, link lifetime, the
   email template, `npx prisma migrate deploy`, and seeding the Owner: see "One-time tooling
   setup" in `docs/README.md`.
5. **`feature/team-invite`** — the team page from the final design: the project's people with
   their status (Aktiv / Në pritje / Çaktivizuar), resend on pending invites, deactivate and
   reactivate, and the add form beside the list (a bottom sheet on phone). Sending it invites the
   person by email with a Supabase invite link; the role comes from who is inviting (an engineer
   adds technicians, the owner adds engineers — using this same page until the owner overview
   exists) and the project is picked in the form. The email follows `InviteEmail.dc.html`. Only
   the role directly above can add, resend or deactivate. Needs the proper email service in place
   first — Supabase's built-in sender only allows a few emails an hour.
   > "Read docs/decisions/log.md (2026-09-10) and docs/design/final-designs/invite/. Build the team
   > page at (engineer)/team: the project's people with their status (Aktiv / Në pritje /
   > Çaktivizuar), resend on pending invites, deactivate and reactivate on the rest, and an add form
   > in a side panel (a bottom sheet on phone). Sending the form invites the person by email with a
   > Supabase invite link; the role comes from who is inviting (engineer → technician, owner →
   > engineer) and the project is picked in the form. Use InviteEmail.dc.html for the email
   > template. Only the role directly above may add, resend or deactivate."
   **Built.** The invite email is now sent by the app itself (5a) — see "One-time tooling setup"
   in `docs/README.md`.

5a. **`feature/invite-email`** — found during the setup: Supabase kept sending its English default
   invite email whatever template was saved, and that email's link lands on "link expired". So the
   app sends the invite itself: Supabase's `generateLink` creates the login and the secret link
   without emailing, and the app emails our Albanian invite (the design's `InviteEmail.dc.html`)
   through the same Gmail account, read from `SMTP_USER` / `SMTP_PASSWORD`.
   > "Invites arrive with Supabase's English default template even though our Invite template is
   > saved. Stop depending on it: create the invite with auth.admin.generateLink (type invite),
   > build the /auth/confirm link from its hashed_token, and send our own Albanian invite email
   > (from InviteEmail.dc.html) over SMTP with nodemailer, reading SMTP_USER and SMTP_PASSWORD
   > (host and port default to Gmail). Resend must keep working."
   **Built.** Needs `SMTP_USER` and `SMTP_PASSWORD` in `.env` and in Vercel — see `docs/README.md`.
 
---
 
## Phase 2 — Engineer dashboard
 
Goal: the engineer sees how each project's money is going against its budget and its time, and
approves what the technician submitted.

Design: `docs/design/final-designs/engineer-dashboard/` — direction B ("Money vs time") for the
dashboard, plus a project page with four tabs (Përmbledhje, Ditët, Ekipi, Materiale). Exploration
and the options not picked: `docs/design/engineer-dashboard/`.

The project page comes first: it holds the budget math and the approve/reject actions, and the
dashboard then reuses both. This replaces the earlier plan of `feature/engineer-dashboard`,
`feature/engineer-approve` and `feature/budget-alerts`, which predate the design.

**Rules the screens use** (in `lib/cost.ts`, so every screen agrees):
- *Budget spent* = approved + submitted days' totals ÷ the project's budget. *Time passed* =
  days since the start date ÷ days from start to end date.
- *When the money runs out* = the remaining budget ÷ the average daily cost of the last 30 days,
  counted forward from today.
- *Status label* — proposed, to confirm with Moisi: **Në rregull** if the money lasts until the end
  date; **Kujdes** if it runs out before the end date; **Rrezik** if it runs out within the next
  60 days.
- *Missing day* = a past working day with no submitted log. Sunday is a rest day (*pushim*).
- *Above average* = a day costing more than 1.3 × the month's average so far.

6. **`feature/project-overview`** — the project page with its four tabs (only Përmbledhje filled
   in), at `/projects/[id]`. Përmbledhje: about the project (type of work, what is being built,
   client, floor area, building permit, who leads it), the next important dates, the work schedule
   (phases on a timeline with a line for today), then the money — budget, spent, left, average per
   day, spent vs time passed with when the money runs out, cost per day for the month, and where
   the money goes (materials vs labor, the biggest items). The engineer can edit "about the
   project". Adds to the database: the about fields on `Project`, a `ProjectPhase` table (name,
   start, end) and a `ProjectDate` table (date, title, kind: inspection / deadline / other).
   > "Read docs/design/final-designs/engineer-dashboard/ (README first) and the 'Rules the screens
   > use' in Phase 2 of docs/BUILD-PLAN.md. Build the project page at (engineer)/projects/[id]
   > with the tabs Përmbledhje, Ditët, Ekipi, Materiale — only Përmbledhje filled in for now.
   > Match ProjectOverview.dc.html on desktop and ProjectOverviewPhone.dc.html on phone. Add to
   > Prisma: workType, buildingUse, client, areaM2 and permitDate on Project, plus ProjectPhase
   > (name, startDate, endDate) and ProjectDate (date, title, kind) tables, with a migration and
   > seed data. Put the budget math (spent, time passed, when the money runs out, status label,
   > average per day) in lib/cost.ts. Let the engineer edit the about-project fields through a
   > server action. Only engineers on the project and the owner can open it. Build the UI with
   > hardcoded data first, then wire it to the database."
   **Built.** Choices made on the way (in `lib/cost.ts`; see the worklog, 2026-12-09): the
   average is per *submitted* working day, and "when the money runs out" counts forward in working
   days, skipping Sundays. Before testing: `npx prisma migrate deploy`, then `npm run db:seed`
   (add `SEED_DEMO_DAYS=1` for made-up days so the money has something to show).
7. **`feature/project-days`** — the Ditët tab: the month as a calendar, each day coloured by status
   (approved, waiting, rejected, missing, rest day, today in progress) with its total, flags for
   days above average and for important dates. Clicking a day shows its lines; the engineer
   approves it, or rejects it with a note. The technician sees the rejection and the note on
   their screen, fixes the day and submits again. The tab shows how many days are waiting.
   > "Read docs/design/final-designs/engineer-dashboard/. Build the Ditët tab on the project
   > page to match ProjectDays.dc.html: a month calendar with each day's status and total, the
   > 'above average' and important-date flags, month navigation, and a day panel with the
   > materials and labor lines. Add approve and reject server actions on DailyLog (set status,
   > stamp approvedAt, save the note in managerNotes; a note is required to reject). Only an
   > engineer on the project or the owner can approve or reject. On the technician's screen, show
   > a rejected day with the engineer's note and let them edit and submit it again. Show the
   > number of waiting days as a badge on the tab. Make it work on phone too — there is no phone
   > design, so flag what needs one."
   **Built.** No database change. Phone layout made without a design — worth a design pass (see
   the worklog, 2026-12-09).
8. **`feature/engineer-dashboard`** — the Paneli at `/dashboard`: one card per project the engineer
   is on (the owner sees all), each with the status label, budget spent next to time passed, when
   the money runs out, and a one-line alert (days waiting, a missing log). Clicking a card opens the
   project page. Below the cards, the chosen project's cost per day and where the money goes. On
   the right, every day waiting for approval across projects, with approve / reject / view. On
   phone, the cards with the waiting days as a bar at the bottom.
   > "Read docs/design/final-designs/engineer-dashboard/. Build (engineer)/dashboard to match
   > BWeb.dc.html on desktop and BPhone.dc.html on phone: a card per project the logged-in
   > engineer is a member of (all projects for the owner) using the budget math already in
   > lib/cost.ts, the cost-per-day chart and where-the-money-goes for the selected project, and
   > the list of days waiting for approval across projects using the approve/reject actions from
   > feature/project-days. Clicking a card opens /projects/[id]."
9. **`feature/project-team`** — the Ekipi tab: the project's people (the team list and invite
   form that already exist, filtered to this project), what each is doing today, and on the right
   the workers on site today, counted from today's technician log even before it's submitted, plus
   a small chart of this week's headcount.
   > "Read docs/design/final-designs/engineer-dashboard/. Build the Ekipi tab on the project page
   > to match ProjectTeam.dc.html and ProjectTeamPhone.dc.html. Reuse the existing team screen and
   > invite form from (engineer)/team, limited to this project. Add 'on site today': the worker
   > count by labor role from today's DailyLog (draft included), and this week's daily headcount."
10. **`feature/project-materials`** — the Materiale tab: the price list the technician picks from,
   with how much of each was used this month and its cost, and the labor rates. The engineer edits
   both lists. Flag materials bought above the list price — this only fires once the technician
   can enter the price actually paid, which isn't possible yet.
   > "Read docs/design/final-designs/engineer-dashboard/. Build the Materiale tab on the project
   > page to match ProjectMaterials.dc.html: the project's Material list with unit, list price,
   > quantity used and cost this month, and its LaborRole list with hourly rates and the overtime
   > multiplier. Let the engineer add, edit and remove entries through server actions. Show the
   > 'above the list price' flag when LogMaterial.unitCost is higher than the list price. Make it
   > work on phone — there is no phone design, so flag what needs one."

**→ Working pilot reached here.** Technician logs, engineer sees + approves + gets warned. Put it in front
of the real technician for the 2-week "uses it daily without complaint" test.
 
---
 
## Phase 3 — Owner overview (sketch)
 
Goal: the owner (the dad) sees a high-level cross-project picture and can comment. Detail this once
Phase 2 is proven. Likely branches: `feature/owner-overview` (read-only cross-project summary),
`feature/owner-comments`.
 
---
 
## Phase 4 — AI layer + richer capture (sketch)
 
The direction, not near-term. The always-on assistant every user can talk to; capture beyond manual
material entry (variable costs, invoices, receipt photos, voice-reported issues + blockages). Also
the polish that makes it stick: `feature/photo-upload` (receipt photos via Supabase Storage — also
the first step toward capture), `feature/offline` (service worker + IndexedDB for poor signal),
`feature/realtime` (live engineer dashboard).
 
**Open decision (Phase 4):** manual-first vs. capture-first. The pilot proves the manual loop; decide
consciously whether/how auto-capture replaces typing once you've watched the real technician use it.
The 6-table schema supports both, so this isn't blocked by anything built earlier.
 
---
 
## Parallel task (Moisés)
Get the real pilot data from the client for `prisma/seed.ts`, needed by branch 2: project name +
budget, the material price list (name, unit, cost), and the labor roles + hourly rates. Gathering
this while Phase 1 branch 1 is built means it's ready when persistence lands.
