import "dotenv/config";
import { createClient } from "@supabase/supabase-js";
import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { laborLineCost, materialLineCost } from "../lib/cost";
import { addDays, isRestDay, todayInAlbania } from "../lib/dates";

/**
 * PLACEHOLDER PILOT DATA.
 *
 * Names, budgets and prices below are illustrative, NOT the real client's
 * figures — Moisi is gathering those (see docs/BUILD-PLAN.md, "Parallel task").
 * Replace this file's values when the real catalog arrives; the shape stays
 * the same.
 *
 * ACCOUNTS. Nobody is above the Owner to invite them, so the seed creates the
 * Owner's login directly: set SEED_OWNER_EMAIL (and SEED_OWNER_NAME). To test
 * before sending invites, SEED_ENGINEER_EMAIL and SEED_TECHNICIAN_EMAIL (each
 * with an optional _NAME) create those accounts too. Needs SUPABASE_SECRET_KEY.
 *
 * PROJECT PAGE. The "about" fields, work phases and important dates are filled
 * in only while they're empty — the engineer's own edits are never overwritten.
 *
 * DEMO DAYS. SEED_DEMO_DAYS=1 adds made-up submitted days for the past ten
 * weeks (skipping Sundays and any day that already has a log), so the money
 * on the project page has something to show. They're logged by
 * "Demo (seed)"; to remove them, in Supabase's SQL editor:
 *   DELETE FROM "DailyLog" WHERE "engineerName" = 'Demo (seed)';
 */

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

const PROJECT_NAME = "Kompleksi Astir";

const MATERIALS = [
  { name: "Çimento", category: "Bazë", defaultUnit: "thes", defaultCost: 950 },
  { name: "Hekur betoni Ø12", category: "Bazë", defaultUnit: "kg", defaultCost: 130 },
  { name: "Rërë lumi", category: "Inerte", defaultUnit: "m³", defaultCost: 1400 },
  { name: "Zhavorr", category: "Inerte", defaultUnit: "m³", defaultCost: 1100 },
  { name: "Tullë blloku", category: "Muraturë", defaultUnit: "copë", defaultCost: 45 },
  { name: "Beton C25/30", category: "Bazë", defaultUnit: "m³", defaultCost: 8500 },
];

const LABOR_ROLES = [
  { name: "Murator", skillLevel: 3, baseHourlyRate: 450 },
  { name: "Karpentier", skillLevel: 3, baseHourlyRate: 500 },
  { name: "Hekurkthyes", skillLevel: 2, baseHourlyRate: 420 },
  { name: "Punëtor krahu", skillLevel: 1, baseHourlyRate: 300 },
];

const ABOUT = {
  workType: "Ndërtim i ri",
  buildingUse: "Banim",
  description:
    "Kompleks banimi me dy blloqe 9-katëshe, 84 apartamente dhe parkim nëntokësor me dy kate.",
  client: "Investitor privat",
  areaM2: 12_400,
  permitDate: new Date("2026-01-14"),
};

const PHASES = [
  { name: "Themelet", startDate: "2026-02-12", endDate: "2026-04-30" },
  { name: "Struktura", startDate: "2026-05-01", endDate: "2026-09-30" },
  { name: "Muratura dhe instalimet", startDate: "2026-10-01", endDate: "2026-11-30" },
  { name: "Përfundimet", startDate: "2026-12-01", endDate: "2026-12-31" },
];

const DATES = [
  { date: "2026-12-15", title: "Inspektim zyrtar i instalimeve", kind: "inspection" },
  { date: "2026-12-22", title: "Kontroll nga zjarrfikësit", kind: "inspection" },
  { date: "2026-12-28", title: "Afati: fasada e përfunduar", kind: "deadline" },
];

const DEMO_TECHNICIAN = "Demo (seed)";
const DEMO_WEEKS = 10;

const ACCOUNTS = [
  { role: "owner", email: process.env.SEED_OWNER_EMAIL, name: process.env.SEED_OWNER_NAME ?? "Pronari" },
  { role: "engineer", email: process.env.SEED_ENGINEER_EMAIL, name: process.env.SEED_ENGINEER_NAME ?? "Inxhinieri" },
  { role: "technician", email: process.env.SEED_TECHNICIAN_EMAIL, name: process.env.SEED_TECHNICIAN_NAME ?? "Tekniku" },
];

function adminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error("Creating accounts needs NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY in .env");
  }
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/** The Supabase Auth user with this email, created (already confirmed) if missing. */
async function ensureAuthUser(admin: ReturnType<typeof adminClient>, email: string) {
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    const match = data.users.find((user) => user.email?.toLowerCase() === email);
    if (match) return match.id;
    if (data.users.length < 1000) break;
  }
  const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (error) throw error;
  return data.user.id;
}

async function main() {
  // Idempotent: re-running the seed refreshes the catalogs rather than
  // stacking duplicates.
  const existing = await prisma.project.findFirst({
    where: { name: PROJECT_NAME },
  });

  if (existing) {
    await prisma.material.deleteMany({ where: { projectId: existing.id } });
    await prisma.laborRole.deleteMany({ where: { projectId: existing.id } });
  }

  const project = existing
    ? await prisma.project.update({
        where: { id: existing.id },
        data: { totalBudget: 42_000_000 },
      })
    : await prisma.project.create({
        data: {
          name: PROJECT_NAME,
          location: "Tiranë, Astir",
          totalBudget: 42_000_000,
          startDate: new Date("2026-02-12"),
          endDate: new Date("2026-12-31"),
        },
      });

  await prisma.material.createMany({
    data: MATERIALS.map((m) => ({ ...m, projectId: project.id })),
  });

  await prisma.laborRole.createMany({
    data: LABOR_ROLES.map((r) => ({ ...r, projectId: project.id })),
  });

  console.log(
    `Seeded "${project.name}" with ${MATERIALS.length} materials and ${LABOR_ROLES.length} labor roles.`,
  );

  await seedProjectPage(project.id);
  if (process.env.SEED_DEMO_DAYS === "1") await seedDemoDays(project.id);

  const accounts = ACCOUNTS.filter((account) => account.email);
  if (accounts.length === 0) {
    console.log("No SEED_OWNER_EMAIL set — skipped accounts.");
    return;
  }

  const admin = adminClient();
  for (const account of accounts) {
    const email = account.email!.trim().toLowerCase();
    const id = await ensureAuthUser(admin, email);
    await prisma.profile.upsert({
      where: { id },
      update: { email, name: account.name, role: account.role, status: "active" },
      create: { id, email, name: account.name, role: account.role, status: "active" },
    });
    await prisma.projectMember.upsert({
      where: { profileId_projectId: { profileId: id, projectId: project.id } },
      update: {},
      create: { profileId: id, projectId: project.id },
    });
    console.log(`Account ready: ${account.role} ${email}`);
  }
}

/** About fields, phases and dates — only where the project has none yet. */
async function seedProjectPage(projectId: string) {
  const project = await prisma.project.findUniqueOrThrow({ where: { id: projectId } });
  const missing = Object.fromEntries(
    Object.entries(ABOUT).filter(([key]) => project[key as keyof typeof ABOUT] === null),
  );
  if (Object.keys(missing).length > 0) {
    await prisma.project.update({ where: { id: projectId }, data: missing });
  }

  if ((await prisma.projectPhase.count({ where: { projectId } })) === 0) {
    await prisma.projectPhase.createMany({
      data: PHASES.map((phase) => ({
        projectId,
        name: phase.name,
        startDate: new Date(phase.startDate),
        endDate: new Date(phase.endDate),
      })),
    });
  }

  if ((await prisma.projectDate.count({ where: { projectId } })) === 0) {
    await prisma.projectDate.createMany({
      data: DATES.map((date) => ({ projectId, ...date, date: new Date(date.date) })),
    });
  }
  console.log("Project page: about, phases and dates ready.");
}

/** Made-up submitted days for the past weeks, so the money has something to show. */
async function seedDemoDays(projectId: string) {
  const [materials, roles] = await Promise.all([
    prisma.material.findMany({ where: { projectId }, orderBy: { name: "asc" } }),
    prisma.laborRole.findMany({ where: { projectId }, orderBy: { name: "asc" } }),
  ]);
  const today = todayInAlbania();
  let created = 0;

  for (let i = DEMO_WEEKS * 7; i >= 1; i--) {
    const logDate = addDays(today, -i);
    if (isRestDay(logDate)) continue;
    if (await prisma.dailyLog.findUnique({ where: { projectId_logDate: { projectId, logDate } } })) continue;
    // Every few days a missing one, and now and then a dear one — like a real site.
    if (i % 11 === 4) continue;
    const scale = i % 9 === 2 ? 1.6 : 0.85 + ((i * 7) % 5) / 10;

    const materialLines = [0, 1, 2].map((k) => {
      const material = materials[(i + k * 2) % materials.length];
      const quantity = Math.max(1, Math.round((8 + ((i * (k + 3)) % 30)) * scale * unitsFor(material.defaultUnit)));
      const unitCost = Number(material.defaultCost);
      return {
        name: material.name,
        quantity,
        unit: material.defaultUnit,
        unitCost,
        totalCost: materialLineCost(quantity, unitCost),
        photoUrls: [],
      };
    });
    const laborLines = [0, 1].map((k) => {
      const role = roles[(i + k) % roles.length];
      const workerCount = 2 + ((i + k) % 4);
      const hourlyRate = Number(role.baseHourlyRate);
      return {
        roleName: role.name,
        workerCount,
        hoursWorked: 8,
        hourlyRate,
        totalCost: laborLineCost({ workerCount, hoursWorked: 8, hourlyRate }),
      };
    });
    const totalCost = [...materialLines, ...laborLines].reduce((sum, line) => sum + line.totalCost, 0);

    await prisma.dailyLog.create({
      data: {
        projectId,
        logDate,
        technicianName: DEMO_TECHNICIAN,
        status: "submitted",
        submittedAt: new Date(logDate.getTime() + 17 * 3_600_000),
        totalCost,
        materials: { create: materialLines },
        labor: { create: laborLines },
      },
    });
    created++;
  }
  console.log(`Demo days: ${created} added (logged by "${DEMO_TECHNICIAN}").`);
}

/** Bigger quantities for small units (kg, pieces), so lines cost something believable. */
function unitsFor(unit: string): number {
  return unit === "kg" ? 12 : unit === "copë" ? 40 : 1;
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
