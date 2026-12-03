"""Keep the browser exercises and chart inspectors in sync with the course sources."""

import csv
from html.parser import HTMLParser
import json
import unittest

from build import BASE, course, walks


class Interactions(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.cells = []
        self.charts = []
        self.orders = None
        self.in_orders = False
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "data-run-python" in attrs:
            self.cells.append(attrs)
        if "data-cafe-chart" in attrs:
            self.charts.append(attrs["data-cafe-chart"])
        if tag == "script":
            self.in_orders = attrs.get("id") == "cafe-orders"

    def handle_endtag(self, tag):
        if tag == "script":
            self.in_orders = False

    def handle_data(self, data):
        if self.in_orders:
            self.orders = json.loads(data)


class InteractiveTest(unittest.TestCase):
    def test_walkthroughs_and_csv_labs_have_runnable_cells(self):
        for i, topic in enumerate(course):
            with self.subTest(lesson=topic["slug"]):
                lesson = BASE / "lessons" / (topic["slug"] + ".html")
                cells = Interactions(lesson).cells
                if i < len(walks):
                    self.assertEqual(len(cells), len(walks[i]))
                    self.assertIn("data-prediction", cells[0])
                else:
                    self.assertEqual(len(cells), 1)
                    self.assertTrue((lesson.parent / cells[0]["data-file"]).is_file())

    def test_chart_inspectors_use_every_receipt_in_the_clean_csv(self):
        with (BASE / "data/cafe_clean.csv").open(encoding="utf-8", newline="") as source:
            orders = list(csv.DictReader(source))
        for page, kinds in [
            ("index.html", ["daily"]),
            ("lessons/12-data-visualization.html", ["categories", "daily", "histogram", "scatter"]),
        ]:
            with self.subTest(page=page):
                rendered = Interactions(BASE / page)
                self.assertCountEqual(rendered.charts, kinds)
                self.assertEqual(rendered.orders, orders)
