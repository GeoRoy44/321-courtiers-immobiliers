export type Franchise = 'partielle' | 'totale';

export type RelaisInput = {
  value: number;
  debt: number;
  quotite: number;
  price: number;
  contribution: number;
  rate: number;
  months: number;
  franchise: Franchise;
};

export type RelaisLine = { label: string; value: string };
export type RelaisScenario = { months: number; interest: number };
export type RelaisFigures = {
  advance: number;
  netQuotite: number;
  monthlyInterest: number;
  interest: number;
  remaining: number;
  complement: number;
  scenarios: RelaisScenario[];
};
export type RelaisResult = {
  status: 'ok' | 'incomplete';
  headline: string;
  lines: RelaisLine[];
  warnings: string[];
  figures: RelaisFigures | null;
};

export const USURY_CEILING = 6.49;
export const SCENARIO_MONTHS = [12, 18, 24];

const eur = (amount: number): string =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(amount);

export function interestFor(amount: number, rate: number, months: number, franchise: Franchise): number {
  const monthly = rate / 100 / 12;
  return franchise === 'totale' ? amount * ((1 + monthly) ** months - 1) : amount * monthly * months;
}

export function evaluateRelais(input: RelaisInput): RelaisResult {
  const { quotite, months, franchise, rate } = input;
  const value = input.value || 0;
  const debt = Math.max(input.debt || 0, 0);
  const price = Math.max(input.price || 0, 0);
  const contribution = Math.max(input.contribution || 0, 0);

  if (!(value > 0) || !(rate > 0)) {
    return {
      status: 'incomplete',
      headline: 'Renseignez la valeur de votre bien et le taux de votre banque pour afficher le résultat.',
      lines: [],
      warnings: [],
      figures: null,
    };
  }

  const advance = Math.max((value * quotite) / 100 - debt, 0);
  const netBase = value - debt;
  const netQuotite = netBase > 0 ? (advance / netBase) * 100 : 0;
  const interest = interestFor(advance, rate, months, franchise);
  const monthlyInterest = franchise === 'partielle' ? (advance * rate) / 1200 : 0;
  const remaining = value - advance - interest;
  const complement = price > 0 ? price + debt - contribution - advance : 0;
  const scenarios = SCENARIO_MONTHS.map((span) => ({ months: span, interest: interestFor(advance, rate, span, franchise) }));

  const warnings: string[] = [];
  if (rate > USURY_CEILING) {
    warnings.push(`Ce taux dépasse le seuil de l’usure des prêts relais (${USURY_CEILING.toString().replace('.', ',')} % depuis le 1er octobre 2026) : une banque ne peut pas le proposer.`);
  }
  if (advance === 0) {
    warnings.push('Avec ce pourcentage, le capital restant dû absorbe toute l’avance : le prêt relais serait nul.');
  }

  const lines: RelaisLine[] = [];
  lines.push({
    label: 'Prêt relais estimé',
    value: `${eur(advance)} (${quotite} % de ${eur(value)}${debt > 0 ? `, moins ${eur(debt)} de crédit en cours` : ''})`,
  });
  lines.push({
    label: 'Quotité au sens du HCSF',
    value: `${Math.round(netQuotite)} % de la valeur nette du crédit en cours (seuil de 80 %)`,
  });
  if (franchise === 'partielle') {
    lines.push({ label: 'Intérêts chaque mois', value: eur(monthlyInterest) });
    lines.push({ label: `Intérêts sur ${months} mois`, value: eur(interest) });
  } else {
    lines.push({ label: 'Intérêts payés à la vente', value: `${eur(interest)} (intérêts capitalisés chaque mois)` });
  }
  if (price > 0) {
    const kind = debt === 0 && price <= value ? 'Prêt relais sec' : 'Prêt relais associé (adossé)';
    lines.push({ label: 'Formule probable', value: kind });
    lines.push(
      complement > 0
        ? { label: 'Prêt complémentaire à prévoir', value: `${eur(complement)} (prix + capital restant dû − apport − relais)` }
        : { label: 'Financement', value: 'Le relais et votre apport couvrent l’achat.' },
    );
  }
  lines.push({ label: 'Reste à la vente', value: `${eur(remaining)} (au prix estimé, avant frais de vente)` });
  lines.push({
    label: 'Coût selon la durée avant la vente',
    value: scenarios.map((item) => `${item.months} mois : ${eur(item.interest)}`).join(' · '),
  });

  return {
    status: 'ok',
    headline: advance > 0 ? `Votre prêt relais pourrait atteindre ${eur(advance)}.` : 'Dans ces conditions, le prêt relais serait nul.',
    lines,
    warnings,
    figures: { advance, netQuotite, monthlyInterest, interest, remaining, complement, scenarios },
  };
}
