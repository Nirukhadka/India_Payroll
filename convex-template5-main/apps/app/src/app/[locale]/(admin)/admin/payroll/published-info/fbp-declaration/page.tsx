"use client";

import { useState } from "react";
import {
  InlineForm,
  money,
  useParityRecords,
} from "../../_components/payroll-parity-ui";
import { type Employee, EmployeeScreen, HelpLinks } from "../../_shared/payroll-screen";
import { Notice } from "../_parts";

type FbpItem = { component: string; amount: number };
const COMPONENTS = ["LTA", "Fuel & Conveyance", "Telephone & Internet", "Meal Card", "Books & Periodicals", "Special Allowance"];

// FBP plan items per employee are stored as parityRecords (kind "payroll.fbp-declaration").
function Plan({ emp }: { emp: Employee }) {
  const { rows, save, remove } = useParityRecords<FbpItem>("payroll.fbp-declaration");
  const [adding, setAdding] = useState(false);
  const items = (rows ?? []).filter((r) => r.employeeId === emp._id);
  const form = adding && (
    <InlineForm
      fields={[
        { key: "component", label: "Component", options: COMPONENTS, required: true },
        { key: "amount", label: "Annual Amount", type: "number", required: true },
      ]}
      onSubmit={async (v) => {
        const ok = await save(
          { component: v.component ?? "", amount: Number(v.amount) },
          { employeeId: emp._id },
        );
        if (ok) setAdding(false);
      }}
      onCancel={() => setAdding(false)}
    />
  );
  const addBtn = (label: string) => (
    <button
      type="button"
      onClick={() => setAdding(true)}
      className="rounded bg-[#3B5BDB] px-3 py-1 text-[12px] font-medium text-white"
    >
      {label}
    </button>
  );
  if (rows !== undefined && items.length === 0)
    return (
      <>
        <Notice action={addBtn("Create Plan")}>Plan is not created for this employee.</Notice>
        {form}
      </>
    );
  return (
    <div className="space-y-2 lg:w-[82%]">
      <table className="w-full rounded border border-[#E4E7EC] bg-white text-xs">
        <thead className="bg-[#E8ECF3]">
          <tr>
            <th className="px-3 py-2 text-left font-medium">Component</th>
            <th className="px-3 py-2 text-right font-medium">Annual Amount</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map((r) => (
            <tr key={r._id} className="border-t border-[#EEF0F4]">
              <td className="px-3 py-2">{r.data.component}</td>
              <td className="px-3 py-2 text-right">{money(r.data.amount)}</td>
              <td className="px-3 py-2 text-right">
                <button
                  type="button"
                  className="text-[#E5484D] hover:underline"
                  onClick={() => confirm("Remove this item?") && remove(r._id)}
                >
                  Delete
                </button>
              </td>
            </tr>
          ))}
          <tr className="border-t border-[#EEF0F4] font-semibold">
            <td className="px-3 py-2">Total</td>
            <td className="px-3 py-2 text-right">
              {money(items.reduce((s, r) => s + r.data.amount, 0))}
            </td>
            <td />
          </tr>
        </tbody>
      </table>
      {addBtn("Add Item")}
      {form}
    </div>
  );
}

export default function FbpDeclarationPage() {
  return (
    <EmployeeScreen
      title="FBP Declaration"
      help={
        <>
          <p>
            The <strong>FBP Declaration</strong> page displays the Flexible
            Benefits Plans declared by employees. As an Admin, you can also
            create a Flexible Benefits Plan for the employees based on the
            policies you have already set for them. Click{" "}
            <strong>Create Plan</strong> to create a new plan on behalf of an
            employee.
          </p>
          <HelpLinks page="FBP Declaration" />
        </>
      }
    >
      {(emp) => <Plan emp={emp} />}
    </EmployeeScreen>
  );
}
