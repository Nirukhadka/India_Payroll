import { describe, expect, test } from "vitest";
import { calculateAnnualTds } from "./statutoryTds";

describe("Statutory TDS Engine — New Tax Regime (Section 115BAC)", () => {
  test("Gross income under standard deduction threshold (₹75,000) produces zero tax", () => {
    const res = calculateAnnualTds({
      currentMonthlyGross: 5000,
      remainingPayrollMonths: 12,
      taxRegime: "new",
    });
    expect(res.annualGrossSalary).toBe(60000);
    expect(res.standardDeduction).toBe(60000); // Capped at gross
    expect(res.netTaxableIncome).toBe(0);
    expect(res.totalAnnualTaxLiability).toBe(0);
    expect(res.estimatedMonthlyTds).toBe(0);
  });

  test("Gross income up to ₹4,75,000 falls within basic exemption (₹4L) after Standard Deduction (₹75k)", () => {
    // Annual Gross ₹4,75,000 - ₹75,000 Standard Deduction = ₹4,00,000 Net Taxable Income
    const res = calculateAnnualTds({
      currentMonthlyGross: 475000 / 12,
      remainingPayrollMonths: 12,
      taxRegime: "new",
    });
    expect(res.standardDeduction).toBe(75000);
    expect(res.netTaxableIncome).toBe(400000);
    expect(res.grossTaxBeforeRebate).toBe(0);
    expect(res.rebateSection87A).toBe(0);
    expect(res.netTaxAfterRebate).toBe(0);
    expect(res.totalAnnualTaxLiability).toBe(0);
    expect(res.estimatedMonthlyTds).toBe(0);
  });

  test("Gross income up to ₹12,75,000 produces ₹0 net tax after Standard Deduction (₹75k) and Section 87A Rebate (up to ₹60k)", () => {
    // Annual Gross ₹12,75,000 - ₹75,000 Standard Deduction = ₹12,00,000 Net Taxable Income
    // Slabs:
    // 0 - 4L: 0% = 0
    // 4L - 8L: 4,00,000 * 5% = 20,000
    // 8L - 12L: 4,00,000 * 10% = 40,000
    // Total Slab Tax = ₹60,000
    // Section 87A rebate wipes out the full ₹60,000
    const res = calculateAnnualTds({
      currentMonthlyGross: 1275000 / 12,
      remainingPayrollMonths: 12,
      taxRegime: "new",
    });
    expect(res.standardDeduction).toBe(75000);
    expect(res.netTaxableIncome).toBe(1200000);
    expect(res.grossTaxBeforeRebate).toBe(60000);
    expect(res.rebateSection87A).toBe(60000);
    expect(res.netTaxAfterRebate).toBe(0);
    expect(res.totalAnnualTaxLiability).toBe(0);
    expect(res.estimatedMonthlyTds).toBe(0);
  });

  test("Marginal relief under Section 87A for income marginally above ₹12,00,000", () => {
    // Annual Taxable ₹12,10,000 (Excess over ₹12,00,000 is ₹10,000)
    // Slabs:
    // 0 - 4L: 0
    // 4L - 8L: 20,000
    // 8L - 12L: 40,000
    // 12L - 12.1L: 10,000 * 15% = 1,500
    // Normal tax = 61,500
    // Excess income = 12,10,000 - 12,00,000 = 10,000
    // Marginal relief ensures tax payable does not exceed excess income (₹10,000)
    // Rebate = 61,500 - 10,000 = 51,500
    const res = calculateAnnualTds({
      currentMonthlyGross: (1210000 + 75000) / 12,
      remainingPayrollMonths: 12,
      taxRegime: "new",
    });
    expect(res.netTaxableIncome).toBe(1210000);
    expect(res.grossTaxBeforeRebate).toBe(61500);
    expect(res.rebateSection87A).toBe(51500);
    expect(res.netTaxAfterRebate).toBe(10000);
    // 4% cess on 10,000 = 400 -> Total annual tax = 10,400
    expect(res.cess).toBe(400);
    expect(res.totalAnnualTaxLiability).toBe(10400);
  });

  test("Middle income bracket (₹16,00,000 Gross) calculation with 4% Cess and monthly withholding", () => {
    // Gross: ₹16,00,000 -> Standard Deduction ₹75,000 -> Taxable: ₹15,25,000
    // Slabs:
    // 0 - 4L: 0
    // 4L - 8L: 400000 * 5% = 20,000
    // 8L - 12L: 400000 * 10% = 40,000
    // 12L - 15.25L: 325000 * 15% = 48,750
    // Gross tax = 20000 + 40000 + 48750 = 1,08,750
    // Cess @ 4% = 4,350
    // Total annual tax = 1,13,100
    // Monthly TDS = 1,13,100 / 12 = 9,425
    const res = calculateAnnualTds({
      currentMonthlyGross: 1600000 / 12,
      remainingPayrollMonths: 12,
      taxRegime: "new",
    });
    expect(res.annualGrossSalary).toBe(1600000);
    expect(res.standardDeduction).toBe(75000);
    expect(res.netTaxableIncome).toBe(1525000);
    expect(res.grossTaxBeforeRebate).toBe(108750);
    expect(res.cess).toBe(4350);
    expect(res.totalAnnualTaxLiability).toBe(113100);
    expect(res.estimatedMonthlyTds).toBe(9425);
  });

  test("Calculation boundary: exactly ₹8,00,000 taxable income (5% on 4L = 20,000)", () => {
    // Gross = 8,75,000 - 75,000 = 8,00,000 taxable
    // Slab: 4L-8L @ 5% = 20,000. Net taxable <= 12L -> Full 87A rebate wipes it out.
    const res = calculateAnnualTds({
      currentMonthlyGross: 875000 / 12,
      remainingPayrollMonths: 12,
      taxRegime: "new",
    });
    expect(res.netTaxableIncome).toBe(800000);
    expect(res.grossTaxBeforeRebate).toBe(20000);
    expect(res.rebateSection87A).toBe(20000);
    expect(res.netTaxAfterRebate).toBe(0);
    expect(res.totalAnnualTaxLiability).toBe(0);
  });

  test("Calculation boundary: exactly ₹12,00,000 taxable income (rebate cap threshold)", () => {
    // Gross = 12,75,000 - 75,000 = 12,00,000 taxable
    // Slab tax: 20k (4-8L) + 40k (8-12L) = 60,000.
    // Rebate: exactly ₹60,000 -> net tax = 0.
    const res = calculateAnnualTds({
      currentMonthlyGross: 1275000 / 12,
      remainingPayrollMonths: 12,
      taxRegime: "new",
    });
    expect(res.netTaxableIncome).toBe(1200000);
    expect(res.grossTaxBeforeRebate).toBe(60000);
    expect(res.rebateSection87A).toBe(60000);
    expect(res.netTaxAfterRebate).toBe(0);
    expect(res.totalAnnualTaxLiability).toBe(0);
  });

  test("Calculation boundary: ₹12,00,001 immediately above the threshold (Section 516 rounding)", () => {
    // Gross: 12,00,001 + 75,000 = 12,75,001
    // Net Taxable = 12,00,001, which rounds to ₹12,00,000 per Section 516 (nearest ₹10; formerly Section 288A)
    // Thus resulting in net tax of ₹0
    const res = calculateAnnualTds({
      currentMonthlyGross: (1200001 + 75000) / 12,
      remainingPayrollMonths: 12,
      taxRegime: "new",
    });
    expect(res.netTaxableIncome).toBe(1200000);
    expect(res.grossTaxBeforeRebate).toBe(60000);
    expect(res.rebateSection87A).toBe(60000);
    expect(res.netTaxAfterRebate).toBe(0);
  });

  test("Residential status: Non-resident individual is ineligible for Section 87A / Section 156 rebate", () => {
    // Non-resident with ₹12,00,000 taxable income does NOT get rebate
    const res = calculateAnnualTds({
      currentMonthlyGross: 1275000 / 12,
      remainingPayrollMonths: 12,
      taxRegime: "new",
      residentialStatus: "non_resident",
    });
    expect(res.netTaxableIncome).toBe(1200000);
    expect(res.grossTaxBeforeRebate).toBe(60000);
    expect(res.rebateSection87A).toBe(0);
    expect(res.netTaxAfterRebate).toBe(60000);
    expect(res.cess).toBe(2400); // 4% cess on 60,000
    expect(res.totalAnnualTaxLiability).toBe(62400);
  });

  test("Calculation boundary: ₹12,70,580 taxable income (within marginal relief band)", () => {
    // Taxable: 12,70,580. Excess over 12L = 70,580.
    // Gross slab tax = 70,587. Marginal relief = 70,587 - 70,580 = 7.
    // Net tax = 70,580. Cess @ 4% = 2,823.2 -> 2,823.
    // Total annual tax = (70,580 + 2,823) rounded to nearest 10 = 73,400.
    const res = calculateAnnualTds({
      currentMonthlyGross: (1270580 + 75000) / 12,
      remainingPayrollMonths: 12,
      taxRegime: "new",
    });
    expect(res.netTaxableIncome).toBe(1270580);
    expect(res.grossTaxBeforeRebate).toBe(70587);
    expect(res.rebateSection87A).toBe(7);
    expect(res.netTaxAfterRebate).toBe(70580);
    expect(res.cess).toBe(2823);
    expect(res.totalAnnualTaxLiability).toBe(73400);
  });

  test("Calculation boundary: ₹12,70,588 taxable income (marginal relief ceiling point)", () => {
    // Taxable: 12,70,588. Excess over 12L = 70,588.
    // Under Section 516, taxable income rounds to nearest 10: ₹12,70,590 (formerly Section 288A).
    // Tax on 12,70,590 = 70,589. Excess over 12L = 70,590.
    // Since normal tax (70,589) < excess income (70,590), rebate is 0.
    // Cess @ 4% on 70,589 = 2,823.56 -> 2,824.
    // Total annual tax = (70,589 + 2,824) rounded to nearest 10 per Section 516 = 73,410.
    const res = calculateAnnualTds({
      currentMonthlyGross: (1270588 + 75000) / 12,
      remainingPayrollMonths: 12,
      taxRegime: "new",
    });
    expect(res.netTaxableIncome).toBe(1270590);
    expect(res.grossTaxBeforeRebate).toBe(70589);
    expect(res.rebateSection87A).toBe(0);
    expect(res.netTaxAfterRebate).toBe(70589);
    expect(res.cess).toBe(2824);
    expect(res.totalAnnualTaxLiability).toBe(73410);
  });

  test("Calculation boundary: ₹12,70,589 taxable income (standard slab applies fully)", () => {
    const res = calculateAnnualTds({
      currentMonthlyGross: (1270589 + 75000) / 12,
      remainingPayrollMonths: 12,
      taxRegime: "new",
    });
    expect(res.netTaxableIncome).toBe(1270590);
    expect(res.grossTaxBeforeRebate).toBe(70589);
    expect(res.rebateSection87A).toBe(0);
    expect(res.netTaxAfterRebate).toBe(70589);
    expect(res.cess).toBe(2824);
    expect(res.totalAnnualTaxLiability).toBe(73410);
  });

  test("Calculation boundary: ₹24,00,000 taxable income (upper 25% bracket transition)", () => {
    // Gross: 24,75,000 -> Taxable: 24,00,000
    // Slabs:
    // 0-4L: 0
    // 4-8L: 20,000
    // 8-12L: 40,000
    // 12-16L: 60,000
    // 16-20L: 80,000
    // 20-24L: 1,00,000
    // Total gross tax = 3,00,000. Cess @ 4% = 12,000 -> Total = 3,12,000
    const res = calculateAnnualTds({
      currentMonthlyGross: 2475000 / 12,
      remainingPayrollMonths: 12,
      taxRegime: "new",
    });
    expect(res.netTaxableIncome).toBe(2400000);
    expect(res.grossTaxBeforeRebate).toBe(300000);
    expect(res.cess).toBe(12000);
    expect(res.totalAnnualTaxLiability).toBe(312000);
  });

  test("Chapter VI-A declarations are not applied in New Regime", () => {
    const res = calculateAnnualTds({
      currentMonthlyGross: 100000,
      remainingPayrollMonths: 12,
      taxRegime: "new",
      declarations: {
        section80C: 150000,
        section80D: 25000,
      },
    });
    // Standard deduction is ₹75,000, declarations ignored
    expect(res.totalExemptionsAndDeductions).toBe(75000);
    expect(res.netTaxableIncome).toBe(1125000);
  });

  test("High net worth income (> ₹50 Lakhs) incurs statutory surcharge", () => {
    const res = calculateAnnualTds({
      currentMonthlyGross: 500000, // ₹60,00,000 / year
      remainingPayrollMonths: 12,
      taxRegime: "new",
    });
    expect(res.annualGrossSalary).toBe(6000000);
    expect(res.surcharge).toBeGreaterThan(0);
    // Surcharge for > 50L up to 1Cr is 10% of tax
    expect(res.surcharge).toBe(Math.round(res.netTaxAfterRebate * 0.1));
  });

  test("Marginal relief applies when income marginally exceeds ₹50 Lakhs surcharge threshold", () => {
    // Gross: ₹50,85,000 -> Standard Deduction ₹75,000 -> Net Taxable: ₹50,10,000 (Excess = ₹10,000)
    const res = calculateAnnualTds({
      currentMonthlyGross: (5010000 + 75000) / 12,
      remainingPayrollMonths: 12,
      taxRegime: "new",
    });
    expect(res.netTaxableIncome).toBe(5010000);
    // Tax at 50L (under Finance Act 2025):
    // 0-4L: 0, 4-8L: 20k, 8-12L: 40k, 12-16L: 60k, 16-20L: 80k, 20-24L: 100k, 24-50L: 780k = Total 10,80,000.
    // Base tax at 50L = 10,80,000.
    // Max allowable tax + surcharge = 10,80,000 + 10,000 = 10,90,000.
    const taxPlusSurcharge = res.netTaxAfterRebate + res.surcharge;
    expect(taxPlusSurcharge).toBe(1090000);
  });
});

describe("Statutory TDS Engine — Old Tax Regime", () => {
  test("Standard deduction of ₹50,000 applied in Old Regime", () => {
    const res = calculateAnnualTds({
      currentMonthlyGross: 40000, // ₹4,80,000 / year
      remainingPayrollMonths: 12,
      taxRegime: "old",
    });
    expect(res.standardDeduction).toBe(50000);
    expect(res.netTaxableIncome).toBe(430000);
    // Under ₹5,00,000 net taxable in Old Regime gets full 87A rebate
    expect(res.rebateSection87A).toBe(res.grossTaxBeforeRebate);
    expect(res.totalAnnualTaxLiability).toBe(0);
    expect(res.estimatedMonthlyTds).toBe(0);
  });

  test("Section 80C declaration is capped at statutory ₹1,50,000", () => {
    const res = calculateAnnualTds({
      currentMonthlyGross: 100000, // ₹12,00,000 / year
      remainingPayrollMonths: 12,
      taxRegime: "old",
      declarations: {
        section80C: 250000, // Exceeds statutory cap of 150000
        section80D: 25000,
      },
    });
    // Standard Deduction (50,000) + 80C (150,000) + 80D (25,000) = 225,000
    expect(res.totalExemptionsAndDeductions).toBe(225000);
    expect(res.netTaxableIncome).toBe(1200000 - 225000);
  });
});

describe("Statutory TDS Engine — YTD Deductions & Boundary Conditions", () => {
  test("YTD TDS already deducted offsets remaining annual liability", () => {
    // Annual Gross = 8,00,000 + 1,50,000 * 6 = 17,00,000
    // Standard Deduction = 75,000 -> Net Taxable = 16,25,000
    // Slabs:
    // 0 - 4L: 0
    // 4L - 8L: 20,000
    // 8L - 12L: 40,000
    // 12L - 16L: 60,000
    // 16L - 16.25L: 25,000 * 20% = 5,000
    // Gross tax = 1,25,000. Cess @ 4% = 5,000. Total annual tax = 1,30,000.
    // YTD TDS = 70,000 -> Remaining tax = 60,000 over 6 months -> 10,000/month
    const res = calculateAnnualTds({
      currentMonthlyGross: 150000,
      ytdGrossSalary: 800000,
      ytdTdsDeducted: 70000,
      remainingPayrollMonths: 6,
      taxRegime: "new",
    });
    expect(res.totalAnnualTaxLiability).toBe(130000);
    expect(res.ytdTdsAlreadyDeducted).toBe(70000);
    expect(res.remainingTaxToDeduct).toBe(60000);
    expect(res.estimatedMonthlyTds).toBe(10000);
  });

  test("Zero monthly TDS when YTD TDS already satisfies annual tax", () => {
    const res = calculateAnnualTds({
      currentMonthlyGross: 100000,
      ytdGrossSalary: 600000,
      ytdTdsDeducted: 80000, // Over-deducted
      remainingPayrollMonths: 6,
      taxRegime: "new",
    });
    expect(res.remainingTaxToDeduct).toBe(0);
    expect(res.estimatedMonthlyTds).toBe(0);
  });

  test("Negative values safely clamped without throwing", () => {
    const res = calculateAnnualTds({
      currentMonthlyGross: -50000,
      remainingPayrollMonths: -5,
      taxRegime: "new",
    });
    expect(res.annualGrossSalary).toBe(0);
    expect(res.netTaxableIncome).toBe(0);
    expect(res.totalAnnualTaxLiability).toBe(0);
    expect(res.estimatedMonthlyTds).toBe(0);
  });
});
