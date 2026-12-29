import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';

// Les tests n?importent pas tous les modules : une faute de syntaxe fermerait le site sans les faire ?chouer.
const files = ['assets/app.js', ...readdirSync('assets/js', { recursive: true }).filter((f) => String(f).endsWith('.js')).map((f) => `assets/js/${String(f).replaceAll('\\', '/')}`)].sort();

for (const file of files) {
  test(`syntaxe OK: ${file}`, () => {
    execFileSync(process.execPath, ['--input-type=module', '--check'], { input: readFileSync(file), stdio: 'pipe' });
  });
}
