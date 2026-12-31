import { test } from 'node:test';
import assert from 'node:assert/strict';
import { annotationSummary, buildReviewMarkdown, reviewPageKey } from '../assets/js/ui/visual-review.js';

test('la clé de page enlève le paramètre d’activation mais garde la route et ses filtres', () => {
  assert.equal(reviewPageKey({ href: 'https://example.test/?review=1#/boutique?q=hair&review=1' }), '/#/boutique?q=hair');
});

test('les repères sont écrits en coordonnées relatives', () => {
  assert.equal(annotationSummary({ kind: 'arrow', x1: .12, y1: .25, x2: .8, y2: .5 }), 'Pointe : (12 %, 25 %) → (80 %, 50 %) de l’écran');
});

test('le bloc Markdown contient la page, la sélection, la note et toutes les notes de page', () => {
  const output = buildReviewMarkdown({
    page: '/#/createurs?name=Jan', selector: 'main > h1', element: 'h1 — Créateurs', note: 'Augmenter le contraste',
    notes: [{ selector: '.btn', element: 'button.btn — Enregistrer', note: 'Garder le libellé' }],
  });
  assert.match(output, /\/#\/createurs\?name=Jan/);
  assert.match(output, /`main > h1`/);
  assert.match(output, /Augmenter le contraste/);
  assert.match(output, /`\.btn` — button\.btn — Enregistrer — Garder le libellé/);
});
