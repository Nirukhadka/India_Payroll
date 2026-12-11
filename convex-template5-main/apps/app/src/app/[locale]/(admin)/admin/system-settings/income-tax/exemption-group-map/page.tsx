"use client";

import {
  ConfigForm,
  LocalSave,
  SettingsScreen,
  card,
  td,
  th,
} from "../../_parity/ui";

// Section 10 / allowance exemption groups and the regime they apply to.
const ITEMS = [
  ["House Rent Allowance : Sec. 10(13A)", "HRA_EXEMPTION_SEC_10_13A"],
  ["Internet Exemption", "INTERNET_EXEMPTION"],
  ["Food Exemption", "FOOD_EXEMPTION"],
  ["Books And Periodicals Exemption", "BOOKS_AND_PERIODICALS_EXEMPTION"],
  ["Vehicle Exemption", "VEHICLE_EXEMPTION"],
  ["Driver Exemption", "DRIVER_EXEMPTION"],
  ["Children Education Exemption", "CHILDREN_EDUCATION_EXEMPTION"],
  [
    "Remuneration Received An Official : Sec. 10(6)",
    "REMUNERATION_OFFICIAL_SEC_10_6",
  ],
  [
    "Allowance Or Perquisites Paid Outside India For Rendering Service : Sec. 10(7)",
    "ALLOWANCE_OUTSIDE_INDIA_SEC_10_7",
  ],
  [
    "Amount Received On Voluntary Retirement Or Termination Of Service : Sec. 10(10C)",
    "VOLUNTARY_RETIREMENT_SEC_10_10C",
  ],
  [
    "Tax Paid By Employer On Non-Monetary Perquisite : Sec. 10(10CC)",
    "TAX_NON_MONETARY_PERQ_SEC_10_10CC",
  ],
] as const;

export default function ExemptionGroupMapPage() {
  return (
    <SettingsScreen
      title="Exemption Group Map"
      help={
        <>
          The <b>Exemption Group Map</b> page allows you to map the income
          tax-exempted items as per the Old Tax Regime or New Tax Regime.
        </>
      }
    >
      <ConfigForm
        configKey="settings.income-tax.exemption-group-map"
        className="space-y-4"
      >
        <div className={`${card} max-w-5xl overflow-x-auto`}>
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className={th}>Description</th>
                <th className={th}>Code</th>
                <th className={th}>Tax Regime</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF0F4]">
              {ITEMS.map(([d, c]) => (
                <tr key={c}>
                  <td className={td}>{d}</td>
                  <td className={td}>{c}</td>
                  <td className={td}>
                    <select
                      name={c}
                      className="bg-transparent text-xs outline-none"
                    >
                      <option>Old Tax Regime</option>
                      <option>New Tax Regime</option>
                      <option>Both</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="max-w-5xl text-center">
          <LocalSave />
        </div>
      </ConfigForm>
    </SettingsScreen>
  );
}
