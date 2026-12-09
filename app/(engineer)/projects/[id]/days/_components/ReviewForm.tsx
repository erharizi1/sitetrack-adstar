"use client";

import { useState, useTransition } from "react";
import { approveDay, rejectDay } from "@/actions/review";
import { labels } from "@/lib/labels";

const t = labels.project.days;

/** The note and the two buttons at the bottom of a day that waits. */
export function ReviewForm({ dailyLogId }: { dailyLogId: string }) {
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function decide(action: "approve" | "reject") {
    setError(null);
    startTransition(async () => {
      const result =
        action === "approve" ? await approveDay(dailyLogId) : await rejectDay(dailyLogId, note);
      if ("error" in result) setError(t.errors[result.error]);
    });
  }

  return (
    <div className="flex flex-col gap-3 border-t border-line px-4 pt-3.5 pb-4 sm:px-[22px] sm:pb-[18px]">
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold">{t.noteLabel}</span>
        <textarea
          value={note}
          onChange={(event) => setNote(event.target.value)}
          rows={2}
          maxLength={500}
          placeholder={t.notePlaceholder}
          className="min-h-11 rounded-xl border border-line px-3.5 py-2.5 text-[15px] outline-none focus:border-accent sm:text-sm"
        />
      </label>
      {error && (
        <p role="alert" className="text-sm font-medium text-danger">
          {error}
        </p>
      )}
      <div className="flex gap-2.5">
        <button
          type="button"
          disabled={pending}
          onClick={() => decide("reject")}
          className="min-h-12 flex-1 rounded-xl border border-[#fca5a5] bg-surface text-[15px] font-semibold text-danger disabled:opacity-60"
        >
          {t.reject}
        </button>
        <button
          type="button"
          disabled={pending}
          onClick={() => decide("approve")}
          className="min-h-12 flex-[2] rounded-xl bg-accent text-[15px] font-semibold text-accent-ink disabled:opacity-60"
        >
          {pending ? t.working : t.approve}
        </button>
      </div>
    </div>
  );
}
