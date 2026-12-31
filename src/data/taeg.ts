export const taegLimits = {
  maxAmount: 10000000,
  minYears: 1,
  maxYears: 40,
  maxRate: 20,
  maxInsurance: 5,
};

export const taegDefaults = {
  a: { amount: 250000, rate: 3.8, years: 25, insuranceRate: 0.3, insuranceBase: 'initial', fileFees: 1000, guaranteeFees: 3000, brokerFees: 0, otherFees: 0 },
  b: { amount: 250000, rate: 3.85, years: 25, insuranceRate: 0.1, insuranceBase: 'initial', fileFees: 1000, guaranteeFees: 0, brokerFees: 0, otherFees: 0 },
};

export const taegSources = {
  law: 'https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053516395',
  servicePublic: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F2456',
  simulator: 'https://www.service-public.gouv.fr/particuliers/vosdroits/R2924',
};
