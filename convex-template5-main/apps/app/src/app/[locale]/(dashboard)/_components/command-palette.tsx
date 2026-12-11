"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const COMMANDS = [
  { label: "Dashboard", href: "/", section: "Pages" },
  { label: "Jobs", href: "/jobs", section: "Pages" },
  { label: "Platform", href: "/platform", section: "Pages" },
  { label: "Files", href: "/files", section: "Pages" },
  { label: "Settings", href: "/settings", section: "Pages" },
  { label: "Billing", href: "/settings/billing", section: "Pages" },
  {
    label: "Add Employee",
    path: "Your Apps > Employee > Main > Add Employee",
    href: "/en/admin/employee/info/add-employee",
    section: "Quick Actions",
  },
  {
    label: "Delete Employee",
    path: "Your Apps > Employee > Main > Delete Employee",
    href: "/en/admin/employee/admin-ops/delete-employee",
    section: "Quick Actions",
  },
  {
    label: "Employee Directory",
    path: "Your Apps > Employee > Information > Employee Directory",
    href: "/en/admin/employee/info/directory",
    section: "Quick Actions",
  },
  {
    label: "Process Payroll",
    path: "Your Apps > Payroll > Process > Payroll Process",
    href: "/en/admin/payroll/process",
    section: "Quick Actions",
  },
];

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => !o);
      }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!open) return null;
  const filtered = COMMANDS.filter(
    (c) =>
      c.label.toLowerCase().includes(q.toLowerCase()) ||
      (c.path && c.path.toLowerCase().includes(q.toLowerCase())),
  );
  const quickActions = filtered.filter((c) => c.section === "Quick Actions");
  const pages = filtered.filter((c) => c.section !== "Quick Actions");
  const go = (href: string) => {
    setOpen(false);
    setQ("");
    router.push(href);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-32">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 h-full w-full cursor-default bg-black/40"
        onClick={() => setOpen(false)}
      />
      <div className="relative w-full max-w-md overflow-hidden rounded-lg border border-border bg-card shadow-2xl">
        <input
          // biome-ignore lint/a11y/noAutofocus: palette focus is expected
          autoFocus
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setActiveIndex(0);
          }}
          placeholder="Search Anything… (e.g. Delete Employee)"
          onKeyDown={(e) => {
            if (e.key === "ArrowDown" && filtered.length > 0) {
              e.preventDefault();
              setActiveIndex((i) => (i + 1) % filtered.length);
            } else if (e.key === "ArrowUp" && filtered.length > 0) {
              e.preventDefault();
              setActiveIndex((i) => (i - 1 + filtered.length) % filtered.length);
            } else if (e.key === "Enter" && filtered[activeIndex]) {
              go(filtered[activeIndex].href);
            }
          }}
          className="w-full border-b border-border bg-transparent px-4 py-3 text-sm outline-none"
        />
        <div className="max-h-72 overflow-y-auto p-1">
          {filtered.length ? (
            <>
              {quickActions.length > 0 && (
                <div>
                  <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary/50">
                    Quick Actions
                  </div>
                  {quickActions.map((c, idx) => (
                    <button
                      key={c.href}
                      type="button"
                      onClick={() => go(c.href)}
                      className={`block w-full rounded px-3 py-2 text-left text-sm text-primary/80 hover:bg-primary/10 ${
                        idx === activeIndex ? "bg-primary/10" : ""
                      }`}
                    >
                      <div className="font-medium">{c.label}</div>
                      {c.path && (
                        <div className="text-xs text-primary/50">{c.path}</div>
                      )}
                    </button>
                  ))}
                </div>
              )}
              {pages.length > 0 && (
                <div>
                  <div className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-primary/50">
                    Pages
                  </div>
                  {pages.map((c) => (
                    <button
                      key={c.href}
                      type="button"
                      onClick={() => go(c.href)}
                      className="block w-full rounded px-3 py-2 text-left text-sm text-primary/80 hover:bg-primary/10"
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="px-3 py-4 text-sm text-primary/40">No results</div>
          )}
        </div>
      </div>
    </div>
  );
}
