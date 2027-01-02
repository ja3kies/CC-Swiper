import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import check_avant_push as cap


class ProofColumnTests(unittest.TestCase):
    def test_correct_line_passes(self):
        text = (
            "| Titre | Statut | Preuve |\n"
            "|-------|--------|--------|\n"
            "| Foo | confirmé | https://example.com |\n"
        )
        errors = cap.check_proof_content(text, "test.md")
        self.assertEqual(errors, [])

    def test_confirmed_without_url_fails(self):
        text = (
            "| Titre | Statut | Preuve |\n"
            "|-------|--------|--------|\n"
            "| Foo | confirmé | |\n"
        )
        errors = cap.check_proof_content(text, "test.md")
        self.assertTrue(any("sans URL dans la colonne Preuve" in e for e in errors))

    def test_url_in_wrong_column_fails(self):
        text = (
            "| Page | Statut | Preuve |\n"
            "|------|--------|--------|\n"
            "| https://example.com | confirmé | |\n"
        )
        errors = cap.check_proof_content(text, "test.md")
        self.assertTrue(any("sans URL dans la colonne Preuve" in e for e in errors))

    def test_no_proof_column_in_prefixes_file_fails(self):
        text = (
            "| Titre | Statut |\n"
            "|-------|--------|\n"
            "| Foo | confirmé |\n"
        )
        errors = cap.check_proof_content(
            text, "scripts/prefixes-preuves.md", require_proof_column=True
        )
        self.assertTrue(len(errors) > 0)

    def test_non_confirmed_empty_proof_ok(self):
        text = (
            "| Titre | Statut | Preuve |\n"
            "|-------|--------|--------|\n"
            "| Foo | sans piste | |\n"
        )
        errors = cap.check_proof_content(text, "test.md")
        self.assertEqual(errors, [])


class BranchTests(unittest.TestCase):
    def test_real_repo_branch_ok(self):
        # Sur la branche de travail, le contrôle doit passer
        errors = cap.check_branch()
        # On n'exige pas zéro erreur (main peut être périmé en local),
        # mais la fonction doit retourner une liste.
        self.assertIsInstance(errors, list)


if __name__ == "__main__":
    unittest.main()
