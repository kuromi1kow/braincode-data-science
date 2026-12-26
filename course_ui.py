"""Shared layout, landing page and lesson catalogue for GitHub Pages."""

from functools import lru_cache
from hashlib import sha256
from html import escape
from pathlib import Path
import csv
import json

DRIVE = "https://drive.google.com/drive/folders/1K83MMSPBBTlHrZSS0A0OPjuO8QI8KvS7"
REPO = "https://github.com/kuromi1kow/braincode-data-science"
CATALOG = "lessons/index.html"
NAVIGATION = (
    ("home", "index.html", "Главная"),
    ("catalog", CATALOG, "Программа"),
    ("books", "books.html", "Книги"),
    ("materials", "materials.html", "Материалы"),
)


def e(value):
    return escape(str(value), quote=True)


def link(url, label, cls="", *, download=False):
    classes = f' class="{e(cls)}"' if cls else ""
    download_attr = " download" if download else ""
    return f'<a href="{e(url)}"{classes}{download_attr}>{e(label)}</a>'


@lru_cache(maxsize=None)
def asset_url(path):
    content = (Path(__file__).resolve().parent / path).read_bytes()
    return f"{path}?v={sha256(content).hexdigest()[:12]}"


def page(title, body, *, active, depth="", description="Учебник Data Science для студентов Tech Orda / BrainCode."):
    home_url = depth + "index.html"
    nav = []
    for key, path, label in NAVIGATION:
        current = ""
        if key == active:
            current = ' aria-current="page"'
        elif active == "lesson" and key == "catalog":
            current = ' aria-current="location"'
        nav.append(f'<a href="{depth}{path}"{current}>{label}</a>')

    enhancements = []
    if active == "home":
        enhancements.append(f'<link rel="stylesheet" href="{asset_url("assets/dice.css")}">')
        enhancements.append(f'<script defer src="{asset_url("assets/dice.js")}"></script>')
    if 'data-cafe-chart' in body:
        with (Path(__file__).parent / 'data/cafe_clean.csv').open(encoding='utf-8', newline='') as source:
            orders = json.dumps(list(csv.DictReader(source)), ensure_ascii=False).replace('<', r'\u003c')
        enhancements.append(f'<script type="application/json" id="cafe-orders">{orders}</script>')
        if 'data-cafe-chart="eda-cafe-daily"' in body:
            with (Path(__file__).parent / 'data/cafe_dirty.csv').open(encoding='utf-8', newline='') as source:
                clean_ids = {row['id'] for row in json.loads(orders)}
                pending = [row for row in csv.DictReader(source) if row['id'] not in clean_ids]
            data = json.dumps(pending).replace('<', r'\u003c')
            enhancements.append(f'<script type="application/json" id="cafe-pending">{data}</script>')
        enhancements.append(f'<script defer src="{depth}{asset_url("assets/cafe-charts.js")}"></script>')
    if 'data-stat-lab=' in body:
        enhancements.append(f'<script defer src="{depth}{asset_url("assets/stat-labs.js")}"></script>')
    if 'data-practice=' in body:
        enhancements.append(f'<script defer src="{depth}{asset_url("assets/guided-practice.js")}"></script>')
    if '<figure' in body or 'data-run-python' in body:
        enhancements.append(f'<script defer src="{depth}{asset_url("assets/figure-viewer.js")}"></script>')
    if 'data-run-python' in body:
        enhancements.append(f'<script defer src="{depth}{asset_url("assets/python-cells.js")}" '
                            f'data-plot-helper="{depth}{asset_url("assets/browser_plot.py")}" data-worker="{depth}{asset_url("assets/python-worker.js")}"></script>')
    return f"""<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta id="dark-chrome" name="theme-color" content="#1b272b" media="screen and (prefers-color-scheme: dark)">
  <meta name="theme-color" content="#ffffff">
  <meta name="description" content="{e(description)}">
  <title>{e(title)} · Tech Orda / BrainCode</title>
  <link rel="icon" href="data:,">
  <link rel="stylesheet" href="{depth}assets/fonts/fonts.css">
  <link rel="stylesheet" href="{depth}{asset_url('assets/style.css')}">
  <link id="dark-palette" rel="stylesheet" href="{depth}{asset_url('assets/dark.css')}" media="screen and (prefers-color-scheme: dark)">
  <script src="{depth}{asset_url('assets/theme.js')}"></script>
  <script src="{depth}{asset_url('assets/site.js')}" defer></script>
{''.join(enhancements)}
</head>
<body data-page="{active}">
  <a class="skip" href="#content">К содержанию</a>
  <header class="mast"><div class="wrap mast-inner">
    <a class="brand" href="{home_url}"><strong>BrainCode</strong><span class="partners">Astana Hub · Tech Orda</span></a>
    <nav aria-label="Навигация курса">{''.join(nav)}</nav>
    <button class="theme-toggle" id="theme-toggle" type="button" hidden>
      <img class="theme-moon" src="{depth}assets/icons/moon.svg" width="18" height="18" alt="">
      <img class="theme-sun" src="{depth}assets/icons/sun.svg" width="18" height="18" alt="">
      <span>Тёмная тема</span>
    </button>
  </div></header>
  <main id="content" class="wrap" tabindex="-1">{body}</main>
  <footer class="foot"><div class="wrap foot-inner">
    <p><strong>Data Science</strong> · Assylkhan Geniyat</p>
    <nav aria-label="Ресурсы курса">{link(depth + CATALOG, 'Программа')}{link(DRIVE, 'Google Диск')}{link(REPO, 'GitHub')}<button class="theme-system" id="theme-system" type="button" aria-pressed="true" hidden>Тема как на устройстве</button></nav>
  </div></footer>
</body></html>"""


def start_link(course, prefix=""):
    slugs = " ".join(topic["slug"] for topic in course)
    return (f'<a class="btn primary" href="{prefix}{e(course[0]["slug"])}.html" '
            f'data-resume="{e(slugs)}">Начать занятие 1</a>')


def lesson_count(n):
    form = "занятий"
    if n % 100 not in range(11, 15):
        if n % 10 == 1:
            form = "занятие"
        elif 2 <= n % 10 <= 4:
            form = "занятия"
    return f"{n} {form}"


def home(course, reading):
    # Existing bookmarks may point to any of these fragments on the old landing page.
    anchors = ''.join(f'<span id="{key}" data-moved-to="{CATALOG}#{key}"></span>'
                      for key in ("lessons", "track-1", "track-2", "track-9"))
    latest = ''.join(
        f'<article><span class="eyebrow">Занятие {i}</span>'
        f'<h3><a href="lessons/{e(t["slug"])}.html">{e(t["title"])}</a></h3>'
        f'<p>{e(t["summary"])}</p>'
        f'<div>{link("lessons/"+t["slug"]+".html#guided-practice","Практика")}'
        f'{link("lessons/"+t["slug"]+".html#homework","Домашнее задание")}</div></article>'
        for i, t in list(enumerate(course, 1))[-3:])
    body = f"""
    <section class="hero">
      <div class="hero-copy">
        <p class="eyebrow">Учебник по Data Science · {lesson_count(len(course))}</p>
        <h1>Анализ данных<br><span>на Python</span></h1>
        <p class="intro">Научитесь очищать данные, писать запросы на SQL и проверять гипотезы. Меняйте код и запускайте его прямо в уроках.</p>
        <div class="actions">{anchors}{start_link([*course, *reading.values()], "lessons/")}
          {link(CATALOG, 'Вся программа', 'btn')}</div>
        <p id="reading-place" hidden></p>
        <form action="{CATALOG}" class="quick-search" role="search">
          <input name="q" type="search" required aria-label="Поиск по курсу" placeholder="Тема, номер или Python-код">
          <button type="submit" class="btn primary">Найти</button>
        </form>
        <p class="course-author">Автор курса · Assylkhan Geniyat</p>
      </div>
      <figure class="course-example dice">
        <figcaption><span>Эксперимент · Вероятность</span><strong>Почему 7 выпадает чаще 12?</strong></figcaption>
        <noscript>У двух кубиков 36 равновероятных пар. Сумму 7 дают шесть пар, а сумму 12 — только одна.</noscript>
        <div class="dice-body" hidden>
          <div class="throw">
            <div class="faces" aria-hidden="true"><div></div><b>+</b><div></div><b>=</b><strong></strong></div>
            <span>Бросков <b>0</b></span>
          </div>
          <div class="roll-actions">
            <button type="button" class="btn primary" data-roll="1">Бросить</button>
            <button type="button" data-roll="100">+100</button>
            <button type="button" data-roll="1000">+1 000</button>
            <button type="button" data-roll="0">Сбросить</button>
          </div>
          <div class="dice-key"><span>Частота</span><span>Вероятность</span></div>
          <div class="sums" role="group" aria-label="Выберите сумму двух кубиков"></div>
          <div class="dice-result" role="status" aria-atomic="true"></div>
        </div>
        <a href="lessons/20-probability-bayes.html#slide-27">К разбору в занятии 20 <span aria-hidden="true">→</span></a>
      </figure>
    </section>
    <section class="latest" aria-labelledby="recent-title">
      <div class="recent-heading"><h2 id="recent-title">Новые занятия</h2>
        {link(CATALOG, "Все занятия →")}
      </div>
      <div class="recent-grid">{latest}</div>
    </section>
    <nav class="home-resources" aria-label="Ресурсы для учёбы">
      <a href="{CATALOG}#lessons"><strong>Практика по курсу</strong><span>Проверьте свой прогресс и вернитесь к нерешённым задачам.</span></a>
      <a href="books.html"><strong>Книжная полка</strong><span>Главы учебников и вопросы для вдумчивого чтения.</span></a>
      <a href="materials.html"><strong>Материалы группы</strong><span>Папки занятий, установка Python и дополнительные упражнения.</span></a>
    </nav>
    <p class="attribution">В уроках используются отрывки из
      {link('https://python.swaroopch.com/', 'A Byte of Python')} (Swaroop Chitlur, {link('https://creativecommons.org/licenses/by-sa/4.0/', 'CC BY-SA 4.0')}),
      {link('https://lectures.scientific-python.org/', 'Scientific Python Lectures')},
      {link('https://swcarpentry.github.io/python-novice-gapminder/07-reading-tabular.html', 'Plotting and Programming in Python')} (The Carpentries)
      и {link('https://book.the-turing-way.org/reproducible-research/rdm/rdm-cleaning/', 'The Turing Way')}.
      Для трёх последних источников действует {link('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0')}.</p>"""
    return page("Data Science для студентов", body, active="home")


def catalog(course, sections_by_lesson, reading):
    groups = {}
    for number, topic in enumerate(course, start=1):
        module = topic["module"]
        groups.setdefault(module, []).append((number, topic))
        while continuation := reading.get(topic["slug"]):
            module = continuation.get("module", module)
            groups.setdefault(module, []).append((None, continuation))
            topic = continuation

    week_plan = ""
    if week := course[-1].get("week") or course[-1].get("module"):
        week_links = [
            f'<a href="{e(topic["slug"])}.html"><span>Лекция {number}</span>'
            f'<strong>{e(topic["title"])}</strong></a>'
            for number, topic in enumerate(course, start=1) if topic.get("week", topic["module"]) == week
        ]
        heading = "Занятия недели" if course[-1].get("week") else "Новые занятия"
        week_plan = ('<nav id="week-plan" class="week-plan" aria-labelledby="week-title">'
                     f'<div><h2 id="week-title">{heading}</h2><p>{e(week)}</p></div>'
                     + ''.join(week_links) + '</nav>')

    filters = ['<button type="button" data-module="" aria-pressed="true">Все</button>',
               '<button type="button" data-module="reading" aria-pressed="false">Самостоятельное чтение</button>']
    sections = []
    for module, entries in groups.items():
        first_number, first_topic = entries[0]
        anchor = f"track-{first_number}" if first_number is not None else first_topic["slug"]
        filters.append(f'<button type="button" data-module="{anchor}" aria-pressed="false">{e(module)}</button>')
        rows = []
        for number, topic in entries:
            filename = e(topic['slug']) + '.html'
            title = topic.get('catalog_title', topic['title'])
            lesson_number = f'{number:02}' if number is not None else ''
            row_anchor = f' id="{e(topic["catalog_anchor"])}"' if topic.get('catalog_anchor') else ''
            title_anchor = f' id="{e(topic["catalog_anchor"])}-heading"' if row_anchor else ''
            row_kind = ' reading-link' if number is None else ''
            reading_label = f'<span class="reading-label">{e(topic.get("label", "Самостоятельное чтение"))}</span>' if number is None else ''
            keywords = topic['keywords'] + ' ' + topic['title']
            matches = ''.join(
                f'<li data-terms="{e(terms)}">{link(filename + "#" + anchor, label)}</li>'
                for anchor, label, terms in sections_by_lesson[topic['slug']]
            )
            rows.append(f"""
              <li{row_anchor} data-slug="{e(topic['slug'])}" data-lesson="{e(keywords)}" data-lesson-number="{lesson_number}"><a class="lesson-link{row_kind}" href="{filename}">
                <span class="number">{lesson_number}</span>
                <span><strong{title_anchor}>{e(title)}</strong>{reading_label}<span class="blurb">{e(topic['summary'])}</span></span>
              </a><div class="topic-links">
                {link(filename+"#guided-practice","Практика")}
                {link(filename+("#numpy-homework" if number == 9 else "#homework"),"Домашнее задание") if number else ""}<span class="solved-count" hidden></span>
              </div><div class="search-hits" hidden><ul aria-label="Разделы занятия">{matches}</ul>
                <button type="button" class="more-hits" aria-expanded="false" hidden></button></div></li>""")
        sections.append(f"""
          <section class="module" id="{anchor}" aria-labelledby="{anchor}-heading">
            <h2 id="{anchor}-heading">{e(module)}</h2>
            <ul class="lesson-list">{''.join(rows)}</ul>
          </section>""")
    body = f"""
      <header class="page-head">
        <p class="eyebrow">Курс Data Science</p>
        <h1>Программа занятий</h1>
        <p class="intro">Начните с первого занятия или найдите нужную тему.</p>
        <div class="catalog-start">{start_link([*course, *reading.values()])}
          {link('#week-plan', 'План группы', 'lesson-text-link') if week_plan else ''}</div>
        <p id="reading-place" hidden></p>
      </header>
      <div id="lessons">
        <div id="catalog-tools" class="catalog-tools" hidden>
          <div class="course-meter" hidden>
            <div><strong>Практика по занятиям</strong> <span></span>
              <progress aria-label="Решено задач"></progress>
              <small>Результаты сохраняются в этом браузере.</small>
            </div>
            <a class="btn" href="#lessons">Продолжить практику</a>
          </div>
          <label class="search"><span>Поиск по программе</span>
            <input id="lesson-search" name="q" type="search" autocomplete="off" spellcheck="false" placeholder="Например, циклы или pandas…"></label>
          <details class="module-picker"><summary>Раздел программы<span></span></summary>
            <div class="filters" role="group" aria-label="Раздел программы">{''.join(filters)}</div></details>
        </div>
        <div class="results-line"><p id="found" role="status">{lesson_count(len(course))} · чтение: {len(reading)}</p>
          <button type="button" id="reset-search" hidden>Сбросить фильтры</button></div>
{''.join(sections)}
      </div>
      {week_plan}"""
    return page("Программа занятий", body, active="catalog", depth="../")


def section_menu(entries, *, reader=False):
    items = ''.join(link('#' + key, name) for key, name in entries)
    size_controls = """<div class="reader-tools" hidden>
        <span class="smallcap">Размер текста</span>
        <div class="type-buttons">
          <button id="normal-type" aria-pressed="true" type="button">Обычный</button>
          <button id="large-type" aria-pressed="false" type="button">Крупный</button>
        </div>
      </div>""" if reader else ""
    return f"""<aside class="rail" id="section-index"><details class="section-menu" open>
      <summary>Содержание<span class="current-section" aria-hidden="true"></span></summary>
      <nav aria-label="Содержание страницы">{items}</nav>
{size_controls}</details></aside>"""
