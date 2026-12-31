import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { accordionizeFaq } from '../src/utils/faq-accordion.ts';

test('transforme chaque question de la FAQ en bloc déroulant', () => {
  const html = '<h2>Questions fréquentes</h2><h3 id="a">Q ?</h3><p>R</p><h2>Suite</h2><h3 id="b">Autre</h3><p>Texte</p>';
  const expected = '<h2>Questions fréquentes</h2><details class="faq-item"><summary><h3 id="a">Q ?</h3></summary><div class="faq-answer"><p>R</p></div></details><h2>Suite</h2><h3 id="b">Autre</h3><p>Texte</p>';
  assert.equal(accordionizeFaq(html), expected);
});

test('reconnaît les variantes de titre et reste idempotent', () => {
  for (const title of ['FAQ', 'Questions fréquentes sur le prêt', 'Foire aux questions']) {
    const once = accordionizeFaq(`<h2>${title}</h2><h3 id="a">Q ?</h3><p>R</p>`);
    assert.ok(once.includes('<details class="faq-item">'), title);
    assert.equal(accordionizeFaq(once), once);
  }
});

test('ne touche pas aux articles sans FAQ', () => {
  const html = '<h2>Conditions</h2><h3 id="a">Détail</h3><p>Texte</p>';
  assert.equal(accordionizeFaq(html), html);
});

test('le composant du sommaire applique la transformation à chaque article', () => {
  const component = readFileSync('src/components/ContentWithToc.astro', 'utf8');
  assert.ok(component.includes('accordionizeFaq(article.html)'));
  assert.ok(component.includes('set:html={bodyHtml}'));
});
