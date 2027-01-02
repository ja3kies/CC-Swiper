import unittest

from check_avant_push import scan_text


class CheckAvantPushTest(unittest.TestCase):
    def test_detecte_les_jetons_connus(self):
        gh_pat = 'github_pat_' + 'A1b2C3d4E5f6G7h8I9j0K1l2'
        ghp = 'ghp_' + 'a1b2c3d4e5f6g7h8i9j0k1l2'
        fc = 'fc-' + 'a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6'
        for value in (gh_pat, ghp, fc):
            problems = scan_text('assets/app.js', f"const token = '{value}';\n")
            self.assertTrue(problems, value[:5])

    def test_detecte_une_cle_longue_dans_un_fichier_de_config(self):
        key_hex = 'a1b2c3d4' * 5
        key_b64 = 'AbCdEfGhIjKlMnOpQrStUvWxYz0123456789AbCdEfGh'
        self.assertTrue(scan_text('config.json', f'{{"key": "{key_hex}"}}\n'))
        self.assertTrue(scan_text('wrangler.jsonc', f'{{"apiKey": "{key_b64}"}}\n'))
        self.assertFalse(scan_text('assets/app.js', f'const x = "{key_hex}";\n'))

    def test_ignore_les_empreintes_et_fichiers_de_donnees(self):
        sha = 'df4cb1c069e1874edd31b4311f1884172cec0e10'
        self.assertEqual(scan_text('.github/workflows/validate.yml', f'      - uses: actions/checkout@{sha}\n'), [])
        self.assertEqual(scan_text('assets/catalogue-manifest.json', f'{{"sha256": "{sha * 2}"}}\n'), [])

    def test_epingle_git_n_est_pas_un_secret(self):
        sha = 'a1b2c3d4' * 5
        line = f'run: npm install "git+https://github.com/example/tool.git#{sha}"\n'
        self.assertEqual(scan_text('.github/workflows/x.yml', line), [])

    def test_actions_epinglees_et_npx_fixe(self):
        sha = 'a1b2c3d4' * 5
        ok = [
            f'      - uses: actions/checkout@{sha} # v6.0.3\n',
            '        run: npx --yes wrangler@4.177.0 deploy\n',
            '        run: npx --yes eslint@10.16.0 assets sw.js\n',
            '        run: npx --yes @lhci/cli@0.18.0 autorun\n',
            '        run: npx --yes playwright@1.66.1 install --with-deps chromium\n',
        ]
        for line in ok:
            self.assertEqual(scan_text('.github/workflows/x.yml', line), [], line)
        bad = [
            '        uses: github/codeql-action/init@v3\n',
            '        run: npx --yes @lhci/cli autorun\n',
            '        run: npx --yes eslint assets sw.js\n',
        ]
        for line in bad:
            self.assertTrue(scan_text('.github/workflows/x.yml', line), line)

    def test_texte_ordinaire_accepte(self):
        self.assertEqual(scan_text('assets/js/core/secrets.js', "export const NAMES = ['raindropToken', 'curseforgeKey'];\n"), [])


if __name__ == '__main__':
    unittest.main()
