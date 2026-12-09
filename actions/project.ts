"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { projectIdsOf, requireActionRole } from "@/lib/auth";
import { parseDay } from "@/lib/dates";

export type AboutResult = { ok: true } | { error: "invalid" };

// Empty fields clear the value rather than storing "".
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((value) => value || null);

const aboutSchema = z.object({
  projectId: z.string().min(1),
  workType: optionalText(60),
  buildingUse: optionalText(60),
  description: optionalText(1000),
  client: optionalText(120),
  // "12.400" or "12400,5" as typed on site → 12400 / 12400.5
  areaM2: z
    .string()
    .trim()
    .transform((value) => (value ? Number(value.replace(/\./g, "").replace(",", ".")) : null))
    .refine((value) => value === null || (Number.isFinite(value) && value > 0 && value < 1e8)),
  permitDate: z
    .string()
    .trim()
    .transform((value) => (value ? parseDay(value) : null)),
});

/**
 * "Rreth projektit" — only an engineer who works on the project may change it.
 * Reachable by a direct POST, so it checks everything itself.
 */
export async function updateProjectAbout(formData: FormData): Promise<AboutResult> {
  const profile = await requireActionRole(["engineer"]);

  const raw = Object.fromEntries(
    ["projectId", "workType", "buildingUse", "description", "client", "areaM2", "permitDate"].map(
      (key) => [key, String(formData.get(key) ?? "")],
    ),
  );
  const parsed = aboutSchema.safeParse(raw);
  // A date typed but not a real date comes back null from parseDay — refuse it.
  if (!parsed.success || (raw.permitDate && parsed.data.permitDate === null)) {
    return { error: "invalid" };
  }

  const { projectId, ...about } = parsed.data;
  if (!projectIdsOf(profile).includes(projectId)) throw new Error("Unauthorized");

  await prisma.project.update({ where: { id: projectId }, data: about });
  revalidatePath(`/projects/${projectId}`);
  return { ok: true };
}
