import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateTaeg, evaluateComparison, monthlyPayment, buildFlows } from '../src/lib/taeg.ts';

const limits = { maxAmount: 10000000, minYears: 1, maxYears: 40, maxRate: 20, maxInsurance: 5 };
const ceilings = { fixedUnder10: 4.13, fixed10to20: 4.73, fixed20plus: 5.53 };
const offerA = { amount: 250000, rate: 3.8, years: 25, insuranceRate: 0.3, insuranceBase: 'initial', fileFees: 1000, guaranteeFees: 3000, brokerFees: 0, otherFees: 0 };
const offerB = { ...offerA, rate: 3.85, insuranceRate: 0.1, fileFees: 1000, guaranteeFees: 0 };
const r2 = (value) => Math.round(value * 100) / 100;

test('offre A : mensualités, coût total et TAEG de l’exemple de l’article', () => {
  const { figures } = evaluateTaeg(offerA, limits, ceilings, false);
  assert.equal(r2(figures.payment), 1292.14);
  assert.equal(r2(figures.firstInsurance), 62.5);
  assert.equal(Math.round(figures.totalCost), 160392);
  assert.equal(r2(figures.taeg), 4.5);
  assert.equal(r2(figures.taea), 0.47);
  assert.equal(r2(figures.equivalentRate), 3.87);
  assert.equal(figures.ceiling, 5.53);
});

test('offre B : TAEG plus bas malgré un taux nominal plus élevé', () => {
  const { figures } = evaluateTaeg(offerB, limits, ceilings, false);
  assert.equal(r2(figures.taeg), 4.12);
  assert.equal(Math.round(figures.totalCost), 146942);
});

test('comparaison : l’offre B coûte 13 450 € de moins', () => {
  const result = evaluateComparison(offerA, offerB, limits, ceilings);
  assert.match(result.headline, /offre B/);
  assert.match(result.headline, /13\s450/);
});

test('sans frais ni assurance : le TAEG vaut le taux annuel équivalent', () => {
  const { figures } = evaluateTaeg({ ...offerA, insuranceRate: 0, fileFees: 0, guaranteeFees: 0 }, limits, ceilings, false);
  assert.equal(r2(figures.taeg), r2(figures.equivalentRate));
});

test('taux nul : mensualité = capital ÷ mois', () => {
  assert.equal(monthlyPayment(120000, 0, 240), 500);
});

test('assurance sur capital restant dû : TAEG inférieur à l’assurance sur capital initial', () => {
  const initial = evaluateTaeg(offerA, limits, ceilings, false).figures;
  const remaining = evaluateTaeg({ ...offerA, insuranceBase: 'remaining' }, limits, ceilings, false).figures;
  assert.ok(remaining.taeg < initial.taeg);
});

test('TAEG au-dessus du plafond : avertissement', () => {
  const { warnings } = evaluateTaeg({ ...offerA, rate: 5.4 }, limits, ceilings, false);
  assert.ok(warnings.some((text) => text.includes('dépasse le taux d’usure')));
});

test('champs manquants ou frais supérieurs au capital : résultat invalide', () => {
  assert.equal(evaluateTaeg({ ...offerA, amount: Number.NaN }, limits, ceilings, false).status, 'invalid');
  assert.equal(evaluateTaeg({ ...offerA, guaranteeFees: 300000 }, limits, ceilings, false).status, 'invalid');
});

test('assurance laissée vide : traitée comme nulle, sans NaN', () => {
  const { status, figures } = evaluateTaeg({ ...offerA, insuranceRate: Number.NaN }, limits, ceilings, false);
  assert.equal(status, 'ok');
  assert.equal(figures.firstInsurance, 0);
  assert.ok(Number.isFinite(figures.taeg));
});

test('solveur : le TAEG annule l’équation actuarielle sur une grille d’offres', () => {
  for (const years of [1, 5, 15, 25, 40]) {
    for (const rate of [0, 2, 4.5, 8]) {
      for (const insuranceBase of ['initial', 'remaining']) {
        const offer = { ...offerA, years, rate, insuranceBase };
        const { figures } = evaluateTaeg(offer, limits, ceilings, false);
        const flows = buildFlows(offer).flows;
        const monthly = (1 + figures.taeg / 100) ** (1 / 12) - 1;
        let discount = 1;
        let value = 0;
        for (const flow of flows) {
          discount /= 1 + monthly;
          value += flow * discount;
        }
        assert.ok(Math.abs(value - (offer.amount - figures.fees)) < 0.01, `${years} ans, ${rate} %, ${insuranceBase}`);
        assert.ok(figures.taeg + 1e-9 >= figures.equivalentRate);
      }
    }
  }
});

test('frais démesurés sur une durée très courte : calcul refusé proprement', () => {
  const result = evaluateTaeg({ ...offerA, years: 1, fileFees: 30000, guaranteeFees: 0 }, limits, ceilings, false);
  assert.equal(result.status, 'invalid');
});
