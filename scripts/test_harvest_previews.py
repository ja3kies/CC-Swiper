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

    def test_robots_refusal(self):
        with mock.patch.object(h, "_get_text", lambda url, **k: "User-agent: *\nDisallow: /api/\n"):
            self.assertEqual(h.fetch_tumblr_posts(["demo"]), {})
