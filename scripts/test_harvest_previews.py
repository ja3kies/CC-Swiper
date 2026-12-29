import json
import unittest
from unittest import mock

import harvest_creator_previews as h

LINK = {"kind": "creator-profile", "url": "https://demo.tumblr.com/"}
POST = {"url": "https://demo.tumblr.com/post/1", "slug": "adela-hair", "title": "Adela Hair", "tags": "",
        "image": "https://64.media.tumblr.com/a.png"}


def record(title, **extra):
    return {"id": title, "title": title, "links": [LINK], **extra}


class Match(unittest.TestCase):
    def test_whole_words_only_and_keeps_existing_preview(self):
        records = [record("AdelaHair V2"), record("Adela Hairband"), record("Adela Hair", previewUrl="x")]
        self.assertEqual(list(h.match_tumblr(records, {"demo": [POST]})), ["AdelaHair V2"])

    def test_www_tumblr_profile_link_names_the_blog(self):
        record = {"id": "x", "title": "Adela Hair", "links": [
            {"kind": "creator-profile", "url": "https://www.tumblr.com/poyopoyosim"},
            {"kind": "creator-profile", "url": "https://demo.tumblr.com/"},
            {"kind": "creator-profile", "url": "https://www.tumblr.com/blog/view/other/794854167509368832"},
            {"kind": "creator-profile", "url": "https://www.tumblr.com/imvikai/629883538527879168/eleanor"},
            {"kind": "preview-source", "url": "https://www.tumblr.com/not-a-profile"},
            {"kind": "cc-page", "url": "https://www.tumblr.com/ignored/123/x"},
        ]}
        self.assertEqual(h.tumblr_blogs(record), ["poyopoyosim", "demo", "other"])
        self.assertEqual(list(h.match_tumblr([record], {"poyopoyosim": [POST]})), ["x"])

    def test_name_at_start_or_after_short_prefix(self):
        posts = {"demo": [
            {**POST, "title": "FRZRBUNNY - Vanilla Hair", "slug": "frzrbunny-vanilla-hair"},
            {**POST, "title": "", "slug": "komfy-collection-starr-earrings"},
        ]}
        records = [record("Vanilla Hair"), record("Starr earrings")]
        self.assertEqual(sorted(h.match_tumblr(records, posts)), ["Starr earrings", "Vanilla Hair"])

    def test_tag_match_counts(self):
        post = {**POST, "title": "Photo du jour", "slug": "photo", "tags": ["sims 4", "adela hair", "cc"]}
        self.assertEqual(list(h.match_tumblr([record("Adela Hair")], {"demo": [post]})), ["Adela Hair"])

    def test_shared_rule_used_by_validation(self):
        from preview_match import title_matches
        self.assertTrue(title_matches("Adela Hair", POST))
        self.assertFalse(title_matches("Lua", {**POST, "title": "Lua Hair", "slug": "lua-hair", "tags": []}))  # nom trop court pour être sûr
        self.assertFalse(title_matches("Adela Hair 2", POST))   # nombre du nom non trouvé
        self.assertTrue(title_matches("Adela Hair V2", POST))   # version retirée du titre

    def test_matched_post_keeps_slug_and_tags_for_validation(self):
        post = {**POST, "slug": "adela-hair", "tags": ["ts4cc", "adela hair"]}
        got = h.match_tumblr([record("Adela Hair")], {"demo": [post]})["Adela Hair"]
        self.assertEqual(got["slug"], "adela-hair")
        self.assertEqual(got["tags"], ["ts4cc", "adela hair"])

    def test_number_kept_so_fhair_18_is_not_fhair_026(self):
        post = {**POST, "title": "[Maxis Match] FHair 026 V1", "slug": "maxis-match-fhair-026-v1", "tags": "maxis match hair"}
        records = [record("Maxis Match FHair 18 V1"), record("Maxis Match FHair 026 V1")]
        self.assertEqual(list(h.match_tumblr(records, {"demo": [post]})), ["Maxis Match FHair 026 V1"])

    def test_collection_post_mentioning_item_late_is_ignored(self):
        caption = ("🌸 CLEAVAGE SET 🌸 CLEAVAGE MASK N4 90 + ∞ from light to dark tone colors; compatible with sliders; "
                   "for females, teens+. " * 2 + "HEART SHAPE BIRTHMARK 5 types with 75 + ∞ colors; for all ages.")
        post = {**POST, "title": caption, "slug": "cleavage-set-cleavage-mask-n4-90-from", "tags": "ts4cc"}
        self.assertEqual(h.match_tumblr([record("HEART SHAPE BIRTHMARK")], {"demo": [post]}), {})

    def test_own_posts_first_photo(self):
        photo = lambda n: {"photo-url-1280": f"https://64.media.tumblr.com/{n}.png"}
        posts = [{"id": "1", "url": "u", "regular-title": "Adela Hair", "photos": [photo("first"), photo("second")]},
                 {"id": "2", "url": "v", "reblogged-from-name": "other", "photos": [photo("x")]}]
        body = "var tumblr_api_read = " + json.dumps({"posts": posts, "posts-total": 2}) + ";"
        with mock.patch.object(h, "_get_text", lambda url, **k: "" if url.endswith("robots.txt") else body), \
             mock.patch.object(h.time, "sleep"):
            got = h.fetch_tumblr_posts(["demo"])["demo"]
        self.assertEqual([p["image"] for p in got], ["https://64.media.tumblr.com/first.png"])

    def test_reads_posts_beyond_500(self):
        photo = lambda n: {"photo-url-1280": f"https://64.media.tumblr.com/{n}.png"}
        total = 1200

        def posts_page(start, num=50):
            batch = [{"id": str(i), "url": f"u{i}", "slug": f"piece-{i}", "regular-title": f"Piece {i}", "photos": [photo(i)]}
                     for i in range(start, min(start + num, total))]
            return "var tumblr_api_read = " + json.dumps({"posts": batch, "posts-total": total}) + ";"

        starts = []

        def fake_get_text(url, **k):
            if url.endswith("robots.txt"):
                return ""
            start = int(url.split("start=")[1].split("&")[0])
            starts.append(start)
            return posts_page(start)

        with mock.patch.object(h, "_get_text", fake_get_text), mock.patch.object(h.time, "sleep"):
            got = h.fetch_tumblr_posts(["demo"])["demo"]
        self.assertEqual(len(got), total)
        self.assertGreater(max(starts), 500)
        self.assertEqual(got[-1]["image"], "https://64.media.tumblr.com/1199.png")

    def test_pagination_cap(self):
        photo = lambda n: {"photo-url-1280": f"https://64.media.tumblr.com/{n}.png"}
        calls = []

        def fake_get_text(url, **k):
            if url.endswith("robots.txt"):
                return ""
            start = int(url.split("start=")[1].split("&")[0])
            calls.append(start)
            batch = [{"id": str(i), "url": f"u{i}", "regular-title": f"Piece {i}", "photos": [photo(i)]} for i in range(start, start + 50)]
            return "var tumblr_api_read = " + json.dumps({"posts": batch, "posts-total": 999999}) + ";"

        with mock.patch.object(h, "_get_text", fake_get_text), mock.patch.object(h.time, "sleep"):
            h.fetch_tumblr_posts(["demo"], max_posts=120)
        self.assertEqual(calls, [0, 50, 100])

    def test_robots_refusal(self):
        with mock.patch.object(h, "_get_text", lambda url, **k: "User-agent: *\nDisallow: /api/\n"):
            self.assertEqual(h.fetch_tumblr_posts(["demo"]), {})

    def test_robots_rate_page_is_unknown_not_refused(self):
        page = "<!DOCTYPE html><html><head><title>Rate limit exceeded.</title></head></html>"
        with mock.patch.object(h, "_get_text", lambda url, **k: page):
            self.assertIsNone(h.robots_allows("https://demo.tumblr.com/api/read/json"))
        with mock.patch.object(h, "_get_text", lambda url, **k: page), mock.patch.object(h.time, "sleep"):
            self.assertEqual(h.fetch_tumblr_posts(["demo"]), {})

    def test_rate_limited_page_is_retried(self):
        photo = lambda n: {"photo-url-1280": f"https://64.media.tumblr.com/{n}.png"}
        post = {"id": "1", "url": "u", "regular-title": "Adela Hair", "photos": [photo("a")]}
        good = "var tumblr_api_read = " + json.dumps({"posts": [post], "posts-total": 1}) + ";"
        calls = {"api": 0}

        def fake_get_text(url, **k):
            if url.endswith("robots.txt"):
                return ""
            calls["api"] += 1
            return "<html>Rate limit exceeded.</html>" if calls["api"] < 3 else good

        with mock.patch.object(h, "_get_text", fake_get_text), mock.patch.object(h.time, "sleep"):
            got = h.fetch_tumblr_posts(["demo"])["demo"]
        self.assertEqual(calls["api"], 3)
        self.assertEqual([p["title"] for p in got], ["Adela Hair"])

    def test_retry_wait_honours_retry_after(self):
        import urllib.error
        import email.message

        def err(code, after=None):
            headers = email.message.Message()
            if after is not None:
                headers["Retry-After"] = after
            return urllib.error.HTTPError("u", code, "x", headers, None)

        self.assertEqual(h._retry_wait(err(429, "12"), 0), 12.0)
        self.assertEqual(h._retry_wait(err(429, "999"), 0), 60.0)
        self.assertEqual(h._retry_wait(err(429), 0), 8.0)
        self.assertEqual(h._retry_wait(err(503), 1), 16.0)
        self.assertEqual(h._retry_wait(err(429), 5), 60.0)

    def test_robots_missing_file_allows_access(self):
        with mock.patch.object(h, "_get", lambda url, **k: (404, url, "", b"")):
            self.assertTrue(h.robots_allows("https://demo.example/page"))

    def test_get_waits_and_retries_after_429(self):
        import urllib.error
        import email.message

        headers = email.message.Message()
        headers["Retry-After"] = "7"
        boom = urllib.error.HTTPError("u", 429, "too many", headers, None)

        class Resp:
            status = 200
            headers = {"Content-Type": "image/png"}

            def geturl(self):
                return "https://64.media.tumblr.com/x.png"

            def read(self):
                return b"png"

            def __enter__(self):
                return self

            def __exit__(self, *a):
                return False

        waits = []
        with mock.patch.object(h.urllib.request, "urlopen", side_effect=[boom, Resp()]), \
             mock.patch.object(h.time, "sleep", lambda s: waits.append(s)):
            status, _, ctype, body = h._get("https://64.media.tumblr.com/x.png")
        self.assertEqual(status, 200)
        self.assertEqual(body, b"png")
        self.assertEqual(waits, [7.0])


SITE = {"demo.wixsite.com": {"sitemap": "https://demo.wixsite.com/site/blog-posts-sitemap.xml", "path": r"/post/"}}


def site_link(url, kind="creator-downloads"):
    return {"kind": kind, "url": url}


def site_record(title, *links, **extra):
    return {"id": title, "title": title, "links": list(links), **extra}


class CreatorSites(unittest.TestCase):
    XML = ("<urlset>"
           "<url><loc>https://demo.wixsite.com/site/post/eyebrows-n10-and-n11</loc></url>"
           "<url><loc>https://demo.wixsite.com/site/post/unrelated-set</loc></url>"
           "<url><loc>https://demo.wixsite.com/site/other-page</loc></url>"
           "</urlset>")
    PAGE = ('<html><head><meta content="https://static.wixstatic.com/media/a.png" property="og:image">'
            '<meta content="[poyopoyo] Eyebrows N10 and N11" property="og:title">'
            '</head></html>')

    def fake_site(self, pages, calls):
        def fake_get_text(url, **k):
            if url.endswith("robots.txt"):
                return "User-agent: *\nAllow: /\n"
            if url.endswith(".xml"):
                return self.XML
            calls.append(url)
            return pages.get(url)
        return fake_get_text

    def test_reads_only_pages_whose_slug_passes_name_rule(self):
        records = [site_record("Eyebrows N10", site_link("https://demo.wixsite.com/site/sims-download"))]
        calls = []
        page_url = "https://demo.wixsite.com/site/post/eyebrows-n10-and-n11"
        with mock.patch.dict(h.CREATOR_SITES, SITE, clear=True), \
             mock.patch.object(h, "_get_text", self.fake_site({page_url: self.PAGE}, calls)), \
             mock.patch.object(h.time, "sleep"):
            posts = h.fetch_creator_sites(records)
            matches = h.match_creator_sites(records, posts)
        self.assertEqual(calls, [page_url])  # pas de téléchargement des autres pages
        post = posts["demo.wixsite.com"][0]
        self.assertEqual(post["title"], "[poyopoyo] Eyebrows N10 and N11")
        self.assertEqual(post["image"], "https://static.wixstatic.com/media/a.png")
        match = matches["Eyebrows N10"]
        self.assertEqual(match["url"], page_url)
        self.assertEqual(match["slug"], "eyebrows-n10-and-n11")
        self.assertEqual(match["site"], "demo.wixsite.com")

    def test_name_rule_keeps_numbers_and_whole_words(self):
        records = [site_record("Eyebrows N1", site_link("https://demo.wixsite.com/site/sims-download"))]
        calls = []
        with mock.patch.dict(h.CREATOR_SITES, SITE, clear=True), \
             mock.patch.object(h, "_get_text", self.fake_site({}, calls)), \
             mock.patch.object(h.time, "sleep"):
            posts = h.fetch_creator_sites(records)
        self.assertEqual(calls, [])
        self.assertEqual(posts["demo.wixsite.com"], [])

    def test_cards_with_preview_or_another_site_are_not_matched(self):
        records = [
            site_record("Eyebrows N10", site_link("https://demo.wixsite.com/site/sims-download"), previewUrl="x"),
            site_record("Unrelated Set", site_link("https://other.example/sims-download")),
        ]
        post = {"url": "https://demo.wixsite.com/site/post/unrelated-set", "slug": "unrelated-set",
                "title": "Unrelated Set", "tags": [], "image": "https://static.wixstatic.com/media/b.png"}
        self.assertEqual(h.match_creator_sites(records, {"demo.wixsite.com": [post], "other.example": [post]}), {})

    def test_linked_site_page_is_read_and_matched(self):
        records = [site_record("Goddess Nose Presets",
                               site_link("https://dhreamcc.tumblr.com/post/1/goddess-nose-presets", "cc-page"))]
        url = "https://dhreamcc.tumblr.com/post/1/goddess-nose-presets"
        page = ('<meta property="og:title" content="Goddess Nose Presets">'
                '<meta property="og:image" content="https://64.media.tumblr.com/g.png">')
        calls = []

        def fake_get_text(u, **k):
            if u.endswith("robots.txt"):
                return ""  # robots.txt absent (404) : accès permis
            calls.append(u)
            return page

        with mock.patch.dict(h.CREATOR_SITES, {"dhreamcc.tumblr.com": {"links": True}}, clear=True), \
             mock.patch.object(h, "_get_text", fake_get_text), mock.patch.object(h.time, "sleep"):
            posts = h.fetch_creator_sites(records)
        self.assertEqual(calls, [url])
        match = h.match_creator_sites(records, posts)["Goddess Nose Presets"]
        self.assertEqual(match["image"], "https://64.media.tumblr.com/g.png")
        self.assertEqual(match["domain"], "64.media.tumblr.com")

    def test_site_refused_by_robots_is_skipped(self):
        records = [site_record("Goddess Nose Presets",
                               site_link("https://dhreamcc.tumblr.com/post/1/goddess-nose-presets", "cc-page"))]
        calls = []

        def fake_get_text(u, **k):
            if u.endswith("robots.txt"):
                return "User-agent: *\nDisallow: /\n"
            calls.append(u)
            return ""

        with mock.patch.dict(h.CREATOR_SITES, {"dhreamcc.tumblr.com": {"links": True}}, clear=True), \
             mock.patch.object(h, "_get_text", fake_get_text), mock.patch.object(h.time, "sleep"):
            posts = h.fetch_creator_sites(records)
        self.assertEqual(calls, [])
        self.assertEqual(posts["dhreamcc.tumblr.com"], [])

    def test_page_post_parses_meta_and_title_fallback(self):
        text = ('<html><head><title> Adela Hair  |  Shop </title>'
                '<meta name="article:tag" content="adela hair"/>'
                '<meta content="https://cdn.example/a.png" name="og:image"/>'
                '</head></html>')
        post = h.page_post("https://demo.example/product-page/adela-hair", text)
        self.assertEqual(post["title"], "Adela Hair | Shop")
        self.assertEqual(post["slug"], "adela-hair")
        self.assertEqual(post["tags"], ["adela hair"])
        self.assertEqual(post["image"], "https://cdn.example/a.png")
        self.assertIsNone(h.page_post("https://demo.example/x", ""))

    def test_meta_handles_both_attribute_orders(self):
        text = ('<meta property="og:image" content="https://a/1.png">'
                '<meta content="https://a/2.png" property="og:image">')
        self.assertEqual(h.meta_all(text, "og:image"), ["https://a/1.png", "https://a/2.png"])
        self.assertIsNone(h.meta_content(text, "og:title"))


class RemoteOnly(unittest.TestCase):
    def test_wix_images_are_trusted_without_download(self):
        # Wix répond 403 aux centres de données : l’image reste distante, sans vérification réseau.
        with mock.patch.object(h, "_get", side_effect=AssertionError("aucun appel réseau attendu")):
            verifier = h.ImageVerifier()
            self.assertTrue(verifier.ok("https://static.wixstatic.com/media/abc~mv2.png"))
            self.assertTrue(verifier.ok("https://static.wixstatic.com/media/abc~mv2.png"))

    def test_other_hosts_still_need_a_real_image(self):
        with mock.patch.object(h, "_get", return_value=(403, "https://cdn.example/a.png", "text/plain", b"Forbidden")):
            self.assertFalse(h.ImageVerifier().ok("https://cdn.example/a.png"))
