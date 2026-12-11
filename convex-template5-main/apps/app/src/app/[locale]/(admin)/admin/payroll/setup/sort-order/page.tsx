"use client";

import { ChevronRight, GripVertical, ListOrdered, Search } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useParityConfig } from "../../_components/payroll-parity-ui";
import { Btn, Card, PayrollPage } from "../../admin/ui";
import { type PayComponent, usePayComponents } from "../components";

export default function SortOrderPage() {
  const data = usePayComponents();
  const [order, setOrder] = useState<Record<string, string[]>>({});
  const saved = useParityConfig<Record<string, string[]>>("payroll.setup.sort-order", {});
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [drag, setDrag] = useState<{ parent: string; i: number }>();
  const [q, setQ] = useState("");

  const kids = (p: PayComponent) => {
    const names = p.children?.map((c) => c.name) ?? [];
    const pref = order[p.name] ?? saved.value[p.name] ?? [];
    return [...pref.filter((n) => names.includes(n)), ...names.filter((n) => !pref.includes(n))];
  };
  const drop = (parent: PayComponent, to: number) => {
    if (!drag || drag.parent !== parent.name) return;
    const next = [...kids(parent)];
    const [moved] = next.splice(drag.i, 1);
    next.splice(to, 0, moved as string);
    setOrder({ ...order, [parent.name]: next });
    setDrag(undefined);
  };
  const match = (n: string) => n.toLowerCase().includes(q.toLowerCase());

  return (
    <PayrollPage tab="setup" title="Sort Order">
      <div className="flex items-start gap-3 rounded border border-[#E4E7EC] bg-gradient-to-r from-[#F1F8FE] to-[#FBF1FE] px-4 py-3 text-xs">
        <ListOrdered className="mt-0.5 h-6 w-6 text-[#3B5BDB]" />
        <div>
          <h2 className="text-sm font-semibold text-[#1F2937]">Arrange Components</h2>
          <p>
            Lets you drag and drop components in the Payroll Repository to
            reorder them. Use the ⠿ handle on the left of a row to drag.
            Default parents (locked) can&apos;t be moved, but their children
            can be reordered.
          </p>
        </div>
      </div>

      <label className="flex w-56 items-center gap-1 rounded-full border border-[#CBD5E0] bg-white px-3 py-1">
        <Search className="h-3 w-3 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search Component" className="text-xs outline-none" />
      </label>

      <Card className="min-h-[55vh]">
        {data === undefined && <p className="py-10 text-center text-xs text-[#8A94A6]">Loading...</p>}
        {data?.tree.map((p) => {
          const isOpen = open.has(p.name) || q !== "";
          return (
            <div key={p.name} className="border-b border-[#E4E7EC]">
              <button
                type="button"
                onClick={() => {
                  const n = new Set(open);
                  n.has(p.name) ? n.delete(p.name) : n.add(p.name);
                  setOpen(n);
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-xs"
              >
                <ChevronRight className={`h-3 w-3 ${isOpen ? "rotate-90" : ""}`} />
                <GripVertical className="h-3 w-3 text-slate-300" />
                {p.name}
              </button>
              {isOpen &&
                kids(p).map((n, i) =>
                  match(n) ? (
                    <div
                      key={n}
                      draggable
                      onDragStart={() => setDrag({ parent: p.name, i })}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => drop(p, i)}
                      className="flex cursor-grab items-center gap-2 border-t border-[#F1F3F6] py-1.5 pl-12 text-xs"
                    >
                      <GripVertical className="h-3 w-3 text-slate-400" />
                      {n}
                    </div>
                  ) : null,
                )}
            </div>
          );
        })}
      </Card>

      <div className="flex justify-end gap-3 border-t border-[#E4E7EC] bg-white px-4 py-2">
        <Link href="/admin/payroll/setup/repository" className="px-2 py-1.5 text-xs font-medium text-[#3B5BDB]">
          Go Back
        </Link>
        <Btn disabled={Object.keys(order).length === 0} onClick={() => setOrder({})}>
          Revert Changes
        </Btn>
        <Btn
          primary
          disabled={Object.keys(order).length === 0}
          onClick={async () => {
            await saved.save({ ...saved.value, ...order });
            setOrder({});
          }}
        >
          Save Changes
        </Btn>
      </div>
    </PayrollPage>
  );
}
