"""Small, self-contained explorations of the cafe data used in lectures 11 and 12."""

import csv
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

from course_ui import e


def cafe_rows(filename):
    path = Path(__file__).resolve().parent / "data" / filename
    with path.open(encoding="utf-8", newline="") as source:
        return list(csv.DictReader(source))


def amount(value):
    return f"{value:,}".replace(",", "\u00a0")


def order_check():
    raw = cafe_rows("cafe_dirty.csv")
    clean = {row["id"]: row for row in cafe_rows("cafe_clean.csv")}
    seen = set()
    rows = []
    for row in raw:
        signature = tuple(row.values())
        qty = row["qty"]
        if signature in seen:
            group, decision = "duplicate", "Точный повтор. Первая строка уже учтена."
        elif row["id"] in clean:
            total = int(clean[row["id"]]["total"])
            group, decision = "kept", f"В отчёте · {amount(total)} ₸"
        else:
            group = "review"
            if not qty.strip():
                decision = "На проверку · количество пропущено."
            elif qty.isalpha():
                decision = "На проверку · количество записано текстом."
            else:
                decision = "На проверку · строка отсутствует в очищенном CSV."
        seen.add(signature)
        rows.append(f'<tr data-order-group="{group}"><th scope="row">{e(row["id"])}</th>'
                    f'<td>{e(qty) if qty else "<em>пусто</em>"}</td><td>{e(decision)}</td></tr>')
    return f"""<div class="data-lab" id="order-lab">
      <p>Почему в исходном CSV две строки с номером C03, а в отчёте у этого заказа одна сумма?
      Сравните обе строки, затем посмотрите, что записано в поле <code>qty</code> у заказов на проверке.</p>
      <div class="lab-toolbar"><label hidden>Показать строки
        <select><option value="all">Все строки</option><option value="kept">В отчёте</option>
          <option value="review">На проверке</option><option value="duplicate">Точные повторы</option></select>
      </label><output aria-live="polite">Показано строк: {len(rows)} из {len(rows)}.</output></div>
      <div class="scroll-table"><table><caption>Исходные строки и результат очистки</caption>
        <thead><tr><th scope="col">Заказ</th><th scope="col">qty в CSV</th><th scope="col">Результат</th></tr></thead>
        <tbody>{''.join(rows)}</tbody></table></div></div>"""


def revenue_by_day():
    sales = cafe_rows("cafe_clean.csv")
    totals = Counter()
    by_day = defaultdict(Counter)
    counts = Counter()
    for row in sales:
        category, day, value = row["category"], row["date"], int(row["total"])
        totals[category] += value
        by_day[day][category] += value
        counts[day] += 1

    categories = sorted(totals, key=lambda category: (-totals[category], category))
    maximum = max(totals.values())
    dates = sorted(by_day)
    def display_date(day):
        return date.fromisoformat(day).strftime("%d.%m.%Y")

    periods = [("Все дни", totals, len(sales))]
    periods.extend((display_date(day), by_day[day], counts[day]) for day in dates)
    options = []
    for index, (label, amounts, count) in enumerate(periods):
        day = dates[index-1] if index else ""
        values = ",".join(str(amounts[category]) for category in categories)
        options.append(f'<option data-day="{day}" data-amounts="{values}" data-orders="{count}">{e(label)}</option>')
    bars = []
    for category in categories:
        value = totals[category]
        bars.append(f'<tr><th scope="row">{e(category)}</th><td><div class="bar-cell">'
                    f'<span class="bar-track" aria-hidden="true"><i style="width:{100 * value / maximum:.3f}%"></i></span>'
                    f'<span class="bar-value">{amount(value)}</span></div></td></tr>')
    return f"""<div class="data-lab" id="revenue-lab" data-maximum="{maximum}">
      <p>У кафе есть заказы с {display_date(dates[0])} по {display_date(dates[-1])}.
      Выберите один день и проверьте, всегда ли кофе приносит больше выручки, чем другие категории.</p>
      <figure class="lecture-chart" data-cafe-chart="period-categories"><div class="lab-toolbar"><label hidden>Период
        <select>{''.join(options)}</select></label>
        <output aria-live="polite">Заказов: {len(sales)}. Выручка: {amount(sum(totals.values()))} ₸.</output></div>
      <table class="bar-table"><caption>Выручка по категориям</caption>
        <thead><tr><th scope="col">Категория</th><th scope="col">Выручка, ₸</th></tr></thead>
        <tbody>{''.join(bars)}</tbody></table></figure>
      <p class="scale-note">Шкала от 0 до {amount(maximum)} ₸ одинакова для всех дней.
      Ноль означает, что в выбранных строках нет выручки этой категории.</p></div>"""
