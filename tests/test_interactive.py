"""Keep the browser exercises and chart inspectors in sync with the course sources."""

import csv
from html.parser import HTMLParser
import json
import unittest

from build import BASE, course, read, reading


class Interactions(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.cells = []
        self.codeboxes = 0
        self.array = 0
        self.image_links = []
        self.charts = []
        self.orders = None
        self.in_orders = False
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "codebox" in attrs.get("class", "").split():
            self.codeboxes += 1
        if "data-array-figure" in attrs:
            self.array += 1
        if tag == "a" and attrs.get("href", "").endswith((".jpg", ".png")):
            self.image_links.append(attrs["href"])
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
    def test_every_python_block_runs_and_every_fixture_exists(self):
        topics = course + list(reading.values())
        for topic in topics:
            path = BASE / "lessons" / (topic["slug"] + ".html")
            page = Interactions(path)
            with self.subTest(page=path.name):
                self.assertGreater(page.codeboxes, 2)
                self.assertEqual(len(page.cells), page.codeboxes)
                for cell in page.cells:
                    if fixture := cell.get("data-file"):
                        self.assertTrue((path.parent / fixture).is_file(), fixture)

    def test_practice_rounds_and_solutions(self):
        activities = read("guided_practice")
        self.assertEqual(set(activities), {t["slug"] for t in course + list(reading.values())})
        for slug, activity in activities.items():
            self.assertEqual(len(activity["rounds"]), 2)
            self.assertIn('id="guided-practice"', (BASE / "lessons" / (slug + ".html")).read_text())
            for task in activity["rounds"]:
                compile(task["code"], slug, "exec")
                if task["kind"] != "number":
                    self.assertTrue(task["answer"])
                    self.assertEqual(len(set(task["answer"])), len(task["answer"]))
                    self.assertTrue(all(0 <= n < len(task["options"]) for n in task["answer"]))

    def test_chart_inspectors_use_every_receipt_in_the_clean_csv(self):
        with (BASE / "data/cafe_clean.csv").open(encoding="utf-8", newline="") as source:
            orders = list(csv.DictReader(source))
        for page, kinds in [
            ("index.html", ["daily"]),
            ("lessons/12-data-visualization.html", ["categories", "period-categories", "daily", "calendar-gap", "histogram", "bin-widths", "scatter", "overlapping-orders"]),
            ("lessons/eda-cafe.html", ["eda-cafe-daily"]),
            ("lessons/visualization-2.html", ["axis-baselines"]),
        ]:
            with self.subTest(page=page):
                rendered = Interactions(BASE / page)
                self.assertCountEqual(rendered.charts, kinds)
                self.assertEqual(rendered.orders, orders)

    def test_lesson_figures_stay_inside_the_page(self):
        self.assertEqual(Interactions(BASE / "lessons/09-numpy.html").array, 1)
        charts = set()
        for path in [BASE / "index.html", *(BASE / "lessons").glob("*.html")]:
            page = Interactions(path)
            self.assertEqual(page.image_links, [], path.name)
            charts.update(page.charts)
        charts.discard("period-categories")
        self.assertEqual(charts, {p.stem.removeprefix("cafe-") for p in (BASE / "assets/lectures").glob("*.png")})
