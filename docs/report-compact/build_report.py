#!/usr/bin/env python3
"""Компактный отчёт AvitoType, 10-15 страниц."""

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
SHOTS = ROOT / "screenshots"
OUT = ROOT / "AvitoType_отчёт_кратко.docx"

ACCENT = RGBColor(0xC2, 0x41, 0x0C)
ACCENT2 = RGBColor(0x9A, 0x34, 0x12)
MUTED = RGBColor(0x5F, 0x5A, 0x50)
TEXT = RGBColor(0x15, 0x14, 0x10)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
CREAM = RGBColor(0xF7, 0xF5, 0xF0)

doc = Document()
figure_no = 0
table_no = 0


def style_setup():
    normal = doc.styles["Normal"]
    normal.font.name = "Arial"
    normal.font.size = Pt(10.5)
    normal.font.color.rgb = TEXT
    normal.paragraph_format.line_spacing = 1.28
    normal.paragraph_format.space_after = Pt(3)
    normal.paragraph_format.first_line_indent = Cm(0)
    normal.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY

    h1 = doc.styles["Heading 1"]
    h1.font.name = "Arial"
    h1.font.size = Pt(17)
    h1.font.bold = True
    h1.font.color.rgb = ACCENT
    h1.paragraph_format.space_before = Pt(10)
    h1.paragraph_format.space_after = Pt(8)
    h1.paragraph_format.keep_with_next = True

    h2 = doc.styles["Heading 2"]
    h2.font.name = "Arial"
    h2.font.size = Pt(12.5)
    h2.font.bold = True
    h2.font.color.rgb = ACCENT2
    h2.paragraph_format.space_before = Pt(10)
    h2.paragraph_format.space_after = Pt(4)
    h2.paragraph_format.keep_with_next = True

    h3 = doc.styles["Heading 3"]
    h3.font.name = "Arial"
    h3.font.size = Pt(11)
    h3.font.bold = True
    h3.font.color.rgb = TEXT
    h3.paragraph_format.space_before = Pt(8)
    h3.paragraph_format.space_after = Pt(3)
    h3.paragraph_format.keep_with_next = True

    bullet = doc.styles["List Bullet"]
    bullet.font.name = "Arial"
    bullet.font.size = Pt(10.5)
    bullet.paragraph_format.line_spacing = 1.25
    bullet.paragraph_format.space_after = Pt(1)
    bullet.paragraph_format.first_line_indent = Cm(0)
    bullet.paragraph_format.left_indent = Cm(0.7)
    bullet.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY


def set_cell_bg(cell, color):
    tc_pr = cell._tc.get_or_add_tcPr()
    shading = OxmlElement("w:shd")
    shading.set(qn("w:fill"), color)
    tc_pr.append(shading)


def set_cell_margins(cell, top=70, bottom=70, left=90, right=90):
    tc_pr = cell._tc.get_or_add_tcPr()
    margins = OxmlElement("w:tcMar")
    for name, value in (("top", top), ("bottom", bottom), ("start", left), ("end", right)):
        element = OxmlElement(f"w:{name}")
        element.set(qn("w:w"), str(value))
        element.set(qn("w:type"), "dxa")
        margins.append(element)
    tc_pr.append(margins)


def set_table_borders(table, color="D8D0C0", size="4", none=False):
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


def cell_text(cell, text, bold=False, size=8.5, color=TEXT, align=WD_ALIGN_PARAGRAPH.LEFT):
    cell.vertical_alignment = WD_ALIGN_VERTICAL.CENTER
    paragraph = cell.paragraphs[0]
    paragraph.alignment = align
    paragraph.paragraph_format.space_after = Pt(0)
    paragraph.paragraph_format.line_spacing = 1.1
    run = paragraph.add_run(str(text))
    run.font.name = "Arial"
    run.font.size = Pt(size)
    run.bold = bold
    run.font.color.rgb = color


def p(text="", lead=None, align=WD_ALIGN_PARAGRAPH.JUSTIFY, size=10.5, space_after=3):
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.alignment = align
    paragraph.paragraph_format.line_spacing = 1.28
    paragraph.paragraph_format.space_after = Pt(space_after)
    if lead:
        run = paragraph.add_run(lead + " ")
        run.bold = True
        run.font.name = "Arial"
        run.font.size = Pt(size)
        run.font.color.rgb = TEXT
    run = paragraph.add_run(text)
    run.font.name = "Arial"
    run.font.size = Pt(size)
    run.font.color.rgb = TEXT
    return paragraph


def bullets(items):
    for item in items:
        paragraph = doc.add_paragraph(style="List Bullet")
        paragraph.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        run = paragraph.add_run(item)
        run.font.name = "Arial"
        run.font.size = Pt(10.5)
        run.font.color.rgb = TEXT


def h1(text, page_break=False):
    if page_break:
        doc.add_page_break()
    heading = doc.add_heading(text, level=1)
    heading.paragraph_format.space_after = Pt(8)
    p_pr = heading._p.get_or_add_pPr()
    borders = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "10")
    bottom.set(qn("w:space"), "4")
    bottom.set(qn("w:color"), "FF6A3D")
    borders.append(bottom)
    p_pr.append(borders)
    return heading


def h2(text):
    return doc.add_heading(text, level=2)


def table_caption(text):
    global table_no
    table_no += 1
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.keep_with_next = True
    paragraph.paragraph_format.space_before = Pt(5)
    paragraph.paragraph_format.space_after = Pt(2)
    run = paragraph.add_run(f"Таблица {table_no}. {text}")
    run.bold = True
    run.font.name = "Arial"
    run.font.size = Pt(9)
    run.font.color.rgb = ACCENT2


def table(headers, rows, widths, caption, font_size=8.5, allow_row_split=False):
    table_caption(caption)
    tbl = doc.add_table(rows=1, cols=len(headers))
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    tbl.style = "Table Grid"
    set_table_borders(tbl)
    header_cells = tbl.rows[0].cells
    for index, header in enumerate(headers):
        set_cell_bg(header_cells[index], "1C1917")
        set_cell_margins(header_cells[index])
        cell_text(header_cells[index], header, bold=True, size=font_size, color=WHITE)
    repeat_header(tbl.rows[0])
    if not allow_row_split:
        cant_split(tbl.rows[0])
    for row_index, row in enumerate(rows):
        cells = tbl.add_row().cells
        if not allow_row_split:
            cant_split(tbl.rows[-1])
        for index, value in enumerate(row):
            set_cell_margins(cells[index])
            if row_index % 2 == 1:
                set_cell_bg(cells[index], "FBF7F0")
            cell_text(cells[index], value, size=font_size)
    for row in tbl.rows:
        for index, width in enumerate(widths):
            row.cells[index].width = Cm(width)
    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_after = Pt(1)
    return tbl


def figure(path, caption, max_w=16.4, max_h=10.8):
    global figure_no
    path = Path(path)
    with Image.open(path) as image:
        width_px, height_px = image.size
    width_cm = min(max_w, max_h * width_px / height_px)
    paragraph = doc.add_paragraph()
    paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    paragraph.paragraph_format.keep_with_next = True
    paragraph.paragraph_format.space_before = Pt(4)
    paragraph.paragraph_format.space_after = Pt(1)
    paragraph.add_run().add_picture(str(path), width=Cm(width_cm))
    figure_no += 1
    caption_paragraph = doc.add_paragraph()
    caption_paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
    caption_paragraph.paragraph_format.space_after = Pt(5)
    run = caption_paragraph.add_run(f"Рисунок {figure_no}. {caption}")
    run.italic = True
    run.font.name = "Arial"
    run.font.size = Pt(8.5)
    run.font.color.rgb = MUTED


def figure_pair(path1, caption1, path2, caption2, width_cm=8.0):
    global figure_no
    tbl = doc.add_table(rows=1, cols=2)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    set_table_borders(tbl, none=True)
    for cell, path, caption in ((tbl.cell(0, 0), path1, caption1), (tbl.cell(0, 1), path2, caption2)):
        cell.width = Cm(width_cm + 0.2)
        set_cell_margins(cell, top=0, bottom=0, left=40, right=40)
        paragraph = cell.paragraphs[0]
        paragraph.alignment = WD_ALIGN_PARAGRAPH.CENTER
        paragraph.paragraph_format.space_after = Pt(1)
        paragraph.add_run().add_picture(str(path), width=Cm(width_cm))
        cap = cell.add_paragraph()
        cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        cap.paragraph_format.space_after = Pt(0)
        run = cap.add_run(caption)
        run.italic = True
        run.font.name = "Arial"
        run.font.size = Pt(8)
        run.font.color.rgb = MUTED
    figure_no += 1
    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_after = Pt(4)


def code(text):
    paragraph = doc.add_paragraph()
    paragraph.alignment = WD_ALIGN_PARAGRAPH.LEFT
    paragraph.paragraph_format.first_line_indent = Cm(0)
    paragraph.paragraph_format.left_indent = Cm(0.3)
    paragraph.paragraph_format.space_before = Pt(3)
    paragraph.paragraph_format.space_after = Pt(5)
    paragraph.paragraph_format.line_spacing = 1.05
    paragraph.paragraph_format.keep_together = True
    p_pr = paragraph._p.get_or_add_pPr()
    shading = OxmlElement("w:shd")
    shading.set(qn("w:fill"), "F6F1E8")
    p_pr.append(shading)
    borders = OxmlElement("w:pBdr")
    for edge in ("top", "left", "bottom", "right"):
        element = OxmlElement(f"w:{edge}")
        element.set(qn("w:val"), "single")
        element.set(qn("w:sz"), "4")
        element.set(qn("w:space"), "4")
        element.set(qn("w:color"), "D8D0C0")
        borders.append(element)
    p_pr.append(borders)
    lines = text.strip("\n").split("\n")
    for index, line in enumerate(lines):
        run = paragraph.add_run(line)
        run.font.name = "Consolas"
        run.font.size = Pt(8.2)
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
    section.left_margin = Cm(2.0)
    section.right_margin = Cm(1.8)
    section.top_margin = Cm(1.8)
    section.bottom_margin = Cm(1.8)
    section.header_distance = Cm(0.9)
    section.footer_distance = Cm(0.9)
    section.different_first_page_header_footer = True

    header = section.header.paragraphs[0]
    header.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    header.paragraph_format.space_after = Pt(0)
    run = header.add_run("AvitoType / отчёт по заданиям 2 и 3")
    run.font.name = "Arial"
    run.font.size = Pt(8)
    run.font.color.rgb = MUTED
    p_pr = header._p.get_or_add_pPr()
    borders = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "4")
    bottom.set(qn("w:space"), "2")
    bottom.set(qn("w:color"), "D8D0C0")
    borders.append(bottom)
    p_pr.append(borders)

    add_page_number(section.footer.paragraphs[0])
    for run in section.footer.paragraphs[0].runs:
        run.font.name = "Arial"
        run.font.size = Pt(8.5)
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
    cell.width = Cm(17.2)
    set_cell_bg(cell, "141413")
    set_cell_margins(cell, top=260, bottom=260, left=320, right=320)
    tr_pr = band.rows[0]._tr.get_or_add_trPr()
    tr_height = OxmlElement("w:trHeight")
    tr_height.set(qn("w:val"), "1800")
    tr_height.set(qn("w:hRule"), "atLeast")
    tr_pr.append(tr_height)

    brand = cell.paragraphs[0]
    brand.paragraph_format.space_after = Pt(4)
    run = brand.add_run("AVITOTYPE")
    run.font.name = "Arial Black"
    run.font.size = Pt(28)
    run.font.color.rgb = WHITE
    sub = cell.add_paragraph()
    sub.paragraph_format.space_after = Pt(0)
    run = sub.add_run("/ dark    архивный стритвир")
    run.font.name = "Arial"
    run.font.size = Pt(11)
    run.font.color.rgb = RGBColor(0xFF, 0x8A, 0x5C)

    spacer = doc.add_paragraph()
    spacer.paragraph_format.space_after = Pt(16)

    kicker = doc.add_paragraph()
    kicker.paragraph_format.space_after = Pt(6)
    run = kicker.add_run("ОТЧЁТ ПО ЗАДАНИЯМ 2 И 3")
    run.font.name = "Arial"
    run.font.size = Pt(10)
    run.bold = True
    run.font.color.rgb = ACCENT

    title = doc.add_paragraph()
    title.paragraph_format.space_after = Pt(8)
    title.paragraph_format.line_spacing = 1.05
    title.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.LEFT
    run = title.add_run("AvitoType: веб-приложение для продажи архивного стритвира")
    run.font.name = "Arial"
    run.font.size = Pt(25)
    run.bold = True
    run.font.color.rgb = TEXT

    subtitle = doc.add_paragraph()
    subtitle.paragraph_format.space_after = Pt(22)
    run = subtitle.add_run("Проектирование, интерфейс и рабочая часть функционала")
    run.font.name = "Arial"
    run.font.size = Pt(12)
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
        left.width = Cm(5.4)
        right.width = Cm(11.8)
        set_cell_margins(left, top=50, bottom=50, left=0, right=80)
        set_cell_margins(right, top=50, bottom=50, left=80, right=0)
        cell_text(left, label, bold=True, size=10)
        cell_text(right, value, size=10)

    year = doc.add_paragraph()
    year.paragraph_format.space_before = Pt(22)
    run = year.add_run("2026")
    run.font.name = "Arial"
    run.font.size = Pt(10.5)
    run.font.color.rgb = MUTED
    doc.add_page_break()


def toc_page():
    heading = doc.add_paragraph()
    heading.paragraph_format.space_before = Pt(0)
    heading.paragraph_format.space_after = Pt(10)
    run = heading.add_run("Содержание")
    run.font.name = "Arial"
    run.font.size = Pt(17)
    run.bold = True
    run.font.color.rgb = ACCENT
    paragraph = doc.add_paragraph()
    paragraph.paragraph_format.line_spacing = 1.3
    add_toc(paragraph)
    doc.add_page_break()


def main():
    style_setup()
    setup_sections()
    title_page()
    toc_page()

    h1("1. Введение")
    p(
        "Цель проекта: собрать работающее веб-приложение магазина архивного стритвира, "
        "в котором каждая вещь существует в одном экземпляре, а состояние, дефекты и замеры "
        "описаны честно. Покупатель должен найти вещь, проверить наличие и оформить заказ, "
        "не полагаясь на переписку и устные обещания."
    )
    p(
        "Задачи: проанализировать предметную область, спроектировать интерфейс и модель данных, "
        "реализовать клиент и сервер, проверить сценарии, подготовить отчёт, презентацию и речь. "
        "Результат: 12 экранов, SPA на HTML, CSS и JavaScript, REST API на Express 5, SQLite через "
        "node:sqlite, 18 интеграционных тестов, 11 позиций и 5 категорий в демо-каталоге, "
        "две темы и адаптив от 360 px."
    )
    p(
        "Проект учебный. Оплата, реальная доставка и авторизация не подключены. "
        "Это ограничение указано в интерфейсе, документации и отчёте, а не спрятано.",
        lead="Границы.",
    )

    h1("2. Анализ предметной области")
    p(
        "Архивный стритвир продают на Авито, в Telegram-барахолках и на международных "
        "ресейл-площадках. У объявлений разный формат: где-то нет размера, где-то не указаны "
        "дефекты, где-то цена меняется в переписке. Покупателю приходится задавать одни и те же "
        "вопросы, а продавцу повторять их десятки раз."
    )
    p(
        "Аудитория: покупатели 16-30 лет, которым важны конкретная вещь, состояние и посадка, "
        "а не размерная сетка. Они ценят скорость, визуальный язык архива и понятную цену. "
        "Поэтому сайт показывает не бесконечную витрину, а небольшой курируемый дроп."
    )
    p(
        "Решение: инвентарная карточка с номером, состоянием A/B/C, дефектами, замерами и "
        "статусом. Цена и наличие проверяются на сервере. Заказ создаётся в транзакции, "
        "проданная вещь получает статус sold, отмена возвращает её в наличие.",
        lead="Вывод.",
    )

    h1("3. Команда и роли")
    table(
        ["Роль", "Зона ответственности", "Артефакт"],
        [
            ("Фронтенд", "SPA, экраны, состояния, адаптив, доступность", "public/, скриншоты"),
            ("Бэкенд", "REST API, валидация, транзакции, тесты", "server/, test/"),
            ("БД и деплой", "Схема, сиды, Docker, Nginx, CI", "schema.sql, deploy/, CI"),
        ],
        [3.2, 9.2, 4.4],
        "Роли команды",
        font_size=8.8,
    )
    p(
        "Общие задачи: дизайн-документ, отчёт, презентация, речь, код-ревью и демо. "
        "У каждой роли есть проверяемый результат, а не только описание."
    )

    h1("4. Требования")
    h2("4.1. Функциональные требования")
    table(
        ["ID", "Требование"],
        [
            ("FR-01", "SPA работает по хеш-маршрутам, неизвестный экран показывает 404."),
            ("FR-02", "Общие шапка и подвал, мобильное меню с Escape и возвратом фокуса."),
            ("FR-03", "Главная: крупный герой, поиск, четыре последних лота, правила состояния, калькулятор."),
            ("FR-04", "Каталог: серверные поиск, фильтры категории, размера, состояния и наличия, сортировка."),
            ("FR-05", "Карточка вещи: цена, размер, состояние, дефекты, замеры, статус, избранное и корзина."),
            ("FR-06", "Избранное хранится в localStorage, счётчик обновляется, есть пустое состояние."),
            ("FR-07", "Корзина хранит снимки позиций, удаляет их, считает сумму и показывает пустое состояние."),
            ("FR-08", "Оформление: контакты, город, доставка, комментарий, согласие, проверка полей."),
            ("FR-09", "Сервер повторно проверяет заказ, считает цены по базе и создаёт его в транзакции."),
            ("FR-10", "После заказа вещи становятся проданными, успех показывает номер и итог."),
            ("FR-11", "История заказов привязана к UUID браузера, отмена возвращает вещи в наличие."),
            ("FR-12", "Повторная отмена и повторный заказ проданной вещи дают 409."),
            ("FR-13", "Калькулятор продавца считает ушедшие вещи и выручку с проверкой границ."),
            ("FR-14", "Контакты сохраняют сообщение в демо-базе и показывают успех."),
            ("FR-15", "Темы переключаются и сохраняются, обе темы полностью рабочие."),
            ("FR-16", "Адаптив от 360 px, клавиатура, видимый фокус, alt, reduced motion."),
            ("FR-17", "Healthcheck, единый формат ошибок, отсутствие стектрейсов у клиента."),
            ("FR-18", "Reset и backup демо-данных, честная маркировка учебного проекта."),
        ],
        [2.0, 14.8],
        "Функциональные требования",
        font_size=8.2,
        allow_row_split=True,
    )

    h2("4.2. Нефункциональные требования")
    bullets(
        [
            "Производительность: без внешних запросов в рантайме, локальные шрифты и картинки, ленивая загрузка фото.",
            "Совместимость: Node.js 22.13 или новее, актуальные Chrome, Edge, Firefox, Safari.",
            "Доступность: WCAG AA, контраст, клавиатура, фокус, подписи полей, reduced motion.",
            "Надёжность: внешние ключи, CHECK-ограничения, транзакции, WAL, безопасное чтение localStorage.",
            "Безопасность: подготовленные запросы, серверные цены, лимит тела 16 КБ, CSP и защитные заголовки.",
            "Развёртываемость: Docker, именованные volume, healthcheck, backup, инструкция.",
        ]
    )

    h1("5. Архитектура и стек")
    p(
        "Express 5 отдаёт статику и REST API с одного origin. Авторизации нет: UUID браузера "
        "привязывает заказы к клиенту. SQLite работает через встроенный node:sqlite, без ORM "
        "и нативных зависимостей. CORS не нужен, потому что клиент и API на одном адресе."
    )
    figure(DIAGRAMS / "architecture.png", "Архитектура приложения", max_w=14.5, max_h=11.5)
    code(
        """server/  index.js, app.js, db.js, schema.sql, seed.js, repo.js, validate.js
public/  index.html, css/, js/, assets/
test/    api.test.js
deploy/  nginx.conf.example, README.md
docs/    design.md, diagrams/, screenshots/, report-compact/"""
    )
    p(
        "Стек выбран под учебный проект: без сборщика, без TypeScript и без нативных модулей. "
        "Клиент остаётся набором обычных скриптов, сервер запускается одной командой, база "
        "лежит файлом. Это упрощает демонстрацию и снижает число точек отказа."
    )

    h1("6. Модель данных")
    p(
        "В базе четыре таблицы: products, orders, order_items и messages. Позиции заказа "
        "хранят снимок названия, цены, размера и картинки, поэтому история не меняется "
        "при редактировании каталога."
    )
    figure(DIAGRAMS / "er.png", "ER-диаграмма базы данных", max_w=14.0, max_h=10.5)
    table(
        ["Таблица", "Что хранит", "Ключевое"],
        [
            ("products", "11 вещей, цена, статус, дефекты, замеры", "id, code, status, defects, measurements"),
            ("orders", "Заказ, клиент, доставка, суммы, статус", "number, client_id, total"),
            ("order_items", "Снимок позиций заказа", "order_id, product_id, price"),
            ("messages", "Сообщения из формы контактов", "client_id, email, text"),
        ],
        [3.0, 8.2, 5.4],
        "Таблицы базы данных",
        font_size=8.4,
    )
    p(
        "Корзина, избранное, тема и UUID клиента хранятся в localStorage. В базе нет паролей "
        "и платёжных данных. Фотографии лежат файлами в public/assets/img, в базе только путь.",
        lead="Клиентское хранилище.",
    )

    h1("7. API и безопасность")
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
        [1.8, 6.0, 7.3, 1.7],
        "Маршруты API",
        font_size=8.2,
    )
    p(
        "Ошибки приходят в одном формате: код, сообщение и поля. Коды: VALIDATION_ERROR 400, "
        "NOT_FOUND 404, PRODUCT_SOLD 409, ORDER_NOT_CANCELLABLE 409, INTERNAL_ERROR 500. "
        "Стектрейсы клиенту не отдаются."
    )
    bullets(
        [
            "SQL-инъекции: подготовленные запросы и параметры.",
            "Подмена цены: цена, доставка и итог считаются на сервере по базе.",
            "Двойная продажа: транзакция, статус available и проверка changes.",
            "XSS: экранирование пользовательского текста и CSP.",
            "CSRF: клиентский заголовок и отсутствие CORS.",
            "Потеря данных: WAL, VACUUM INTO, инструкция восстановления.",
        ]
    )
    p(
        "X-Client-Id не является аутентификацией: он только привязывает заказы к браузеру. "
        "Это ограничение демо, оно явно указано в интерфейсе и документации.",
        lead="Ограничение.",
    )

    h1("8. Интерфейс и дизайн", page_break=True)
    p(
        "Визуальный язык: редакционная витрина с оранжевым акцентом, крупной типографикой "
        "Unbounded и спокойным Golos Text. Светлая тема по умолчанию, тёмная переключается. "
        "Токены: бумага #F7F5F0 и уголь #141413, текст #151410 и #F7F5F0, акцент #FF6A3D, "
        "линии #CFC7B5 и #34332C. Сетка 1280 px, шапка 68 px, прямые углы, тонкие линейки и жёсткие тени."
    )
    figure_pair(
        SHOTS / "01-home-light-crop.png",
        "Главная, светлая тема",
        SHOTS / "02-home-dark-crop.png",
        "Главная, тёмная тема",
    )
    p(
        "На главной один фокус: крупный заголовок и вещь в рамке. Поиск ведёт в каталог, "
        "блок «Первый дроп» показывает четыре лота, ниже объясняются состояния и доставка. "
        "Оранжевый используется только для действия, статуса и ключевого акцента, поэтому "
        "не превращается в фон."
    )
    figure(SHOTS / "03-catalog-light.png", "Каталог: поиск, фильтры, сортировка, 11 позиций")
    p(
        "Каталог построен как складская ведомость: фильтры слева, поиск и сортировка сверху, "
        "счётчик результатов и сетка карточек. На карточке видны название, размер, состояние, "
        "цена и статус. Избранное доступно с фото, добавление в корзину с карточки или из карточки вещи."
    )
    figure(SHOTS / "04-product-light.png", "Карточка вещи: цена, состояние, описание, замеры", max_w=14.5, max_h=10.0)
    p(
        "Карточка вещи показывает главное до покупки: состояние A/B/C, дефекты, замеры и "
        "честное описание. Дальше идут действия «В корзину» и «В избранное», а демо-ограничение "
        "подписано рядом, без мелкого шрифта в подвале."
    )
    figure(SHOTS / "06-checkout-light.png", "Оформление: контакты, доставка, итог заказа")
    p(
        "Оформление разбито на секции 01-04: контакты, доставка, комментарий и согласие, итог. "
        "Сумма и доставка считаются на сервере, кнопка подтверждения остаётся внизу справа. "
        "Ошибки показываются у полей, а не только общим сообщением."
    )
    figure(SHOTS / "08-mobile-home.png", "Мобильная главная, 390 px", max_w=7.2, max_h=13.0)
    p(
        "На мобильном герой перестраивается в одну колонку, поиск остаётся первым действием, "
        "меню становится полноэкранным. Проверены 360, 390, 768, 1024 и 1440 px: горизонтального "
        "скролла нет, кнопки не меньше 44 px."
    )

    h1("9. Реализация")
    p(
        "Клиент разбирает hash, выбирает экран и ждёт данные с API. Токен рендера защищает от "
        "гонок, скелетон показывает загрузку, ошибка даёт кнопку повтора, после рендера фокус "
        "переходит на h1. Картинки грузятся лениво, битая картинка заменяется заглушкой."
    )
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
  db.exec('COMMIT');
} catch (error) {
  db.exec('ROLLBACK');
  throw error;
}"""
    )
    p(
        "Цена и наличие проверяются в одной транзакции. Если вещь уже продана, второй заказ "
        "получает 409, а не создаёт отрицательный остаток. Отмена возвращает вещи в available. "
        "Демо сбрасывается командой npm run reset."
    )

    h1("10. Тестирование")
    p(
        "18 интеграционных тестов проверяют API и целостность данных. Отдельно проверены "
        "подмена цены, двойная продажа, отмена, чужой заказ, рестарт базы и битый JSON. "
        "Все 18 тестов проходят."
    )
    table(
        ["Проверка", "Ожидание", "Результат"],
        [
            ("Health", "200 и состояние базы", "PASS"),
            ("Каталог", "11 позиций и поля", "PASS"),
            ("Фильтры и поиск", "Ожидаемые наборы", "PASS"),
            ("Заказ", "201, сумма по базе", "PASS"),
            ("Подмена цены", "Итог не меняется", "PASS"),
            ("Двойная продажа", "201 и 409", "PASS"),
            ("Отмена", "Возврат вещи, повтор 409", "PASS"),
            ("Чужой заказ", "404", "PASS"),
            ("Рестарт базы", "Заказ на месте", "PASS"),
            ("Битый JSON", "400 без стектрейса", "PASS"),
        ],
        [6.5, 7.0, 3.1],
        "Интеграционные тесты API",
        font_size=8.4,
    )
    bullets(
        [
            "Ручной путь: каталог, фильтр, карточка, корзина, оформление, успех, история, отмена.",
            "Адаптив: 360, 390, 768, 1024 и 1440 px, горизонтального скролла нет.",
            "Клавиатура: Tab, Enter, Space, Escape, возврат фокуса из мобильного меню.",
            "Темы: светлая и тёмная, контраст текста и границ, сохранение выбора.",
            "Lighthouse на главной: 100 accessibility, 100 best practices, 100 SEO.",
            "Битый localStorage и недоступный API не роняют приложение.",
        ]
    )

    h1("11. Деплой и эксплуатация")
    p(
        "Локально: npm ci, npm test и npm start. Приложение открывается на http://localhost:3000, "
        "база создаётся в data/avitotype.db, демо сбрасывается npm run reset, копия базы "
        "делается npm run backup."
    )
    p(
        "В Docker используется Node 24 Alpine, непривилегированный пользователь node, "
        "именованные volume avitotype-data и avitotype-backups, healthcheck на /api/health. "
        "Порт публикуется только на 127.0.0.1:3000. Перед приложением ставится Nginx с TLS "
        "и проксированием, пример лежит в deploy/nginx.conf.example."
    )
    p(
        "CI на GitHub Actions запускает npm ci и npm test на Node 24. Docker в окружении "
        "сборки не установлен, поэтому docker compose up локально не проверялся. Публичного "
        "адреса нет: сдаются артефакты и пошаговая инструкция, а не выдуманный сервер.",
        lead="Честно.",
    )

    h1("12. Заключение")
    p(
        "Проект закрывает задания 2 и 3: есть документация с диаграммами, требования, "
        "кликабельный макет, работающая часть функционала, тесты и артефакты деплоя. "
        "Сервер считает цены и наличие, заказ идёт в транзакции, отмена возвращает вещи, "
        "демо сбрасывается одной командой."
    )
    p(
        "Следующие шаги: регистрация и личный кабинет, оплата, реальная доставка, админка "
        "и PostgreSQL. Архитектура позволяет развивать проект без переписывания с нуля."
    )

    h1("Источники")
    for index, source in enumerate(
        [
            "MDN Web Docs. HTML, CSS, JavaScript. https://developer.mozilla.org/",
            "Express. Web framework for Node.js. https://expressjs.com/",
            "Node.js. SQLite. https://nodejs.org/api/sqlite.html",
            "SQLite. Documentation. https://sqlite.org/docs.html",
            "W3C. Web Content Accessibility Guidelines 2.1. https://www.w3.org/TR/WCAG21/",
            "Mermaid. Diagramming and charting tool. https://mermaid.js.org/",
            "python-docx. Documentation. https://python-docx.readthedocs.io/",
            "Docker. Documentation. https://docs.docker.com/",
            "Nginx. Documentation. https://nginx.org/en/docs/",
            "GitHub Actions. Documentation. https://docs.github.com/actions",
        ],
        start=1,
    ):
        paragraph = doc.add_paragraph()
        paragraph.paragraph_format.left_indent = Cm(0.6)
        paragraph.paragraph_format.first_line_indent = Cm(-0.4)
        paragraph.paragraph_format.space_after = Pt(1)
        paragraph.paragraph_format.line_spacing = 1.2
        run = paragraph.add_run(f"{index}. {source}")
        run.font.name = "Arial"
        run.font.size = Pt(9.5)

    h1("Приложение А. Запуск")
    code(
        """npm ci
npm test
npm start
# http://localhost:3000
npm run reset
npm run backup"""
    )
    p(
        "Требуется Node.js 22.13 или новее. Проверено на Node 26. Docker-файлы и CI лежат "
        "в репозитории как артефакты, но Docker в окружении сборки не запускался."
    )

    doc.save(OUT)
    print("saved", OUT)
    print("figures", figure_no, "tables", table_no)


if __name__ == "__main__":
    main()
