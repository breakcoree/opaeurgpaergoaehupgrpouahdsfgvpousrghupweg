#!/usr/bin/env python3
"""Сборка отчёта AvitoType в DOCX.

Запуск:
    python docs/report/build_docx.py
"""

from pathlib import Path

from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_ALIGN_VERTICAL, WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor
from PIL import Image

ROOT = Path(__file__).resolve().parent
PROJECT = ROOT.parent.parent
DIAGRAMS = PROJECT / "docs" / "diagrams"
SHOTS = PROJECT / "docs" / "screenshots"
OUT = ROOT / "AvitoType_отчёт.docx"

ACCENT = RGBColor(0x3B, 0x0A, 0x5C)
ACCENT2 = RGBColor(0x6B, 0x21, 0xA8)
MUTED = RGBColor(0x5A, 0x5A, 0x60)
TEXT = RGBColor(0x14, 0x14, 0x14)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)

doc = Document()
figure_no = 0
table_no = 0


def style_setup():
    normal = doc.styles["Normal"]
    normal.font.name = "Times New Roman"
    normal.font.size = Pt(12)
    normal.font.color.rgb = TEXT
    normal.paragraph_format.line_spacing = 1.4
    normal.paragraph_format.space_after = Pt(4)
    normal.paragraph_format.first_line_indent = Cm(0)
    normal.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

    h1 = doc.styles["Heading 1"]
    h1.font.name = "Arial"
    h1.font.size = Pt(18)
    h1.font.bold = True
    h1.font.color.rgb = ACCENT
    h1.paragraph_format.page_break_before = True
    h1.paragraph_format.space_before = Pt(0)
    h1.paragraph_format.space_after = Pt(12)
    h1.paragraph_format.keep_with_next = True

    h2 = doc.styles["Heading 2"]
    h2.font.name = "Arial"
    h2.font.size = Pt(14)
    h2.font.bold = True
    h2.font.color.rgb = ACCENT2
    h2.paragraph_format.space_before = Pt(14)
    h2.paragraph_format.space_after = Pt(6)
    h2.paragraph_format.keep_with_next = True

    h3 = doc.styles["Heading 3"]
    h3.font.name = "Arial"
    h3.font.size = Pt(12)
    h3.font.bold = True
    h3.font.color.rgb = TEXT
    h3.paragraph_format.space_before = Pt(10)
    h3.paragraph_format.space_after = Pt(4)
    h3.paragraph_format.keep_with_next = True

    bullet = doc.styles["List Bullet"]
    bullet.font.name = "Times New Roman"
    bullet.font.size = Pt(12)
    bullet.paragraph_format.line_spacing = 1.3
    bullet.paragraph_format.space_after = Pt(2)
    bullet.paragraph_format.first_line_indent = Cm(0)
    bullet.paragraph_format.left_indent = Cm(0.8)
    bullet.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY


def set_cell_bg(cell, color):
    tc_pr = cell._tc.get_or_add_tcPr()
    shading = OxmlElement("w:shd")
    shading.set(qn("w:fill"), color)
    tc_pr.append(shading)


def set_cell_margins(cell, top=80, bottom=80, left=100, right=100):
    tc_pr = cell._tc.get_or_add_tcPr()
    margins = OxmlElement("w:tcMar")
    for name, value in (("top", top), ("bottom", bottom), ("start", left), ("end", right)):
        element = OxmlElement(f"w:{name}")
        element.set(qn("w:w"), str(value))
        element.set(qn("w:type"), "dxa")
        margins.append(element)
    tc_pr.append(margins)


def set_table_borders(table, color="C4BAA8", size="4", none=False):
    tbl_pr = table._tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        element = OxmlElement(f"w:{edge}")
        if none:
            element.set(qn("w:val"), "nil")
        else:
            element.set(qn("w:val"), "single")
            element.set(qn("w:sz"), size)
            element.set(qn("w:space"), "0")
            element.set(qn("w:color"), color)
        borders.append(element)
    tbl_pr.append(borders)


def repeat_header(row):
    tr_pr = row._tr.get_or_add_trPr()
    header = OxmlElement("w:tblHeader")
    header.set(qn("w:val"), "true")
    tr_pr.append(header)


def cant_split(row):
    tr_pr = row._tr.get_or_add_trPr()
    element = OxmlElement("w:cantSplit")
    element.set(qn("w:val"), "true")
    tr_pr.append(element)


def cell_text(cell, text, bold=False, size=9.5, color=TEXT, align=WD_ALIGN_PARAGRAPH.LEFT):
    cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    paragraph = cell.paragraphs[0]
    paragraph.alignment = align
    paragraph.paragraph_format.space_after = Pt(0)
    paragraph.paragraph_format.line_spacing = 1.15
    run = paragraph.add_run(str(text))
    run.font.name = "Arial"
    run.font.size = Pt(size)
    run.bold = bold
    run.font.color.rgb = color


def p(text="", lead=None, align=WD_ALIGN_PARAGRAPH.JUSTIFY, indent=True, size=12, space_after=4):
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.alignment = align
    paragraph.paragraph_format.line_spacing = 1.4
    paragraph.paragraph_format.space_after = Pt(space_after)
    if indent:
        paragraph.paragraph_format.first_line_indent = Cm(1.25)
    if lead:
        run = paragraph.add_run(lead + " ")
        run.bold = True
        run.font.name = "Times New Roman"
        run.font.size = Pt(size)
        run.font.color.rgb = TEXT
    run = paragraph.add_run(text)
    run.font.name = "Times New Roman"
    run.font.size = Pt(size)
    run.font.color.rgb = TEXT
    return paragraph


def bullets(items):
    for item in items:
        paragraph = doc.add_paragraph(style="List Bullet")
        paragraph.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        run = paragraph.add_run(item)
        run.font.name = "Times New Roman"
        run.font.size = Pt(12)
        run.font.color.rgb = TEXT


def numbered(items):
    for index, item in enumerate(items, start=1):
        paragraph = doc.add_paragraph()
        paragraph.paragraph_format.left_indent = Cm(0.8)
        paragraph.paragraph_format.first_line_indent = Cm(-0.5)
        paragraph.paragraph_format.space_after = Pt(2)
        paragraph.paragraph_format.line_spacing = 1.3
        paragraph.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        run = paragraph.add_run(f"{index}. {item}")
        run.font.name = "Times New Roman"
        run.font.size = Pt(12)
        run.font.color.rgb = TEXT


def h1(text):
    heading = doc.add_heading(text, level=1)
    paragraph_format = heading.paragraph_format
    paragraph_format.space_after = Pt(12)
    p_pr = heading._p.get_or_add_pPr()
    borders = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "8")
    bottom.set(qn("w:space"), "4")
    bottom.set(qn("w:color"), "C4BAA8")
    borders.append(bottom)
    p_pr.append(borders)
    return heading


def h2(text):
    return doc.add_heading(text, level=2)


def h3(text):
    return doc.add_heading(text, level=3)


def table_caption(text):
    global table_no
    table_no += 1
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.keep_with_next = True
    paragraph.paragraph_format.space_before = Pt(8)
    paragraph.paragraph_format.space_after = Pt(4)
    run = paragraph.add_run(f"Таблица {table_no}. {text}")
    run.bold = True
    run.font.name = "Arial"
    run.font.size = Pt(10)
    run.font.color.rgb = ACCENT2


def table(headers, rows, widths, caption, font_size=9.5, allow_row_split=False):
    table_caption(caption)
    tbl = doc.add_table(rows=1, cols=len(headers))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    tbl.style = "Table Grid"
    set_table_borders(tbl)

    header_cells = tbl.rows[0].cells
    for index, header in enumerate(headers):
        set_cell_bg(header_cells[index], "3B0A5C")
        set_cell_margins(header_cells[index])
        cell_text(header_cells[index], header, bold=True, size=font_size, color=WHITE)
    repeat_header(tbl.rows[0])
    cant_split(tbl.rows[0])

    for row_index, row in enumerate(rows):
        cells = tbl.add_row().cells
        if not allow_row_split:
            cant_split(tbl.rows[-1])
        for index, value in enumerate(row):
            set_cell_margins(cells[index])
            if row_index % 2 == 1:
                set_cell_bg(cells[index], "FAF7F1")
            cell_text(cells[index], value, size=font_size)

    for row in tbl.rows:
        for index, width in enumerate(widths):
            row.cells[index].width = Cm(width)

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_after = Pt(2)
    return tbl


def figure(path, caption, max_w=16.5, max_h=17.5):
    global figure_no
    path = Path(path)
    if not path.exists():
        raise FileNotFoundError(path)
    with Image.open(path) as image:
        width_px, height_px = image.size
    width_cm = min(max_w, max_h * width_px / height_px)
    paragraph = doc.add_paragraph()
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    paragraph.paragraph_format.keep_with_next = True
    paragraph.paragraph_format.space_before = Pt(8)
    paragraph.paragraph_format.space_after = Pt(2)
    paragraph.add_run().add_picture(str(path), width=Cm(width_cm))
    figure_no += 1
    caption_paragraph = doc.add_paragraph()
    caption_paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    caption_paragraph.paragraph_format.space_after = Pt(10)
    run = caption_paragraph.add_run(f"Рисунок {figure_no}. {caption}")
    run.italic = True
    run.font.name = "Times New Roman"
    run.font.size = Pt(10)
    run.font.color.rgb = MUTED


def code(text):
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.left_indent = Cm(0.4)
    paragraph.paragraph_format.space_before = Pt(6)
    paragraph.paragraph_format.space_after = Pt(8)
    paragraph.paragraph_format.line_spacing = 1.08
    paragraph.paragraph_format.keep_together = True
    p_pr = paragraph._p.get_or_add_pPr()
    shading = OxmlElement("w:shd")
    shading.set(qn("w:fill"), "F4F1EA")
    p_pr.append(shading)
    borders = OxmlElement("w:pBdr")
    for edge in ("top", "left", "bottom", "right"):
        element = OxmlElement(f"w:{edge}")
        element.set(qn("w:val"), "single")
        element.set(qn("w:sz"), "4")
        element.set(qn("w:space"), "4")
        element.set(qn("w:color"), "D9D2C5")
        borders.append(element)
    p_pr.append(borders)
    lines = text.strip("\n").split("\n")
    for index, line in enumerate(lines):
        run = paragraph.add_run(line)
        run.font.name = "Consolas"
        run.font.size = Pt(8.5)
        run.font.color.rgb = RGBColor(0x1F, 0x1F, 0x1F)
        if index < len(lines) - 1:
            run.add_break()


def add_toc(paragraph):
    run = paragraph.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instruction = OxmlElement("w:instrText")
    instruction.set(qn("xml:space"), "preserve")
    instruction.text = 'TOC \\o "1-2" \\h \\z \\u'
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    text = OxmlElement("w:t")
    text.text = "Содержание обновится при открытии в Word (F9)."
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    run._r.append(begin)
    run._r.append(instruction)
    run._r.append(separate)
    run._r.append(text)
    run._r.append(end)


def add_page_number(paragraph):
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    run = paragraph.add_run()
    begin = OxmlElement("w:fldChar")
    begin.set(qn("w:fldCharType"), "begin")
    instruction = OxmlElement("w:instrText")
    instruction.set(qn("xml:space"), "preserve")
    instruction.text = "PAGE"
    separate = OxmlElement("w:fldChar")
    separate.set(qn("w:fldCharType"), "separate")
    text = OxmlElement("w:t")
    text.text = "2"
    end = OxmlElement("w:fldChar")
    end.set(qn("w:fldCharType"), "end")
    run._r.append(begin)
    run._r.append(instruction)
    run._r.append(separate)
    run._r.append(text)
    run._r.append(end)


def setup_sections():
    section = doc.sections[0]
    section.page_width = Cm(21)
    section.page_height = Cm(29.7)
    section.left_margin = Cm(2.5)
    section.right_margin = Cm(1.5)
    section.top_margin = Cm(2)
    section.bottom_margin = Cm(2)
    section.header_distance = Cm(1)
    section.footer_distance = Cm(1)
    section.different_first_page_header_footer = True

    header = section.header.paragraphs[0]
    header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    header.paragraph_format.space_after = Pt(0)
    run = header.add_run("AvitoType / проектная документация")
    run.font.name = "Arial"
    run.font.size = Pt(8.5)
    run.font.color.rgb = MUTED
    p_pr = header._p.get_or_add_pPr()
    borders = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "4")
    bottom.set(qn("w:space"), "2")
    bottom.set(qn("w:color"), "D9D2C5")
    borders.append(bottom)
    p_pr.append(borders)

    add_page_number(section.footer.paragraphs[0])
    for run in section.footer.paragraphs[0].runs:
        run.font.name = "Arial"
        run.font.size = Pt(9)
        run.font.color.rgb = MUTED

    settings = doc.settings.element
    update = OxmlElement("w:updateFields")
    update.set(qn("w:val"), "true")
    settings.append(update)


def title_page():
    band = doc.add_table(rows=1, cols=1)
    band.alignment = WD_TABLE_ALIGNMENT.CENTER
    band.autofit = False
    set_table_borders(band, none=True)
    cell = band.cell(0, 0)
    cell.width = Cm(17)
    set_cell_bg(cell, "0B0B0C")
    set_cell_margins(cell, top=260, bottom=260, left=320, right=320)
    tr_pr = band.rows[0]._tr.get_or_add_trPr()
    tr_height = OxmlElement("w:trHeight")
    tr_height.set(qn("w:val"), "1700")
    tr_height.set(qn("w:hRule"), "atLeast")
    tr_pr.append(tr_height)

    brand = cell.paragraphs[0]
    brand.paragraph_format.space_after = Pt(4)
    run = brand.add_run("AVITOTYPE")
    run.font.name = "Arial Black"
    run.font.size = Pt(26)
    run.font.color.rgb = WHITE
    sub = cell.add_paragraph()
    sub.paragraph_format.space_after = Pt(0)
    run = sub.add_run("/ DARK    архивный стритвир")
    run.font.name = "Arial"
    run.font.size = Pt(11)
    run.font.color.rgb = RGBColor(0xB9, 0x8C, 0xFF)

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_after = Pt(18)

    kicker = doc.add_paragraph()
    kicker.paragraph_format.space_after = Pt(6)
    run = kicker.add_run("ПРОЕКТНАЯ ДОКУМЕНТАЦИЯ")
    run.font.name = "Arial"
    run.font.size = Pt(10)
    run.bold = True
    run.font.color.rgb = ACCENT2

    title = doc.add_paragraph()
    title.paragraph_format.space_after = Pt(10)
    title.paragraph_format.line_spacing = 1.05
    title.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = title.add_run("AvitoType: веб-приложение для продажи архивного стритвира")
    run.font.name = "Arial"
    run.font.size = Pt(26)
    run.bold = True
    run.font.color.rgb = TEXT

    subtitle = doc.add_paragraph()
    subtitle.paragraph_format.space_after = Pt(26)
    run = subtitle.add_run("Задания 2 и 3: проект веб-приложения и реализация части функционала")
    run.font.name = "Arial"
    run.font.size = Pt(13)
    run.font.color.rgb = MUTED

    rows = [
        ("Учебное заведение", "[ВУЗ]"),
        ("Команда", "[ФИО 1], [ФИО 2], [ФИО 3]"),
        ("Фронтенд", "[ФИО 1]"),
        ("Бэкенд", "[ФИО 2]"),
        ("База данных и деплой", "[ФИО 3]"),
        ("Группа", "[Группа]"),
        ("Преподаватель", "[Преподаватель]"),
    ]
    info = doc.add_table(rows=len(rows), cols=2)
    info.alignment = WD_TABLE_ALIGNMENT.LEFT
    info.autofit = False
    set_table_borders(info, none=True)
    for index, (label, value) in enumerate(rows):
        left, right = info.rows[index].cells
        left.width = Cm(5.6)
        right.width = Cm(11.4)
        set_cell_margins(left, top=60, bottom=60, left=0, right=80)
        set_cell_margins(right, top=60, bottom=60, left=80, right=0)
        cell_text(left, label, bold=True, size=10.5)
        cell_text(right, value, size=10.5)

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_after = Pt(24)

    year = doc.add_paragraph()
    year.paragraph_format.space_before = Pt(24)
    run = year.add_run("2026")
    run.font.name = "Arial"
    run.font.size = Pt(11)
    run.font.color.rgb = MUTED

    doc.add_page_break()


def toc_page():
    heading = doc.add_paragraph()
    heading.paragraph_format.space_before = Pt(0)
    heading.paragraph_format.space_after = Pt(14)
    run = heading.add_run("Содержание")
    run.font.name = "Arial"
    run.font.size = Pt(18)
    run.bold = True
    run.font.color.rgb = ACCENT
    toc_paragraph = doc.add_paragraph()
    toc_paragraph.paragraph_format.line_spacing = 1.5
    add_toc(toc_paragraph)


def main():
    style_setup()
    setup_sections()
    title_page()
    toc_page()

    # 1. Введение
    h1("1. Введение")
    p(
        "Собрать работающее веб-приложение магазина архивного стритвира и подтвердить его проектной документацией, "
        "макетом, тестами и артефактами деплоя.",
        lead="Цель проекта.",
    )
    p(
        "Работа выполнена командой из трёх человек в рамках заданий 2 и 3. Сначала нужно разработать проект "
        "веб-приложения, затем реализовать часть функционала и показать результат на защите."
    )
    p(
        "AvitoType продаёт архивную одежду. Каждая вещь существует в одном экземпляре, поэтому цена и наличие "
        "проверяются на сервере, а после заказа вещь становится проданной. Корзина и избранное живут в браузере, "
        "заказы и сообщения хранятся в SQLite."
    )
    p("Разобрать предметную область и сценарии покупателя.", lead="Задачи.")
    bullets(
        [
            "Сформулировать функциональные и нефункциональные требования.",
            "Спроектировать архитектуру, модель данных и API.",
            "Собрать интерфейс и реализовать каталог, корзину, заказ, историю и калькулятор.",
            "Проверить приложение тестами и ручными сценариями.",
            "Подготовить отчёт, презентацию, речь и инструкции по запуску и деплою.",
        ]
    )
    p(
        "Объект: продажа единичных вещей архивного стритвира. Предмет: веб-приложение, которое поддерживает "
        "выбор вещи, оформление заказа и контроль остатков.",
        lead="Объект и предмет.",
    )
    p(
        "SPA на HTML, CSS и JavaScript, REST API на Express 5, SQLite через встроенный node:sqlite, тесты на "
        "node:test, Docker и GitHub Actions как артефакты.",
        lead="Методы и инструменты.",
    )
    p(
        "12 экранов, 30 функциональных требований, 11 позиций в демо-каталоге, 18 интеграционных тестов, "
        "9 диаграмм, документация, презентация и речь. Docker локально не проверялся, это ограничение "
        "зафиксировано отдельно.",
        lead="Результат.",
    )

    # 2. Анализ
    h1("2. Анализ предметной области")
    p(
        "Архивный стритвир это небольшой сегмент ресейла: вещи прошлых коллекций, ограниченный тираж, состояние "
        "и история носки важнее размера на витрине. Покупатель приходит из Авито, Telegram-барахолок и "
        "международных ресейл-площадок. Он сравнивает состояние, дефекты, замеры и цену, а не только фотографию."
    )
    p(
        "Авито даёт массовый C2C и разнородные объявления. Grailed даёт международный ресейл и сложные правила. "
        "Telegram даёт скорость, но не даёт структуры и истории заказов. Ниша AvitoType: маленький курируемый "
        "дроп из одиннадцати позиций, один экземпляр каждой, честное состояние и понятный заказ."
    )
    p(
        "Текущий сайт состоял из трёх страниц и калькулятора остатков. Он показывал карточки, но не давал "
        "серверной проверки наличия, истории заказов и нормальной модели данных. Поэтому проект пересобран "
        "как полный стек."
    )
    p(
        "Не бутик, а инвентарный склад: номер позиции, состояние A/B/C, дефекты, замеры, штамп «ПРОДАНО». "
        "Фотографии не приукрашиваются, интерфейс не обещает «как новое».",
        lead="Концепция.",
    )
    p(
        "Демо-каталог из одиннадцати вещей в пяти категориях, замеры, дефекты, цены и размеры новых позиций "
        "восстановлены по фотографиям, оплата и доставка не подключены, публичного адреса нет.",
        lead="Ограничения.",
    )

    # 3. Команда
    h1("3. Команда и роли")
    p(
        "Роли распределены по зонам ответственности. В приложении нет авторизации и ролей пользователей: "
        "разделение относится к команде и артефактам."
    )
    table(
        ["Роль", "Задачи", "Артефакты", "Готовность"],
        [
            (
                "Фронтенд",
                "SPA, роутинг, экраны, состояния, доступность, адаптив",
                "public/, дизайн-система, скриншоты",
                "Все экраны работают, нет ошибок в консоли",
            ),
            (
                "Бэкенд",
                "REST API, валидация, бизнес-логика, транзакции, тесты",
                "server/, test/, спецификация API",
                "Тесты зелёные, цены считает сервер",
            ),
            (
                "БД и деплой",
                "Схема, ограничения, сиды, Docker, CI, Nginx",
                "schema.sql, seed.js, Dockerfile, deploy/, CI",
                "Healthcheck, volume, инструкция",
            ),
        ],
        [3.2, 6.6, 4.6, 2.6],
        "Роли команды и артефакты",
        font_size=8.8,
    )
    p(
        "Общие задачи: дизайн-документ, отчёт, презентация, речь, код-ревью и демо. Каждая роль оставляет "
        "проверяемый артефакт, а не только слайды."
    )

    # 4. Требования
    h1("4. Требования")
    h2("4.1. Функциональные требования")
    table(
        ["ID", "Требование"],
        [
            ("FR-01", "SPA работает по хеш-маршрутам, данные приходят с API, неизвестный маршрут показывает 404."),
            ("FR-02", "Шапка и подвал общие. Мобильное меню открывается и закрывается, в том числе по Escape."),
            ("FR-03", "Витрина показывает дроп из одиннадцати вещей и ведёт в каталог и на карточку."),
            ("FR-04", "Каталог получает товары с GET /api/products и выводит фото, номер, название, размер, состояние, цену и статус."),
            ("FR-05", "Поиск отправляет запрос с задержкой 250 мс и ищет по названию и описанию на сервере."),
            ("FR-06", "Фильтры категории, размера, состояния и наличия уходят в API. Сброс возвращает полный список."),
            ("FR-07", "Сортировка: новые, цена вверх, цена вниз, на сервере."),
            ("FR-08", "При пустой выдаче показывается пустое состояние с кнопкой сброса, при ошибке API кнопка повтора."),
            ("FR-09", "Карточка вещи получает GET /api/products/:id и показывает описание, состояние, дефекты, замеры и статус."),
            ("FR-10", "Кнопка «В корзину» добавляет вещь, для проданной недоступна, повторное добавление даёт сообщение."),
            ("FR-11", "Избранное переключается, счётчик в шапке обновляется, экран умеет удалять и показывать пусто."),
            ("FR-12", "Корзина хранит снимки позиций в localStorage, удаляет, считает сумму товаров и пишет, что доставка считается на оформлении."),
            ("FR-13", "Оформление проверяет поля на клиенте, сервер повторно проверяет всё и возвращает ошибки по полям."),
            ("FR-14", "POST /api/orders в транзакции проверяет наличие, считает цены по базе, помечает вещи проданными, создаёт номер и позиции."),
            ("FR-15", "Экран успеха показывает заказ по GET /api/orders/:id, история берёт GET /api/orders по клиентскому id."),
            ("FR-16", "Отмена заказа доступна только для нового, возвращает вещи в наличие, повторная отмена даёт 409."),
            ("FR-17", "Калькулятор продавца считает, сколько ушло со склада и на какую сумму, проверяет границы."),
            ("FR-18", "Форма контактов отправляет POST /api/messages с клиентским id и показывает успех."),
            ("FR-19", "Корзина, избранное, клиентский id и тема переживают перезагрузку. Битые данные не ломают приложение."),
            ("FR-20", "Действия дают обратную связь: тост, ошибка у поля, скелетон, экран успеха. Фокус переходит на заголовок."),
            ("FR-21", "Фото грузятся лениво, при ошибке показывается заглушка, до загрузки скелетон."),
            ("FR-22", "Вёрстка адаптивна от 360 px, без горизонтального скролла и обрезанного текста."),
            ("FR-23", "Клавиатурная навигация, видимый фокус, подписи полей, alt у картинок, контраст WCAG AA, reduced motion."),
            ("FR-24", "Тема переключается, сохраняется, обе темы полностью рабочие."),
            ("FR-25", "Заголовок вкладки меняется под экран."),
            ("FR-26", "GET /api/health возвращает состояние приложения и базы."),
            ("FR-27", "Ошибки API единообразны: код, сообщение, поля. Стектрейсы не уходят клиенту."),
            ("FR-28", "npm run reset возвращает демо-каталог и очищает заказы и сообщения."),
            ("FR-29", "npm run backup делает копию базы."),
            ("FR-30", "Демо-данные и учебный характер проекта обозначены честно, без выдуманных отзывов и цифр."),
        ],
        [2.3, 14.7],
        "Функциональные требования",
        font_size=8.6,
    )

    h2("4.2. Нефункциональные требования")
    bullets(
        [
            "Производительность: нет внешних запросов в рантайме, ответ API до 100 мс на демо-данных, сжатие в продакшене на Nginx.",
            "Совместимость: Node.js 22.13 или новее, актуальные Chrome, Edge, Firefox, Safari.",
            "Доступность: WCAG 2.1 AA, клавиатура, фокус, подписи, контраст, reduced motion.",
            "Надёжность: внешние ключи, CHECK-ограничения, транзакции, WAL, безопасное чтение localStorage.",
            "Безопасность: параметризованные запросы, валидация на сервере, лимит тела 16 КБ, CSP и защитные заголовки.",
            "Приватность: нет аналитики и внешних сервисов, данные заказов лежат в демо-базе.",
            "Развёртываемость: Docker, volume, healthcheck, бэкап, инструкция.",
            "Наблюдаемость: лог запросов, /api/health, понятные коды ошибок.",
        ]
    )

    h2("4.3. Критерии приёмки")
    numbered(
        [
            "npm ci, npm test и npm start проходят, приложение на http://localhost:3000.",
            "GET /api/health отвечает 200, база доступна.",
            "Полный путь: каталог, фильтр, карточка, корзина, оформление, заказ, история, отмена.",
            "После заказа вещи проданы, после отмены снова в наличии, npm run reset возвращает демо.",
            "Подмена цены в запросе не меняет итог: сервер считает по базе.",
            "Повторный заказ проданной вещи даёт 409 с понятным сообщением.",
            "Ошибки валидации приходят по полям, клиент показывает их у полей.",
            "Данные переживают рестарт сервера, битый localStorage не роняет приложение.",
            "360 px и 1440 px: нет горизонтального скролла и обрезанных элементов.",
            "Клавиатура проходит весь путь, фокус виден, Escape закрывает меню.",
            "Обе темы проходят контраст, переключатель работает.",
            "Dockerfile, compose, Nginx и CI присутствуют и проверены статически. docker compose up локально не проверялся.",
            "Отчёт DOCX содержит все разделы, диаграммы читаемы, скриншоты актуальны. Презентация и речь готовы.",
            "Нет мёртвых кнопок, фейковых цифр, отзывов и ссылок.",
        ]
    )

    # 5. Сценарии
    h1("5. Роли и сценарии")
    p(
        "Покупатель смотрит каталог, выбирает вещь, кладёт в корзину и оформляет заказ. Продавец пользуется "
        "калькулятором выручки. Система проверяет наличие, цены и целостность. Администратор остаётся будущей "
        "ролью и в этой версии не реализуется."
    )
    figure(DIAGRAMS / "usecase.png", "Диаграмма вариантов использования")
    table(
        ["ID", "Сценарий", "Итог"],
        [
            ("UC-01", "Открыть витрину и перейти в каталог", "Пользователь видит дроп"),
            ("UC-02", "Найти вещь через поиск и фильтры", "Список сужается, счётчик обновляется"),
            ("UC-03", "Открыть карточку вещи", "Видны состояние, дефекты, замеры, цена"),
            ("UC-04", "Добавить в избранное", "Счётчик растёт, вещь на экране избранного"),
            ("UC-05", "Добавить в корзину", "Позиция в корзине, счётчик растёт"),
            ("UC-06", "Оформить заказ", "Сервер создаёт заказ, вещи становятся проданными"),
            ("UC-07", "Посмотреть и отменить заказ", "Статус «Отменён», вещи снова в наличии"),
            ("UC-08", "Посчитать выручку", "Результат с расходом и суммой"),
            ("UC-09", "Отправить сообщение", "Сообщение в базе, успех на экране"),
            ("UC-10", "Переключить тему", "Тема меняется и сохраняется"),
        ],
        [2.3, 10.0, 4.7],
        "Основные сценарии",
    )
    figure(DIAGRAMS / "user-flow.png", "Пользовательский путь от витрины до заказа")
    figure(DIAGRAMS / "sitemap.png", "Карта экранов приложения")
    p(
        "Маршруты: главная, каталог, карточка вещи, избранное, корзина, оформление, успех, заказы, о проекте, "
        "контакты, продавец и 404. Навигация в шапке и подвале ведёт только на существующие экраны."
    )

    # 6. Архитектура
    h1("6. Архитектура")
    p(
        "Express 5 отдаёт статику и REST API с одного origin. Авторизации нет, клиентский UUID привязывает "
        "заказы к браузеру. SQLite работает через встроенный node:sqlite без нативных зависимостей."
    )
    figure(DIAGRAMS / "architecture.png", "Архитектура приложения")
    h2("6.1. Структура проекта")
    code(
        """package.json
server/  index.js, app.js, db.js, schema.sql, seed.js, repo.js, validate.js
public/  index.html, css/, js/, assets/
test/    api.test.js
deploy/  nginx.conf.example, README.md
docs/    design.md, verification.md, diagrams/, screenshots/, report/
Dockerfile, docker-compose.yml, .github/workflows/ci.yml"""
    )
    h2("6.2. Клиент")
    p(
        "Роутер разбирает hash, выбирает экран и ждёт данные с API. Токен рендера защищает от гонок, скелетон "
        "показывает загрузку, ошибка даёт кнопку повтора, после рендера фокус переходит на h1."
    )
    code(
        """const routes = [
  { re: /^\\/$/, name: 'home' },
  { re: /^\\/catalog$/, name: 'catalog' },
  { re: /^\\/product\\/([^/]+)$/, name: 'product', params: ['id'] },
];
const route = matchRoute(parsePath());
main.innerHTML = AT.views.loading();
const result = await AT.views[route.name](...route.params);
main.innerHTML = result.html;
AT.ui.afterRender(path);"""
    )
    h2("6.3. Сервер")
    p(
        "Express принимает JSON до 16 КБ, проверяет клиентский id, валидирует тело и передаёт работу репозиторию. "
        "Репозиторий использует подготовленные запросы и транзакции, ошибки возвращаются в едином формате."
    )
    h2("6.4. Запуск и статика")
    p(
        "Приложение запускается через npm start, схема применяется при старте, сиды загружаются только в пустую "
        "базу. Express отдаёт public/ и API с одного адреса, поэтому CORS не нужен."
    )

    # 7. Данные
    h1("7. Модель данных")
    p(
        "В базе четыре таблицы: товары, заказы, позиции заказа и сообщения. Позиции хранят снимок названия, "
        "цены и размера, чтобы история не менялась при правках каталога. Корзина и избранное остаются в браузере."
    )
    figure(DIAGRAMS / "er.png", "ER-диаграмма базы данных")
    table(
        ["Таблица", "Назначение", "Ключевое"],
        [
            ("products", "Каталог", "id, code, price, status, defects, measurements"),
            ("orders", "Заказы", "number, client_id, delivery, subtotal, shipping, total"),
            ("order_items", "Позиции заказа", "order_id, product_id, снимок цены и названия"),
            ("messages", "Сообщения", "client_id, name, email, text"),
        ],
        [3.4, 4.8, 8.8],
        "Таблицы базы данных",
    )
    table(
        ["Ключ localStorage", "Что лежит"],
        [
            ("at.client.v1", "UUID браузера"),
            ("at.cart.v1", "Снимки позиций корзины"),
            ("at.favorites.v1", "id товаров"),
            ("at.theme", "dark или light"),
        ],
        [5.5, 11.5],
        "Клиентское хранилище",
    )
    table(
        ["Номер", "Вещь", "Размер", "Состояние", "Цена", "Статус"],
        [
            ("AT-001", "Дафлкот на меху", "M", "B", "7 000 ₽", "В наличии"),
            ("AT-002", "Ботинки на молнии", "43", "B", "5 000 ₽", "В наличии"),
            ("AT-003", "Джинсы bootcut", "32", "C", "3 000 ₽", "Продано"),
            ("AT-004", "Бомбер зимний Acne Studios с шерстью", "M", "A", "18 000 ₽", "В наличии"),
            ("AT-005", "Джинсы bootcut No Faith Studios деним type", "32", "A", "6 500 ₽", "В наличии"),
            ("AT-006", "Свитер Enfants Riches Déprimés 27FW archive", "M", "B", "9 000 ₽", "В наличии"),
            ("AT-007", "Лонгслив No Faith Studios button knit", "M", "A", "4 000 ₽", "В наличии"),
            ("AT-008", "Свитшот полузамок Jaded London type", "L", "B", "7 000 ₽", "В наличии"),
            ("AT-009", "Шапка indie sleaze archive Erd type", "OS", "B", "3 500 ₽", "В наличии"),
            ("AT-010", "Шарф Saint Laurent Hedi Slimane type", "OS", "B", "15 000 ₽", "В наличии"),
            ("AT-011", "Cinzia Araia double-zip leather/nylon", "43", "B", "16 000 ₽", "В наличии"),
        ],
        [1.9, 5.0, 1.7, 2.2, 2.3, 3.4],
        "Демо-каталог",
        font_size=8.4,
        allow_row_split=True,
    )
    p(
        "Категории дропа: верх, трикотаж, низ, обувь и аксессуары. В лот AT-007 входит светлый лонгслив, "
        "чёрный показан на фото для сравнения. Цены, размеры и состояние новых восьми позиций это "
        "демонстрационные значения для макета."
    )
    p(
        "Подытог это сумма цен из базы. Доставка: курьер 500 ₽, бесплатно от 10 000 ₽, пункт выдачи 300 ₽, "
        "самовывоз 0 ₽. Итог = подытог + доставка. Номер заказа: AT-ГГГГММДД-XXXX, где XXXX это id заказа."
    )
    p(
        "Заказ создаётся в транзакции BEGIN IMMEDIATE: проверка наличия, продажа, вставка заказа и позиций, "
        "коммит. Отмена возвращает вещи в available. Демо сбрасывается командой npm run reset."
    )
    figure(DIAGRAMS / "sequence-order.png", "Последовательность оформления заказа")
    figure(DIAGRAMS / "state-order.png", "Состояния заказа")
    figure(DIAGRAMS / "state-product.png", "Состояния вещи")

    # 8. API
    h1("8. API")
    table(
        ["Метод", "Путь", "Назначение", "Успех"],
        [
            ("GET", "/api/health", "Состояние сервера и базы", "200"),
            ("GET", "/api/products", "Каталог с q, category, size, condition, status, sort", "200"),
            ("GET", "/api/products/:id", "Одна вещь", "200"),
            ("POST", "/api/orders", "Создать заказ", "201"),
            ("GET", "/api/orders", "Заказы клиента", "200"),
            ("GET", "/api/orders/:id", "Один заказ клиента", "200"),
            ("PATCH", "/api/orders/:id/cancel", "Отменить новый заказ", "200"),
            ("POST", "/api/messages", "Сохранить сообщение", "201"),
        ],
        [2.2, 6.2, 6.4, 2.2],
        "Маршруты API",
    )
    p(
        "Ошибки приходят в одном формате. Коды: VALIDATION_ERROR 400, NOT_FOUND 404, PRODUCT_SOLD 409, "
        "ORDER_NOT_CANCELLABLE 409, INTERNAL_ERROR 500. Стектрейсы клиенту не отдаются."
    )
    code(
        """{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Проверьте поля",
    "fields": { "email": "Некорректный email" }
  }
}"""
    )
    code(
        """POST /api/orders
X-Client-Id: 8f14e45f-ceea-4f3f-9f0b-6a0e3f9b8c11

{ "items": [{ "productId": "at-001" }],
  "customer": { "name": "Иван", "phone": "+7 900 000-00-00",
    "email": "ivan@example.com", "city": "Москва",
    "address": "ул. Примерная, 1" },
  "delivery": "courier" }"""
    )
    p(
        "Клиентский UUID не авторизация: он привязывает заказы к браузеру. Цены, доставку и итог считает "
        "только сервер. Клиент не может передать свою цену, она игнорируется."
    )

    # 9. Безопасность
    h1("9. Безопасность и целостность")
    table(
        ["Риск", "Мера"],
        [
            ("SQL-инъекция", "Подготовленные запросы и параметры"),
            ("Подмена цены", "Цены и доставка считаются по базе на сервере"),
            ("Двойная продажа", "Транзакция, статус available и проверка changes"),
            ("XSS", "Экранирование пользовательского текста и CSP"),
            ("CSRF", "Клиентский заголовок и отсутствие CORS"),
            ("Потеря данных", "WAL, бэкап через VACUUM INTO, инструкция восстановления"),
        ],
        [5.0, 12.0],
        "Риски и меры",
    )
    p(
        "Дополнительно: лимит тела 16 КБ, CHECK-ограничения и внешние ключи, ошибки без внутренних деталей, "
        "заголовки X-Content-Type-Options, X-Frame-Options, Referrer-Policy, Permissions-Policy. "
        "Клиентский id не является аутентификацией, это ограничение демо."
    )
    p(
        "Персональные данные минимальны: в демо не нужно вводить настоящие имя, телефон и адрес. "
        "Данные заказов хранятся в локальной базе проекта."
    )

    # 10. Макет
    h1("10. Макет интерфейса")
    p(
        "Магазин архивного стритвира для молодых покупателей ресейла, в языке «инвентарный склад». "
        "ENERGY 2, RHYTHM 2, MOTION 1: спокойная уверенность, разные композиции секций, только функциональное движение.",
        lead="Дизайн-направление.",
    )
    h2("10.1. Палитра и контраст")
    table(
        ["Элемент", "Тёмная тема", "Светлая тема", "Контраст"],
        [
            ("Фон", "#0B0B0C", "#F3EFE7", "17.26:1 и 16.06:1"),
            ("Панель", "#141417", "#FFFFFF", "16.13:1 и 18.42:1"),
            ("Вторичный текст", "#A7A7B0", "#5A5A60", "8.24:1 и 5.97:1"),
            ("Faint", "#85858F", "#6F6A62", "5.03:1 и 4.68:1"),
            ("Акцент", "#8A2BE2", "#6B21A8", "кнопки 5.96:1 и 8.72:1"),
            ("Границы полей", "#6A6A75", "#8F8573", "3.68:1 и 3.17:1"),
        ],
        [4.2, 4.2, 4.2, 4.4],
        "Палитра и контраст",
        font_size=9,
    )
    p(
        "Типографика: Unbounded для заголовков и цен, Golos Text для текста. Шрифты локальные, без Google Fonts "
        "в рантайме. Сетка 1180 px, карточки 4:5, радиусы 2 и 4 px, без пилюль и стеклянных панелей."
    )
    h2("10.2. Экраны")
    figure(SHOTS / "01-home-dark.png", "Главная страница, тёмная тема")
    figure(SHOTS / "02-catalog-dark.png", "Каталог с фильтрами и сортировкой")
    figure(SHOTS / "03-product-available-full.png", "Карточка вещи в наличии")
    figure(SHOTS / "04-product-sold-full.png", "Карточка проданной вещи")
    figure(SHOTS / "05-favorites.png", "Избранное")
    figure(SHOTS / "06-cart.png", "Корзина с двумя вещами")
    figure(SHOTS / "07-checkout.png", "Оформление заказа")
    figure(SHOTS / "08-checkout-errors.png", "Ошибки формы оформления")
    figure(SHOTS / "09-success.png", "Экран успешного заказа")
    figure(SHOTS / "10-orders.png", "История заказов")
    figure(SHOTS / "14-seller.png", "Калькулятор продавца")
    figure(SHOTS / "15-contacts.png", "Контакты")
    figure(SHOTS / "16-about.png", "О проекте")
    figure(SHOTS / "12-cart-empty.png", "Пустая корзина")
    figure(SHOTS / "17-404.png", "Страница 404")
    figure(SHOTS / "18-home-light.png", "Главная страница, светлая тема")
    figure(SHOTS / "20-mobile-home.png", "Мобильная главная, 390 px")
    figure(SHOTS / "21-mobile-catalog.png", "Мобильный каталог")
    h2("10.3. Адаптив, темы и доступность")
    bullets(
        [
            "Брейкпоинты 980, 760 и 520 px, проверка от 360 px, горизонтального скролла нет.",
            "Тёмная тема по умолчанию, светлая переключается и сохраняется.",
            "Клавиатура: Tab, Enter, Space, Escape, видимый фокус, скип-ссылка на h1.",
            "Подписи полей видимые, ошибки связаны через aria-describedby, alt у картинок.",
            "Reduced motion отключает анимации, тап-цели не меньше 44 px.",
        ]
    )

    # 11. Реализация
    h1("11. Реализация")
    p(
        "Фронтенд остаётся без сборки: обычные скрипты в пространстве имён AT, CSS-переменные, локальные шрифты. "
        "Сервер использует CommonJS, Express 5 и встроенный SQLite."
    )
    p("Фрагменты кода сокращены, полный код лежит в репозитории проекта.")
    h2("11.1. Транзакция заказа")
    code(
        """db.exec('BEGIN IMMEDIATE');
try {
  for (const item of items) {
    const row = getProductRow.get(item.productId);
    if (!row) throw new ApiError(404, 'NOT_FOUND', 'Вещь не найдена');
    if (row.status !== 'available')
      throw new ApiError(409, 'PRODUCT_SOLD', 'Вещь уже продана');
    rows.push(row); subtotal += row.price;
  }
  const shipping = shippingFor(subtotal, delivery);
  for (const row of rows) sell.run(row.id);
  const inserted = insertOrder.run(...);
  const number = `AT-${date}-${String(id).padStart(4, '0')}`;
  setNumber.run(number, id);
  for (const row of rows) insertItem.run(...);
  db.exec('COMMIT');
} catch (error) {
  db.exec('ROLLBACK');
  throw error;
}"""
    )
    h2("11.2. Клиентский id и корзина")
    code(
        """function getClientId() {
  const stored = readRaw(KEYS.client);
  if (typeof stored === 'string' && UUID_RE.test(stored)) return stored;
  const id = crypto.randomUUID();
  writeRaw(KEYS.client, id);
  return id;
}"""
    )
    h2("11.3. Ошибки картинок и тема")
    p(
        "Глобальный обработчик error подменяет сломанную картинку локальным placeholder.svg. Обработчик load "
        "снимает шиммер. Тема применяется до первой отрисовки скриптом theme-boot.js, поэтому нет вспышки."
    )
    h2("11.4. Запуск")
    code(
        """npm ci
npm test
npm start
# http://localhost:3000
npm run reset
npm run backup"""
    )

    # 12. Тестирование
    h1("12. Тестирование")
    p(
        "Автоматические тесты проверяют API и целостность. Ручные проверки покрывают интерфейс, адаптив, "
        "клавиатуру, темы и состояния. Все 18 автоматических тестов проходят."
    )
    table(
        ["Проверка", "Ожидание", "Результат"],
        [
            ("GET /api/health", "200 и состояние базы", "PASS"),
            ("Список товаров", "11 позиций и поля", "PASS"),
            ("Фильтры и поиск", "Ожидаемые наборы", "PASS"),
            ("Неизвестная сортировка", "400 и поле sort", "PASS"),
            ("Вещь по id и 404", "200 и 404", "PASS"),
            ("Создание заказа", "201, сумма 12 000", "PASS"),
            ("Подмена цены", "Итог по базе", "PASS"),
            ("Без клиентского id", "400", "PASS"),
            ("Пустая корзина и email", "Ошибки по полям", "PASS"),
            ("Самовывоз и адрес", "Адрес не обязателен, курьер обязателен", "PASS"),
            ("Проданная вещь", "409 PRODUCT_SOLD", "PASS"),
            ("Два параллельных заказа", "201 и 409", "PASS"),
            ("Заказы своего клиента", "Чужой заказ 404", "PASS"),
            ("Отмена и повтор", "Возврат вещи, 409, повторный заказ", "PASS"),
            ("Сообщения", "201 и ошибки полей", "PASS"),
            ("API 404 и заголовки", "JSON 404, CSP, nosniff", "PASS"),
            ("Рестарт базы", "Заказ на месте", "PASS"),
            ("Битый JSON", "400 без стектрейса", "PASS"),
        ],
        [7.0, 7.0, 3.0],
        "Интеграционные тесты API",
        font_size=8.8,
    )
    table(
        ["Ручная проверка", "Результат"],
        [
            ("Полный путь: каталог, заказ, успех, история, отмена", "Пройден"),
            ("Повторный заказ проданной вещи", "409 и понятное сообщение"),
            ("Падение API и повтор", "Экран ошибки, затем каталог"),
            ("Битый localStorage", "Новый UUID, пустая корзина, без падений"),
            ("360 px, 12 маршрутов", "Нет горизонтального скролла"),
            ("Клавиатура и Escape", "Фокус виден, меню закрывается"),
            ("Обе темы", "Переключаются и сохраняются"),
            ("Контраст", "Не ниже 4.5:1 для текста"),
            ("Картинка 404", "placeholder.svg"),
            ("Мобильное меню", "Открывается и закрывается"),
        ],
        [11.0, 6.0],
        "Ручные проверки",
    )
    p(
        "На 360 px проверены все 12 маршрутов: главная, каталог, вещь, избранное, корзина, оформление, успех, "
        "заказы, о проекте, контакты, продавец и 404. Правый край шапки 342 px при ширине 360, переполнения нет. "
        "Подробный журнал лежит в docs/verification.md."
    )
    p(
        "Ограничения проверки: Docker в окружении не установлен, docker compose up локально не запускался. "
        "Мобильные проверки сделаны эмуляцией CDP, не на физическом устройстве. Полноэкранные скриншоты "
        "ленивых картинок требуют decode, иначе браузер может снять кадр до отрисовки."
    )

    # 13. Деплой
    h1("13. Деплой и эксплуатация")
    figure(DIAGRAMS / "deploy.png", "Схема деплоя")
    p(
        "Локально приложение запускается через npm start. В Docker используется образ node:24-alpine, "
        "непривилегированный пользователь node, база на volume /data, healthcheck на /api/health."
    )
    code(
        """FROM node:24-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY server ./server
COPY public ./public
RUN mkdir -p /data && chown -R node:node /app /data
USER node
ENV DB_PATH=/data/avitotype.db
HEALTHCHECK CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "server/index.js"]"""
    )
    code(
        """docker compose up --build -d
docker compose logs -f app
curl http://localhost:3000/api/health
docker compose down"""
    )
    p(
        "В продакшене перед Node стоит Nginx с TLS, gzip и проксированием на 3000. Пример конфигурации лежит в "
        "deploy/nginx.conf.example, пошаговая инструкция в deploy/README.md."
    )
    p(
        "CI на GitHub Actions запускает npm ci и npm test на Node 24. Бэкап делается через VACUUM INTO, "
        "восстановление описано в deploy/README.md. Публичного адреса нет: в окружении сборки нет Docker, "
        "GitHub-репозитория и VPS, поэтому сдаются артефакты и инструкции."
    )

    # 14. Заключение
    h1("14. Заключение")
    p(
        "Проект закрывает задания 2 и 3: есть документация с диаграммами и требованиями, кликабельный макет, "
        "работающая часть функционала, тесты и артефакты деплоя. У каждой роли есть проверяемый результат."
    )
    p(
        "Сервер считает цены и наличие, заказ идёт в транзакции, отмена возвращает вещи, демо сбрасывается "
        "одной командой. Интерфейс работает от 360 px, проходит клавиатуру, обе темы и контраст."
    )
    p("Регистрация и авторизация, оплата, реальная доставка, админка и PostgreSQL.", lead="Следующие шаги.")
    p(
        "Проект учебный, но архитектура и проверки показывают, как его можно развивать дальше без переписывания "
        "с нуля."
    )

    # 15. Источники
    h1("15. Источники")
    numbered(
        [
            "MDN Web Docs. HTML, CSS, JavaScript. https://developer.mozilla.org/ (дата обращения: 08.12.2026).",
            "Express. Web framework for Node.js. https://expressjs.com/ (дата обращения: 08.12.2026).",
            "Node.js. SQLite. https://nodejs.org/api/sqlite.html (дата обращения: 08.12.2026).",
            "SQLite. Documentation. https://sqlite.org/docs.html (дата обращения: 08.12.2026).",
            "W3C. Web Content Accessibility Guidelines 2.1. https://www.w3.org/TR/WCAG21/ (дата обращения: 08.12.2026).",
            "Mermaid. Diagramming and charting tool. https://mermaid.js.org/ (дата обращения: 08.12.2026).",
            "python-docx. Documentation. https://python-docx.readthedocs.io/ (дата обращения: 08.12.2026).",
            "Docker. Documentation. https://docs.docker.com/ (дата обращения: 08.12.2026).",
            "Nginx. Documentation. https://nginx.org/en/docs/ (дата обращения: 08.12.2026).",
            "GitHub Actions. Documentation. https://docs.github.com/actions (дата обращения: 08.12.2026).",
        ]
    )

    # Приложение
    h1("Приложение А. Запуск и структура")
    p(
        "Требуется Node.js 22.13 или новее. Проверено на Node 26. Приложение запускается без сборки."
    )
    code(
        """npm ci
npm test
npm start
# http://localhost:3000
npm run reset
npm run backup"""
    )
    p("Скрипты:")
    bullets(
        [
            "npm start: сервер на 3000.",
            "npm run dev: сервер с --watch.",
            "npm test: 18 интеграционных тестов.",
            "npm run reset: демо-каталог и очистка заказов.",
            "npm run backup: копия SQLite в backups/.",
        ]
    )
    p("Структура:")
    code(
        """server/          Express, SQLite, API, сиды, сброс, бэкап
public/          SPA, CSS, JS, шрифты, фото
test/            Тесты API на node:test
deploy/          Nginx и инструкция
docs/            Дизайн, проверка, диаграммы, отчёт
Dockerfile       Образ Node 24 Alpine
docker-compose.yml
.github/workflows/ci.yml"""
    )

    doc.save(OUT)
    print("saved report")
    print("figures", figure_no, "tables", table_no)


if __name__ == "__main__":
    main()
