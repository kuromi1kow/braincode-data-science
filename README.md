# Data Science · Tech Orda / BrainCode

[Сайт курса](https://kuromi1kow.github.io/braincode-data-science/) · [Программа занятий](https://kuromi1kow.github.io/braincode-data-science/lessons/index.html) · [Книжная полка](https://kuromi1kow.github.io/braincode-data-science/books.html) · [Папка преподавателя на Google Диске](https://drive.google.com/drive/folders/1K83MMSPBBTlHrZSS0A0OPjuO8QI8KvS7)

Материалы для студентов Assylkhan Geniyat. Программа из 21 занятия охватывает основы Data Science и Python, массивы NumPy, таблицы pandas, очистку данных, визуализацию, SQL, разведочный анализ данных, линейную алгебру, статистику и теорию вероятностей. В каждом уроке есть разбор, исполняемые примеры, практика, домашнее задание и чтение.

## Для преподавателя

Ссылку на любое занятие или раздел страницы можно отправить группе. В каждом занятии основной блокнот открывается прямо в Google Colab. Для локального запуска нужен Jupyter с ядром Python 3. Для занятий 9 и 10 понадобятся NumPy и pandas соответственно. Файл данных для упражнения с выручкой находится в `data/sales.csv`.

[Домашняя работа по NumPy](https://kuromi1kow.github.io/braincode-data-science/lessons/09-numpy.html#numpy-homework) содержит 100 упражнений из [русской редакции Александра Соколова](https://github.com/alex-sokolov2011/100_Numpy_exercises_Rus_ver) по [сборнику Nicolas P. Rougier](https://github.com/rougier/numpy-100). Тетрадь `notebooks/09-numpy-100.ipynb` включает условия, пустые ячейки для ответов и обе лицензии MIT.

[Занятие 10 · pandas](https://kuromi1kow.github.io/braincode-data-science/lessons/10-pandas.html) включает файл `data/orders.csv`, основной блокнот, лабораторию по объединению таблиц и отдельную тетрадь для [домашней работы](https://kuromi1kow.github.io/braincode-data-science/lessons/10-pandas.html#homework). Студенты сдают заполненный блокнот и `city_report.csv`.

## Обновление сайта

Продолжения для самостоятельного чтения в программе хранятся в `src/reading.json`. Ключ записи указывает, после какой лекции показать материал. Из каждого продолжения сборка создаёт отдельную страницу с оглавлением и блокнот Colab из тех же примеров.

Занятия 11 и 12 на неделю 30 ноября — 6 декабря 2026 года используют готовые студенческие презентации. Каждую лекцию можно прочесть целиком на сайте. Условия двух домашних работ, критерии и ссылки на практику находятся на страницах [«Очистка данных в pandas»](https://kuromi1kow.github.io/braincode-data-science/lessons/11-data-cleaning.html) и [«Визуализация данных»](https://kuromi1kow.github.io/braincode-data-science/lessons/12-data-visualization.html). Для локальной практики понадобятся pandas, NumPy и Matplotlib.

Материалы этих двух лекций лежат в `handouts/`, тексты разбора и ссылки на книги — в `src/lectures/`. При сборке сайта примеры A1–A13 и B1–B9 берутся непосредственно из студенческих блокнотов. Учебные CSV лежат в `data/`, четыре графика занятия 12 — в `assets/lectures/`.

На неделе 7–13 декабря 2026 года [занятие 13](lessons/13-sql-basics.html) разбирает выборки и агрегацию, а [занятие 14](lessons/14-sql-joins-windows.html) — соединения и оконные функции. Примеры можно выполнить на сайте и в Colab. Первая ячейка каждого блокнота создаёт учебную базу SQLite в памяти.

На неделе 14–20 декабря [занятие 15](lessons/15-sql-window-functions.html) разбирает календарные окна, сравнение соседних записей и ранжирование в SQLite. [Занятие 16](lessons/16-exploratory-data-analysis.html) посвящено проверке данных, графикам и сравнению районов на примере доставок. Исходные данные встроены в блокноты.

На неделе 21–27 декабря [занятие 17](lessons/17-linear-algebra-vectors.html) разбирает векторы, скалярное произведение, нормы и масштабирование признаков. [Занятие 18](lessons/18-matrices-linear-predictions.html) посвящено матрицам, первым линейным прогнозам, оценке ошибок и подбору весов в NumPy.

[Эмбеддинги и семантический поиск](lessons/embeddings-semantic-search.html) — дополнительный материал после занятия 17 по вебинару Datanomix Academy. Примеры используют сохранённые векторы multilingual-e5-small из `data/embeddings-e5.json`. В блокноте есть дополнительная ячейка для получения новых эмбеддингов в Colab.

В программе можно найти отдельный пример по названию метода или метке ячейки, например `drop_duplicates` или `B8`. Поиск собирается из заголовков и примеров курса. На главной и в программе появляется ссылка на последнее место чтения, сохранённое в этом браузере. Для практики на странице `lesson_labs.py` читает те же `cafe_dirty.csv` и `cafe_clean.csv`, с которыми студенты работают в Colab.

Тексты и книжные ссылки находятся в `src/`, ученические блокноты — в `notebooks/`. Общая навигация, адрес Google Диска и каталог описаны в `course_ui.py`. Ссылки на Colab формирует `build.py`. Изменив материалы, пересоберите страницы из корня репозитория и проверьте их локально.

```sh
python3 build.py
python3 -m unittest discover -s tests
python3 -m http.server 8000
```

Откройте http://localhost:8000/. GitHub Pages публикует готовые HTML и CSS из корня ветки `main`. Каталог собирается из `src/course.json`: поле `module` задаёт раздел, `summary` — описание, `keywords` — дополнительные слова для поиска. Для нового занятия добавьте его материалы и сохраните пересобранные HTML вместе с исходниками.

## Иллюстрации и шрифты

Две иллюстрации созданы специально для курса с помощью ImageGen. Предпросмотры обложек на странице книг загружаются с авторских сайтов. Для чтения используется Inter, для заголовков — Rubik. Файлы WOFF2 с кириллицей и латиницей и лицензии SIL Open Font License лежат в `assets/fonts/`.

## Чтение внутри уроков

[Материалы группы](https://kuromi1kow.github.io/braincode-data-science/materials.html) связывают папки занятий, настройку среды, видео, упражнения и дополнительное чтение. Для каждого урока сайт хранит главы в `src/chapters.json`, практикум в `src/labs.json` и фрагмент открытого издания в `src/excerpts.json`. Сборка обновляет блокноты лабораторий вместе с HTML.

Встроенные переводы отрывков подготовлены для курса. Фрагменты и их переводы из книги [Swaroop Chitlur, A Byte of Python](https://python.swaroopch.com/) распространяются на условиях [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Английский текст взят из [редакции 84f4dd8 в репозитории автора](https://github.com/swaroopch/byte-of-python/tree/84f4dd8d6f09836fa58226eaafe922b8a7baabc6), оформление адаптировано для HTML. Фрагмент и перевод из [Scientific Python Lectures, The NumPy array object](https://lectures.scientific-python.org/intro/numpy/array_object.html#copies-and-views) распространяются по [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Авторство принадлежит Scientific Python developers. На страницах отдельно обозначены перевод, оригинал и комментарий курса.

Для занятия о pandas переведено одно предложение из [Software Carpentry, Plotting and Programming in Python](https://swcarpentry.github.io/python-novice-gapminder/07-reading-tabular.html). Оригинал и перевод доступны по [CC BY 4.0](https://swcarpentry.github.io/python-novice-gapminder/LICENSE.html).

В занятиях 11 и 12 примеры кафе сопровождают чтение глав 7 и 9 Уэса Маккинни и глав 6 и 7 Клауса Вильке. Две короткие цитаты и переводы подписаны на страницах уроков. Источники — [The Turing Way Community, Data Cleaning](https://book.the-turing-way.org/reproducible-research/rdm/rdm-cleaning/) и [Nicolas Rougier, Mike Müller, Gaël Varoquaux, Matplotlib: plotting](https://lectures.scientific-python.org/intro/matplotlib/index.html#figures-subplots-axes-and-ticks), обе по [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
