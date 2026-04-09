import { Employee, CalculationResult, PayrollSettings } from "../types";

export const DEFAULT_SETTINGS: PayrollSettings = {
  nationalPensionRate: 0.045, // 4.5%
  healthInsuranceRate: 0.03545, // 3.545%
  longTermCareRate: 0.1295, // 12.95% of Health Insurance
  employmentInsuranceRate: 0.009, // 0.9%
  overtimeMultiplier: 1.5,
  workingHoursPerMonth: 209, // Standard for 40h/week
};

// Simplified Income Tax Calculation (Simplified for approximation)
// In real world, this should use the National Tax Service (NTS) simplified tax table.
export function calculateIncomeTax(taxableIncome: number): number {
  const annualTaxable = taxableIncome * 12;
  let annualTax = 0;

  if (annualTaxable <= 14000000) {
    annualTax = annualTaxable * 0.06;
  } else if (annualTaxable <= 50000000) {
    annualTax = 840000 + (annualTaxable - 14000000) * 0.15;
  } else if (annualTaxable <= 88000000) {
    annualTax = 6240000 + (annualTaxable - 50000000) * 0.24;
  } else if (annualTaxable <= 150000000) {
    annualTax = 15360000 + (annualTaxable - 88000000) * 0.35;
  } else {
    annualTax = 37060000 + (annualTaxable - 150000000) * 0.38;
  }

  // Apply basic deductions and simplified monthly conversion
  // This is a very rough approximation.
  const monthlyTax = Math.max(0, (annualTax / 12) * 0.7); // 0.7 is a heuristic for standard deductions
  return Math.floor(monthlyTax / 10) * 10; // Round to nearest 10
}

export function calculatePayroll(employee: Employee, settings: PayrollSettings): CalculationResult {
  const hourlyRate = employee.baseSalary / settings.workingHoursPerMonth;
  const overtimePay = Math.floor(employee.overtimeHours * hourlyRate * settings.overtimeMultiplier);
  
  const totalGross = employee.baseSalary + overtimePay + employee.mealAllowance + employee.otherAllowances;
  
  // Non-taxable income (e.g., meal allowance up to 200,000 KRW)
  const nonTaxableIncome = Math.min(employee.mealAllowance, 200000);
  const taxableIncome = totalGross - nonTaxableIncome;

  // 1. National Pension (Capped)
  // Min: 370,000, Max: 5,900,000 (2024 standard)
  const pensionBase = Math.min(Math.max(taxableIncome, 370000), 5900000);
  const nationalPension = Math.floor((pensionBase * settings.nationalPensionRate) / 10) * 10;

  // 2. Health Insurance
  const healthInsurance = Math.floor((taxableIncome * settings.healthInsuranceRate) / 10) * 10;

  // 3. Long-term Care
  const longTermCare = Math.floor((healthInsurance * settings.longTermCareRate) / 10) * 10;

  // 4. Employment Insurance
  const employmentInsurance = Math.floor((taxableIncome * settings.employmentInsuranceRate) / 10) * 10;

  // 5. Income Tax
  const incomeTax = calculateIncomeTax(taxableIncome);

  // 6. Local Income Tax (10% of Income Tax)
  const localIncomeTax = Math.floor((incomeTax * 0.1) / 10) * 10;

  const totalDeductions = nationalPension + healthInsurance + longTermCare + employmentInsurance + incomeTax + localIncomeTax;
  const netPay = totalGross - totalDeductions;

  return {
    employee,
    totalGross,
    overtimePay,
    taxableIncome,
    nonTaxableIncome,
    nationalPension,
    healthInsurance,
    longTermCare,
    employmentInsurance,
    incomeTax,
    localIncomeTax,
    totalDeductions,
    netPay,
  };
}
