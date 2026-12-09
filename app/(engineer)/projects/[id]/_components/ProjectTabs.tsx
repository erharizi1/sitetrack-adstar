"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { labels } from "@/lib/labels";

const tabs = labels.project.tabs;
const underline = "border-b-2 pt-2.5 pb-[11px] text-sm font-semibold whitespace-nowrap sm:pb-3 sm:text-[14.5px]";

/**
 * Përmbledhje · Ditët · Ekipi · Materiale. Ekipi and Materiale arrive with
 * their own branches; until then they're shown but can't be opened.
 */
export function ProjectTabs({ projectId, waiting }: { projectId: string; waiting: number }) {
  const pathname = usePathname();
  const base = `/projects/${projectId}`;
  const links = [
    { href: base, label: tabs.overview, badge: 0 },
    { href: `${base}/days`, label: tabs.days, badge: waiting },
  ];

  return (
    <nav className="flex gap-5 overflow-x-auto pt-1 sm:gap-7">
      {links.map((link) => {
        const active = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-1.5 ${underline} ${
              active ? "border-accent text-accent" : "border-transparent text-ink-muted"
            }`}
          >
            {link.label}
            {link.badge > 0 && (
              <span className="min-w-5 rounded-full bg-steel-soft px-1.5 text-center text-xs text-steel">
                {link.badge}
              </span>
            )}
          </Link>
        );
      })}
      {[tabs.team, tabs.materials].map((label) => (
        <span
          key={label}
          aria-disabled
          title={labels.project.soon}
          className={`cursor-default border-transparent text-ink-muted/60 ${underline}`}
        >
          {label}
        </span>
      ))}
    </nav>
  );
}
