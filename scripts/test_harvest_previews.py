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
