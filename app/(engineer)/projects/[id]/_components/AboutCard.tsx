"use client";

import { useState, useTransition } from "react";
import { updateProjectAbout } from "@/actions/project";
import { formatNumber } from "@/lib/cost";
import { dayKey } from "@/lib/dates";
import { labels } from "@/lib/labels";

const t = labels.project.about;

export type About = {
  id: string;
  description: string | null;
  workType: string | null;
  buildingUse: string | null;
  client: string | null;
  areaM2: number | null;
  permitDate: Date | null;
  /** "14 janar 2026" — formatted on the server; browsers differ in Albanian support. */
  permitLabel: string | null;
  leads: string[];
};

/**
 * "Rreth projektit". The engineer on the project can change it in place —
 * the design shows only the "Ndrysho" link, so the form opens inside the card.
 */
export function AboutCard({ about, canEdit }: { about: About; canEdit: boolean }) {
  const [editing, setEditing] = useState(false);
  const kind = [about.workType, about.buildingUse].filter(Boolean).join(" · ");
  const facts = [
    { label: t.client, value: about.client },
    { label: t.area, value: about.areaM2 === null ? null : `${formatNumber(about.areaM2, { decimals: true })} m²` },
    { label: t.permit, value: about.permitLabel },
    { label: t.leads, value: about.leads.join(", ") || null },
  ];
  const empty = !about.description && !kind && facts.every((fact) => !fact.value);

  return (
    <section className="flex flex-1 flex-col gap-2.5 rounded-xl border border-line bg-surface px-4 py-3.5 sm:gap-3 sm:rounded-[14px] sm:px-6 sm:py-[18px]">
      <div className="flex items-center justify-between gap-2.5">
        <div className="flex min-w-0 flex-1 items-center justify-between gap-2.5 sm:flex-none sm:justify-start">
          <h2 className="text-[15px] font-bold sm:text-base">{t.title}</h2>
          {kind && !editing && (
            <span className="truncate rounded-full bg-steel-soft px-2.5 py-1 text-xs font-semibold text-steel sm:text-[12.5px]">
              {kind}
            </span>
          )}
        </div>
        {canEdit && !editing && (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="-my-2 hidden min-h-11 px-1 text-[13.5px] font-semibold text-steel sm:block"
          >
            {t.edit}
          </button>
        )}
      </div>

      {editing ? (
        <AboutForm about={about} onDone={() => setEditing(false)} />
      ) : (
        <>
          {empty ? (
            <p className="text-sm text-ink-muted">{t.empty}</p>
          ) : (
            about.description && (
              <p className="max-w-[760px] text-[13.5px] leading-normal sm:text-[14.5px] sm:leading-[1.55]">
                {about.description}
              </p>
            )
          )}
          <dl className="grid grid-cols-2 gap-x-3 gap-y-2 text-[12.5px] sm:flex sm:flex-wrap sm:gap-8 sm:pt-1 sm:text-[13px]">
            {facts.map((fact) => (
              <div key={fact.label} className="flex flex-col gap-px sm:gap-0.5">
                <dt className="text-ink-muted">{fact.label}</dt>
                <dd className="font-semibold">{fact.value ?? "—"}</dd>
              </div>
            ))}
          </dl>
          {canEdit && (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="min-h-11 self-start text-[13.5px] font-semibold text-steel sm:hidden"
            >
              {t.edit}
            </button>
          )}
        </>
      )}
    </section>
  );
}

function AboutForm({ about, onDone }: { about: About; onDone: () => void }) {
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  function submit(formData: FormData) {
    setError(false);
    formData.set("projectId", about.id);
    startTransition(async () => {
      const result = await updateProjectAbout(formData);
      if ("error" in result) setError(true);
      else onDone();
    });
  }

  return (
    <form action={submit} className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t.workType} name="workType" defaultValue={about.workType} placeholder={t.workTypePlaceholder} maxLength={60} />
        <Field label={t.buildingUse} name="buildingUse" defaultValue={about.buildingUse} placeholder={t.buildingUsePlaceholder} maxLength={60} />
      </div>
      <label className="flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold">{t.description}</span>
        <textarea
          name="description"
          rows={3}
          maxLength={1000}
          defaultValue={about.description ?? ""}
          placeholder={t.descriptionPlaceholder}
          className="rounded-xl border border-line bg-surface px-3.5 py-3 text-[15px] outline-none focus:border-accent"
        />
      </label>
      <div className="grid gap-3 sm:grid-cols-3">
        <Field label={t.client} name="client" defaultValue={about.client} maxLength={120} />
        <Field
          label={`${t.area} (m²)`}
          name="areaM2"
          inputMode="decimal"
          defaultValue={about.areaM2 === null ? null : formatNumber(about.areaM2, { decimals: true })}
        />
        <Field
          label={t.permit}
          name="permitDate"
          type="date"
          defaultValue={about.permitDate ? dayKey(about.permitDate) : null}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm font-medium text-danger">
          {t.invalid}
        </p>
      )}
      <div className="flex items-center gap-3 pt-1">
        <button
          type="submit"
          disabled={pending}
          className="min-h-11 rounded-xl bg-accent px-5 text-[14.5px] font-semibold text-accent-ink disabled:opacity-60"
        >
          {pending ? t.saving : t.save}
        </button>
        <button
          type="button"
          onClick={onDone}
          className="min-h-11 px-2 text-[14.5px] font-semibold text-ink-muted"
        >
          {t.cancel}
        </button>
      </div>
    </form>
  );
}

function Field({
  label,
  defaultValue,
  ...input
}: { label: string; defaultValue: string | null } & Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "defaultValue"
>) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-semibold">{label}</span>
      <input
        {...input}
        defaultValue={defaultValue ?? ""}
        className="min-h-12 rounded-xl border border-line bg-surface px-3.5 text-[15px] outline-none focus:border-accent"
      />
    </label>
  );
}
