import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLines } from '../assets/js/core/ndjson.js';

test('NDJSON : plusieurs fiches séparées par LF', () => {
  assert.deepEqual(parseLines('{"id":1}\n{"id":2}\n'), [{ id: 1 }, { id: 2 }]);
});
test('NDJSON : CRLF et lignes vides', () => {
  assert.deepEqual(parseLines('{"id":1}\r\n\r\n{"id":2}\r\n'), [{ id: 1 }, { id: 2 }]);
});
test('NDJSON : une fiche sans retour à la ligne final', () => {
  assert.deepEqual(parseLines('{"id":1}'), [{ id: 1 }]);
});
test('NDJSON : JSON invalide rejeté', () => {
  assert.throws(() => parseLines('{"id":1}\nnope'), SyntaxError);
});
