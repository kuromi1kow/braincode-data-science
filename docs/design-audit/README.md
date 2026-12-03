# BrainCode design audit

**3 December 2026 · Tech Orda / BrainCode · Russian-language Data Science course**

A new learner could identify the subject on the published homepage, but the main button sent them to a syllabus that promoted lessons 11 and 12. The first lesson then offered Colab before it showed what to do there. The revision gives the learner a complete first task on the site. From the homepage, choose **«Начать занятие 1»**, open the first example, predict two lines of output and reveal the answer. Colab and a downloadable notebook are available when the learner wants to run the same code.

| Published homepage | Revised homepage |
| --- | --- |
| ![Published homepage with syllabus and weekly schedule actions](assets/before-desktop-home.jpg) | ![Revised homepage with the first lesson and an example from the course](assets/after-desktop-home.jpg) |

## Course-wide practice and figure inspection

A learner can now open **Решить задачу** in any of the 12 numbered lessons or four independent readings. Each activity poses two related problems. For example, in lesson 12 the learner fills one histogram bin with café receipts, then works out the new height after two bins merge. The second question checks whether the idea transfers. [Try the receipt exercise](../../lessons/12-data-visualization.html#guided-practice) · [Desktop](assets/course-practice-desktop.jpg) · [Phone](assets/course-practice-phone.jpg)

| Issue | Harm and priority | Applied fix and acceptance evidence |
| --- | --- | --- |
| Most Python examples offered only Copy, including a histogram that referenced earlier cells | P1 · conversion, trust | All 146 existing examples now run in place, with another 32 runnable explanations for the new exercises. A learner can run the histogram first. The worker prepares its series, loads the real CSV, and draws four bars with heights 1, 4, 2, 1. Figures and output files come from the executed code. [Actual Matplotlib output](assets/course-python-plot.jpg) |
| A full-size calendar chart took learners out of the lesson | P1 · conversion | The figure opens in a native dialog with a visible close button. Escape and browser Back also dismiss it. The selected data, position and keyboard focus return to the lesson. [Calendar viewer](assets/course-calendar-viewer.jpg) · [Phone](assets/course-calendar-phone.jpg) |
| Inspecting a bin required finding a control below the plot | P2 · understanding | Hover reads the mark directly. Click or tap to pin a reference, then inspect another mark to see the signed difference. Keyboard users can use arrows and Enter or use the labeled selector and button. Moving from the four-receipt bin to the two-receipt bin shows a difference of −2. [Pinned comparison](assets/course-histogram-inspect.jpg) |
| Later figures were presented as images, including examples meant to teach scale and uncertainty | P2 · understanding, trust | All nine original chart assets, used in ten places, now have chart-specific controls or receipt inspection. The additional period-filtered chart shares that interaction. The NumPy diagram lets the learner inspect the addends of each row or column. A missing date, a confirmed zero and a pending order have distinct labels. [Axis comparison](assets/course-axis-comparison.jpg) · [Pending orders](assets/course-eda-confirmed.jpg) · [NumPy axes](assets/course-numpy-inspect.jpg) |
| Reading a worked answer asked little of the learner | P2 · understanding, conversion | Sixteen two-stage activities let learners build a sequence, choose rows or cells, or predict a number. Incorrect answers give a clue, solved rounds explain the result and each round has an editable Python verification. [Sequence on a phone](assets/course-sequence-phone.jpg) |

**Verification.** The browser suite ran 178 default examples: 146 original examples and 32 new exercise solutions. All 32 practice rounds accepted the intended answer after an incorrect attempt. The runs rendered nine Matplotlib figures and generated four files. In a separate export check the histogram downloaded as a valid 14,035-byte PNG. Real mouse movement exercised all eleven chart placements. A phone tap pinned a histogram bin and showed a −2-order difference for the next bin. The seven repository tests passed. All 1,174 local references and 734 fragments resolved across 20 pages. [Repeatable browser checks](../../tests/browser/course.cjs) · [Release audit skill](../../.agents/skills/release-design-audit/SKILL.md)

**Independent design review.** Gemini 4 Neon High proposed pin-to-compare and exercises that ask for a prediction before a learner changes one condition. It scored the first course-wide implementation **8.7/10**. After we added an anchored readout and PNG download to Python figures and a horizontal reference line to pinned charts, it scored the final design **9.1/10**. Gemini inspected the screenshots and considered the supplied test results. We ran the browser tests separately. [Python result](assets/course-python-plot.jpg) · [Chart comparison](assets/course-histogram-inspect.jpg) · [Phone theme control](assets/course-home-dark-phone.jpg) · [Phone sequence exercise](assets/course-sequence-phone.jpg)

The measurements below describe a software walkthrough. A first run of Python needs network access to load the interpreter and its packages. The guided practice works without those downloads. We have no measured learner completion rate or learning gain.

## Earlier interactive release

The [first design PR](https://github.com/kuromi1kow/braincode-data-science/pull/1) established the first-lesson route. This follow-up lets a learner edit and run the example on the page. It also turns the café figures into views of the eight orders in the course CSV. The baseline findings and first-revision captures below remain the historical review.

| Learner task | Finding and change | Browser evidence |
| --- | --- | --- |
| Make and check a prediction | **P1 · conversion, understanding · fixed.** The static reveal could only explain the original expression. All 12 numbered lessons now offer a runnable cell. Optional prediction fields in the first walkthrough of lessons 1–10 compare the learner’s answer with actual output. A mismatch identifies the first differing output line and displays both values. | [Edited expression, expected 20, actual 30](assets/interactive-prediction-desktop.jpg) · [First run on mobile](assets/interactive-run-mobile.jpg) · [pandas editor](assets/interactive-pandas-desktop.jpg) |
| Explain an unusual data point | **P2 · trust, understanding · fixed.** The original chart displayed the peak without showing its receipts. The homepage and lesson 12 now let learners inspect individual days. On 25 November, tea contributed 700 ₸ and coffee contributed 1,500 ₸. Excluding C06 drops that day from 2,200 ₸ to 700 ₸. The dashed original and solid scenario share an axis starting at zero. | [First visit](assets/interactive-home.jpg) · [Without C06](assets/interactive-cafe-desktop.jpg) · [Dark theme](assets/interactive-cafe-dark.jpg) |
| Interpret the distribution | **P2 · understanding · fixed.** A scatter point can hide two receipts. All four principal lesson-12 charts accept point selection or a keyboard-operated selector. The scatter now marks coincident receipts with ×2. Selecting it exposes C01 and C08, each for 1,000 ₸. Histogram bins expose the receipts they contain. | [Selected overlapping point](assets/interactive-scatter-mobile.jpg) · [Source CSV](../../data/cafe_clean.csv) |
| Browse the curriculum on a phone | **P2 · conversion · fixed.** Topic filters displaced the second lesson and a sticky contents bar could obscure reading headings. Topic filters now open on request on mobile. The syllabus distinguishes 12 lessons from four readings. The phone outline is in normal document flow and section-end links reopen it. In the returning-learner test at 354 × 767 CSS px, the first two lesson titles began at 506 and 673 px. | [Mobile syllabus](assets/interactive-syllabus-mobile.jpg) · [Mobile lesson](assets/interactive-run-mobile.jpg) |
| Follow a change without losing position | **P3 · understanding · fixed.** In the revenue lab, values update immediately while bars move over 200 ms on their existing shared scale. The answer output fades in over 160 ms and theme icons crossfade over 130 ms. All three animations are opt-in through the browser’s no-preference motion query. | [Revenue lab](../../lessons/12-data-visualization.html#revenue-by-day) |

**Execution checks.** The final local build executed all 33 default cells through their browser buttons. The 31 walkthroughs matched their authored output, including NumPy and pandas. The two advanced cells read the real dirty and clean CSVs and returned two rows for C03 and 2,200 ₸ for the selected day. Separate checks covered matched and mismatched predictions, division by zero, stopping a run, the five-second execution limit and running again. A run without a trailing newline was checked during refinement. The worker loads Pyodide on the first Run. Packages load in the exercises that use them. Network access is required on a cold start. A simulated runtime outage showed recovery text. With course JavaScript blocked, the original chart, code, answer disclosure and notebook links remained available. A nested-path preview also ran the CSV example successfully. [Pyodide worker documentation](https://pyodide.org/en/stable/usage/webworker.html)

**Scope of the earlier release.** At that point multi-cell notebooks, assignments and plotting scripts with shared setup still opened in Colab or Jupyter. Five repository tests passed. The link checker found all 1,096 local references and 686 fragments across 20 pages. These checks establish behavior in the tested browser. Learner comprehension and completion rates require observation with actual students.

**Design consultation.** Before implementation, Gemini 4 Neon High suggested prediction-to-output comparison, a linked café receipt ledger, and a step-by-step replay of a pandas transformation. The first two are in this revision. Replaying filter → group → plot is a recommendation for instructor review. The first screenshot review scored 8.4/10 and prompted clearer mismatch feedback, line numbers on longer cells, visible multiplicity on the scatter chart and a mobile contents revision. Gemini scored the final eight-screenshot review **8.5/10**. It credited the fixed-scale comparison, visible overlapping orders and expected-versus-actual feedback. Its leading follow-up was syntax highlighting and easier touch editing for longer pandas cells. Observe beginners using those cells before expanding the editor. The score is a model review of images and reported checks.

### Final entry screenshots

All 20 routes were captured again at desktop and phone sizes in the built-in browser after the interaction changes. Detailed state captures are linked in the findings above.

| Route | Desktop | Phone |
| --- | --- | --- |
| Homepage | [Desktop](assets/interactive-routes/desktop-home.jpg) | [Phone](assets/interactive-routes/mobile-home.jpg) |
| Syllabus | [Desktop](assets/interactive-routes/desktop-syllabus.jpg) | [Phone](assets/interactive-routes/mobile-syllabus.jpg) |
| Books | [Desktop](assets/interactive-routes/desktop-books.jpg) | [Phone](assets/interactive-routes/mobile-books.jpg) |
| Materials | [Desktop](assets/interactive-routes/desktop-materials.jpg) | [Phone](assets/interactive-routes/mobile-materials.jpg) |
| 01-course-setup | [Desktop](assets/interactive-routes/desktop-01-course-setup.jpg) | [Phone](assets/interactive-routes/mobile-01-course-setup.jpg) |
| 02-python-types | [Desktop](assets/interactive-routes/desktop-02-python-types.jpg) | [Phone](assets/interactive-routes/mobile-02-python-types.jpg) |
| 03-conditions | [Desktop](assets/interactive-routes/desktop-03-conditions.jpg) | [Phone](assets/interactive-routes/mobile-03-conditions.jpg) |
| 04-loops | [Desktop](assets/interactive-routes/desktop-04-loops.jpg) | [Phone](assets/interactive-routes/mobile-04-loops.jpg) |
| 05-functions-scope | [Desktop](assets/interactive-routes/desktop-05-functions-scope.jpg) | [Phone](assets/interactive-routes/mobile-05-functions-scope.jpg) |
| 06-data-structures | [Desktop](assets/interactive-routes/desktop-06-data-structures.jpg) | [Phone](assets/interactive-routes/mobile-06-data-structures.jpg) |
| 07-oop | [Desktop](assets/interactive-routes/desktop-07-oop.jpg) | [Phone](assets/interactive-routes/mobile-07-oop.jpg) |
| 08-files-errors | [Desktop](assets/interactive-routes/desktop-08-files-errors.jpg) | [Phone](assets/interactive-routes/mobile-08-files-errors.jpg) |
| 09-numpy | [Desktop](assets/interactive-routes/desktop-09-numpy.jpg) | [Phone](assets/interactive-routes/mobile-09-numpy.jpg) |
| 10-pandas | [Desktop](assets/interactive-routes/desktop-10-pandas.jpg) | [Phone](assets/interactive-routes/mobile-10-pandas.jpg) |
| 11-data-cleaning | [Desktop](assets/interactive-routes/desktop-11-data-cleaning.jpg) | [Phone](assets/interactive-routes/mobile-11-data-cleaning.jpg) |
| 12-data-visualization | [Desktop](assets/interactive-routes/desktop-12-data-visualization.jpg) | [Phone](assets/interactive-routes/mobile-12-data-visualization.jpg) |
| eda-cafe | [Desktop](assets/interactive-routes/desktop-eda-cafe.jpg) | [Phone](assets/interactive-routes/mobile-eda-cafe.jpg) |
| numpy-2 | [Desktop](assets/interactive-routes/desktop-numpy-2.jpg) | [Phone](assets/interactive-routes/mobile-numpy-2.jpg) |
| pandas-3 | [Desktop](assets/interactive-routes/desktop-pandas-3.jpg) | [Phone](assets/interactive-routes/mobile-pandas-3.jpg) |
| visualization-2 | [Desktop](assets/interactive-routes/desktop-visualization-2.jpg) | [Phone](assets/interactive-routes/mobile-visualization-2.jpg) |

## Evidence and scope

The baseline is the successful [Pages deployment](https://github.com/kuromi1kow/braincode-data-science/deployments) of [commit b957bf6](https://github.com/kuromi1kow/braincode-data-science/commit/b957bf623a81e49b47deb40b3641f3568fd76d97). The published entry HTML matched that checkout byte for byte. The review used the actual Python-generated site served over local HTTP. All 20 published HTML routes have before-and-after screenshots from the Codex in-app browser. The matched entry viewports are 1,309 × 818 and 354 × 767 CSS pixels. Additional screenshots show interaction states. The course includes 12 numbered lessons and four independent readings. Linked notebooks, books and Google Drive folders are destinations beyond those 20 routes.

**Conversion** means reaching an exercise and checking a result. Opening a notebook is a separate milestone. These rankings estimate friction from observed tasks. Learner completion rates, time on task, full keyboard or screen-reader coverage, and external account permissions would need separate measurement.

## What a learner can do

| Step | Observed result | Evidence |
| --- | --- | --- |
| 1. Decide whether to start | The new home names the language, course length and author, and shows an actual chart from lesson 12. The first button leads to lesson one. | [Mobile home](assets/after-mobile-home.jpg) |
| 2. Find a lesson | On a 767 px-high phone viewport the original lesson-one list entry started about 1,105 px from the top. The revised syllabus offers the same lesson at about 367 px, before the cohort schedule. | [Original syllabus](assets/before-mobile-syllabus.jpg) · [Revised syllabus](assets/after-mobile-syllabus.jpg) |
| 3. Try an example | The first lesson jumps directly to two Python statements. The learner is asked to predict the text and number. The answer disclosure shows «Заказы за день» and 20. Running the first code cell from the matching notebook locally reproduced both lines. | [Prompt](assets/after-mobile-predict.jpg) · [Answer](assets/after-mobile-answer.jpg) |
| 4. Continue in a notebook | The link after the answer opened Google Colab with the correct notebook, 01-course-setup.ipynb. A local Jupyter download is available in the same disclosure. Verification stopped at the hosted notebook opening. | [First lesson](assets/after-mobile-01-course-setup.jpg) · [Notebook](../../notebooks/01-course-setup.ipynb) |
| 5. Find a specific operation or resume | Searching for `drop_duplicates` returned three materials. An unmatched term showed an explanation and reset. Reset restored all 16 items. The primary home button changed to «Продолжить чтение» and returned to the saved reading section. | [Matches](assets/after-mobile-search-results.jpg) · [Empty](assets/after-mobile-empty.jpg) · [Resume](assets/after-mobile-resume.jpg) |
| 6. Use the references and advanced practice | The book title index expanded with Enter. The materials page offers a course route when a group folder is missing. In lesson 11, selecting «На проверке» showed 2 of 11 rows. | [Books](assets/after-mobile-books.jpg) · [Materials](assets/after-mobile-materials.jpg) · [Filtered lab](assets/after-mobile-lab.jpg) |

## Findings and decisions

P0 means the core task is blocked with no usable alternative. P1 means serious friction on the primary journey. P2 is a secondary obstacle or a workaround that takes effort. P3 is polish. The baseline journey could be completed. No P0 was observed.

| ID | Priority · affected outcome | What the learner encounters | Specific fix and acceptance check |
| --- | --- | --- | --- |
| 01 | P1 · conversion, understanding | The original home asks new learners to choose a catalogue or a week near the end of the course. Neither button says where to start. [Before](assets/before-mobile-home.jpg) | **Applied.** Put «Начать занятие 1» first, «Вся программа» second and the dated cohort plan below. The primary link opens lesson one in a single navigation. [After](assets/after-mobile-home.jpg) |
| 02 | P1 · conversion, trust | Lesson one's strongest action opens another service before the learner has a question or a success condition. «К практике» jumps to a section combining classwork and homework. [Entry](assets/before-mobile-01-course-setup.jpg) · [Practice](assets/before-mobile-first-practice.jpg) | **Applied.** Put a prediction task first. Reveal the expected output, explanation and matching notebook at the decision point. A learner can check their first answer within three activations from home. [Result](assets/after-mobile-answer.jpg) |
| 03 | P1 · conversion | The syllabus says lessons are sequential while visually prioritizing the week's advanced lectures, a search box and eight filters above lesson one. [Before](assets/before-mobile-syllabus.jpg) | **Applied.** Add a named lesson-one link immediately before the week plan. It is visible in the first phone viewport. [After](assets/after-mobile-syllabus.jpg) |
| 04 | P2 · trust, conversion | Lesson one's setup text promises a nearby Jupyter download. Its only local notebook link was in practice, measured about 17,166 px down the narrow page, without a download attribute. [Original lesson](assets/before-desktop-01-course-setup.jpg) | **Applied.** Link the correct .ipynb beside the setup instructions and inside the revealed first answer. Add native download behavior to standard lesson practice links. Verify the destination exists and the first cell matches the example. |
| 05 | P2 · understanding, trust | A generic illustration and the title “Data Science” leave visitors to infer what they will make. The author appears in the footer. [Before](assets/before-desktop-home.jpg) | **Applied.** Name Python, show the actual café-revenue figure with its lesson link, and identify the author beside the start controls. The chart link resolves to the section explaining it. [After](assets/after-desktop-home.jpg) |
| 06 | P2 · conversion, understanding | Eight book-title shortcuts compete with the beginner path. An advanced AI shelf is the strongest shortcut. The first book starts about 787 px down the narrow page. [Before](assets/before-mobile-books.jpg) | **Applied.** Choose the introductory Python book as the first action. Keep the AI shelf accessible and place the title index in a native disclosure. The first book now starts at about 525 px. [After](assets/after-mobile-books.jpg) |
| 07 | P2 · trust, conversion | Materials lists Drive folders for lessons 2–7 and 11–12. Someone looking for 1 or 8–10 has to guess whether a file, permission or lesson is missing. [Before](assets/before-desktop-materials.jpg) | **Applied.** Explain the list's source. Offer the public syllabus next to the shared Drive. A learner can retrieve a course notebook even when a folder is unavailable. [After](assets/after-desktop-materials.jpg) |
| 08 | P2 · trust | The mobile partner credit extended about 19 px into the theme button's hit area at 354 px wide. Every page inherits this header. [Before](assets/before-mobile-materials.jpg) | **Applied.** Stack the credit beneath BrainCode on small screens. The measured right edge of the credit moved to 154 px, before the new button at 205 px. [After](assets/after-mobile-materials.jpg) |
| 09 | P2 · conversion | In long lessons the same treatment is used for entering Colab, navigating on-page and opening a separate assignment. Students must learn the arrangement again in later lesson templates. [Lesson 10](assets/before-mobile-10-pandas.jpg) · [Lesson 11](assets/before-mobile-11-data-cleaning.jpg) | **Applied.** The primary action in all 12 numbered lessons now stays on-site. Ten open a worked example and two open a data lab. Colab is secondary. Group assignments, slides and lecture entry in a native disclosure when the lesson has several shortcuts. [Lesson 10](assets/after-mobile-10-pandas.jpg) · [Lesson 11](assets/after-mobile-11-data-cleaning.jpg) |
| 10 | P2 · conversion | The published syllabus held search and filter state in memory. A shared syllabus URL can land a classmate in the entire catalogue. [Filtered state](assets/after-mobile-search-results.jpg) | **Applied.** Preserve query and module in the URL, alongside the existing build version and anchor. Reloading a query restored its three results. Reset cleared the state and returned all 16 materials. |
| 11 | P3 · understanding | The negative-input message in the educational delivery-fee simulator describes an error without naming a valid replacement. A preset does recover the example. [Invalid example](assets/before-mobile-invalid.jpg) | **Applied.** A negative value now asks for a whole amount from zero. Clearing the field prompts for an integer. Choosing the 5,000 preset restores the 500 ₸ teaching example. [Corrective message](assets/after-mobile-invalid.jpg) |
| 12 | P2 · conversion, understanding | A learner can reveal a correct answer and return to a reading position, but the finish condition for a whole session is still “save a notebook and write a conclusion.” The site gives no explicit signal that the learner is ready for the next lesson. [Practice](assets/before-mobile-first-practice.jpg) | **Recommended.** Pilot a short instructor-approved completion check in lesson one, then make its last action the next lesson. Have a new learner explain what they finished before expanding this to the curriculum. |
| 13 | P2 · trust | With scripts unavailable, the course text and native disclosures work. Some simulator controls still look actionable. [Script-failure test](assets/after-desktop-without-js.jpg) | **Partly applied.** Show code-copy and theme buttons only after their handlers are installed. Extend that behavior to the remaining simulation controls and provide a static worked output. |
| 14 | P3 · trust | On the first revision the homepage chart retained its white plot background in dark mode, while the surrounding reader was dark. | **Applied.** Adapt the chart frame and plot to the selected palette. Dates, units, points and alternative text remain available. [Dark homepage](assets/after-desktop-dark-home.jpg) |
| 15 | P2 · conversion | A returning reader saw “Start lesson 1” as the primary action and a separate resume link below it. | **Applied.** Reuse the primary button for the saved lesson, with the reading location below. The initial visit still starts lesson one. [First visit](assets/after-mobile-home.jpg) · [Return visit](assets/after-mobile-resume.jpg) |
| 16 | P3 · understanding, trust | The original theme switch uses text glyphs in a circular outline. The small crescent is hard to recognize and the result of pressing it is unclear. [Original header](assets/before-mobile-home.jpg) | **Applied.** Replace the glyphs with Lucide sun and moon icons and an explicit Russian destination label. The control has a 44 px minimum height and retains the theme across routes. [Light-mode control](assets/theme-control-light.jpg) · [Dark-mode control](assets/theme-control-dark.jpg) |
| 17 | P2 · conversion | Even after promoting the first lesson, the search box and eight module filters consume much of the mobile syllabus. The ordinary list starts below the first screen. [Syllabus](assets/after-mobile-syllabus.jpg) | **Recommended.** Prototype a collapsed module picker under the visible query field. Compare time to the first matching lesson for browsing and search tasks before adopting it. |
| 18 | P3 · understanding | Shortcuts across independent readings still present Colab as an outlined button. On narrow screens the home actions can wrap to different widths, and the year can sit on a line by itself in a lesson date. [Reading](assets/after-mobile-numpy-2.jpg) · [Date](assets/after-mobile-11-data-cleaning.jpg) | **Recommended.** Reuse the secondary notebook link style on readings, align wrapped home controls at the narrow breakpoint and group the date with its year. Verify at 320 and 354 px. |
| 19 | P3 · understanding | In dark mode, code bodies and the surrounding reader have similar backgrounds. [Dark exercise](assets/after-mobile-dark-exercise.jpg) | **Recommended.** Give the code panel a subtle outline in dark mode, then check the reading boundary around multiline examples. |

## Loading, recovery and accessibility

- **Slow loading.** A local fault-injection server delayed the figure response four seconds. While its image was incomplete, the browser reserved its aspect-ratio height and the start link was available. No blocking spinner appeared. [Loading state](assets/after-desktop-loading.jpg)
- **Script failure.** With the same static files and JavaScript responses returning HTTP 503, all 16 syllabus items remained available, search stayed hidden, and Enter opened the native first-answer disclosure. [First answer without scripts](assets/after-desktop-without-js.jpg)
- **Narrow layouts.** The revised routes were checked again at 320 CSS px. All 20 reported a document width of 320 px and the theme control ended at 308 px. Code and data tables can still scroll inside their own containers. [320 px materials](assets/after-320-materials.jpg)
- **Keyboard and status.** Enter operated the books index and answer disclosure. Search announced match counts through a status element and reset returned focus to the input. Primary controls and disclosures use native links, buttons and details. The audit did not include a full assistive-technology session. [Keyboard answer](assets/after-mobile-answer.jpg) · [Original empty state](assets/before-mobile-search-empty.jpg) · [Revised recovery](assets/after-mobile-empty.jpg)
- **Theming and touch.** The new theme switch names the destination and keeps its setting across navigation. A mobile lesson now gives one example button, one notebook link and a disclosure for secondary resources. [Dark home](assets/after-mobile-dark-home.jpg) · [Dark exercise](assets/after-mobile-dark-exercise.jpg) · [Open lesson resources](assets/after-mobile-lesson-resources.jpg)
- **Trust worth preserving.** Book records credit authors and identify language and edition. Lesson examples include source material, data and expected outputs. The course can teach a first example locally before requiring a notebook service. [Bookshelf](assets/after-desktop-books.jpg) · [First exercise](assets/after-mobile-predict.jpg)

## Implementation and repeatability

The changes live in the shared templates and site assets. Rebuilding regenerates the static pages and their versioned navigation. All three catalogue and lesson-entry tests passed, including a regression check for an on-page primary action in every numbered lesson. The route checker resolved 1,082 local references, including 686 fragments, across the revised site. The corresponding baseline counts were 1,027 and 674. This check covers local destinations, including notebook files. The hosted Colab notebook was opened separately.

```sh
python3 build.py
python3 -m unittest discover -s tests -v
python3 .agents/skills/release-design-audit/scripts/check_links.py .
python3 -m http.server 8000 --bind 127.0.0.1
```

Run the [release audit skill](../../.agents/skills/release-design-audit/SKILL.md) against each shipped revision. The review used [Superfuture's design rubric](https://github.com/Superfuture/design-review) and [Vercel's interface and writing guidelines](https://github.com/vercel-labs/agent-skills). The complete Vercel collection and Superfuture skill were installed in the local checkout. The public changeset carries the reusable audit skill and its local-link checker.

## Independent design review

Gemini 4 Neon High (`gemini-4-neon-high` via `agy`) scored three successive local designs. The request was to reach at least 8/10 within three retries. The third score met that threshold after two revisions.

| Pass | Score | Design changes and evidence |
| --- | --- | --- |
| 1 | 7.5/10 | Direct lesson entry and an on-page answer worked. The reviewer flagged different primary actions in later lessons, the bright dark-mode chart and apparent cropping in some mobile evidence. |
| 2 | 7.6/10 | Aligned the numbered lessons around an on-page example, adapted the plot for dark mode and moved the cohort plan below the syllabus. Direct measurements at 320 px showed no page-wide overflow. Returning visitors still had competing start and resume actions, and several lesson headers consumed too much vertical space. |
| 3 | **8.3/10** | Promoted resume on return, collapsed secondary lesson links, checked the viewport bounds when saving screenshots, and replaced the font glyph with labeled moon/sun controls. The reviewer inspected 18 individual captures or crops and two contact sheets. [First visit](assets/after-mobile-home.jpg) · [Return](assets/after-mobile-resume.jpg) · [Lesson resources](assets/after-mobile-lesson-resources.jpg) |

This was an independent screenshot critique. Browser interaction results in this report come from the separate local walkthrough.

## Screenshot index

Each pair is an entry-viewport screenshot. The journey table above links to the additional interaction evidence inside these pages.

| Page | Original desktop | Original mobile | Revised desktop | Revised mobile |
| --- | --- | --- | --- | --- |
| [Анализ данных на Python](../../index.html) | [Before](assets/before-desktop-home.jpg) | [Before](assets/before-mobile-home.jpg) | [After](assets/after-desktop-home.jpg) | [After](assets/after-mobile-home.jpg) |
| [Программа занятий](../../lessons/index.html) | [Before](assets/before-desktop-syllabus.jpg) | [Before](assets/before-mobile-syllabus.jpg) | [After](assets/after-desktop-syllabus.jpg) | [After](assets/after-mobile-syllabus.jpg) |
| [Книжная полка](../../books.html) | [Before](assets/before-desktop-books.jpg) | [Before](assets/before-mobile-books.jpg) | [After](assets/after-desktop-books.jpg) | [After](assets/after-mobile-books.jpg) |
| [Материалы группы](../../materials.html) | [Before](assets/before-desktop-materials.jpg) | [Before](assets/before-mobile-materials.jpg) | [After](assets/after-desktop-materials.jpg) | [After](assets/after-mobile-materials.jpg) |
| [Что такое Data Science](../../lessons/01-course-setup.html) | [Before](assets/before-desktop-01-course-setup.jpg) | [Before](assets/before-mobile-01-course-setup.jpg) | [After](assets/after-desktop-01-course-setup.jpg) | [After](assets/after-mobile-01-course-setup.jpg) |
| [Python с нуля](../../lessons/02-python-types.html) | [Before](assets/before-desktop-02-python-types.jpg) | [Before](assets/before-mobile-02-python-types.jpg) | [After](assets/after-desktop-02-python-types.jpg) | [After](assets/after-mobile-02-python-types.jpg) |
| [Условия и логика](../../lessons/03-conditions.html) | [Before](assets/before-desktop-03-conditions.jpg) | [Before](assets/before-mobile-03-conditions.jpg) | [After](assets/after-desktop-03-conditions.jpg) | [After](assets/after-mobile-03-conditions.jpg) |
| [Циклы for и while](../../lessons/04-loops.html) | [Before](assets/before-desktop-04-loops.jpg) | [Before](assets/before-mobile-04-loops.jpg) | [After](assets/after-desktop-04-loops.jpg) | [After](assets/after-mobile-04-loops.jpg) |
| [Функции](../../lessons/05-functions-scope.html) | [Before](assets/before-desktop-05-functions-scope.jpg) | [Before](assets/before-mobile-05-functions-scope.jpg) | [After](assets/after-desktop-05-functions-scope.jpg) | [After](assets/after-mobile-05-functions-scope.jpg) |
| [Структуры данных](../../lessons/06-data-structures.html) | [Before](assets/before-desktop-06-data-structures.jpg) | [Before](assets/before-mobile-06-data-structures.jpg) | [After](assets/after-desktop-06-data-structures.jpg) | [After](assets/after-mobile-06-data-structures.jpg) |
| [Классы и объекты](../../lessons/07-oop.html) | [Before](assets/before-desktop-07-oop.jpg) | [Before](assets/before-mobile-07-oop.jpg) | [After](assets/after-desktop-07-oop.jpg) | [After](assets/after-mobile-07-oop.jpg) |
| [Файлы и исключения](../../lessons/08-files-errors.html) | [Before](assets/before-desktop-08-files-errors.jpg) | [Before](assets/before-mobile-08-files-errors.jpg) | [After](assets/after-desktop-08-files-errors.jpg) | [After](assets/after-mobile-08-files-errors.jpg) |
| [Массивы NumPy](../../lessons/09-numpy.html) | [Before](assets/before-desktop-09-numpy.jpg) | [Before](assets/before-mobile-09-numpy.jpg) | [After](assets/after-desktop-09-numpy.jpg) | [After](assets/after-mobile-09-numpy.jpg) |
| [Анализ таблиц с pandas](../../lessons/10-pandas.html) | [Before](assets/before-desktop-10-pandas.jpg) | [Before](assets/before-mobile-10-pandas.jpg) | [After](assets/after-desktop-10-pandas.jpg) | [After](assets/after-mobile-10-pandas.jpg) |
| [Очистка данных в pandas](../../lessons/11-data-cleaning.html) | [Before](assets/before-desktop-11-data-cleaning.jpg) | [Before](assets/before-mobile-11-data-cleaning.jpg) | [After](assets/after-desktop-11-data-cleaning.jpg) | [After](assets/after-mobile-11-data-cleaning.jpg) |
| [Визуализация данных](../../lessons/12-data-visualization.html) | [Before](assets/before-desktop-12-data-visualization.jpg) | [Before](assets/before-mobile-12-data-visualization.jpg) | [After](assets/after-desktop-12-data-visualization.jpg) | [After](assets/after-mobile-12-data-visualization.jpg) |
| [Практикум EDA. От выгрузки кафе до вывода](../../lessons/eda-cafe.html) | [Before](assets/before-desktop-eda-cafe.jpg) | [Before](assets/before-mobile-eda-cafe.jpg) | [After](assets/after-desktop-eda-cafe.jpg) | [After](assets/after-mobile-eda-cafe.jpg) |
| [NumPy 2. Формы, память и пропуски](../../lessons/numpy-2.html) | [Before](assets/before-desktop-numpy-2.jpg) | [Before](assets/before-mobile-numpy-2.jpg) | [After](assets/after-desktop-numpy-2.jpg) | [After](assets/after-mobile-numpy-2.jpg) |
| [pandas 3. Объединение таблиц и сводные отчёты](../../lessons/pandas-3.html) | [Before](assets/before-desktop-pandas-3.jpg) | [Before](assets/before-mobile-pandas-3.jpg) | [After](assets/after-desktop-pandas-3.jpg) | [After](assets/after-mobile-pandas-3.jpg) |
| [Визуализация 2. Шкалы, доли и честные сравнения](../../lessons/visualization-2.html) | [Before](assets/before-desktop-visualization-2.jpg) | [Before](assets/before-mobile-visualization-2.jpg) | [After](assets/after-desktop-visualization-2.jpg) | [After](assets/after-mobile-visualization-2.jpg) |

## Five issues hurting conversion most

Ranked by likely effect on a first-time or returning learner. The order is a design judgment. The evidence does not establish conversion lift.

1. **P1 · conversion, fixed.** A learner could read the plotting code and still have to switch tools to run it. Every displayed example now has a Run button and appropriate setup.
2. **P1 · conversion, fixed.** Opening a lesson figure could strand the learner on a raw image. The in-page viewer restores the same lesson and control.
3. **P1 · conversion, fixed.** The original home and syllabus made beginners decide where to start. The first lesson now has a named entry point on both.
4. **P2 · understanding and conversion, fixed.** Reading a reveal could pass for practice. All sixteen teaching pages now have a two-stage exercise with feedback.
5. **P2 · conversion, open.** Completing a local exercise gives clear feedback. Knowing when the wider course session or homework is complete still depends on reading several sections. Ask beginners to demonstrate where they would stop, then test one explicit finish criterion.

## Five quick wins fixable today

| Priority and outcome | Change | Status and check |
| --- | --- | --- |
| P1 · conversion | Put Run on the plotting example learners actually try. | Applied across all Python examples. The histogram runs from a fresh lesson. |
| P1 · conversion | Put a labeled X in the enlarged chart. | Applied. Close, Escape and Back restore the lesson. |
| P2 · understanding | Show the receipts behind a hovered histogram bin. | Applied. The 500–999 ₸ bin identifies C03, C04, C05 and C07. |
| P2 · trust | Label uncertainty on the plot. | Applied. 27 November has no observation, and the two pending orders on 26 November have no confirmed amounts. |
| P2 · understanding | Offer a hint and a retry before showing a worked solution. | Applied to all 32 practice rounds. The feedback names an extra selection or points to the relevant rule. |
