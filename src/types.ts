export interface Employee {
  id: string;
  name: string;
  baseSalary: number;
  overtimeHours: number;
  mealAllowance: number;
  otherAllowances: number;
}

export interface CalculationResult {
  employee: Employee;
  totalGross: number;
  overtimePay: number;
  taxableIncome: number;
  nonTaxableIncome: number;
  nationalPension: number;
  healthInsurance: number;
  longTermCare: number;
  employmentInsurance: number;
  incomeTax: number;
  localIncomeTax: number;
  totalDeductions: number;
  netPay: number;
}

export interface PayrollSettings {
  nationalPensionRate: number;
  healthInsuranceRate: number;
  longTermCareRate: number;
  employmentInsuranceRate: number;
  overtimeMultiplier: number;
  workingHoursPerMonth: number;
}
