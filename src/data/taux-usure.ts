export type CeilingKey = 'fixedUnder10' | 'fixed10to20' | 'fixed20plus' | 'variable' | 'relais';

export interface UsuryPeriod {
  label: string;
  from: string;
  to: string;
  ceilings: Record<CeilingKey, number>;
  sourceLabel: string;
  sourceUrl: string;
}

export const usuryPeriods: UsuryPeriod[] = [
  {
    label: '4e trimestre 2026',
    from: '2026-10-01',
    to: '2026-12-31',
    ceilings: { fixedUnder10: 4.09, fixed10to20: 4.68, fixed20plus: 5.4, variable: 5.52, relais: 6.49 },
    sourceLabel: 'Service-Public',
    sourceUrl: 'https://www.service-public.gouv.fr/particuliers/actualites/A17054',
  },
  {
    label: '1er trimestre 2027',
    from: '2027-01-01',
    to: '2027-03-31',
    ceilings: { fixedUnder10: 4.13, fixed10to20: 4.73, fixed20plus: 5.53, variable: 5.76, relais: 6.64 },
    sourceLabel: 'Banque de France',
    sourceUrl: 'https://www.banque-france.fr/fr/statistiques/taux-et-cours/taux-dusure-2027-q1',
  },
];

export function periodFor(today: string): { period: UsuryPeriod; expired: boolean } {
  const sorted = [...usuryPeriods].sort((a, b) => a.from.localeCompare(b.from));
  const started = sorted.filter((item) => item.from <= today);
  const period = started.length > 0 ? started[started.length - 1] : sorted[0];
  return { period, expired: today > period.to || today < period.from };
}
