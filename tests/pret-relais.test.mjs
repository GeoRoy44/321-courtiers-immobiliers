import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateRelais } from '../src/lib/pret-relais.ts';

const base = {
  value: 300000, debt: 80000, quotite: 70, price: 350000,
  contribution: 20000, rate: 4.5, months: 12, franchise: 'partielle',
};

test('relais adossé : montant, intérêts, complément et reste à la vente', () => {
  const { figures } = evaluateRelais(base);
  assert.equal(figures.advance, 130000);
  assert.equal(Math.round(figures.interest), 5850);
  assert.equal(figures.complement, 280000);
  assert.equal(Math.round(figures.remaining), 164150);
  assert.equal(Math.round(figures.netQuotite), 59);
});

test('relais sec : aucun complément à prévoir', () => {
  const { figures, lines } = evaluateRelais({ ...base, debt: 0, price: 250000, contribution: 40000 });
  assert.equal(figures.advance, 210000);
  assert.equal(Math.round(figures.interest), 9450);
  assert.equal(figures.complement, 0);
  assert.ok(lines.some((line) => line.value === 'Prêt relais sec'));
});

test('franchise totale : intérêts capitalisés sur 12, 18 et 24 mois', () => {
  const { figures } = evaluateRelais({ ...base, franchise: 'totale' });
  assert.deepEqual(figures.scenarios.map((item) => Math.round(item.interest)), [5972, 9060, 12219]);
});

test('taux au-dessus du seuil d’usure : avertissement', () => {
  const { warnings } = evaluateRelais({ ...base, rate: 7 });
  assert.equal(warnings.length, 1);
});

test('capital restant dû trop élevé : relais nul', () => {
  const { figures, warnings } = evaluateRelais({ ...base, value: 300000, debt: 200000, quotite: 50 });
  assert.equal(figures.advance, 0);
  assert.equal(warnings.length, 1);
});

test('champs manquants : résultat incomplet', () => {
  assert.equal(evaluateRelais({ ...base, rate: 0 }).status, 'incomplete');
});
