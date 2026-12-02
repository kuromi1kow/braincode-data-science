"""Check that search results lead to the examples published with the course."""

from html.parser import HTMLParser
import unittest

from build import BASE, course, reading, reading_targets, search_targets


class PageIds(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.ids = set()
        self.feed(html)

    def handle_starttag(self, tag, attributes):
        identifier = dict(attributes).get("id")
        if identifier:
            self.ids.add(identifier)


class CatalogTest(unittest.TestCase):
    def test_every_search_target_has_a_heading_in_the_lesson(self):
        targets = [(topic, search_targets(i, topic)) for i, topic in enumerate(course)]
        targets.extend((topic, reading_targets(topic)) for topic in reading.values())
        for topic, entries in targets:
            lesson = BASE / "lessons" / (topic["slug"] + ".html")
            ids = PageIds(lesson.read_text(encoding="utf-8")).ids
            for anchor, label, _ in entries:
                with self.subTest(lesson=topic["slug"], result=label):
                    self.assertIn(anchor, ids)

    def test_range_finds_the_book_explanation_in_the_loops_lesson(self):
        i, topic = next((i, t) for i, t in enumerate(course) if t["slug"] == "04-loops")
        entries = {anchor: (label + " " + terms).lower()
                   for anchor, label, terms in search_targets(i, topic)}
        self.assertIn("range", entries["book-text"])
