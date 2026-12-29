import unittest

import build_emotes_anim as b


class EmotesAnim(unittest.TestCase):
    def test_committed_variants_match_generator(self):
        for key, variant in b.VARIANTS.items():
            source = (b.EMOTES / variant["source"]).read_text(encoding="utf-8")
            out = (b.EMOTES / variant["output"]).read_text(encoding="utf-8")
            self.assertEqual(b.build(key, source), out, "relancer python3 scripts/build_emotes_anim.py")
            self.assertEqual(out.count('class="emote-spin"'), len(variant["paths"]))
            self.assertNotIn("<script", out)

    def test_drawing_paths_unchanged(self):
        for key, variant in b.VARIANTS.items():
            source = (b.EMOTES / variant["source"]).read_text(encoding="utf-8")
            out = (b.EMOTES / variant["output"]).read_text(encoding="utf-8")
            self.assertEqual(b.PATH_RE.findall(out), b.PATH_RE.findall(source), variant["output"])

    def test_pivot_and_duration_in_file(self):
        for key, variant in b.VARIANTS.items():
            out = (b.EMOTES / variant["output"]).read_text(encoding="utf-8")
            cx, cy = variant["pivot"]
            self.assertIn(f'transform="translate({cx} {cy})"', out)
            self.assertIn(f'transform="translate(-{cx} -{cy})"', out)
            self.assertIn(f"animation:emote-spin {variant['duration']} linear infinite", out)

    def test_refuses_changed_reference(self):
        with self.assertRaises(ValueError):
            b.build("error", '<svg xmlns="http://www.w3.org/2000/svg"></svg>')

    def test_check_mode_passes_on_committed_files(self):
        self.assertEqual(b.main(["--check"]), 0)


if __name__ == "__main__":
    unittest.main()
