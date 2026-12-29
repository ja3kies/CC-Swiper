import unittest

import sync


class CacheVersion(unittest.TestCase):
    def test_stable_and_ignores_its_own_line(self):
        a = sync.cache_version("const CACHE = 'oobega-v1';\nx")
        self.assertRegex(a, r"^oobega-v\d+$")
        self.assertEqual(a, sync.cache_version(f"const CACHE = '{a}';\r\nx"))
        self.assertNotEqual(a, sync.cache_version("const CACHE = 'oobega-v1';\ny"))
