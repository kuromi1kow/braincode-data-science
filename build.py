"""Generate the buildless GitHub Pages edition from student-facing course sources."""
from course_ui import CATALOG, DRIVE, catalog, section_menu, e, home, link, page
from lesson_labs import order_check, revenue_by_day
from functools import lru_cache
from hashlib import sha256
import csv
import json
from pathlib import Path
import re

BASE = Path(__file__).resolve().parent
COLAB = "https://colab.research.google.com/github/kuromi1kow/braincode-data-science/blob/main/notebooks/"
@lru_cache(maxsize=None)
def read(name):
    return json.loads((BASE / "src" / (name + ".json")).read_text(encoding="utf-8"))
course, cases, walks, books, primers = map(read, ("course","cases","walkthroughs","books","primers"))
folders, resources, deep = map(read, ("folders", "resources", "chapters"))
labs, excerpts = map(read, ("labs", "excerpts"))
transitions = read("transitions")
section_paths = read("section_paths")
section_groups = read("section_groups")
section_examples = read("section_examples")
reading = read("reading")
def prose(text):
    return re.sub(r'`([^`]+)`',r'<code>\1</code>', e(text))
def p(text):
    return '<p>'+prose(text)+'</p>'
def listing(items,kind="ul"):
    return f'<{kind} class="exercise">'+''.join('<li>'+prose(x)+'</li>' for x in items)+f'</{kind}>'
def code(source, *, prediction=False, dataset=None, series=None, csv_path=None):
    options = ' data-run-python'
    if prediction:
        options += ' data-prediction'
    if dataset:
        options += f' data-file="../data/{e(dataset)}"'
    if csv_path:
        options += f' data-file="{e(csv_path)}"'
    if series:
        options += f' data-series="{e(series)}"'
    return f'<div class="codebox"{options}><div class="codebar"><span>Python</span><button type="button" aria-label="Скопировать пример кода" hidden>Скопировать</button></div><pre><code>'+e(source.rstrip())+'</code></pre></div>'
def reveal(label,body):
    return '<details><summary>'+e(label)+'</summary>'+body+'</details>'
def lesson_url(i):
    return f"lessons/{course[i]['slug']}.html"
def chapter_links(items, with_book=False):
    return '<ul class="reading-list">'+''.join('<li>'+link(ch['url'],(b['title']+' · ' if with_book else '')+ch['label'])+'<span>'+prose(ch['task'])+'</span></li>' for b,ch in items)+'</ul>'
def section(anchor,title,body):
    return f'<section id="{anchor}"><h2>{e(title)}</h2>{body}</section>'


def guided_practice(slug):
    activity = read('guided_practice')[slug]
    rounds = []
    for idx, task in enumerate(activity['rounds'], 1):
        options = ''.join(f'<button type="button" aria-pressed="false">{e(label)}</button>' for label in task['options'])
        controls = ('<label class="practice-number">Ваш прогноз<input inputmode="decimal" autocomplete="off" placeholder="Введите число"></label>'
                    if task['kind'] == 'number' else f'<div class="practice-options">{options}</div>')
        if task['kind'] == 'number':
            answer = str(task['answer'])
        else:
            answer = ' → '.join(task['options'][i] for i in task['answer'])
        fallback_options = listing(task['options']) if task['options'] else ''
        proof = code(task['code'], dataset=task.get('file'))
        rounds.append(f'<div class="practice-round" data-kind="{task["kind"]}" data-answer="{e(json.dumps(task["answer"]))}">'
                      +f'<span class="practice-step">Задача {idx} из 2</span><h4 tabindex="-1">{e(task["prompt"])}</h4>'
                      +f'<div class="practice-paper"><div class="practice-context">{e(task["context"])}</div>'
                      +f'<div class="practice-input" hidden>{controls}<div class="practice-work" aria-hidden="true"></div></div></div>'
                      +'<div class="practice-check" hidden><button class="check-answer" type="button">Проверить</button>'
                      +f'<details class="practice-hint"><summary>Подсказка</summary><p>{e(task["hint"])}</p></details></div>'
                      +'<div class="practice-feedback" role="status" aria-atomic="true"></div>'
                      +f'<details class="practice-proof"><summary>Разбор и проверка в Python</summary><p>{e(task["why"])}</p>{proof}</details>'
                      +f'<noscript>{fallback_options}<details><summary>Сверить ответ</summary><p>{e(answer)}</p></details></noscript></div>')
    return (f'<section id="guided-practice" data-practice="{e(slug)}" class="guided-practice">'
            +'<div class="practice-head"><span>Интерактивная практика</span><div class="practice-steps" aria-hidden="true"><i></i><i></i></div></div>'
            +f'<h2>{e(activity["title"])}</h2>'+''.join(rounds)
            +'<button class="practice-next" type="button" hidden>Следующая задача →</button></section>')


def subsection_index(entries, title='Подразделы'):
    items = ''.join('<li>'+link('#'+anchor, name)+'</li>' for anchor, name in entries)
    return f'<div class="inside-toc subsection-index"><p class="smallcap">{e(title)}</p><ol>{items}</ol></div>'


def section_lead(paths, anchor):
    text = paths.get(anchor)
    return f'<p class="section-lead">{prose(text)}</p>' if text else ''


def chart_figure(figure):
    path = '../' + e(figure['path'])
    if figure.get('interactive', True):
        kind = Path(figure['path']).stem.removeprefix('cafe-')
        interaction = f' data-cafe-chart="{e(kind)}"'
    else:
        interaction = f' data-static-chart data-figure-title="{e(figure["caption"])}"'
    return (f'<figure class="lecture-chart"{interaction}>'
            f'<img loading="lazy" width="1120" height="640" src="{path}" alt="{e(figure["alt"])}">'
            f'<figcaption>{e(figure["caption"])}</figcaption></figure>')


def example_body(example, **settings):
    figure = chart_figure(example['figure']) if 'figure' in example else ''
    return (p(example['lead'])+code(example['code'], **settings)
            +reveal('Сверить вывод и объяснение', '<pre class="out">'+e(example['output'])+'</pre>'+p(example['explain']))
            +figure)


def worked_example(example, level='h3', **settings):
    return (f'<div class="worked-example"><{level} id="{e(example["id"])}">{e(example["title"])}</{level}>'
            +example_body(example, **settings)+'</div>')


def pandas_workthrough(examples, dataset):
    entries = [(example['id'], example['title']) for example in examples]
    return ('<div class="worked-series"><h3 id="orders-walkthrough">От выгрузки до отчёта по городам</h3>'
            +p('Запускайте пять примеров по порядку в одном блокноте. Следующий шаг использует результат предыдущего.')
            +'<p>'+link('../data/'+dataset, 'Скачать '+dataset, download=True)
            +' и загрузить в папку блокнота.</p>'+subsection_index(entries, 'Порядок работы')
            +''.join(worked_example(example, level='h4', series='orders', dataset=dataset) for example in examples)+'</div>')


def lesson_pager(i):
    previous = link(course[i-1]['slug']+'.html','Назад · '+course[i-1]['title']) if i else link('index.html','К программе')
    following = link('index.html', 'Вернуться к программе')
    if i + 1 < len(course):
        topic = course[i + 1]
        path = topic['slug'] + '.html'
        if topic['slug'] in transitions:
            path += '#transition'
        following = link(path, 'Далее · ' + topic['title'])
    return '<nav class="pager" aria-label="Между занятиями">'+previous+following+'</nav>'


def reading_rec(lesson_slug):
    if continuation := reading.get(lesson_slug):
        body = p(continuation['summary'])
        body += link(continuation['slug']+'.html', continuation['title'], 'btn')
        return section('next-reading', continuation.get('label', 'Самостоятельное чтение'), body)
    return ''


def transition_section(i):
    transition = transitions.get(course[i]['slug'])
    if not transition:
        return ''

    previous = course[i-1]['slug'] + '.html#' + transition['previous_anchor']
    body = p(transition['recap'])
    body += '<p class="transition-back">' + link(previous, transition['previous_label']) + '</p>'
    body += p(transition['step'])
    if dataset := transition.get('dataset'):
        body += ('<p class="transition-data">В Colab сначала выполните первую ячейку с кодом в блокноте лекции. '
                 'Для локального запуска положите CSV рядом с блокнотом. ' +
                 link('../data/' + dataset, 'Скачать ' + dataset, download=True) + '</p>')
    body += code(transition['code'], dataset=transition.get('dataset'))
    body += reveal('Сверить вывод примера', '<pre class="out">' + e(transition['output']) + '</pre>')
    body += ('<div class="checkpoint">' + p(transition['question']) +
             reveal('Сверить рассуждение', p(transition['answer'])) + '</div>')
    return section('transition', transition['title'], body)


def simulator(i):
    if i==2:
        return '''<div class="demo"><div class="smallcap">Проверка тарифа</div><p>Введите целую сумму заказа и посмотрите, какая ветка сработает.</p><div class="controls"><label for="order-price">Сумма, ₸</label> <input id="order-price" type="number" step="1" value="4999"><button type="button" data-price="5000">5 000 ₸</button><button type="button" data-price="10000">10 000 ₸</button></div><output id="fee" for="order-price" aria-live="polite">Сумма от 0 до 4 999 ₸. Доставка стоит 1 000 ₸.</output></div>'''
    if i==3:
        return '''<div class="demo"><div class="smallcap">Пошаговый обход</div><p>Продажи в тенге: <code>[1000, 0, 2500, 500]</code>. Предскажите сумму перед следующим шагом.</p><div class="controls"><button id="loop-next" type="button">Следующий шаг</button><button id="loop-reset" type="button">Сначала</button></div><output id="loop-state" aria-live="polite">До первой итерации сумма равна 0 ₸.</output></div>'''
    if i==8:
        return '''<div id="axis-demo" class="demo"><div class="smallcap">Практикум по осям</div><h3>Как посчитать фишки по рядам и столбцам?</h3><figure data-array-figure><img src="../assets/array.jpg" width="1020" height="680" alt="Лоток из двух рядов по три ячейки. В верхних ячейках 1, 3, 2 фишки, в нижних 4, 2, 3."><figcaption class="photo-note">Учебная иллюстрация. Одна ячейка лотка соответствует одному элементу массива.</figcaption><p>Запишите <code>A = np.array([[1, 3, 2], [4, 2, 3]])</code>. Пока ось не выбрана, попробуйте сами получить два итога по рядам и три по столбцам.</p><div class="controls"><button type="button" data-axis="1" aria-pressed="false">По рядам · axis=1</button><button type="button" data-axis="0" aria-pressed="false">По столбцам · axis=0</button></div><output aria-live="polite">Форма массива (2, 3). Выберите направление сложения.</output><noscript>По рядам получатся [6, 9]. По столбцам — [5, 5, 5].</noscript></figure></div>'''
    return ''
def setup(i):
    if i==0:
        return ('<div class="notes"><strong>Первый запуск в Google Colab</strong>'
                +p('Откройте блокнот и подключитесь к среде Python. Запустите первую ячейку сочетанием Shift + Enter. Чтобы сохранить свою работу, выберите в меню «Файл» пункт сохранения копии на Диске.')
                +link(COLAB+course[i]['notebook'], 'Открыть блокнот в Colab')+' · '
                +link('../notebooks/'+course[i]['notebook'], 'Скачать блокнот для Jupyter', download=True)+'</div>')
    if i==7:
        return '<div class="notes">'+link('../data/sales.csv','Скачать учебный sales.csv')+p('В основном блокноте первая ячейка готовит такой же файл в папке braincode_practice. Его путь доступен как DATA / "sales.csv". В нём две корректные продажи и строка с ценой bad.')+'</div>'
    if i==8:
        return '<div class="notes">'+p('В Colab подключите обычную среду Python и выполните import numpy as np. Если запускаете Jupyter локально и NumPy отсутствует, выполните %pip install numpy в отдельной ячейке этого блокнота.')+'</div>'
    return ''
def dataset_details(filename):
    with (BASE / 'data' / filename).open(encoding='utf-8', newline='') as data:
        header, *rows = csv.reader(data)
    columns = ''.join('<th scope="col">' + e(col) + '</th>' for col in header)
    body = ''.join('<tr>' + ''.join('<td>' + (e(value) if value else '—') + '</td>' for value in row) + '</tr>' for row in rows)
    table = ('<div class="scroll-table"><table><caption>' + e(filename) + ' · строк: ' + str(len(rows))
             + '</caption><thead><tr>' + columns + '</tr></thead><tbody>' + body + '</tbody></table></div>')
    return ('<div class="notes">' + link('../data/' + filename, 'Скачать ' + filename, 'btn', download=True)
            + p('В Colab данные уже встроены в первую ячейку чтения. Для работы локально положите CSV рядом с блокнотом. '
                'Вам понадобятся Jupyter и pandas. При необходимости установите библиотеку в ячейке командой `%pip install pandas`.')
            + reveal('Посмотреть исходные строки', table + p('Тире в таблице обозначает пустое поле CSV.')) + '</div>')


def lesson_shortcuts(links):
    nav = '<nav class="lesson-shortcuts" aria-label="Материалы занятия">'+''.join(links)+'</nav>'
    if len(links) == 1:
        return nav
    return '<details class="extra-materials"><summary>Задания и материалы</summary>'+nav+'</details>'


def lesson(i,t):
    case=cases[f'{i:02}']; primer=primers[i]; num=i+1
    paths = section_paths.get(t['slug'], {})
    more_examples = section_examples.get(t['slug'], {}).get('code', [])
    assignment = t.get('exercise_collection')
    homework_link = link('#numpy-homework', 'ДЗ · 100 упражнений') if assignment else ''
    homework_nb = t.get('homework_notebook')
    if homework_nb:
        homework_link = link('#homework', 'Домашняя работа')
    worked_link = link('#orders-walkthrough', 'Разобрать CSV по шагам') if more_examples else ''
    actions = (link('#example-1', 'Разобрать пример', 'btn primary')
               + link('#guided-practice','Решить задачу','lesson-text-link') + link(COLAB+t['notebook'], 'Блокнот в Colab', 'lesson-text-link'))
    shortcuts = lesson_shortcuts([item for item in (link('#practice', 'К заданиям'), worked_link, homework_link) if item])
    if i == 0:
        intro = 'Предскажите, что напечатают две строки Python. Запустите их прямо здесь, измените одно число и проверьте себя ещё раз.'
    else:
        intro = t['summary']
    body = ('<header class="lesson-head"><div class="eyebrow">'+link('index.html','Программа')
            +f' &nbsp;/&nbsp; Занятие {num:02}</div><h1>'+e(t['title'])+'</h1><p class="intro">'
            +e(intro)+'</p><div class="actions">'+actions+'</div>'
            +shortcuts+'</header>')
    titles=[('start','С чего начать'),('book-text','Из книги'),('case','Разбор задачи'),('deeper','Подробный разбор'),('code','Код по шагам'),('guided-practice','Интерактивная практика'),('workshop','Лаборатория'),('practice','Практика и ДЗ'),('quiz','Самопроверка'),('reading','Что почитать')]
    bridge = transition_section(i)
    if bridge:
        titles.insert(0, ('transition', 'Переход к теме'))
    if assignment:
        titles.insert(-2, ('numpy-homework', 'ДЗ · 100 упражнений'))
    if t['slug'] in reading:
        titles.append(('next-reading', 'Самостоятельное чтение'))
    nav = section_menu(titles, reader=True)
    start=p(t['why'])+'<h3>'+e(primer[0])+'</h3>'+p(primer[1])+p(primer[2])+'<dl>'+''.join('<dt class="term">'+e(primer[j])+'</dt><dd>'+prose(primer[j+1])+'</dd>' for j in (3,5,7))+'</dl>'+setup(i)
    if t.get('dataset'):
        start += dataset_details(t['dataset'])
    body+='<div class="layout">'+nav+'<article class="reading">'+bridge+section('start','С чего начать',start)
    body+=section('book-text','Читаем фрагмент книги',book_text(excerpts[str(num)]))
    body+=section('case',case['title'],section_lead(paths, 'case')+''.join(p(x) for x in case['paragraphs'])+'<div class="notes"><strong>Проверьте рассуждение</strong>'+p(case['challenge'])+reveal('Сверить ответ',p(case['answer']))+'</div>')
    parts=deep[str(num)]
    contents='<ol class="inside-toc">'+''.join('<li>'+link('#chapter-'+str(k),unit['title'])+'</li>' for k,unit in enumerate(parts,1))+'</ol>'
    for k,unit in enumerate(parts,1):
        contents+='<div class="unit" id="chapter-'+str(k)+'"><h3>'+e(unit['title'])+'</h3>'+''.join(p(z) for z in unit['paragraphs'])
        table=unit.get('table')
        if table:
            contents+='<div class="scroll-table"><table><caption>'+e(unit['title'])+'</caption><thead><tr>'+''.join('<th scope="col">'+e(x)+'</th>' for x in table['headers'])+'</tr></thead><tbody>'+''.join('<tr>'+''.join('<td>'+prose(x)+'</td>' for x in row)+'</tr>' for row in table['rows'])+'</tbody></table></div>'
        contents+='<div class="checkpoint"><strong>Остановитесь и проверьте себя</strong>'+p(unit['question'])+reveal('Разобрать ответ',p(unit['answer']))+'</div></div>'
    body+=section('deeper','Подробный разбор',section_lead(paths, 'deeper')+contents)
    sample_links = [(f'example-{number}', sample['title']) for number, sample in enumerate(walks[i], 1)]
    if more_examples:
        sample_links.append(('orders-walkthrough', 'От выгрузки до отчёта по городам'))
    samples=''
    for number, w in enumerate(walks[i], 1):
        prompt = w['intro']
        answer = '<pre class="out">'+e(w['output'])+'</pre>'+p(w['explain'])
        if i == 0 and number == 1:
            prompt = 'Какой текст появится первым? Какое число будет во второй строке? После запуска замените 8 на 18 и проверьте, какая строка изменится.'
            answer += (p('Это вывод исходного примера. В блокноте можно сохранить свой вариант и перейти к следующим заданиям.')
                       +link(COLAB+t['notebook'], 'Повторить в Google Colab', 'btn primary')+' '
                       +link('../notebooks/'+t['notebook'], 'Скачать для Jupyter', 'btn', download=True))
        elif i == 0 and number == 2:
            prompt = 'Покупатель взял три бутылки воды по 200 тенге и сэндвич за 650. Прочитайте выражение и предскажите сумму до запуска.'
        cell = code(w['code'], prediction=(number == 1))
        samples+=f'<h3 id="example-{number}">'+e(w['title'])+'</h3>'+p(prompt)+cell+reveal('Показать вывод и объяснение',answer)
    if more_examples:
        samples += pandas_workthrough(more_examples, t['dataset'])
    body+=section('code','Код по шагам',p('Перед запуском прочитайте пример и запишите, что появится на экране. Затем откройте вывод под кодом и сравните со своим ответом.')+subsection_index(sample_links, 'Примеры в разделе')+samples+simulator(i))
    body+=guided_practice(t['slug'])
    body+=section('workshop','Лаборатория · '+labs[str(num)]['title'],section_lead(paths, 'workshop')+workshop(num,t))
    demo=''.join(p(x) for x in t['example'])+code(t['code'])+p(t['explain'])
    homework_title = '<h3 id="homework">Домашнее задание</h3>'
    practice = '<h3>Пример из блокнота</h3>' + demo + '<h3>Работа на занятии</h3>' + listing(t['practice'], 'ol')
    practice += homework_title + listing(t['homework'], 'ol') + p('Сохраните блокнот с выполненными ячейками, проверочными примерами и коротким выводом своими словами.')
    if homework_nb:
        practice += '<div class="actions">' + link(COLAB + homework_nb, 'Решать домашнюю работу в Colab', 'btn primary') + link('../notebooks/' + homework_nb, 'Скачать тетрадь для сдачи', 'btn', download=True) + '</div>'
    practice += '<div class="actions">' + link(COLAB+t['notebook'],'Открыть практику в Colab','btn primary') + link('../notebooks/'+t['notebook'],'Скачать блокнот .ipynb','btn', download=True) + link(DRIVE,'Материалы на Google Диске','btn') + '</div>'
    if str(num) in folders:
        practice+='<div class="actions">'+link(folders[str(num)],f'Папка занятия {num} на Диске','btn')+'</div>'
    if num==2:
        practice+='<p class="more-link">'+link(GROUP_NOTEBOOK,'Блокнот «Практика Python с нуля» из группы')+'</p>'
    if (BASE/'notebooks'/(t['slug']+'-lab.ipynb')).exists():
        practice+='<h3>Для дополнительной тренировки</h3>'+p('Если основной пример уже получился, откройте ещё один набор задач по той же теме.')+link(COLAB+t['slug']+'-lab.ipynb','Практикум')+' · '+link(COLAB+t['slug']+'-homework.ipynb','Самостоятельная работа')
    body+=section('practice','Практика и домашнее задание',practice)
    if assignment:
        notebook = assignment['notebook']
        instructions = listing(assignment['steps'], 'ol')
        actions = link(COLAB + notebook, 'Решать в Google Colab', 'btn primary')
        actions += link('../notebooks/' + notebook, 'Скачать блокнот .ipynb', 'btn', download=True)
        source = link(assignment['source'], 'Оригинальный практикум на GitHub')
        body += section('numpy-homework', assignment['title'],
                        p(assignment['intro']) + instructions + '<div class="actions">' +
                        actions + '</div><p>' + source + ' · Русская редакция Александра Соколова.</p>')
    body+=section('quiz','Самопроверка',''.join(reveal(q,p(a)) for q,a in zip(t['quiz'],t['answers']))+'<h3>Где легко ошибиться</h3>'+listing(t['errors']))
    pick=[(b,c) for b in books for c in b['chapters'] if num in c['lessons']]
    recommended=[r for group in resources for r in group['items'] if num in r['lessons']]
    extras=('<h3>Ссылки от преподавателя</h3>'+resource_links(recommended)) if recommended else ''
    body+=section('reading','Что почитать',chapter_links(pick,True)+'<h3>Документация</h3>'+'<ul>'+''.join('<li>'+link(url,label)+'</li>' for label,url in t['sources'])+'</ul>'+link('../books.html','Вся книжная полка')+extras)
    return page(t['title'],body+reading_rec(t['slug'])+lesson_pager(i)+'</article></div>',active='lesson',depth='../',description=t['summary'])


def lecture_bars(chart):
    maximum = chart.get('scale', max(chart['vals']))
    rows = []
    for i, (label, value) in enumerate(zip(chart['cats'], chart['vals'], strict=True)):
        selected = ' class="highlight"' if i == chart['hi'] else ''
        rows.append(f'<li{selected}><span>{e(label)}</span>'
                    f'<i aria-hidden="true" style="width:{100*value/maximum:.3f}%"></i>'
                    f'<strong>{e(value)}</strong></li>')
    return ('<figure class="lecture-bars"><figcaption>'+e(chart['title'])+
            '</figcaption><ul>'+''.join(rows)+'</ul></figure>')


def lecture_slide(slide, examples, dataset, level='h3', handouts=''):
    number = slide['number']
    parts = [f'<{level} id="slide-{number}">{e(slide["title"])}</{level}>', p(slide['lead'])]
    if 'steps' in slide:
        parts.append('<ul>'+''.join('<li><strong>'+e(name)+'</strong> · '+prose(detail)+'</li>' for name,detail in slide['steps'])+'</ul>')
    if 'table' in slide:
        table = slide['table']
        headers = ''.join('<th scope="col">'+e(value)+'</th>' for value in table['headers'])
        def table_cell(value, index):
            selected = index in table.get('highlight', ()) or value == table.get('highlight_value')
            return ('<td class="key-value">' if selected else '<td>') + e(value) + '</td>'
        rows = ''.join('<tr>'+''.join(table_cell(v,i) for v in row)+'</tr>'
                       for i,row in enumerate(table['rows'],1))
        parts.append('<div class="scroll-table"><table><caption>'+e(table['caption'])+'</caption><thead><tr>'+headers+'</tr></thead><tbody>'+rows+'</tbody></table></div>')
    if 'chart' in slide:
        parts.append(lecture_bars(slide['chart']))
    if 'extra' in slide:
        parts.append('<p class="worked-formula">'+prose(slide['extra'])+'</p>')
    if 'cell' in slide:
        csv_path = handouts + slide['csv'] if 'csv' in slide else None
        series = None if slide.get('independent') else 'lecture'
        parts.append(code(examples[slide['cell']], series=series, dataset=dataset, csv_path=csv_path))
        if 'output' in slide:
            parts.append(reveal('Сверить вывод ячейки '+slide['cell'], '<pre class="out">'+e(slide['output'])+'</pre>'))
    if 'figure' in slide:
        parts.append(chart_figure(slide['figure']))
    parts.extend(p(text) for text in slide.get('paragraphs', []))
    if slide.get('check'):
        parts.append(p(slide['check']))
    return ''.join(parts)


def book_discussion(item, number):
    parts = [f'<h3 id="book-entry-{number}">'+e(item['title'])+'</h3>', '<p class="credit">'+link(item['url'],item['book'])+'</p>']
    parts.extend(p(paragraph) for paragraph in item['paragraphs'])
    if 'quote' in item:
        parts.append('<blockquote>'+p(item['translation'])+'</blockquote><p class="credit">Перевод для курса · '+link(item['license'],'CC BY 4.0')+'</p>'+
                     reveal('Прочитать цитату в оригинале','<p lang="en">'+e(item['quote'])+'</p>'+link(item['url'],item['book'])))
    if 'example' in item:
        parts.extend([code(item['example']), reveal('Проверить вывод', '<pre class="out">'+e(item['output'])+'</pre>')])
    if 'more_url' in item:
        parts.append('<p>'+link(item['more_url'],item['more_label'])+'</p>')
    parts.append('<div class="checkpoint">'+p(item['question'])+reveal('Разобрать ответ',p(item['answer']))+'</div>')
    return ''.join(parts)


@lru_cache(maxsize=None)
def notebook_examples(filename):
    cells = json.loads((BASE/'notebooks'/filename).read_text(encoding='utf-8'))['cells']
    # A1, B1 and similar labels are printed on the slides and in the student notebook.
    examples = {}
    for heading, following in zip(cells, cells[1:]):
        if heading['cell_type']=='markdown' and following['cell_type']=='code':
            label = re.match(r'^## ([A-Z]\d+[a-z]?)\.', ''.join(heading['source']))
            if label:
                examples[label[1]] = ''.join(following['source'])
    return examples


def identifiers(source):
    return ' '.join(dict.fromkeys(re.findall(r'[A-Za-z_][A-Za-z0-9_.]*', source)))


def search_targets(i, topic):
    yield "guided-practice", read("guided_practice")[topic["slug"]]["title"], "интерактивная практика задача"
    if transition := transitions.get(topic['slug']):
        yield 'transition', transition['title'], 'переход к теме повторение ' + transition['previous_label']

    extra = section_examples.get(topic['slug'], {})
    if extra.get('code'):
        yield 'orders-walkthrough', 'От выгрузки до отчёта по городам', 'сквозной пример orders.csv pandas'
    for examples in extra.values():
        for example in examples:
            yield example['id'], example['title'], example['lead']+' '+identifiers(example['code'])

    if 'reader' in topic:
        guide = read(topic['reader'])
        if lab := guide.get('stat_lab'):
            yield 'experiment', lab['title'], lab['intro']
        examples = notebook_examples(topic['notebook'])
        for chapter in guide['chapters']:
            yield chapter['anchor'], chapter['title'], ''
            for explanation in chapter.get('explanations', []):
                yield explanation['id'], explanation['title'], ' '.join(explanation['paragraphs'])
            for number, title in section_groups.get(topic['slug'], {}).get(chapter['anchor'], []):
                yield f'part-{number}', title, 'подраздел'
            for slide in chapter['slides']:
                cell = slide.get('cell', '')
                label = f"{cell} · {slide['title']}" if cell else slide['title']
                terms = f"слайд {slide['number']} {slide['lead']} {identifiers(examples.get(cell, ''))}"
                if guide.get('example_csv'):
                    terms += ' ' + ' '.join(k for k, _ in slide.get('steps', []))
                    terms += ' ' + slide.get('csv', '') + ' ' + slide.get('extra', '')
                    terms += ' ' + ' '.join(' '.join(row) for row in slide.get('table', {}).get('rows', []))
                yield f"slide-{slide['number']}", label, terms
        if lab := guide.get('explorer'):
            yield lab['anchor'], lab['title'], 'интерактивная практика кафе'
        for number, entry in enumerate(guide['reading'], 1):
            yield f'book-entry-{number}', entry['title'], 'книга чтение учебник ' + entry['book']
        for problem in guide.get('extra_practice', []):
            yield problem['id'], problem['title'], problem['question']
        yield 'practice', 'Практика и файлы занятия', 'блокнот Colab ' + guide.get('dataset', '')
        yield 'homework', 'Домашняя работа', 'дз блокнот Colab'
    else:
        primer = primers[i]
        yield 'start', primer[0], ' '.join(primer[3:])
        excerpt = excerpts[str(i+1)]
        yield 'book-text', excerpt['title'], 'книга чтение учебник '+excerpt['book']+' '+excerpt['author']
        case = cases[f'{i:02}']
        yield 'case', case['title'], 'разбор задачи '+case['challenge']
        for number, unit in enumerate(deep[str(i+1)], 1):
            yield f'chapter-{number}', unit['title'], ' '.join(re.findall(r'`([^`]+)`', ' '.join(unit['paragraphs'])))
        for number, sample in enumerate(walks[i], 1):
            yield f'example-{number}', sample['title'], sample['intro']+' '+identifiers(sample['code'])
        lab = labs[str(i+1)]
        for number, step in enumerate(lab['steps'], 1):
            yield f'lab-step-{number}', step['question'], 'лаборатория '+identifiers(step['code'])
        yield 'practice', 'Практика и домашнее задание', 'дз блокнот Colab'
        yield 'quiz', 'Самопроверка', ' '.join(topic['quiz'] + topic['errors'])
        if topic.get('exercise_collection'):
            yield 'numpy-homework', topic['exercise_collection']['title'], '100 упражнений дз NumPy'


def stat_lab(lab):
    controls = f"""<div class="stat-lab" data-stat-lab="{lab['kind']}" hidden>
        <label for="stat-input">{e(lab['label'])} <output for="stat-input"></output></label>
        <input id="stat-input" type="range" min="{lab['min']}" max="{lab['max']}" step="{lab['step']}" value="{lab['value']}">
        <div class="stat-scale"><span>{lab['min']}</span><span>{lab['max']}</span></div>
        <div class="stat-chart" aria-hidden="true"></div>
        <div class="stat-summary" role="status"></div>
        <button type="button">Вернуть исходные данные</button>
    </div>"""
    return section('experiment', lab['title'], p(lab['intro']) + controls + reveal('Разобрать ответ', p(lab['answer'])))


def prepared_lesson(i, topic):
    guide = read(topic['reader'])
    chapters = guide['chapters']
    explorer = guide.get('explorer')
    handouts = '../handouts/'+topic['slug']+'/'
    examples = notebook_examples(topic['notebook'])
    paths = section_paths.get(topic['slug'], {})
    groups = section_groups.get(topic['slug'], {})
    new_examples = section_examples.get(topic['slug'], {})
    dataset = guide.get('dataset')
    extra_practice = guide.get('extra_practice', [])
    reading_label = guide.get('reading_label', 'Из книг')
    slides_link = (link(topic['presentation_url'], 'Открыть слайды') if 'presentation_url' in topic
                   else link(handouts+'slides.pptx', 'Скачать слайды', download=True))

    bridge = transition_section(i)
    nav = [('transition', 'Переход к теме')] if bridge else []
    for chapter in chapters:
        nav.append((chapter['anchor'], chapter['title']))
        if explorer and chapter['anchor'] == explorer['after']:
            nav.append((explorer['anchor'], explorer['title']))
    lab = guide.get('stat_lab')
    if lab:
        nav.append(('experiment', lab['title']))
    nav += [('book-text',reading_label),('guided-practice','Интерактивная практика')]
    if extra_practice:
        nav.append(('extra-practice', 'Задачи для тренировки'))
    nav += [('practice','Практика и файлы'),('homework','Домашняя работа')]
    if topic['slug'] in reading:
        nav.append(('next-reading', 'Самостоятельное чтение'))
    first = chapters[0]['anchor']
    opening = 'transition' if bridge else first
    shortcuts = [link('#'+opening, 'Начать лекцию')] if explorer else []
    if guide.get('example_csv'):
        shortcuts.append(link('#dataset', 'Практика с '+guide['example_csv']))
    if lab:
        shortcuts.append(link('#experiment','Провести эксперимент'))
    shortcuts.extend([slides_link, link('#book-text',reading_label)])
    if extra_practice:
        shortcuts.append(link('#extra-practice', 'Задачи для тренировки'))
    shortcuts.append(link('#homework','Домашняя работа'))
    title = e(topic['title'])
    header = ('<header class="lesson-head"><div class="eyebrow">'+link('index.html','Программа')+
              f' &nbsp;/&nbsp; Занятие {i+1:02} · {e(topic.get("week", topic["module"]))}</div><h1>{title}</h1>'+
              '<p class="intro">'+e(topic['summary'])+'</p>'+
              '<div class="actions">'+(link('#'+explorer['anchor'],'Разобрать пример','btn primary') if explorer else link('#'+opening,'Начать лекцию','btn primary'))+
              link('#guided-practice','Решить задачу','lesson-text-link') + link(COLAB+topic['notebook'],'Блокнот в Colab','lesson-text-link')+'</div>'+
              lesson_shortcuts(shortcuts)+'</header>')
    parts = [header,'<div class="layout">',section_menu(nav,reader=True),'<article class="reading">',bridge]
    for chapter in chapters:
        anchor = chapter['anchor']
        slides = chapter['slides']
        chapter_groups = dict(groups.get(anchor, []))
        chapter_examples = new_examples.get(anchor, [])
        explanations = chapter.get('explanations', [])
        content = [section_lead(paths, anchor)]
        content.append(f'<p class="smallcap lecture-slide-range">Слайды {slides[0]["number"]}–{slides[-1]["number"]}</p>')
        entries = [(item['id'], item['title']) for item in explanations]
        entries.extend((f'part-{number}', title) for number, title in chapter_groups.items())
        entries.extend((step['id'], step['title']) for step in chapter_examples)
        if entries:
            content.append(subsection_index(entries))
        content.extend(p(text) for text in chapter['paragraphs'])
        for item in explanations:
            content.append(f'<h3 id="{e(item["id"])}">{e(item["title"])}</h3>')
            content.extend(p(text) for text in item['paragraphs'])
        if anchor == 'dataset' and guide.get('example_csv'):
            filename = guide['example_csv']
            content.append(p('Для запуска примеров на этой странице CSV загрузится автоматически. Для работы на компьютере скачайте его в папку с блокнотом.'))
            content.append('<p>'+link(handouts+filename,'Скачать '+filename,'btn',download=True)+'</p>')
        if anchor == first and dataset:
            content.append('<p>'+link('../data/'+dataset,'Скачать '+dataset,download=True)+'</p>')
        level = 'h4' if chapter_groups else 'h3'
        for slide in slides:
            number = slide['number']
            if number in chapter_groups:
                content.append(f'<h3 id="part-{number}">{e(chapter_groups[number])}</h3>')
            content.append(lecture_slide(slide, examples, dataset, level, handouts))
        content.extend(worked_example(step, dataset=dataset) for step in chapter_examples)
        content.append('<div class="checkpoint"><strong>Проверьте себя</strong>'+p(chapter['question'])+reveal('Сверить ответ',p(chapter['answer']))+'</div>')
        parts.append(section(anchor, chapter['title'], ''.join(content)))
        if explorer and anchor == explorer['after']:
            render = {'order-check': order_check, 'revenue-by-day': revenue_by_day}[explorer['anchor']]
            if explorer['anchor'] == 'order-check':
                task = 'Проверьте в Python, сколько раз заказ C03 встречается в исходном CSV. Затем подставьте другой номер.'
                experiment = 'print(sum(row["id"] == "C03" for row in orders))'
            else:
                task = 'Вычислите выручку за 25 ноября в Python. Замените дату и сравните результат с графиком.'
                experiment = 'day = "2026-11-25"\nprint(sum(int(row["total"]) for row in orders if row["date"] == day))'
            source = f'import csv\n\nwith open("{dataset}", encoding="utf-8") as file:\n    orders = list(csv.DictReader(file))\n\n{experiment}'
            parts.append(section(explorer['anchor'], explorer['title'], render() + p(task)
                                 + code(source, dataset=dataset)))

    if lab:
        parts.append(stat_lab(lab))
    book_reading = ''.join(book_discussion(item, n) for n, item in enumerate(guide['reading'], 1))
    parts.append(section('book-text',guide.get('reading_title', 'Из книг · применяем к данным кафе'),book_reading+
                         '<h3>Документация к примерам</h3><ul>'+''.join('<li>'+link(url,label)+'</li>' for label,url in guide['sources'])+'</ul>'))
    practice_intro = guide.get('practice_intro')
    if practice_intro is None:
        practice_intro = ('Выполняйте ячейки сверху вниз. Первая ячейка создаёт учебный CSV. '
                          'Для локального повторения понадобятся Jupyter и '+guide['requirements']+'.')
    practice = p(practice_intro)
    practice += '<div class="actions">'+link(COLAB+topic['notebook'],'Открыть практику в Colab','btn primary')+link('../notebooks/'+topic['notebook'],'Скачать блокнот','btn',download=True)+'</div>'
    downloads = [
        link(handouts+'slides.pptx','Скачать презентацию PowerPoint',download=True),
        link(handouts+'notes.md','Скачать конспект занятия',download=True),
    ]
    if example_csv := guide.get('example_csv'):
        downloads.append(link(handouts+example_csv, 'Скачать данные из презентации ('+example_csv+')', download=True))
    if folder := folders.get(str(i+1)):
        downloads.append(link(folder,'Студенческие материалы на Google Диске'))
    practice += '<ul class="reading-list">'+''.join('<li>'+item+'</li>' for item in downloads)+'</ul>'
    parts.append(guided_practice(topic['slug']))
    if extra_practice:
        exercises = subsection_index([(item['id'], item['title']) for item in extra_practice], 'Задачи')
        for item in extra_practice:
            exercises += f'<h3 id="{e(item["id"])}">{e(item["title"])}</h3>'+p(item['question'])
            exercises += reveal('Открыть подсказку', p(item['hint']))
            exercises += reveal('Сверить результат', p(item['answer']))
        parts.append(section('extra-practice', 'Задачи для тренировки', exercises))
    parts.append(section('practice','Практика и файлы занятия',practice))
    hw = guide['homework']
    tasks = ''.join('<li><strong>'+e(item['title'])+'</strong>'+p(item['text'])+(p(item['rubric']) if item['rubric'] else '')+'</li>' for item in hw['tasks'])
    starter = code(hw['starter']) if 'starter' in hw else ''
    homework = p(hw['intro'])+starter+f'<p><strong>Максимум {hw.get("points",10)} баллов.</strong></p><ol class="exercise">'+tasks+'</ol>'+p(hw['submit'])
    if optional := hw.get('optional'):
        homework += '<h3>'+e(optional['title'])+'</h3>'+p(optional['text'])+p(optional['rubric'])
    homework += '<div class="actions">'+link(COLAB+topic['homework_notebook'],'Решать домашнюю работу в Colab','btn primary')+link('../notebooks/'+topic['homework_notebook'],'Скачать тетрадь для сдачи','btn',download=True)+'</div>'
    homework += '<p>'+link(handouts+'homework.md','Скачать условия и критерии',download=True)+'</p>'
    parts.extend([section('homework','Домашняя работа',homework),reading_rec(topic['slug']),lesson_pager(i),'</article></div>'])
    return page(topic['title'],''.join(parts),active='lesson',depth='../',description=topic['summary'])


def reading_page(topic, previous):
    name = topic['title']
    notebook = topic['slug']+'.ipynb'
    previous_title = previous.get('catalog_title', previous['title'])
    previous_link = link(previous['slug']+'.html', 'Повторить · '+previous_title)
    entries = [(chapter['id'], chapter['title']) for chapter in topic['chapters']]
    navigation = entries+[('guided-practice','Интерактивная практика'),('exercise', 'Самопроверка'), ('sources', 'Что читать дальше')]
    if topic.get('materials'):
        navigation.insert(0, ('materials', 'Материалы занятия'))
    if continuation := reading.get(topic['slug']):
        navigation.append(('next-reading', continuation.get('label', 'Самостоятельное чтение')))
    first = entries[0][0]
    label = topic.get('label', 'Самостоятельное чтение')
    body = (f'<header class="lesson-head"><div class="eyebrow">{link("index.html", "Программа")}'
            f' &nbsp;/&nbsp; {e(label)}</div><h1>{e(name)}</h1>'
            f'<p class="intro">{e(topic["summary"])}</p><div class="actions">'
            +link('#'+first, 'Начать читать', 'btn primary')+link('#guided-practice','Решить задачу','lesson-text-link')+link(COLAB+notebook, 'Открыть в Colab', 'btn')
            +link('../notebooks/'+notebook, 'Скачать блокнот', 'btn', download=True)+'</div></header>'
            '<div class="layout">'+section_menu(navigation, reader=True)+'<article class="reading">')
    body += p(topic['opening'])+'<p class="transition-back">'+previous_link+'</p>'
    if materials := topic.get('materials'):
        links = ''.join('<li>'+link(item['url'],item['title'],download=item.get('download',False))+'</li>' for item in materials)
        body += section('materials', 'Материалы занятия', '<ul class="reading-list">'+links+'</ul>')
    if dataset := topic.get('dataset'):
        body += '<p>'+link('../data/'+dataset, 'Скачать '+dataset, download=True)+'</p>'
    body += p('Запускайте ячейки сверху вниз. В следующих примерах используются данные из предыдущих.')
    body += subsection_index(entries, 'Главы для чтения')
    for chapter in topic['chapters']:
        content = ''.join(p(paragraph) for paragraph in chapter['paragraphs'])
        content += example_body(chapter, series='reading', dataset=topic.get('dataset'))
        content += ('<div class="checkpoint">'+p(chapter['question'])
                    +reveal('Сверить рассуждение', p(chapter['answer']))+'</div>')
        body += section(chapter['id'], chapter['title'], content)
    exercise = topic['exercise']
    body += guided_practice(topic['slug'])
    body += section('exercise', 'Попробуйте самостоятельно',
                    p(exercise['question'])+reveal('Сверить результат', p(exercise['answer'])))
    sources = ''.join('<li>'+link(url, title)+'<span>'+prose(note)+'</span></li>'
                      for title, url, note in topic['references'])
    body += section('sources', 'Что читать дальше', f'<ul class="reading-list">{sources}</ul>')
    body += reading_rec(topic['slug'])
    body += ('<nav class="pager" aria-label="Между занятиями">'+previous_link+
             link('index.html', 'К программе')+'</nav></article></div>')
    return page(name, body, active='lesson', depth='../', description=topic['summary'])


def reading_targets(topic):
    yield "guided-practice", read("guided_practice")[topic["slug"]]["title"], "интерактивная практика задача"
    if topic.get('materials'):
        yield 'materials', 'Материалы занятия', 'презентация Google Drive 3D'
    for chapter in topic['chapters']:
        yield chapter['id'], chapter['title'], chapter['lead']+' '+identifiers(chapter['code'])
    yield 'exercise', 'Попробуйте самостоятельно', 'самопроверка упражнения'
    yield 'sources', 'Что читать дальше', 'книги источники документация'


def reading_notebook(topic):
    content = [('markdown', f"# {topic['title']}\n\n{topic['opening']}\n\nВыполняйте ячейки по порядку.")]
    for chapter in topic['chapters']:
        paragraphs = '\n\n'.join(chapter['paragraphs'])
        content += [
            ('markdown', f"## {chapter['title']}\n\n{paragraphs}\n\n{chapter['lead']}"),
            ('code', chapter['code']),
            ('markdown', f"**Ожидаемый вывод**\n\n```text\n{chapter['output']}\n```\n\n{chapter['explain']}\n\n"
                         f"**Вопрос.** {chapter['question']}\n\n{chapter['answer']}"),
        ]
    exercise = topic['exercise']
    references = '\n'.join(f'- [{title}]({url})' for title, url, _ in topic['references'])
    content += [('markdown', f"## Самопроверка\n\n{exercise['question']}"),
                ('code', '# Ваше решение'),
                ('markdown', f"**Контроль.** {exercise['answer']}\n\n## Что читать дальше\n\n{references}")]
    if extension := topic.get('colab_extension'):
        content.append(('markdown', extension['intro']))
        content.extend(('code', source) for source in extension['cells'])
    cells = []
    for number, (kind, source) in enumerate(content):
        cell = dict(cell_type=kind, id=f'reading-{number}', metadata={}, source=source.splitlines(keepends=True))
        if kind == 'code':
            cell.update(outputs=[], execution_count=None)
        cells.append(cell)
    notebook = dict(cells=cells, metadata={'kernelspec': {'display_name': 'Python 3', 'language': 'python', 'name': 'python3'},
                                          'language_info': {'name': 'python'}},
                    nbformat=4, nbformat_minor=5)
    (BASE/'notebooks'/(topic['slug']+'.ipynb')).write_text(json.dumps(notebook, ensure_ascii=False, indent=1)+'\n', encoding='utf-8')


def book_card(book, heading):
    url, title = book['url'], book['title']
    cover = ''
    if book['cover']:
        cover = (f'<a href="{e(url)}"><img src="{e(book["cover"])}" loading="lazy" '
                 f'referrerpolicy="no-referrer" alt="Обложка книги {e(title)}"></a>')
    actions = link(url, 'Открыть книгу', 'book-link')
    if pdf := book.get('pdf'):
        actions = ('<div class="book-actions">'+link(pdf, 'Открыть PDF', 'book-link')+
                   link(url, 'Страница книги', 'book-link')+'</div>')
    license_note = ''
    if license_info := book.get('license'):
        license_note = '<p class="credit">Лицензия PDF · '+link(license_info['url'], license_info['label'])+'</p>'
    return (f'<article class="book" id="{e(book["id"])}">{cover}'
            f'<div class="smallcap">{e(book["language"])}</div>'
            f'<{heading}>{link(url, title)}</{heading}><div class="author">{e(book["author"])}</div>'
            +p(book['guide'])+actions+license_note
            +reveal('Главы и вопросы для чтения', chapter_links([(book, ch) for ch in book['chapters']]))
            +'</article>')


def library():
    core = [book for book in books if book.get('shelf') != 'ai']
    ai = [book for book in books if book.get('shelf') == 'ai']
    ai_title = 'ИИ, NLP и глубокое обучение'
    shortcuts = ''.join(link('#'+book['id'], book['title']) for book in core)
    body = ('<header class="library-head"><div class="eyebrow">'+link('index.html','Data Science')+
            ' &nbsp;/&nbsp; Материалы курса</div><h1>Книжная полка</h1>'
            '<p class="intro">Книги по Python, анализу данных и искусственному интеллекту. '
            'В карточках есть главы для первого чтения и вопросы для самопроверки.</p></header>'
            '<nav aria-label="Книжная полка" class="shelf-nav">'+
            link('#'+core[0]['id'], 'Начать с основ Python', 'btn primary')+
            link('#ai-reading', ai_title, 'lesson-text-link')+
            '<details><summary>Книги по названию</summary><div class="chapter-nav">'+shortcuts+'</div></details></nav>'
            '<div class="bookgrid">'+''.join(book_card(book, 'h2') for book in core)+'</div>'
            '<section id="ai-reading" class="ai-shelf" aria-labelledby="ai-title">'
            f'<h2 id="ai-title">{ai_title}</h2>'
            '<p class="intro">Для самостоятельного чтения после основ Python и анализа данных.</p>'
            '<div class="bookgrid ai-bookgrid">'+''.join(book_card(book, 'h3') for book in ai)+'</div></section>'
            '<section class="home-book"><h2>Математическая полка</h2>'+
            p('Для самостоятельного чтения преподаватель собрал книги по матрицам, векторам и математическому анализу на русском и английском.')+
            link('materials.html#math','Открыть книги по математике','small-link')+'</section>')
    return page('Книжная полка', body, active='books')


GROUP_NOTEBOOK = 'https://drive.google.com/file/d/1xGwjMlmdmzJSehuUw6RHOLraQpyXxytF/view?usp=sharing'

def resource_links(items):
    return '<ul class="reading-list resource-list">'+''.join('<li>'+link(r['url'],r['title'])+'<span>'+prose(r['note'])+'</span></li>' for r in items)+'</ul>'

def materials():
    body='<header class="library-head"><div class="eyebrow">Для участников группы</div><h1>Материалы группы</h1><p class="intro">Здесь преподаватель делится папками встреч и дополнительными упражнениями. Если вы учитесь самостоятельно, все основные задания есть в программе курса.</p></header>'
    side = section_menu([('group-drive','Папки занятий'), *((g['id'],g['title']) for g in resources)])
    folder_links=''.join('<li>'+link(url,f'Занятие {key} · '+course[int(key)-1]['title'])+'</li>' for key,url in folders.items())
    drive_section=section('group-drive','Папки занятий',p('Здесь собраны папки, которыми преподаватель поделился в чате. Если папки вашего занятия ещё нет или Диск просит доступ, откройте блокнот через программу курса.')+link(CATALOG, 'Найти занятие в программе', 'btn primary')+' '+link(DRIVE,'Общая папка на Google Диске','btn')+'<ul class="folders">'+folder_links+'</ul>'+link(GROUP_NOTEBOOK,'Открыть блокнот вводной практики по Python'))
    blocks=''.join(section(g['id'],g['title'],p(g['intro'])+resource_links(g['items'])) for g in resources)
    return page('Материалы группы',body+'<div class="layout">'+side+'<article class="reading">'+drive_section+blocks+'</article></div>', active='materials')

def book_text(item):
    attribution=link(item['source'],item['author']+' · '+item['book'])+' · '+link(item['license_url'],item['license'])
    return ('<div class="book-excerpt"><div class="smallcap">Перевод для курса</div><h3>'+e(item['title'])+'</h3><blockquote>'+p(item['translation'])+'</blockquote><p class="credit">Оригинал и перевод этого отрывка · '+attribution+'</p>'+reveal('Прочитать английский оригинал','<div lang="en">'+''.join(p(t) for t in item['original'])+'</div>')+'</div><h3>Как это проверить</h3>'+p(item['note']))

def workshop(num,topic):
    lab=labs[str(num)]
    body=p(lab['brief'])+'<div class="notes"><strong>Исходные данные</strong>'+p(lab['inputs'])+'</div>'+link(COLAB+topic['slug']+'-workshop.ipynb','Запустить лабораторию в Colab','btn primary')
    body += subsection_index([(f'lab-step-{k}', step['question']) for k, step in enumerate(lab['steps'], 1)], 'Порядок работы')
    for k,step in enumerate(lab['steps'],1):
        body+=f'<h3 id="lab-step-{k}">Шаг '+str(k)+'. '+e(step['question'])+'</h3>'+code(step['code'], series='workshop')+reveal('Проверить результат','<pre class="out">'+e(step['output'])+'</pre>'+p(step['why']))
    bug=lab['mistake']
    return body+'<h3>Программа выполняется. Где ошибка в выводе?</h3>'+code(bug['code'], series='workshop')+reveal('Разобрать ошибку','<pre class="out">'+e(bug['output'])+'</pre>'+p(bug['why']))+'<div class="checkpoint"><strong>Измените задачу</strong>'+p(lab['transfer'])+reveal('Сверить свой результат',p(lab['check']))+'</div>'

def lab_notebook(i,topic):
    lab=labs[str(i+1)]
    cells=[]
    def add(kind,source):
        c=dict(cell_type=kind,id='workshop-'+str(len(cells)),metadata={},source=source.splitlines(keepends=True))
        if kind=='code':c.update(outputs=[],execution_count=None)
        cells.append(c)
    add('markdown','# '+lab['title']+'\n\n'+lab['brief']+'\n\n'+lab['inputs']+'\n\nВыполняйте ячейки по порядку. Перед запуском попробуйте предсказать вывод.')
    for k,step in enumerate(lab['steps'],1):
        add('markdown',f"## Шаг {k}. "+step['question'])
        add('code',step['code'])
        add('markdown','**Обсуждение.** '+step['why'])
    add('markdown','## Поиск логической ошибки\nПочему результат может ввести в заблуждение?')
    add('code',lab['mistake']['code'])
    add('markdown',lab['mistake']['why']+'\n\n## Измените задачу\n'+lab['transfer'])
    add('code','# Ваше решение')
    add('markdown','Для проверки: '+lab['check'])
    doc=dict(cells=cells,metadata={'kernelspec':{'display_name':'Python 3','language':'python','name':'python3'},'language_info':{'name':'python'}},nbformat=4,nbformat_minor=5)
    (BASE/'notebooks'/(topic['slug']+'-workshop.ipynb')).write_text(json.dumps(doc,ensure_ascii=False,indent=1)+'\n',encoding='utf-8')

def main():
    assert sum('reader' not in topic for topic in course)==len(walks)==len(primers)==len(cases)
    (BASE/'lessons').mkdir(exist_ok=True)
    topics = [*course, *reading.values()]
    topics_by_slug = {topic['slug']: topic for topic in topics}
    if len(topics_by_slug) != len(topics):
        raise ValueError("Course and reading slugs must be unique")
    targets = {topic['slug']: list(search_targets(i, topic)) for i, topic in enumerate(course)}
    targets.update({topic['slug']: list(reading_targets(topic)) for topic in reading.values()})
    pages = {
        'index.html': home(course, reading),
        CATALOG: catalog(course, targets, reading),
        'materials.html': materials(),
        'books.html': library(),
    }
    for i, topic in enumerate(course):
        if 'reader' in topic:
            pages[lesson_url(i)] = prepared_lesson(i, topic)
        else:
            lab_notebook(i, topic)
            pages[lesson_url(i)] = lesson(i, topic)
    for previous, topic in reading.items():
        pages[f"lessons/{topic['slug']}.html"] = reading_page(topic, topics_by_slug[previous])
        reading_notebook(topic)

    # A shared version keeps navigation from mixing different cached editions of the header.
    version = sha256('\0'.join(pages.values()).encode('utf-8')).hexdigest()[:12]
    page_link = re.compile(r'( (?:href|data-moved-to)="(?:[\w.-]+/)*[\w.-]+\.html)(?=["#])')
    for path, html in pages.items():
        html = page_link.sub(rf'\g<1>?v={version}', html)
        (BASE / path).write_text(html, encoding='utf-8')

if __name__ == '__main__':
    main()
