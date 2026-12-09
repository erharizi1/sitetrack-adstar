# Engineer dashboard — design

Where the engineer dashboard design was explored. The `.dc.html` files only render through the
canvas editor; to see them, open the published canvas (two pages — switch with the page name in
the toolbar):

**Live canvas:** https://claude.ai/artifact/8gQNaCNzJ1Z9KxfiLHSbqm

The chosen screens are copied into `docs/design/final-designs/engineer-dashboard/`.

## Page 1 — Dashboard, three directions

Each direction on web and phone, with the same made-up data (3 projects: Kompleksi Astir,
Rezidenca Liqeni, Vila Golem).

| Direction | Web | Phone | |
|---|---|---|---|
| A · Attention first — opens on a to-do list across all projects (days to approve, missing days, unusual costs, prices above the list); projects on the side, one bar each | `Main.dc.html` | `APhone.dc.html` | not picked: the money picture is small and secondary |
| B · Money vs time — one card per project, budget spent next to time passed and when the money runs out; below, the chosen project's cost per day and where the money goes; approvals on the side | `BWeb.dc.html` | `BPhone.dc.html` | **chosen** |
| C · Calendar — the month as squares coloured by status; click a day to approve or reject | `CWeb.dc.html` | `CPhone.dc.html` | not picked as the dashboard (one project at a time), but reused as the project page's Ditët tab |

## Page 2 — Project page — **chosen**

What opens when you click a project card in direction B. Four tabs:

| Tab | Web | Phone |
|---|---|---|
| Përmbledhje — about the project, upcoming dates, the work schedule, the money | `ProjectOverview.dc.html` | `ProjectOverviewPhone.dc.html` |
| Ditët — direction C's calendar: check each day, approve, or reject with a note | `ProjectDays.dc.html` | — |
| Ekipi — people with an account, and workers on site today | `ProjectTeam.dc.html` | `ProjectTeamPhone.dc.html` |
| Materiale — the price list and how much was used | `ProjectMaterials.dc.html` | — |

`canvas.json` lays the artboards out on the canvas and holds the notes shown next to them.
