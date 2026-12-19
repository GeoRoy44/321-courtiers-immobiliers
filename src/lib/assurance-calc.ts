export type InsuranceBase = 'constant' | 'decreasing';

export interface CostInput {
  base: InsuranceBase;
  capital: number;
  years: number;
  insuranceRatePct: number;
  loanRatePct: number;
}

export function remainingInsuranceCost(input: CostInput): number {
  const months = Math.round(input.years * 12);
  if (months <= 0 || input.capital <= 0) return 0;
  const monthlyInsurance = input.insuranceRatePct / 1200;
  if (input.base === 'constant') return input.capital * monthlyInsurance * months;
  const monthlyLoan = input.loanRatePct / 1200;
  const payment = monthlyLoan > 0
    ? (input.capital * monthlyLoan) / (1 - Math.pow(1 + monthlyLoan, -months))
    : input.capital / months;
  let balance = input.capital;
  let total = 0;
  for (let month = 0; month < months; month += 1) {
    total += balance * monthlyInsurance;
    balance -= payment - balance * monthlyLoan;
  }
  return total;
}

export interface HealthInput {
  insuredPart: number;
  age: number;
  years: number;
  oblivionConditionsMet: boolean;
}

export type OblivionStatus = 'not-applicable' | 'may-apply' | 'too-late';

export interface HealthResult {
  questionnaireRequired: boolean;
  ageAtEnd: number;
  overAmount: boolean;
  tooOld: boolean;
  oblivion: OblivionStatus;
}

export function healthQuestionnaire(input: HealthInput): HealthResult {
  const ageAtEnd = input.age + input.years;
  const overAmount = input.insuredPart > 200000;
  const tooOld = ageAtEnd >= 60;
  let oblivion: OblivionStatus = 'not-applicable';
  if (input.oblivionConditionsMet) {
    oblivion = ageAtEnd < 71 ? 'may-apply' : 'too-late';
  }
  return {
    questionnaireRequired: overAmount || tooOld,
    ageAtEnd,
    overAmount,
    tooOld,
    oblivion,
  };
}
