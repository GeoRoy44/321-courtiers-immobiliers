export interface NotaryBracket {
  upTo: number;
  rate: number;
}

export interface NotaryRules {
  validUntil: string;
  departmentalStandard: number;
  departmentalRaised: number;
  communal: number;
  stateLevyStandard: number;
  reducedDepartmental: number;
  stateLevyReduced: number;
  securityContribution: number;
  securityMinimum: number;
  vat: number;
  furnitureCap: number;
  brackets: NotaryBracket[];
  sourceLabel: string;
  sourceUrl: string;
}

export const notaryRules: NotaryRules = {
  validUntil: '2028-03-31',
  departmentalStandard: 4.5,
  departmentalRaised: 5,
  communal: 1.2,
  stateLevyStandard: 2.37,
  reducedDepartmental: 0.7,
  stateLevyReduced: 2.14,
  securityContribution: 0.1,
  securityMinimum: 15,
  vat: 20,
  furnitureCap: 5,
  brackets: [
    { upTo: 6500, rate: 3.87 },
    { upTo: 17000, rate: 1.596 },
    { upTo: 60000, rate: 1.064 },
    { upTo: Infinity, rate: 0.799 },
  ],
  sourceLabel: 'Notaires de France',
  sourceUrl: 'https://www.notaires.fr/fr/immobilier-fiscalite/financement/les-frais-dacquisition',
};
