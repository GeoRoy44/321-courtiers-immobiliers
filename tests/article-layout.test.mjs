import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const layout = readFileSync('src/layouts/ArticleLayout.astro', 'utf8');
const articles = readdirSync('src/pages/blog').filter((name) => name.endsWith('.md'));

test('chaque article du blog utilise la mise en page avec sommaire', () => {
  assert.ok(articles.length > 0);
  for (const name of articles) {
    const source = readFileSync(`src/pages/blog/${name}`, 'utf8');
    assert.match(source, /layout: \.\.\/\.\.\/layouts\/ArticleLayout\.astro/, name);
  }
});

test('la mise en page place le sommaire dans une colonne de droite fixe', () => {
  assert.ok(layout.includes('article-layout'));
  assert.match(layout, /grid-template-columns: minmax\(0, 1fr\) 300px/);
  assert.match(layout, /\.article-layout > \.article-toc \{[^}]*grid-column: 2/);
  assert.match(layout, /\.article-layout > \.article-toc \{[^}]*position: sticky/);
  assert.doesNotMatch(layout, /style\s*=/i);
});

test('le sommaire est rendu pour chaque article, avec ou sans simulateur', () => {
  assert.equal(layout.split('<ContentWithToc>').length - 1, 2);
});
