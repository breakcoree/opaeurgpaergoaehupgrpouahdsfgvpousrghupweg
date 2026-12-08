#!/usr/bin/env python3
"""Сборка презентации AvitoType в PPTX.

Запуск:
    python docs/report/build_pptx.py
"""

from pathlib import Path

from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Emu, Inches, Pt

ROOT = Path(__file__).resolve().parent
PROJECT = ROOT.parent.parent
DIAGRAMS = PROJECT / "docs" / "diagrams"
SHOTS = PROJECT / "docs" / "screenshots"
OUT = ROOT / "AvitoType_презентация.pptx"

BG = RGBColor(0x0B, 0x0B, 0x0C)
PANEL = RGBColor(0x14, 0x14, 0x17)
PANEL2 = RGBColor(0x1B, 0x1B, 0x1F)
LINE = RGBColor(0x26, 0x26, 0x2B)
TEXT = RGBColor(0xF2, 0xF0, 0xEA)
MUTED = RGBColor(0xA7, 0xA7, 0xB0)
ACCENT = RGBColor(0x8A, 0x2B, 0xE2)
ACCENT_LIGHT = RGBColor(0xB9, 0x8C, 0xFF)
WHITE = RGBColor(0xFF, 0xFF, 0xFF)
OK = RGBColor(0x7C, 0xE0, 0xA3)

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]


def add_text(slide, left, top, width, height, text, size=16, bold=False,
             color=TEXT, font="Arial", align=PP_ALIGN.LEFT, line=1.1,
             anchor=MSO_ANCHOR.TOP):
    box = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    frame = box.text_frame
    frame.word_wrap = True
    frame.vertical_anchor = anchor
    frame.margin_left = 0
    frame.margin_right = 0
    frame.margin_top = 0
    frame.margin_bottom = 0
    paragraph = frame.paragraphs[0]
    paragraph.alignment = align
    paragraph.line_spacing = line
    run = paragraph.add_run()
    run.text = text
    run.font.name = font
    run.font.size = Pt(size)
    run.font.bold = bold
    run.font.color.rgb = color
    return box


def add_bullets(slide, items, left, top, width, height, size=15,
                color=TEXT, line=1.15, space_after=6):
    box = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    frame = box.text_frame
    frame.word_wrap = True
    frame.margin_left = 0
    frame.margin_right = 0
    frame.margin_top = 0
    frame.margin_bottom = 0
    for index, item in enumerate(items):
        paragraph = frame.paragraphs[0] if index == 0 else frame.add_paragraph()
        paragraph.alignment = PP_ALIGN.LEFT
        paragraph.line_spacing = line
        paragraph.space_after = Pt(space_after)
        run = paragraph.add_run()
        run.text = "•  " + item
        run.font.name = "Arial"
        run.font.size = Pt(size)
        run.font.color.rgb = color
    return box


def add_notes(slide, text):
    frame = slide.notes_slide.notes_text_frame
    frame.text = text


def add_footer(slide, number):
    add_text(slide, 0.75, 7.08, 8.0, 0.25, "AvitoType / защита проекта", 8.5,
             color=MUTED)
    add_text(slide, 11.9, 7.08, 0.7, 0.25, str(number), 8.5, color=MUTED,
             align=PP_ALIGN.RIGHT)


def add_slide(kicker, title, number, notes=""):
    slide = prs.slides.add_slide(BLANK)
    slide.background.fill.solid()
    slide.background.fill.fore_color.rgb = BG
    add_text(slide, 0.75, 0.45, 11.5, 0.3, kicker.upper(), 10.5, True, ACCENT_LIGHT)
    add_text(slide, 0.75, 0.8, 11.8, 0.9, title, 31, True, TEXT, line=0.95)
    rule = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.75), Inches(1.72),
                                  Inches(1.15), Inches(0.045))
    rule.fill.solid()
    rule.fill.fore_color.rgb = ACCENT
    rule.line.fill.background()
    rule.shadow.inherit = False
    add_footer(slide, number)
    if notes:
        add_notes(slide, notes)
    return slide


def add_panel(slide, left, top, width, height):
    panel = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(left), Inches(top),
                                   Inches(width), Inches(height))
    panel.fill.solid()
    panel.fill.fore_color.rgb = WHITE
    panel.line.color.rgb = RGBColor(0xD9, 0xD2, 0xC5)
    panel.line.width = Pt(0.75)
    panel.shadow.inherit = False
    return panel


def add_fit_picture(slide, path, left, top, max_w, max_h, center=True):
    path = Path(path)
    with Image.open(path) as image:
        width_px, height_px = image.size
    scale = min(max_w / width_px, max_h / height_px)
    width = width_px * scale
    height = height_px * scale
    x = left + (max_w - width) / 2 if center else left
    y = top + (max_h - height) / 2 if center else top
    return slide.shapes.add_picture(str(path), Inches(x), Inches(y),
                                    width=Emu(int(width * 914400)),
                                    height=Emu(int(height * 914400)))


def add_screenshot(slide, path, left, top, width, caption):
    with Image.open(path) as image:
        width_px, height_px = image.size
    height = width * height_px / width_px
    border = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(left), Inches(top),
                                    Inches(width), Inches(height))
    border.fill.background()
    border.line.color.rgb = RGBColor(0x3A, 0x3A, 0x42)
    border.line.width = Pt(1)
    border.shadow.inherit = False
    slide.shapes.add_picture(str(path), Inches(left), Inches(top),
                             width=Inches(width), height=Inches(height))
    add_text(slide, left, top + height + 0.08, width, 0.3, caption, 9.5, color=MUTED)
    return height


def add_card(slide, left, top, width, height, title, lines, number=None):
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(left), Inches(top),
                                  Inches(width), Inches(height))
    card.fill.solid()
    card.fill.fore_color.rgb = PANEL
    card.line.color.rgb = LINE
    card.line.width = Pt(1)
    card.shadow.inherit = False
    card.adjustments[0] = 0.05
    if number:
        add_text(slide, left + 0.25, top + 0.2, 0.8, 0.4, number, 18, True, ACCENT_LIGHT)
        title_top = top + 0.62
    else:
        title_top = top + 0.25
    add_text(slide, left + 0.25, title_top, width - 0.5, 0.35, title, 14.5, True, TEXT)
    add_bullets(slide, lines, left + 0.25, title_top + 0.42, width - 0.5,
                height - (title_top - top) - 0.6, 10.8, MUTED, 1.1, 3)
    return card


# 1. Титул
slide = prs.slides.add_slide(BLANK)
slide.background.fill.solid()
slide.background.fill.fore_color.rgb = BG
add_text(slide, 0.8, 0.75, 5.5, 0.3, "ДРОП 001 / 26SS", 10.5, True, ACCENT_LIGHT)
add_text(slide, 0.75, 1.15, 6.8, 1.0, "AVITOTYPE", 52, True, TEXT, font="Arial Black")
add_text(slide, 0.8, 2.15, 6.5, 0.4, "архивный стритвир", 19, color=ACCENT_LIGHT)
add_text(slide, 0.8, 2.85, 6.3, 1.1,
         "Веб-приложение для продажи архивного стритвира", 24, True, TEXT, line=1.05)
add_text(slide, 0.8, 4.05, 6.3, 0.4,
         "Задания 2 и 3: проект, макет и реализация части функционала", 12.5, color=MUTED)
add_text(slide, 0.8, 5.35, 6.3, 0.3, "Фронтенд: [ФИО 1]", 11.5, color=MUTED)
add_text(slide, 0.8, 5.65, 6.3, 0.3, "Бэкенд: [ФИО 2]", 11.5, color=MUTED)
add_text(slide, 0.8, 5.95, 6.3, 0.3, "База данных и деплой: [ФИО 3]", 11.5, color=MUTED)
add_text(slide, 0.8, 6.65, 3.0, 0.3, "2026", 10.5, color=MUTED)
photo = add_fit_picture(slide, SHOTS / "01-home-dark.png", 7.35, 1.2, 5.2, 5.3)
add_notes(slide, "Здравствуйте! Мы команда AvitoType. Я [имя], отвечаю за фронтенд. "
                 "Со мной [имя] на бэкенде и [имя] на базе данных и деплое. "
                 "Покажем, как из трёх страниц получилось полноценное веб-приложение. "
                 "В демо-каталоге одиннадцать вещей.")

# 2. Проблема
slide = add_slide("01 / проблема", "Архивный стритвир продают хаотично", 2,
                  "Архивная одежда продаётся в объявлениях и чатах. Там нет структуры: "
                  "состояние, дефекты и замеры приходится выяснять в переписке. "
                  "Мы сделали маленький курируемый дроп с честными карточками.")
add_bullets(slide, [
    "Одна вещь, один экземпляр: после заказа вещь становится проданной",
    "Покупателю нужны состояние, дефекты, замеры и цена, а не только фото",
    "Авито даёт массовость, Telegram скорость, но не даёт истории заказов",
    "Наш формат: дроп из одиннадцати позиций и инвентарный склад вместо бутика",
], 0.8, 2.15, 5.6, 4.4, 15, TEXT, 1.2, 12)
add_screenshot(slide, SHOTS / "01-home-dark.png", 6.9, 2.15, 5.7, "Витрина, тёмная тема")

# 3. Что умеет
slide = add_slide("02 / продукт", "Что умеет приложение", 3,
                  "Двенадцать экранов. Каталог с серверными фильтрами, карточка вещи, "
                  "избранное, корзина, оформление, успех, история заказов, калькулятор, "
                  "контакты, о проекте и 404.")
add_bullets(slide, [
    "Каталог: поиск, фильтры, сортировка, пустые состояния и ошибки",
    "Карточка вещи: состояние A/B/C, дефекты, замеры, продано",
    "Избранное и корзина живут в браузере, заказы на сервере",
    "Оформление с валидацией, доставкой и согласием",
    "Успех, история, отмена с возвратом вещи в наличие",
    "Калькулятор выручки и контакты с сохранением сообщения",
], 0.8, 2.15, 5.6, 4.6, 14.5, TEXT, 1.15, 9)
add_screenshot(slide, SHOTS / "02-catalog-dark.png", 6.9, 2.15, 5.7, "Каталог с фильтрами")

# 4. Команда
slide = add_slide("03 / команда", "Три роли, три проверяемых результата", 4,
                  "У каждого своя зона. Фронтенд делает public и экраны, бэкенд server и API, "
                  "третий отвечает за схему, Docker, Nginx и CI. Общие: отчёт, презентация и речь.")
add_card(slide, 0.8, 2.1, 3.7, 3.9, "Фронтенд", [
    "SPA и роутинг",
    "Каталог, карточка, корзина",
    "Состояния и доступность",
    "Адаптив и темы",
    "Скриншоты и макет",
], "01")
add_card(slide, 4.8, 2.1, 3.7, 3.9, "Бэкенд", [
    "Express 5 и REST API",
    "Валидация запросов",
    "Транзакции заказа и отмены",
    "Серверные цены и 409",
    "18 интеграционных тестов",
], "02")
add_card(slide, 8.8, 2.1, 3.7, 3.9, "БД и деплой", [
    "Схема SQLite и сиды",
    "CHECK, FK, индексы",
    "Docker и compose",
    "Nginx, healthcheck",
    "CI, бэкап, инструкция",
], "03")
add_text(slide, 0.8, 6.25, 11.5, 0.4,
         "Общие задачи: дизайн-документ, отчёт, презентация, речь, ревью и демо.",
         12, color=MUTED)

# 5. Архитектура
slide = add_slide("04 / архитектура", "SPA, API и SQLite на одном origin", 5,
                  "Express отдаёт статику и API. SQLite через встроенный node:sqlite. "
                  "Корзина и избранное в localStorage, заказы в базе. CORS не нужен.")
add_bullets(slide, [
    "Express 5: статика public/ и REST API",
    "node:sqlite без нативных зависимостей",
    "Подготовленные запросы и транзакции",
    "Один origin: CSP, заголовки, никакого CORS",
    "Docker, именованный volume /data, healthcheck",
], 0.8, 2.1, 4.6, 4.2, 14, TEXT, 1.15, 10)
add_panel(slide, 5.7, 2.0, 6.9, 4.85)
add_fit_picture(slide, DIAGRAMS / "architecture.png", 5.85, 2.15, 6.6, 4.55)

# 6. Данные
slide = add_slide("05 / данные", "Четыре таблицы и честная история", 6,
                  "products, orders, order_items, messages. Позиции заказа хранят снимок "
                  "цены и названия. Заказ идёт в транзакции, отмена возвращает вещи.")
add_bullets(slide, [
    "Продукт: цена, статус, дефекты, замеры",
    "Заказ: клиент, доставка, суммы, статус",
    "Позиция: снимок цены и названия",
    "Отмена возвращает вещи в available",
    "Демо сбрасывается npm run reset",
], 0.8, 2.1, 4.5, 4.2, 14, TEXT, 1.15, 10)
add_panel(slide, 5.5, 1.95, 7.1, 5.05)
add_fit_picture(slide, DIAGRAMS / "er.png", 5.65, 2.1, 6.8, 4.75)

# 7. Интерфейс 1
slide = add_slide("06 / интерфейс", "Витрина и каталог", 7,
                  "Тёмная тема по умолчанию, инвентарные номера, состояние и честные дефекты. "
                  "Фильтры и поиск работают по серверу.")
add_screenshot(slide, SHOTS / "01-home-dark.png", 0.75, 2.05, 5.85, "Главная, тёмная тема")
add_screenshot(slide, SHOTS / "02-catalog-dark.png", 6.85, 2.05, 5.85, "Каталог с фильтрами")

# 8. Интерфейс 2
slide = add_slide("07 / интерфейс", "Вещь, заказ и успех", 8,
                  "Карточка вещи показывает состояние и замеры. Корзина честно пишет, что "
                  "доставка считается на оформлении. После заказа вещь становится проданной.")
add_screenshot(slide, SHOTS / "03-product-available.png", 0.55, 2.05, 4.0, "Карточка вещи")
add_screenshot(slide, SHOTS / "07-checkout.png", 4.7, 2.05, 4.0, "Оформление")
add_screenshot(slide, SHOTS / "09-success.png", 8.85, 2.05, 4.0, "Заказ принят")

# 9. Путь
slide = add_slide("08 / путь", "Пять шагов до заказа", 9,
                  "Путь покупателя: каталог, вещь, корзина, оформление, успех. "
                  "На каждом шаге есть свои состояния и проверки.")
steps = [
    ("01", "Каталог", "Поиск, фильтры, сортировка"),
    ("02", "Вещь", "Состояние, дефекты, замеры"),
    ("03", "Корзина", "Снимки позиций, сумма"),
    ("04", "Оформление", "Валидация и доставка"),
    ("05", "Успех", "Номер, итог, история"),
]
for index, (number, title, text) in enumerate(steps):
    left = 0.55 + index * 2.5
    add_card(slide, left, 2.15, 2.2, 2.0, title, [text], number)
add_text(slide, 0.8, 4.7, 11.5, 0.4,
         "Если вещь уже продана, сервер возвращает 409 и просит убрать её из корзины.",
         13, color=MUTED)
add_text(slide, 0.8, 5.25, 11.5, 0.4,
         "Отмена заказа возвращает вещь в наличие, история заказов хранится в базе.",
         13, color=MUTED)
add_text(slide, 0.8, 6.0, 11.5, 0.5,
         "Данные заказов привязаны к клиентскому UUID, без авторизации.",
         13, color=ACCENT_LIGHT)

# 10. Тесты
slide = add_slide("09 / проверки", "18 тестов и серверная правда", 10,
                  "18 интеграционных тестов. Отдельно проверили подмену цены, двойную продажу, "
                  "отмену, чужой заказ, рестарт базы и битый JSON.")
add_bullets(slide, [
    "18 из 18 интеграционных тестов",
    "Цена из запроса игнорируется",
    "Два заказа одной вещи: 201 и 409",
    "Отмена возвращает вещь, повтор даёт 409",
    "Чужой заказ: 404",
    "Битый JSON: 400 без стектрейса",
], 0.8, 2.1, 6.6, 4.3, 14, TEXT, 1.15, 9)
big = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(7.8), Inches(2.15),
                             Inches(4.6), Inches(2.1))
big.fill.solid()
big.fill.fore_color.rgb = PANEL
big.line.color.rgb = ACCENT
big.line.width = Pt(1.5)
big.shadow.inherit = False
big.adjustments[0] = 0.06
add_text(slide, 8.05, 2.35, 4.1, 0.3, "Интеграционные тесты", 10.5, color=MUTED)
add_text(slide, 8.05, 2.7, 4.1, 0.9, "18 / 18", 42, True, OK)
add_text(slide, 8.05, 3.6, 4.1, 0.4, "npm test", 12, color=MUTED)
add_text(slide, 7.8, 4.55, 4.7, 0.9,
         "Плюс 360 px по 12 маршрутам, клавиатура, обе темы и контраст 4.5:1.",
         12, color=MUTED, line=1.2)

# 11. Деплой
slide = add_slide("10 / деплой", "Docker, Nginx и CI как артефакты", 11,
                  "Dockerfile на Node 24 Alpine, compose с именованным volume и loopback-портом, "
                  "healthcheck, Nginx с TLS и CI на GitHub Actions. Docker локально не проверялся: "
                  "его нет в окружении.")
add_bullets(slide, [
    "Dockerfile: Node 24 Alpine, пользователь node",
    "Compose: loopback 3000, именованный volume /data",
    "Healthcheck на /api/health",
    "Nginx: TLS, gzip, прокси на 3000",
    "CI: npm ci и npm test на Node 24",
    "Честно: docker compose up не запускался",
], 0.8, 2.1, 5.6, 4.2, 13.5, TEXT, 1.15, 8)
add_panel(slide, 6.5, 2.2, 6.2, 2.0)
add_fit_picture(slide, DIAGRAMS / "deploy.png", 6.6, 2.3, 6.0, 1.8)
add_text(slide, 6.5, 4.45, 6.2, 0.35,
         "Локальный запуск: npm ci, npm test, npm start.", 11.5, color=MUTED)
add_text(slide, 6.5, 4.8, 6.2, 0.35,
         "Публичного адреса нет: сдаются файлы и инструкция.", 11.5, color=MUTED)

# 12. Итоги
slide = add_slide("11 / итоги", "Что получилось", 12,
                  "Проект закрывает задания 2 и 3. Документация, макет, работающая часть "
                  "функционала, тесты и артефакты деплоя. Следующий шаг: авторизация, оплата, "
                  "PostgreSQL и реальный сервер.")
numbers = [
    ("12", "экранов"),
    ("30", "требований"),
    ("11", "позиций"),
    ("18", "тестов"),
    ("9", "диаграмм"),
]
for index, (value, label) in enumerate(numbers):
    left = 0.55 + index * 2.45
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(left), Inches(2.15),
                                  Inches(2.3), Inches(1.8))
    card.fill.solid()
    card.fill.fore_color.rgb = PANEL
    card.line.color.rgb = LINE
    card.shadow.inherit = False
    card.adjustments[0] = 0.06
    add_text(slide, left + 0.18, 2.35, 1.95, 0.8, value, 36, True, ACCENT_LIGHT)
    add_text(slide, left + 0.18, 3.2, 1.95, 0.35, label, 11.5, color=MUTED)
add_text(slide, 0.8, 4.45, 11.5, 0.4,
         "Следующие шаги: авторизация, оплата, PostgreSQL, админка и реальный деплой.",
         13, color=TEXT)
add_text(slide, 0.8, 5.3, 11.5, 0.7, "Спасибо. Вопросы?", 30, True, TEXT)
add_text(slide, 0.8, 6.15, 11.5, 0.4,
         "Документация: docs/design.md, docs/verification.md, docs/report/.",
         11, color=MUTED)

prs.save(OUT)
print("saved presentation")
print("slides", len(prs.slides))
