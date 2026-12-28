import type { CeilingKey, UsuryPeriod } from '../data/taux-usure';

export type RateType = 'fixe' | 'variable';
export type UsuryStatus = 'invalid' | 'ok' | 'close' | 'over';

export interface UsuryInput {
  amount: number;
  years: number;
  rateType: RateType;
  rate: number;
  insurance: number;
  fileFees: number;
  guaranteeFees: number;
  brokerFees: number;
}

export interface UsuryLine { label: string; value: string }
export interface UsuryOutcome { status: UsuryStatus; headline: string; warnings: string[]; lines: UsuryLine[] }

const CLOSE_MARGIN = 0.2;

const categoryLabels: Record<CeilingKey, string> = {
  fixedUnder10: 'taux fixe, moins de 10 ans',
  fixed10to20: 'taux fixe, de 10 ans à moins de 20 ans',
  fixed20plus: 'taux fixe, 20 ans et plus',
  variable: 'taux variable',
  relais: 'prêt relais',
};

export function categoryFor(years: number, rateType: RateType): CeilingKey {
  if (rateType === 'variable') return 'variable';
  if (years < 10) return 'fixedUnder10';
  if (years < 20) return 'fixed10to20';
  return 'fixed20plus';
}

export function computeTaeg(amount: number, months: number, rate: number, insurance: number, fees: number): number {
  const monthlyRate = rate / 1200;
  const payment = monthlyRate === 0
    ? amount / months
    : (amount * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months));
  const monthlyCost = payment + (amount * insurance) / 1200;
  const net = amount - fees;
  const gap = (r: number): number => {
    let total = 0;
    for (let k = 1; k <= months; k += 1) total += monthlyCost / Math.pow(1 + r, k);
    return total - net;
  };
  let low = 0;
  let high = 0.1;
  for (let step = 0; step < 80; step += 1) {
    const mid = (low + high) / 2;
    if (gap(mid) > 0) low = mid; else high = mid;
  }
  return (Math.pow(1 + (low + high) / 2, 12) - 1) * 100;
}

function solveMax(ceiling: number, upper: number, taegAt: (value: number) => number): number | null {
  if (taegAt(0) > ceiling) return null;
  let low = 0;
  let high = upper;
  if (taegAt(high) <= ceiling) return high;
  for (let step = 0; step < 60; step += 1) {
    const mid = (low + high) / 2;
    if (taegAt(mid) <= ceiling) low = mid; else high = mid;
  }
  return low;
}

const pct = (value: number): string => `${value.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`;
const eur = (value: number): string => `${Math.round(value).toLocaleString('fr-FR')} €`;

export function evaluateUsury(input: UsuryInput, period: UsuryPeriod, expired: boolean): UsuryOutcome {
  const valid = Number.isFinite(input.amount) && input.amount > 0
    && Number.isFinite(input.rate) && input.rate >= 0
    && Number.isFinite(input.years) && input.years >= 1 && input.years <= 30;
  if (!valid) {
    return { status: 'invalid', headline: 'Renseignez le montant, la durée et le taux de votre offre pour comparer votre TAEG au plafond.', warnings: [], lines: [] };
  }

  const clean = (value: number): number => (Number.isFinite(value) && value > 0 ? value : 0);
  const insurance = clean(input.insurance);
  const fees = clean(input.fileFees) + clean(input.guaranteeFees) + clean(input.brokerFees);
  const months = Math.round(input.years * 12);
  const key = categoryFor(input.years, input.rateType);
  const ceiling = period.ceilings[key];
  const taeg = computeTaeg(input.amount, months, input.rate, insurance, fees);
  const margin = ceiling - taeg;
  const status: UsuryStatus = margin < 0 ? 'over' : margin < CLOSE_MARGIN ? 'close' : 'ok';

  const warnings: string[] = [];
  if (expired) warnings.push(`Les plafonds affichés sont ceux du ${period.label} et ne sont plus à jour : vérifiez ceux de la Banque de France.`);
  if (input.rateType === 'variable') warnings.push('Pour un taux variable, le calcul suppose un taux constant : le TAEG de votre offre fait foi.');

  const headline = status === 'over'
    ? `Au-dessus du plafond : TAEG estimé ${pct(taeg)} pour un plafond de ${pct(ceiling)}.`
    : status === 'close'
      ? `Proche du plafond : TAEG estimé ${pct(taeg)} pour un plafond de ${pct(ceiling)}.`
      : `Sous le plafond : TAEG estimé ${pct(taeg)} pour un plafond de ${pct(ceiling)}.`;

  const monthlyRate = input.rate / 1200;
  const payment = monthlyRate === 0 ? input.amount / months : (input.amount * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months));
  const insuranceMonthly = (input.amount * insurance) / 1200;
  const totalCost = (payment + insuranceMonthly) * months - input.amount + fees;

  const lines: UsuryLine[] = [
    { label: 'Catégorie retenue', value: categoryLabels[key] },
    { label: `Plafond du ${period.label}`, value: pct(ceiling) },
    { label: 'TAEG estimé', value: pct(taeg) },
    { label: 'Marge avant le plafond', value: `${margin >= 0 ? '' : '−'}${Math.abs(margin).toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} point` },
    { label: 'Mensualité hors assurance', value: eur(payment) },
    { label: 'Assurance par mois', value: eur(insuranceMonthly) },
    { label: 'Coût total du crédit estimé (intérêts, assurance, frais)', value: eur(totalCost) },
  ];

  if (status !== 'ok') {
    const maxInsurance = solveMax(ceiling, 10, (value) => computeTaeg(input.amount, months, input.rate, value, fees));
    const maxRate = solveMax(ceiling, 20, (value) => computeTaeg(input.amount, months, value, insurance, fees));
    lines.push({
      label: 'Assurance maximale pour rester sous le plafond',
      value: maxInsurance === null ? 'impossible avec ces frais et ce taux' : `${pct(maxInsurance)} par an du capital, soit ${eur((input.amount * maxInsurance) / 1200)} par mois`,
    });
    lines.push({
      label: 'Taux nominal maximal pour rester sous le plafond',
      value: maxRate === null ? 'impossible avec ces frais' : pct(maxRate),
    });
  }
  return { status, headline, warnings, lines };
}
