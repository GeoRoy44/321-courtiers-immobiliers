export type InsuranceBase = 'initial' | 'remaining';
export type CeilingKey = 'fixedUnder10' | 'fixed10to20' | 'fixed20plus';
export type Ceilings = Record<CeilingKey, number>;
export type TaegStatus = 'invalid' | 'ok';

export interface TaegLimits { maxAmount: number; minYears: number; maxYears: number; maxRate: number; maxInsurance: number }
export interface TaegOffer {
  amount: number;
  rate: number;
  years: number;
  insuranceRate: number;
  insuranceBase: InsuranceBase;
  fileFees: number;
  guaranteeFees: number;
  brokerFees: number;
  otherFees: number;
}
export interface TaegFigures {
  months: number;
  payment: number;
  firstInsurance: number;
  monthlyTotal: number;
  interest: number;
  insuranceTotal: number;
  fees: number;
  totalCost: number;
  taeg: number;
  taea: number;
  equivalentRate: number;
  ceiling: number;
  margin: number;
}
export interface TaegLine { label: string; value: string }
export interface TaegOutcome { status: TaegStatus; headline: string; warnings: string[]; lines: TaegLine[]; figures: TaegFigures | null }
export interface ComparisonOutcome { status: TaegStatus; headline: string; lines: TaegLine[] }
export interface BuiltFlows { months: number; payment: number; flows: number[]; insuranceTotal: number; firstInsurance: number }

const eur = (value: number): string => `${Math.round(value).toLocaleString('fr-FR')} €`;
const eur2 = (value: number): string => `${value.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const pct = (value: number): string => `${value.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} %`;
const clean = (value: number): number => (Number.isFinite(value) && value > 0 ? value : 0);

export function monthlyPayment(amount: number, ratePercent: number, months: number): number {
  const monthly = ratePercent / 1200;
  if (monthly === 0) return amount / months;
  return (amount * monthly) / (1 - (1 + monthly) ** -months);
}

export function buildFlows(offer: TaegOffer): BuiltFlows {
  const months = Math.round(offer.years * 12);
  const monthly = offer.rate / 1200;
  const payment = monthlyPayment(offer.amount, offer.rate, months);
  const flows: number[] = [];
  let balance = offer.amount;
  let insuranceTotal = 0;
  let firstInsurance = 0;
  for (let k = 0; k < months; k += 1) {
    const base = offer.insuranceBase === 'remaining' ? balance : offer.amount;
    const insurance = (base * clean(offer.insuranceRate)) / 1200;
    if (k === 0) firstInsurance = insurance;
    insuranceTotal += insurance;
    flows.push(payment + insurance);
    balance -= payment - balance * monthly;
  }
  return { months, payment, flows, insuranceTotal, firstInsurance };
}

function presentValue(flows: number[], monthly: number): number {
  let discount = 1;
  let total = 0;
  for (const flow of flows) {
    discount /= 1 + monthly;
    total += flow * discount;
  }
  return total;
}

export function solveAnnualRate(flows: number[], netAmount: number): number {
  if (presentValue(flows, 0) <= netAmount) return 0;
  let low = 0;
  let high = 0.05;
  if (presentValue(flows, high) > netAmount) return Number.NaN;
  for (let step = 0; step < 200; step += 1) {
    const mid = (low + high) / 2;
    if (presentValue(flows, mid) > netAmount) low = mid;
    else high = mid;
  }
  return (((1 + (low + high) / 2) ** 12) - 1) * 100;
}

export function ceilingKeyFor(months: number): CeilingKey {
  if (months < 120) return 'fixedUnder10';
  if (months < 240) return 'fixed10to20';
  return 'fixed20plus';
}

export function offerFees(offer: TaegOffer): number {
  return clean(offer.fileFees) + clean(offer.guaranteeFees) + clean(offer.brokerFees) + clean(offer.otherFees);
}

export function validateOffer(offer: TaegOffer, limits: TaegLimits): string {
  if (!Number.isFinite(offer.amount) || offer.amount <= 0 || offer.amount > limits.maxAmount) return 'Renseignez le montant emprunté.';
  if (!Number.isFinite(offer.years) || offer.years < limits.minYears || offer.years > limits.maxYears) return `Indiquez une durée entre ${limits.minYears} et ${limits.maxYears} ans.`;
  if (!Number.isFinite(offer.rate) || offer.rate < 0 || offer.rate > limits.maxRate) return 'Indiquez le taux nominal de l’offre (entre 0 et 20 %).';
  if (clean(offer.insuranceRate) > limits.maxInsurance) return 'Le taux d’assurance saisi paraît trop élevé.';
  if (offerFees(offer) >= offer.amount) return 'Les frais saisis dépassent le capital emprunté.';
  return '';
}

export function computeOffer(offer: TaegOffer, ceilings: Ceilings): TaegFigures | null {
  const fees = offerFees(offer);
  const built = buildFlows(offer);
  const taeg = solveAnnualRate(built.flows, offer.amount - fees);
  if (!Number.isFinite(taeg)) return null;
  const withoutInsurance = solveAnnualRate(buildFlows({ ...offer, insuranceRate: 0 }).flows, offer.amount - fees);
  const interest = built.payment * built.months - offer.amount;
  const ceiling = ceilings[ceilingKeyFor(built.months)];
  return {
    months: built.months,
    payment: built.payment,
    firstInsurance: built.firstInsurance,
    monthlyTotal: built.payment + built.firstInsurance,
    interest,
    insuranceTotal: built.insuranceTotal,
    fees,
    totalCost: interest + built.insuranceTotal + fees,
    taeg,
    taea: taeg - withoutInsurance,
    equivalentRate: (((1 + offer.rate / 1200) ** 12) - 1) * 100,
    ceiling,
    margin: ceiling - taeg,
  };
}

export function evaluateTaeg(offer: TaegOffer, limits: TaegLimits, ceilings: Ceilings, expired: boolean): TaegOutcome {
  const problem = validateOffer(offer, limits);
  if (problem) return { status: 'invalid', headline: problem, warnings: [], lines: [], figures: null };
  const figures = computeOffer(offer, ceilings);
  if (!figures) return { status: 'invalid', headline: 'Le calcul n’aboutit pas avec ces valeurs : vérifiez les frais et la durée.', warnings: [], lines: [], figures: null };

  const warnings: string[] = [];
  if (expired) warnings.push('Les plafonds du taux d’usure affichés ne sont plus à jour : vérifiez le trimestre en vigueur sur le site de la Banque de France.');
  if (figures.margin < 0) warnings.push('Ce TAEG dépasse le taux d’usure de sa catégorie : la banque ne peut pas accorder le prêt en l’état.');
  else if (figures.margin < 0.3) warnings.push('Ce TAEG est proche du taux d’usure : une assurance ou des frais plus élevés peuvent bloquer le dossier.');
  if (offer.rate > 0 && clean(offer.insuranceRate) === 0) warnings.push('Aucune assurance n’est saisie : le TAEG est sous-estimé si la banque l’exige.');
  if (offerFees(offer) === 0) warnings.push('Aucun frais saisi : ajoutez dossier, garantie et courtage pour obtenir le TAEG de l’offre.');

  const lines: TaegLine[] = [
    { label: 'Mensualité du prêt hors assurance', value: eur2(figures.payment) },
    { label: 'Assurance (première mensualité)', value: eur2(figures.firstInsurance) },
    { label: 'Mensualité totale', value: eur2(figures.monthlyTotal) },
    { label: 'Intérêts sur la durée', value: eur(figures.interest) },
    { label: 'Assurance sur la durée', value: eur(figures.insuranceTotal) },
    { label: 'Frais payés au déblocage', value: eur(figures.fees) },
    { label: 'Coût total du crédit', value: eur(figures.totalCost) },
    { label: 'Taux nominal, en taux annuel équivalent', value: pct(figures.equivalentRate) },
    { label: 'TAEA estimé (part de l’assurance)', value: `${figures.taea.toLocaleString('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} point` },
    { label: 'Plafond du taux d’usure de la catégorie', value: pct(figures.ceiling) },
  ];
  return { status: 'ok', headline: `TAEG estimé : ${pct(figures.taeg)}, pour un coût total de ${eur(figures.totalCost)}.`, warnings, lines, figures };
}

export function evaluateComparison(a: TaegOffer, b: TaegOffer, limits: TaegLimits, ceilings: Ceilings): ComparisonOutcome {
  const first = evaluateTaeg(a, limits, ceilings, false);
  const second = evaluateTaeg(b, limits, ceilings, false);
  const fa = first.figures;
  const fb = second.figures;
  if (first.status !== 'ok' || second.status !== 'ok' || !fa || !fb) {
    return { status: 'invalid', headline: 'Renseignez les deux offres pour les comparer.', lines: [] };
  }
  const cheaper = fa.totalCost <= fb.totalCost ? 'A' : 'B';
  const gap = Math.abs(fa.totalCost - fb.totalCost);
  return {
    status: 'ok',
    headline: gap < 1 ? 'Les deux offres coûtent autant.' : `L’offre ${cheaper} coûte ${eur(gap)} de moins sur la durée.`,
    lines: [
      { label: 'TAEG de l’offre A', value: pct(fa.taeg) },
      { label: 'TAEG de l’offre B', value: pct(fb.taeg) },
      { label: 'Coût total de l’offre A', value: eur(fa.totalCost) },
      { label: 'Coût total de l’offre B', value: eur(fb.totalCost) },
      { label: 'Mensualité totale A / B', value: `${eur2(fa.monthlyTotal)} / ${eur2(fb.monthlyTotal)}` },
    ],
  };
}
