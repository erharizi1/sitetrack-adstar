"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { canOpenProject, requireActionRole } from "@/lib/auth";

export type ReviewResult = { ok: true } | { error: "noteRequired" | "changed" };

const NOTE_MAX = 500;

/**
 * A submitted day the caller may decide on: an engineer on the project, or
 * the owner. Reachable by a direct POST, so it checks everything itself.
 */
async function reviewable(dailyLogId: string) {
  const profile = await requireActionRole(["engineer", "owner"]);
  const log = await prisma.dailyLog.findUnique({
    where: { id: dailyLogId },
    select: { id: true, projectId: true },
  });
  if (!log || !canOpenProject(profile, log.projectId)) throw new Error("Unauthorized");
  return log;
}

function refresh(projectId: string) {
  revalidatePath(`/projects/${projectId}`, "layout");
  revalidatePath("/");
}

/** submitted → approved. Only a day still waiting can be approved. */
export async function approveDay(dailyLogId: string): Promise<ReviewResult> {
  const log = await reviewable(dailyLogId);
  // Conditional on the status, so two people clicking at once can't both decide.
  const { count } = await prisma.dailyLog.updateMany({
    where: { id: log.id, status: "submitted" },
    data: { status: "approved", approvedAt: new Date() },
  });
  if (count === 0) return { error: "changed" };
  refresh(log.projectId);
  return { ok: true };
}

/** submitted → rejected, with a note telling the technician what to fix. */
export async function rejectDay(dailyLogId: string, note: string): Promise<ReviewResult> {
  const log = await reviewable(dailyLogId);
  const text = note.trim().slice(0, NOTE_MAX);
  if (!text) return { error: "noteRequired" };

  const { count } = await prisma.dailyLog.updateMany({
    where: { id: log.id, status: "submitted" },
    data: { status: "rejected", managerNotes: text, approvedAt: null },
  });
  if (count === 0) return { error: "changed" };
  refresh(log.projectId);
  return { ok: true };
}
