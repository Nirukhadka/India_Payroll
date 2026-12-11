export interface StatutoryConfig {
  standardPfCeiling?: number;
  esiCompliantPfCeiling?: number;
  employeePfRate?: number;
  employerPfRate?: number;
  epsRate?: number;
  epsCeiling?: number;
  isEpsEligible?: boolean;
  includeConveyanceInPf?: boolean;
  includeSpecialInPf?: boolean;
  esiCeiling?: number;
  employeeEsiRate?: number;
  employerEsiRate?: number;
}

export interface SalaryComponentInput {
  basic: number;
  hra: number;
  conveyance: number;
  specialAllowance: number;
  isPfApplicable?: boolean;
  isEsiApplicable?: boolean;
  config?: StatutoryConfig;
}

export interface StatutoryBreakdown {
  basic: number;
  hra: number;
  conveyance: number;
  specialAllowance: number;
  monthlyGross: number;
  pfWage: number;
  pfCeilingApplied: number;
  employeePf: number;
  employerPfTotal: number;
  eps: number;
  employerEpf: number;
  esiWage: number;
  isEsiEligible: boolean;
  employeeEsi: number;
  employerEsi: number;
  monthlyCtc: number;
  annualCtc: number;
}

export function calculateStatutoryBreakdown(
  input: SalaryComponentInput,
): StatutoryBreakdown {
  const cfg = input.config ?? {};
  const basic = Math.max(0, input.basic);
  const hra = Math.max(0, input.hra);
  const conveyance = Math.max(0, input.conveyance);
  const specialAllowance = Math.max(0, input.specialAllowance);
  const isPfApplicable = input.isPfApplicable ?? true;
  const isEsiApplicable = input.isEsiApplicable ?? false;

  const standardPfCeiling = cfg.standardPfCeiling ?? 25000;
  const esiCompliantPfCeiling = cfg.esiCompliantPfCeiling ?? 25000;
  const employeePfRate = cfg.employeePfRate ?? 0.12;
  const employerPfRate = cfg.employerPfRate ?? 0.12;
  const epsRate = cfg.epsRate ?? 0.0833;
  const epsCeiling = cfg.epsCeiling ?? 15000;
  const isEpsEligible = cfg.isEpsEligible ?? true;
  const includeConveyanceInPf = cfg.includeConveyanceInPf ?? true;
  const includeSpecialInPf = cfg.includeSpecialInPf ?? true;
  const esiCeiling = cfg.esiCeiling ?? 21000;
  const employeeEsiRate = cfg.employeeEsiRate ?? 0.0075;
  const employerEsiRate = cfg.employerEsiRate ?? 0.0325;

  const monthlyGross = basic + hra + conveyance + specialAllowance;

  // PF wage: Basic + eligible allowances (HRA excluded)
  const pfWage =
    basic +
    (includeConveyanceInPf ? conveyance : 0) +
    (includeSpecialInPf ? specialAllowance : 0);

  const pfCeilingApplied = isEsiApplicable
    ? esiCompliantPfCeiling
    : standardPfCeiling;
  const cappedPfWage = Math.min(pfWage, pfCeilingApplied);

  const employeePf = isPfApplicable
    ? Math.round(cappedPfWage * employeePfRate)
    : 0;
  const employerPfTotal = isPfApplicable
    ? Math.round(cappedPfWage * employerPfRate)
    : 0;

  // EPS is part of employerPfTotal (never added twice)
  const epsWage = Math.min(pfWage, epsCeiling);
  const rawEps =
    isPfApplicable && isEpsEligible ? Math.round(epsWage * epsRate) : 0;
  const eps = Math.min(rawEps, employerPfTotal);
  const employerEpf = Math.max(0, employerPfTotal - eps);

  // ESI wage: Basic + Special Allowance (excludes HRA and Conveyance)
  const esiWage = basic + specialAllowance;
  const isEsiEligible = isEsiApplicable && esiWage <= esiCeiling;
  const employeeEsi = isEsiEligible
    ? Math.ceil(esiWage * employeeEsiRate)
    : 0;
  const employerEsi = isEsiEligible
    ? Math.ceil(esiWage * employerEsiRate)
    : 0;

  const monthlyCtc = monthlyGross + employerPfTotal + employerEsi;
  const annualCtc = monthlyCtc * 12;

  return {
    basic,
    hra,
    conveyance,
    specialAllowance,
    monthlyGross,
    pfWage,
    pfCeilingApplied,
    employeePf,
    employerPfTotal,
    eps,
    employerEpf,
    esiWage,
    isEsiEligible,
    employeeEsi,
    employerEsi,
    monthlyCtc,
    annualCtc,
  };
}
