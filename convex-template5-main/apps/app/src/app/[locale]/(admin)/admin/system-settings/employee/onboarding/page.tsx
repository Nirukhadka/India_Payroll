"use client";

import { useState } from "react";
import { btnPrimary } from "../../../_hr-kit/hr-kit";
import { RecordTable } from "../../_parity/record-table";

const STEPS = [
  "Company Policies & Forms",
  "Employee Information Settings",
  "Employee Document Settings",
];

function Card({ title, kind }: { title: string; kind: string }) {
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-slate-600">{title}</p>
      <RecordTable
        kind={`settings.employee.onboarding.${kind}`}
        cols={[
          { key: "name", label: "Name" },
          { key: "description", label: "Description" },
          { key: "required", label: "Required", options: ["Yes", "No"] },
        ]}
      />
    </div>
  );
}

export default function EmployeeOnboardingPage() {
  const [step, setStep] = useState(0);
  return (
    <div className="rounded border border-[#E4E7EC] bg-white">
      <div className="flex gap-6 p-6">
        <nav className="w-64 shrink-0 space-y-2 text-xs">
          <p className="text-[11px] tracking-wide text-slate-400">SETTINGS</p>
          {STEPS.map((s, i) => (
            <button
              key={s}
              type="button"
              onClick={() => setStep(i)}
              className={`block ${step === i ? "font-medium text-slate-800" : "text-slate-500"}`}
            >
              {i + 1}. {s}
            </button>
          ))}
        </nav>
        <div className="flex-1 space-y-4">
          {step === 0 ? (
            <>
              <Card title="Forms" kind="forms" />
              <Card title="Company Policies" kind="policies" />
            </>
          ) : (
            <Card
              key={step}
              title={STEPS[step] ?? ""}
              kind={step === 1 ? "information" : "documents"}
            />
          )}
        </div>
      </div>
      <div className="flex justify-end border-t border-[#E4E7EC] px-6 py-3">
        <button
          type="button"
          className={btnPrimary}
          onClick={() => setStep((s) => Math.min(s + 1, STEPS.length - 1))}
        >
          Next
        </button>
      </div>
    </div>
  );
}
