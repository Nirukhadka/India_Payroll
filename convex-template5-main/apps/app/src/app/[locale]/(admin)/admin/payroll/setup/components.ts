"use client";

import { api } from "@v1/backend/convex/_generated/api";
import { useQuery } from "convex/react";
import { useWs } from "../admin/ui";

export type PayComponent = {
  name: string;
  type: "Income" | "Deduction" | "Others";
  children?: PayComponent[];
};

const up = (s: string) => s.trim().toUpperCase();

/**
 * Payroll component tree derived from the workspace's real salary structures
 * (basic + allowances + deductions) and statutory settings.
 */
export function usePayComponents() {
  const ws = useWs();
  const salaries = useQuery(api.salaries.getCurrentSalaries, ws ? { workspaceId: ws } : "skip");
  const comp = useQuery(api.compliance.getWorkspaceCompliance, ws ? { workspaceId: ws } : "skip");
  if (salaries === undefined || comp === undefined) return undefined;

  const allowances = [...new Set(salaries.flatMap((s) => s.allowances.map((a) => up(a.name))))];
  const deductions = [...new Set(salaries.flatMap((s) => s.deductions.map((d) => up(d.name))))];
  const statutory = [
    comp.epfEnabled && "PF",
    comp.esiEnabled && "ESI",
    comp.ptEnabled && "PROF TAX",
    "INCOME TAX",
    comp.lwfEnabled && "LABOUR WELFARE FUND",
  ].filter(Boolean) as string[];
  const employer = [
    comp.epfEnabled && "EMPLOYER PF CON",
    comp.epfEnabled && comp.edliEnabled && "EDLI CONTRIBUTION",
    comp.epfEnabled && comp.adminChargesEnabled && "EPF ADMIN CHARGES",
    comp.esiEnabled && "EMPLOYER ESI CONTRIBUTION",
  ].filter(Boolean) as string[];

  const leaf = (type: PayComponent["type"]) => (name: string) => ({ name, type });
  const income = ["BASIC", ...allowances.filter((a) => a !== "BASIC")];
  const deduct = [...statutory, ...deductions.filter((d) => !statutory.includes(d))];

  const tree: PayComponent[] = [
    {
      name: "NET PAY",
      type: "Others",
      children: [
        { name: "GROSS", type: "Income", children: income.map(leaf("Income")) },
        { name: "TOTAL DEDUCTIONS", type: "Deduction", children: deduct.map(leaf("Deduction")) },
        ...employer.map(leaf("Others")),
      ],
    },
    {
      name: "CALCULATION FIELDS",
      type: "Others",
      children: income.map((n) => ({ name: `FULL ${n}`, type: "Others" as const })),
    },
    {
      name: "EMPLOYEE WORKDAYS",
      type: "Others",
      children: ["EMP EFFECTIVE WORKDAYS", "DAYS IN MONTH", "LOP"].map(leaf("Others")),
    },
  ];
  return { tree, income, deduct, employer, statutory };
}
