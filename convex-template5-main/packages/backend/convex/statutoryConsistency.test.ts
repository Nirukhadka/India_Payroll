import { describe, expect, test } from "bun:test";
import { calculateStatutoryBreakdown } from "./statutoryEngine";

describe("PF/ESI Numerical Consistency Regression", () => {
  test("1. Basic ₹17,500 + HRA ₹7,500", () => {
    const r = calculateStatutoryBreakdown({ basic: 17500, hra: 7500, conveyance: 0, specialAllowance: 0, isPfApplicable: true, isEsiApplicable: false });
    expect(r.pfWage).toBe(17500);
    expect(r.employeePf).toBe(2100);
    expect(r.employerPfTotal).toBe(2100);
    expect(r.eps + r.employerEpf).toBe(2100);
    expect(r.employeeEsi).toBe(0);
    expect(r.employerEsi).toBe(0);
  });

  test("2. Basic ₹20,000 + HRA ₹5,000", () => {
    const r = calculateStatutoryBreakdown({ basic: 20000, hra: 5000, conveyance: 0, specialAllowance: 0, isPfApplicable: true, isEsiApplicable: false });
    expect(r.pfWage).toBe(20000);
    expect(r.employeePf).toBe(2400);
    expect(r.employerPfTotal).toBe(2400);
    expect(r.eps).toBe(1250);
    expect(r.employerEpf).toBe(1150);
  });

  test("3. Basic ₹15,000 + HRA ₹5,000 + Conveyance ₹2,000", () => {
    const r = calculateStatutoryBreakdown({ basic: 15000, hra: 5000, conveyance: 2000, specialAllowance: 0, isPfApplicable: true, isEsiApplicable: false });
    expect(r.pfWage).toBe(17000);
    expect(r.employeePf).toBe(2040);
    expect(r.employerPfTotal).toBe(2040);
    expect(r.eps + r.employerEpf).toBe(2040);
  });

  test("4. Basic ₹15,000 + HRA ₹5,000 + Special Allowance ₹3,000", () => {
    const r = calculateStatutoryBreakdown({ basic: 15000, hra: 5000, conveyance: 0, specialAllowance: 3000, isPfApplicable: true, isEsiApplicable: false });
    expect(r.pfWage).toBe(18000);
    expect(r.employeePf).toBe(2160);
    expect(r.employerPfTotal).toBe(2160);
    expect(r.eps + r.employerEpf).toBe(2160);
  });

  test("5. Exactly at ₹25,000 PF wage ceiling", () => {
    const r = calculateStatutoryBreakdown({ basic: 25000, hra: 0, conveyance: 0, specialAllowance: 0, isPfApplicable: true });
    expect(r.pfWage).toBe(25000);
    expect(r.employeePf).toBe(3000);
    expect(r.employerPfTotal).toBe(3000);
    expect(r.eps).toBe(1250);
    expect(r.employerEpf).toBe(1750);
  });

  test("6. Above ₹25,000 PF wage ceiling", () => {
    const r = calculateStatutoryBreakdown({ basic: 35000, hra: 10000, conveyance: 2000, specialAllowance: 3000, isPfApplicable: true });
    expect(r.pfWage).toBe(40000);
    expect(r.employeePf).toBe(3000);
    expect(r.employerPfTotal).toBe(3000);
  });

  test("7. ESI-compliant employee with configurable PF ceiling", () => {
    const r = calculateStatutoryBreakdown({ basic: 14000, hra: 4000, conveyance: 1000, specialAllowance: 2000, isPfApplicable: true, isEsiApplicable: true, config: { esiCompliantPfCeiling: 15000 } });
    expect(r.pfCeilingApplied).toBe(15000);
    expect(r.employeePf).toBe(1800);
    expect(r.esiWage).toBe(16000);
    expect(r.isEsiEligible).toBe(true);
    expect(r.employeeEsi).toBe(Math.ceil(16000 * 0.0075));
    expect(r.employerEsi).toBe(Math.ceil(16000 * 0.0325));
  });

  test("8. ESI wage exactly at ₹21,000 ceiling", () => {
    const r = calculateStatutoryBreakdown({ basic: 16000, hra: 5000, conveyance: 2000, specialAllowance: 5000, isPfApplicable: true, isEsiApplicable: true });
    expect(r.esiWage).toBe(21000);
    expect(r.isEsiEligible).toBe(true);
    expect(r.employeeEsi).toBe(Math.ceil(21000 * 0.0075));
    expect(r.employerEsi).toBe(Math.ceil(21000 * 0.0325));
  });

  test("9. ESI wage above ₹21,000 ceiling", () => {
    const r = calculateStatutoryBreakdown({ basic: 18000, hra: 5000, conveyance: 0, specialAllowance: 4000, isPfApplicable: true, isEsiApplicable: true });
    expect(r.esiWage).toBe(22000);
    expect(r.isEsiEligible).toBe(false);
    expect(r.employeeEsi).toBe(0);
    expect(r.employerEsi).toBe(0);
  });
});
