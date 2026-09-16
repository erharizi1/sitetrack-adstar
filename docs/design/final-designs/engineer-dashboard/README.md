# Engineer dashboard — final design

Chosen 2026-09-16: **direction B, "Money vs time"**, picked over A (attention-first to-do list) and
C (calendar), plus the **project page** that opens from a project card. C's calendar lives on
inside the project page as the Ditët tab. Exploration: `docs/design/engineer-dashboard/`. Canvas
(pages "Dashboard — 3 directions" and "Project page"):
https://claude.ai/artifact/8gQNaCNzJ1Z9KxfiLHSbqm

| Screen | File |
|---|---|
| Paneli — one card per project (budget spent next to time passed, when the money runs out at the current pace), the chosen project's cost per day and where the money goes, days waiting for approval on the right — desktop | `BWeb.dc.html` |
| Paneli on phone — the cards, with the days waiting for approval as a bar at the bottom | `BPhone.dc.html` |
| Project · Përmbledhje — about the project, upcoming dates, the work schedule with a line for today, then the money — desktop | `ProjectOverview.dc.html` |
| Project · Përmbledhje — phone | `ProjectOverviewPhone.dc.html` |
| Project · Ditët — the month as a calendar; click a day to see its lines, approve it, or reject it with a note for the technician — desktop | `ProjectDays.dc.html` |
| Project · Ekipi — people with an account on the left, workers on site today (from the technician's log) on the right — desktop | `ProjectTeam.dc.html` |
| Project · Ekipi — phone | `ProjectTeamPhone.dc.html` |
| Project · Materiale — the price list the technician picks from, how much was used this month, and the labor rates — desktop | `ProjectMaterials.dc.html` |

**To build:** Phase 2 in `docs/BUILD-PLAN.md` — branches 6 to 10.

**Gaps:**
- No phone design for Ditët or Materiale. Build them responsively and flag anything that needs its
  own design pass.
- The status label on each project (Në rregull / Kujdes / Rrezik) has no agreed rule yet. The
  build plan proposes one; Eri and Moisi should confirm it.
- The "above the list price" flag on Materiale can't fire yet: the technician can't change a
  price, so every line uses the list price. It only means something once the technician can enter
  what was actually paid.
- Përmbledhje shows information the database doesn't hold yet (type of work, client, floor area,
  building permit, work phases, important dates). Branch 6 adds it.

All names, numbers and dates are made up; Albanian copy still needs Moisi's check.
