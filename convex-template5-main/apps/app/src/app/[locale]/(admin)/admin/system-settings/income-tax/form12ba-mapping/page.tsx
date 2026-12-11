"use client";

import {
  LocalSave,
  SettingsScreen,
  btnPrimary,
  card,
  td,
  th,
  useConfig,
} from "../../_parity/ui";

// Statutory heads of Form 12BA (Rule 26A).
const HEADS = [
  "Accommodation",
  "Annual accretion by way of interest, dividend, etc. to the balance at the credit of fund and scheme referred to in section 17(2)(vii) and taxable under section 17(2)(viia).",
  "Cars/Other automotive",
  "Club expenses",
  "Contribution by the employer to fund and scheme taxable under section 17(2)(vii).",
  "Credit card expenses",
  "Free education",
  "Free meals",
  "Free or concessional travel",
  "Gas, electricity, water",
  "Gifts, vouchers etc.",
  "Holiday expenses",
  "Interest free or concessional loans",
  "Other benefits or amenities",
  "Stock options (non-qualified options) other than ESOP in col 16 above.",
  "Stock options allotted /transferred by employer being an eligible start-up referred to in section 80-IAC.",
  "Sweeper, gardener, watchman or personal attendant",
  "Transfer of assets to employees",
  "Use of movable assets by employees",
  "Value of any other benefit/amenity/service/privilege",
];

export default function Form12BAMappingPage() {
  const cfg = useConfig<{ extra: string[]; perq: Record<string, string> }>(
    "settings.income-tax.form12ba-mapping",
    { extra: [], perq: {} },
  );
  const { extra, perq } = cfg.value;
  const rows = [...HEADS, ...extra];
  const setExtra = (i: number, v: string) =>
    cfg.set({ ...cfg.value, extra: extra.map((x, j) => (j === i ? v : x)) });
  return (
    <SettingsScreen
      title="Form 12BA Mapping"
      help={
        <>
          The <b>Form 12BA Mapping</b> page enables you to map perquisite items
          to a head of the Form 12BA.
        </>
      }
    >
      <div className="flex justify-end">
        <button
          type="button"
          className={btnPrimary}
          onClick={() => cfg.set({ ...cfg.value, extra: [...extra, ""] })}
        >
          Add Row
        </button>
      </div>
      <div className={`${card} max-h-[480px] overflow-y-auto`}>
        <table className="w-full border-collapse">
          <thead className="sticky top-0">
            <tr>
              <th className={`${th} w-1/2`}>Form 12BA Item</th>
              <th className={th}>Perquisite Item</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#EEF0F4]">
            {rows.map((h, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: added rows have no id
              <tr key={i}>
                <td className={td}>
                  {i < HEADS.length ? (
                    h
                  ) : (
                    <input
                      aria-label="Form 12BA Item"
                      value={h}
                      onChange={(e) =>
                        setExtra(i - HEADS.length, e.target.value)
                      }
                      className="w-full border-b outline-none"
                    />
                  )}
                </td>
                <td className={td}>
                  <select
                    value={perq[i] ?? "None"}
                    onChange={(e) =>
                      cfg.set({
                        ...cfg.value,
                        perq: { ...perq, [i]: e.target.value },
                      })
                    }
                    className="bg-transparent text-xs outline-none"
                  >
                    <option>None</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-[#6B7A90]">
        Note: Click on Perquisite Item column to edit.
      </p>
      <div className="text-center">
        <LocalSave onSave={() => cfg.save()} />
      </div>
    </SettingsScreen>
  );
}
