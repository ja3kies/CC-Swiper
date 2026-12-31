import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { extname } from 'node:path';

const read = (p) => readFileSync(p, 'utf-8');
const readBytes = (p) => readFileSync(p);

test('manifest: champs requis', () => {
  const m = JSON.parse(read('assets/catalogue-manifest.json'));
  assert.equal(m.version, 1);
  assert.equal(Number.isSafeInteger(m.count) && m.count > 0, true);
  assert.equal(Number.isSafeInteger(m.bytes) && m.bytes > 0, true);
  assert.match(m.sha256, /^[a-f0-9]{64}$/);
  assert.ok(Array.isArray(m.files) && m.files.length > 0);
});

const manifest = JSON.parse(read('assets/catalogue-manifest.json'));

test('manifest: nombre de fichiers coh?rent', () => {
  assert.equal(manifest.files.length, 6);
  assert.deepEqual(manifest.files, [
    'assets/catalogue-01.ndjson',
    'assets/catalogue-02.ndjson',
    'assets/catalogue-03.ndjson',
    'assets/catalogue-04.ndjson',
    'assets/catalogue-05.ndjson',
    'assets/catalogue-06.ndjson',
  ]);
});

for (const file of manifest.files) {
  test(`catalogue pr?sent: ${file}`, () => {
    assert.equal(existsSync(file), true);
  });
}

const fileData = manifest.files.map((f) => ({ file: f, text: read(f), bytes: readBytes(f) }));

for (const { file, text } of fileData) {
  test(`NDJSON valide: ${file}`, () => {
    const lines = text.split('\n').filter((l) => l.trim());
    assert.ok(lines.length > 0);
    for (const line of lines) {
      const obj = JSON.parse(line);
      assert.equal(typeof obj, 'object');
      assert.ok(obj && !Array.isArray(obj));
    }
  });
}

for (const { file, text } of fileData) {
  test(`champs requis: ${file}`, () => {
    const lines = text.split('\n').filter((l) => l.trim());
    for (const line of lines) {
      const obj = JSON.parse(line);
      assert.equal(typeof obj.id, 'string');
      assert.ok(obj.id.length > 0);
      assert.equal(typeof obj.title, 'string');
      assert.ok(obj.title.length > 0);
      assert.equal(typeof obj.creator, 'string');
      assert.ok(obj.creator.length > 0);
      assert.equal(typeof obj.category, 'string');
      assert.ok(Array.isArray(obj.links));
    }
  });
}

test('manifest: count == somme des lignes non vides', () => {
  const total = fileData.reduce((sum, { text }) => sum + text.split('\n').filter((l) => l.trim()).length, 0);
  assert.equal(total, manifest.count);
});

test('manifest: bytes == somme des octets', () => {
  const total = fileData.reduce((sum, { bytes }) => sum + bytes.length, 0);
  assert.equal(total, manifest.bytes);
});

test('manifest: sha256 == hash des octets concat?n?s', () => {
  const hash = createHash('sha256');
  for (const { bytes } of fileData) hash.update(bytes);
  assert.equal(hash.digest('hex'), manifest.sha256);
});

test('catalogue: IDs uniques', () => {
  const ids = new Set();
  for (const { text } of fileData) {
    for (const line of text.split('\n')) {
      if (!line.trim()) continue;
      const obj = JSON.parse(line);
      assert.equal(ids.has(obj.id), false, `duplicate id: ${obj.id}`);
      ids.add(obj.id);
    }
  }
  assert.equal(ids.size, manifest.count);
});

test('catalogue: liens https uniquement', () => {
  for (const { text } of fileData) {
    for (const line of text.split('\n')) {
      if (!line.trim()) continue;
      const obj = JSON.parse(line);
      for (const link of obj.links || []) {
        assert.equal(typeof link.url, 'string');
        assert.match(link.url, /^https:\/\//, `bad url: ${link.url}`);
        assert.equal(typeof link.kind, 'string');
        assert.equal(typeof link.label, 'string');
      }
    }
  }
});

test('catalogue: cat?gories connues', () => {
  const allowed = new Set(['CAS', 'Build & Buy', 'Gameplay', 'Interface', '\u00C0 examiner']);
  for (const { text } of fileData) {
    for (const line of text.split('\n')) {
      if (!line.trim()) continue;
      const obj = JSON.parse(line);
      assert.ok(allowed.has(obj.category), `cat inconnue: ${obj.category}`);
    }
  }
});

const html = read('index.html');
for (const [name, needle] of [
  ['doctype', '<!doctype html>'],
  ['lang fr', 'lang="fr"'],
  ['charset utf-8', 'charset="utf-8"'],
  ['viewport', 'width=device-width'],
  ['CSP', 'Content-Security-Policy'],
  ['theme-color', 'theme-color'],
  ['manifest', 'manifest.webmanifest'],
  ['skip-link', 'skip-link'],
  ['main tabindex', 'tabindex="-1"'],
  ['og:title', 'og:title'],
  ['twitter:card', 'twitter:card'],
]) {
  test(`index.html: ${name}`, () => {
    assert.ok(html.toLowerCase().includes(needle.toLowerCase()));
  });
}

test('service worker: cache version d?fini', () => {
  const sw = read('sw.js');
  assert.match(sw, /const CACHE\s*=\s*'oobega-v\d+'/);
});

test('service worker: manifeste pr?cach?', () => {
  const sw = read('sw.js');
  assert.ok(sw.includes('catalogue-manifest.json'));
});

test('service worker: pas de cache des r?ponses tierces', () => {
  const sw = read('sw.js');
  assert.ok(sw.includes("new URL(e.request.url).origin !== location.origin"));
});

const jsFiles = ['assets/app.js', ...readdirSync('assets/js', { recursive: true }).filter((f) => String(f).endsWith('.js')).map((f) => `assets/js/${String(f).replaceAll('\\', '/')}`)].sort();
for (const file of jsFiles) {
  test(`pas de BOM: ${file}`, () => {
    const b = readBytes(file);
    assert.equal(b[0] === 0xEF && b[1] === 0xBB && b[2] === 0xBF, false);
  });
}

test('app.js: fallback strict false pr?sent', () => {
  const app = read('assets/app.js');
  assert.ok(app.includes("strict: false"));
  assert.ok(app.includes("loadCatalogue({ cache: 'reload' })"));
});

test('app.js: garde page inconnue', () => {
  const app = read('assets/app.js');
  assert.ok(app.includes("Page introuvable"));
});

test('app.js: garde item manquant', () => {
  const app = read('assets/app.js');
  assert.ok(app.includes('Cette pièce n’existe plus dans le catalogue.'));
});

test('views.js: coffre vide masque filtres', () => {
  const v = read('assets/js/ui/views.js');
  assert.ok(v.includes("$('#vaultTabs').hidden = bare;"));
  assert.ok(v.includes("$('.vault-tools').hidden = bare;"));
});


test('aucun marqueur de conflit dans les fichiers texte suivis', () => {
  const lsFiles = execSync('git ls-files', { encoding: 'utf-8' });
  const trackedFiles = lsFiles.split('\n').filter((f) => f && !f.startsWith('.') && !f.includes('node_modules') && f !== 'tests/integrity.test.mjs');
  const textExtensions = ['.html', '.js', '.css', '.mjs'];
  let conflictFound = false;
  for (const file of trackedFiles) {
    const ext = extname(file);
    if (textExtensions.includes(ext)) {
      try {
        const content = readFileSync(file, 'utf-8');
        if (content.includes('<<<<<<<') || content.includes('>>>>>>>')) {
          conflictFound = true;
          console.error('Conflit détecté dans ' + file);
        }
      } catch (e) {
        // fichier ignorable
      }
    }
  }
  assert.ok(!conflictFound, 'Des marqueurs de conflit ont été détectés dans des fichiers texte suivis');
});
