export type Zone = 'A' | 'B1' | 'B2' | 'C';
export type Project = 'neuf-collectif' | 'neuf-maison' | 'ancien';
export type Primo = 'oui' | 'exception' | 'non';

export type PtzInput = {
  primo: Primo;
  project: Project;
  works25: boolean;
  zone: Zone;
  persons: number;
  income: number;
  cost: number;
};

export type PtzLine = { label: string; value: string };
export type PtzResult = { status: 'eligible' | 'refused' | 'incomplete'; headline: string; lines: PtzLine[] };

const RESOURCE_CEILINGS: Record<Zone, number[]> = {
  A: [49000, 73500, 88200, 102900, 117600, 132300, 147000, 161700],
  B1: [34500, 51750, 62100, 72450, 82800, 93150, 103500, 113850],
  B2: [31500, 47250, 56700, 66150, 75600, 85050, 94500, 103950],
  C: [28500, 42750, 51300, 59850, 68400, 76950, 85500, 94050],
};

const COST_CEILINGS: Record<Zone, number[]> = {
  A: [150000, 225000, 270000, 315000, 360000],
  B1: [135000, 202500, 243000, 283500, 324000],
  B2: [110000, 165000, 198000, 231000, 264000],
  C: [100000, 150000, 180000, 210000, 240000],
};

const COEFFICIENTS = [1, 1.5, 1.8, 2.1, 2.4];

const TRANCHE_LIMITS: Record<Zone, number[]> = {
  A: [25000, 31000, 37000, 49000],
  B1: [21500, 26000, 30000, 34500],
  B2: [18000, 22500, 27000, 31500],
  C: [15000, 19500, 24000, 28500],
};

const QUOTITES_COLLECTIF = [0.5, 0.4, 0.4, 0.2];
const QUOTITES_MAISON = [0.3, 0.2, 0.2, 0.1];
const DURATIONS = [
  { total: 25, deferred: 10 },
  { total: 20, deferred: 8 },
  { total: 15, deferred: 2 },
  { total: 10, deferred: 0 },
];

const eur = (value: number): string =>
  new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(value);

export function evaluatePtz(input: PtzInput): PtzResult {
  const { primo, project, works25, zone, persons, income, cost } = input;
  if (!(income > 0) || !(cost > 0)) {
    return { status: 'incomplete', headline: 'Renseignez vos revenus et le coût de l’opération pour afficher le résultat.', lines: [] };
  }
  const size = Math.min(Math.max(Math.round(persons) || 1, 1), 8);
  const blockers: string[] = [];
  if (primo === 'non') {
    blockers.push('Le PTZ est réservé aux personnes qui n’ont pas été propriétaires de leur résidence principale depuis 2 ans, sauf exceptions.');
  }
  if (project === 'ancien' && zone !== 'B2' && zone !== 'C') {
    blockers.push('Dans l’ancien, le PTZ est réservé aux communes des zones B2 et C.');
  }
  if (project === 'ancien' && !works25) {
    blockers.push('Dans l’ancien, les travaux doivent représenter au moins 25 % du coût total de l’opération.');
  }
  const retained = Math.max(income, cost / 9);
  const ceiling = RESOURCE_CEILINGS[zone][size - 1];
  if (retained > ceiling) {
    blockers.push(`Le revenu retenu (${eur(retained)}) dépasse le plafond de ${eur(ceiling)} pour cette zone et ce foyer.`);
  }
  if (blockers.length > 0) {
    return {
      status: 'refused',
      headline: 'D’après ces réponses, le PTZ n’est pas accessible.',
      lines: blockers.map((value) => ({ label: 'Point bloquant', value })),
    };
  }

  const lines: PtzLine[] = [
    { label: 'Revenu retenu', value: `${eur(retained)} (le plus élevé entre vos revenus et le coût divisé par 9)` },
    { label: 'Plafond de ressources', value: eur(ceiling) },
  ];
  if (primo === 'exception') {
    lines.push({ label: 'Primo-accédant', value: 'Exception à justifier auprès du prêteur (usufruit, handicap ou catastrophe).' });
  }

  const index = Math.min(size, 5) - 1;
  const costBase = Math.min(cost, COST_CEILINGS[zone][index]);
  lines.push({ label: 'Coût pris en compte', value: `${eur(costBase)} (plafond de la zone : ${eur(COST_CEILINGS[zone][index])})` });

  const tranche = TRANCHE_LIMITS[zone].findIndex((limit) => retained / COEFFICIENTS[index] <= limit);
  if (tranche === -1) {
    lines.push({ label: 'Tranche', value: 'Non déterminée par le barème pour ce foyer : faites calculer le montant par votre prêteur.' });
  } else {
    const quotite = (project === 'neuf-maison' ? QUOTITES_MAISON : QUOTITES_COLLECTIF)[tranche];
    const duration = DURATIONS[tranche];
    lines.push({ label: 'Tranche et quotité', value: `Tranche ${tranche + 1}, quotité de ${Math.round(quotite * 100)} %` });
    lines.push({ label: 'PTZ maximal indicatif', value: eur(costBase * quotite) });
    lines.push({
      label: 'Durée',
      value: duration.deferred > 0
        ? `${duration.total} ans au plus, dont ${duration.deferred} ans de différé`
        : `${duration.total} ans au plus, sans différé`,
    });
  }
  lines.push({ label: 'Calendrier', value: 'Offre de prêt émise au plus tard le 31 décembre 2027, selon les textes actuels.' });

  return { status: 'eligible', headline: 'Votre projet semble entrer dans le cadre du PTZ.', lines };
}
