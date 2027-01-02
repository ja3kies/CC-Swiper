import copy
import json
import unittest
from pathlib import Path

import apply_sfs
import check_sfs_proofs

HERE = Path(__file__).resolve().parent


class SfsProofs(unittest.TestCase):
    def setUp(self):
        self.data = json.loads((HERE / "sfs-matches.json").read_text(encoding="utf-8"))

    def test_matches_file_is_valid(self):
        self.assertEqual(apply_sfs.validate_matches(self.data), [])

    def test_counts_of_each_group(self):
        exact = self.data["exact"]
        jetons = self.data.get("j etons", self.data.get("jetons", {}))
        self.assertEqual(len(exact), 151)
        self.assertEqual(len(jetons), 21)

    def test_exact_proof_requires_same_filename(self):
        entry = {"filename": "a.package"}
        self.assertEqual(apply_sfs.proof_problem(entry, "a.package", "exact"), "")
        self.assertNotEqual(apply_sfs.proof_problem(entry, "b.package", "exact"), "")

    def test_archive_proof_accepts_versions_and_refuses_other_name(self):
        entry = {"filename": "p.package", "sfs_name": "GegeSims - Inaya Hair.zip", "type": "archive"}
        self.assertEqual(apply_sfs.proof_problem(entry, "[GegeSims] - Inaya Hair V1.package", "jeton"), "")
        self.assertNotEqual(apply_sfs.proof_problem(entry, "[GegeSims] - Other Hair.package", "jeton"), "")

    def test_meme_niveau_proof_ignores_separators_and_case(self):
        entry = {"filename": "x.package", "sfs_name": "317wounds stretched septum.package", "type": "meme_niveau"}
        self.assertEqual(apply_sfs.proof_problem(entry, "[317wounds] stretched septum.package", "jeton"), "")
        entry["sfs_name"] = "317wounds stretched septum.zip"
        self.assertNotEqual(apply_sfs.proof_problem(entry, "[317wounds] stretched septum.package", "jeton"), "")

    def test_folder_proves_creator_exactly_not_by_piece_of_word(self):
        self.assertTrue(apply_sfs.folder_proves_creator("pralinesims", "Pralinesims"))
        self.assertTrue(apply_sfs.folder_proves_creator("mb", "Magic Bot", ["MB", "MADMAN"]))
        self.assertTrue(apply_sfs.folder_proves_creator("sims3melancholic CC", "sims3melancholic"))
        self.assertFalse(apply_sfs.folder_proves_creator("sliders", "Magic Bot", ["MB"]))
        self.assertFalse(apply_sfs.folder_proves_creator("Pralinesims", "Praline"))
        self.assertFalse(apply_sfs.folder_proves_creator("skin details", "YAKFARM"))

    def test_infer_creator_refuses_generic_folders(self):
        for folder in ("sliders", "random (no specified folder)", "skin details", ".Aimee Urban CC", "Shoes- Urban Male"):
            self.assertEqual(apply_sfs.infer_creator(folder, {}), "")
        self.assertEqual(apply_sfs.infer_creator("pralinesims", {}), "Pralinesims")
        self.assertEqual(apply_sfs.infer_creator("Kikovanity", {}), "Kikovanity")

    def test_apply_sets_sfs_link_archive_and_creator(self):
        records = [
            {"id": "aaa11111", "filename": "p.package", "creator": "Non identifié", "status": "unknown", "links": []},
            {"id": "bbb22222", "filename": "q.package", "creator": "MB", "status": "unknown", "links": []},
            {"id": "ccc33333", "filename": "r.package", "creator": "d r e a m g i r l", "status": "unknown", "links": []},
        ]
        data = {
            "exact": {
                "aaa11111": {"filename": "p.package", "id": "111", "folder": "1", "folder_title": "pralinesims", "preuve": "nom identique"},
                "bbb22222": {"filename": "q.package", "id": "222", "folder": "1", "folder_title": "sliders", "preuve": "nom identique"},
            },
            "j etons": {
                "ccc33333": {"filename": "r.package", "sfs_name": "r.zip", "id": "333", "folder": "1", "folder_title": "dreamgirl",
                             "preuve": "mêmes mots", "type": "archive"},
            },
        }
        apply_sfs.apply_records(records, data)
        self.assertEqual(records[0]["creator"], "Pralinesims")
        self.assertEqual(records[0]["sfs"]["source"], "creator")
        self.assertEqual(records[0]["sfs"]["url"], "https://simfileshare.net/download/111/?dl")
        self.assertEqual(records[1]["creator"], "Magic Bot")
        self.assertEqual(records[1]["creatorAliases"], ["MB", "MADMAN"])
        self.assertEqual(records[1]["sfs"]["source"], "third-party")
        self.assertEqual(records[2]["creator"], "dreamgirl")
        self.assertTrue(records[2]["sfs"]["archive"])
        self.assertEqual(records[2]["sfs"]["format"], "zip")
        for row in records:
            kinds = [l for l in row["links"] if l["kind"] == "sfs-download"]
            self.assertEqual(len(kinds), 1)

    def test_missing_sfs_does_not_break_validation(self):
        row = {"id": "aaa11111", "filename": "p.package", "creator": "Ada", "links": []}
        self.assertEqual(check_sfs_proofs.validate_record_sfs(row), [])

    def test_catalogue_matches_proofs(self):
        rows = [row for _, chunk in apply_sfs.load_chunks() for row in chunk]
        self.assertEqual(apply_sfs.check(rows, self.data), [])
        by_id = {row["id"]: row for row in rows}
        for row in by_id.values():
            self.assertEqual(check_sfs_proofs.validate_record_sfs(row), [])


if __name__ == "__main__":
    unittest.main()
