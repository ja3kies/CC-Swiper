import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts" / "build_search_index.py"


class BuildSearchIndex(unittest.TestCase):
    def test_check_fails_when_missing(self):
        with tempfile.TemporaryDirectory() as tmp:
            # Run --check in a copy of the repo where the index is absent.
            # We just verify the script exits non-zero when the file is missing.
            import shutil
            work = Path(tmp) / "repo"
            shutil.copytree(ROOT, work, ignore=shutil.ignore_patterns(".git", "node_modules", ".wrangler"))
            idx = work / "assets" / "search-index.json"
            if idx.is_file():
                idx.unlink()
            result = subprocess.run(
                [sys.executable, str(work / "scripts" / "build_search_index.py"), "--check"],
                capture_output=True, text=True, cwd=work,
            )
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("absent", result.stderr + result.stdout)

    def test_build_then_check_passes(self):
        with tempfile.TemporaryDirectory() as tmp:
            import shutil
            work = Path(tmp) / "repo"
            shutil.copytree(ROOT, work, ignore=shutil.ignore_patterns(".git", "node_modules", ".wrangler"))
            idx = work / "assets" / "search-index.json"
            if idx.is_file():
                idx.unlink()
            # Build
            r1 = subprocess.run(
                [sys.executable, str(work / "scripts" / "build_search_index.py")],
                capture_output=True, text=True, cwd=work,
            )
            self.assertEqual(r1.returncode, 0, r1.stderr)
            self.assertTrue(idx.is_file())
            # Check
            r2 = subprocess.run(
                [sys.executable, str(work / "scripts" / "build_search_index.py"), "--check"],
                capture_output=True, text=True, cwd=work,
            )
            self.assertEqual(r2.returncode, 0, r2.stderr)
            self.assertIn("à jour", r2.stdout)

    def test_index_contains_all_records_and_creators(self):
        import json
        idx = ROOT / "assets" / "search-index.json"
        data = json.loads(idx.read_text(encoding="utf-8"))
        self.assertEqual(data["version"], 1)
        self.assertGreater(len(data["records"]), 5000)
        self.assertGreater(len(data["creators"]), 100)
        # Every record has the expected fields
        for rec in data["records"]:
            self.assertIn("id", rec)
            self.assertIn("title", rec)
            self.assertIn("creator", rec)
            self.assertIn("type", rec)
            self.assertIn("kit", rec)
            self.assertIn("description", rec)
            self.assertIn("hasPage", rec)
        # Every creator has name + count
        for cr in data["creators"]:
            self.assertIn("name", cr)
            self.assertIn("count", cr)
            self.assertGreater(cr["count"], 0)


if __name__ == "__main__":
    unittest.main()
