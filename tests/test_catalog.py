"""Check that search results lead to the examples published with the course."""

from html.parser import HTMLParser
import unittest

from build import BASE, course, reading, reading_targets, search_targets


class PageIds(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.ids = set()
        self.primary_links = []
        self.feed(html)

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        identifier = attrs.get("id")
        if identifier:
            self.ids.add(identifier)
        if tag == "a" and "primary" in attrs.get("class", "").split():
            self.primary_links.append(attrs["href"])


class CatalogTest(unittest.TestCase):
    def test_first_lesson_action_opens_an_example_on_each_numbered_lesson(self):
        for topic in course:
            with self.subTest(lesson=topic["slug"]):
                path = BASE / "lessons" / (topic["slug"] + ".html")
                page = PageIds(path.read_text(encoding="utf-8"))
                self.assertTrue(page.primary_links)
                first = page.primary_links[0]
                self.assertTrue(first.startswith("#"))
                self.assertIn(first[1:], page.ids)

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
