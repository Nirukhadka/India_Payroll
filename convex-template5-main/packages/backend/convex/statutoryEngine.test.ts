import { describe, expect, test } from "bun:test";
import { calculateStatutoryBreakdown } from "./statutoryEngine";

describe("GreytHR Statutory Calculation Engine", () => {
  test("1. Screenshot regression fixture: ₹17,500 Basic + ₹7,500 HRA", () => {
    const res = calculateStatutoryBreakdown({
      basic: 17500,
      hra: 7500,
      conveyance: 0,
      specialAllowance: 0,
      isPfApplicable: true,
      isEsiApplicable: false,
    });
    expect(res.pfWage).toBe(17500); // HRA excluded
    expect(res.employeePf).toBe(2100);
    expect(res.employerPfTotal).toBe(2100);
    expect(res.eps + res.employerEpf).toBe(res.employerPfTotal);
    expect(res.monthlyGross).toBe(25000);
    expect(res.monthlyCtc).toBe(27100);
    expect(res.annualCtc).toBe(325200);
  });

  test("2. Standard PF employee at ₹25,000 PF wage ceiling", () => {
    const res = calculateStatutoryBreakdown({
      basic: 25000,
      hra: 10000,
      conveyance: 0,
      specialAllowance: 0,
      isPfApplicable: true,
    });
    expect(res.pfWage).toBe(25000);
    expect(res.employeePf).toBe(3000);
    expect(res.employerPfTotal).toBe(3000);
  });

  test("3. Employee above ₹25,000 PF wage ceiling", () => {
    const res = calculateStatutoryBreakdown({
      basic: 40000,
      hra: 15000,
      conveyance: 2000,
      specialAllowance: 5000,
      isPfApplicable: true,
    });
    expect(res.pfWage).toBe(47000);
    expect(res.employeePf).toBe(3000); // Capped at 25,000 * 12%
    expect(res.employerPfTotal).toBe(3000);
  });

  test("4. ESI-compliant employee: ESI wage = Basic + Special Allowance (excludes HRA & Conveyance)", () => {
    const res = calculateStatutoryBreakdown({
      basic: 12000,
      hra: 4000,
      conveyance: 1600,
      specialAllowance: 3000,
      isPfApplicable: true,
      isEsiApplicable: true,
      config: { esiCompliantPfCeiling: 15000 },
    });
    expect(res.esiWage).toBe(15000);
    expect(res.isEsiEligible).toBe(true);
    expect(res.employeeEsi).toBe(Math.ceil(15000 * 0.0075));
    expect(res.employerEsi).toBe(Math.ceil(15000 * 0.0325));
    expect(res.pfCeilingApplied).toBe(15000);
  });

  test("5. ESI wage above limit (₹21,000) sets ESI to 0", () => {
    const res = calculateStatutoryBreakdown({
      basic: 18000,
      hra: 5000,
      conveyance: 0,
      specialAllowance: 4000,
      isPfApplicable: true,
      isEsiApplicable: true,
    });
    expect(res.esiWage).toBe(22000);
    expect(res.isEsiEligible).toBe(false);
    expect(res.employeeEsi).toBe(0);
    expect(res.employerEsi).toBe(0);
  });

  test("6. EPS contribution is part of Employer PF and not double-counted", () => {
    const res = calculateStatutoryBreakdown({
      basic: 20000,
      hra: 8000,
      conveyance: 0,
      specialAllowance: 0,
      isPfApplicable: true,
    });
    expect(res.eps).toBe(Math.round(15000 * 0.0833));
    expect(res.employerEpf).toBe(res.employerPfTotal - res.eps);
    expect(res.eps + res.employerEpf).toBe(res.employerPfTotal);
  });
});
