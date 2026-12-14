#!/usr/bin/env python3
"""Компактная презентация AvitoType, 12 слайдов."""

from pathlib import Path

from PIL import Image
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE
from pptx.enum.text import MSO_ANCHOR, PP_ALIGN
from pptx.util import Inches, Pt

ROOT = Path(__file__).resolve().parent
PROJECT = ROOT.parent.parent
SHOTS = ROOT / "screenshots"
DIAGRAMS = PROJECT / "docs" / "diagrams"
OUT = ROOT / "AvitoType_презентация_кратко.pptx"

BG = RGBColor(0x14, 0x14, 0x13)
PANEL = RGBColor(0x1D, 0x1C, 0x19)
LINE = RGBColor(0x34, 0x33, 0x2C)
TEXT = RGBColor(0xF7, 0xF5, 0xF0)
MUTED = RGBColor(0xB4, 0xAF, 0xA3)
ACCENT = RGBColor(0xFF, 0x6A, 0x3D)
ACCENT_LIGHT = RGBColor(0xFF, 0x8A, 0x5C)
OK = RGBColor(0x7C, 0xE0, 0xA3)

prs = Presentation()
prs.slide_width = Inches(13.333)
prs.slide_height = Inches(7.5)
BLANK = prs.slide_layouts[6]


def add_text(slide, left, top, width, height, text, size=16, bold=False,
             color=TEXT, font="Golos Text", align=PP_ALIGN.LEFT, line=1.1,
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


def add_bullets(slide, lines, left, top, width, height, size=15, color=TEXT,
                line=1.15, gap=7):
    box = slide.shapes.add_textbox(Inches(left), Inches(top), Inches(width), Inches(height))
    frame = box.text_frame
    frame.word_wrap = True
    frame.margin_left = 0
    frame.margin_right = 0
    frame.margin_top = 0
    frame.margin_bottom = 0
    for index, item in enumerate(lines):
        paragraph = frame.paragraphs[0] if index == 0 else frame.add_paragraph()
        paragraph.space_after = Pt(gap)
        paragraph.line_spacing = line
        run = paragraph.add_run()
        run.text = f"•  {item}"
        run.font.name = "Golos Text"
        run.font.size = Pt(size)
        run.font.color.rgb = color
    return box


def add_rule(slide, left, top, width=1.1, color=ACCENT):
    rule = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(left), Inches(top),
                                  Inches(width), Inches(0.045))
    rule.fill.solid()
    rule.fill.fore_color.rgb = color
    rule.line.fill.background()
    rule.shadow.inherit = False


def add_slide(kicker, title, number, subtitle=None):
    slide = prs.slides.add_slide(BLANK)
    slide.background.fill.solid()
    slide.background.fill.fore_color.rgb = BG
    add_text(slide, 0.7, 0.32, 11.9, 0.3, kicker.upper(), 10, True, ACCENT_LIGHT, font="Cascadia Mono")
    add_text(slide, 0.68, 0.72, 11.8, 0.85, title, 30, True, TEXT, font="Unbounded", line=0.96)
    add_rule(slide, 0.7, 1.62, 1.2)
    if subtitle:
        add_text(slide, 0.7, 1.78, 11.4, 0.55, subtitle, 13.5, False, MUTED, line=1.2)
    add_text(slide, 0.7, 7.08, 6.0, 0.25, "AvitoType / защита проекта", 8.5, False, MUTED, font="Cascadia Mono")
    add_text(slide, 12.1, 7.08, 0.6, 0.25, str(number), 8.5, False, MUTED, font="Cascadia Mono", align=PP_ALIGN.RIGHT)
    return slide


def add_panel(slide, left, top, width, height):
    panel = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(left), Inches(top),
                                   Inches(width), Inches(height))
    panel.fill.solid()
    panel.fill.fore_color.rgb = PANEL
    panel.line.color.rgb = LINE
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
                                    width=Inches(width), height=Inches(height))


def add_screenshot(slide, path, left, top, width, caption=None, max_h=5.0):
    path = Path(path)
    with Image.open(path) as image:
        width_px, height_px = image.size
    height = width * height_px / width_px
    if height > max_h:
        height = max_h
        width = height * width_px / height_px
    add_panel(slide, left - 0.06, top - 0.06, width + 0.12, height + 0.12)
    slide.shapes.add_picture(str(path), Inches(left), Inches(top),
                             width=Inches(width), height=Inches(height))
    if caption:
        add_text(slide, left, top + height + 0.1, width, 0.25, caption, 8.5, False, MUTED, font="Cascadia Mono")
    return height


def add_notes(slide, text):
    slide.notes_slide.notes_text_frame.text = text


# 1. Титул
slide = prs.slides.add_slide(BLANK)
slide.background.fill.solid()
slide.background.fill.fore_color.rgb = BG
add_text(slide, 0.75, 0.65, 5.0, 0.3, "ДРОП 001 / 26SS", 10, True, ACCENT_LIGHT, font="Cascadia Mono")
add_text(slide, 0.7, 1.1, 6.4, 1.0, "AVITOTYPE", 46, True, TEXT, font="Unbounded")
add_text(slide, 0.75, 2.05, 6.0, 0.5, "архивный стритвир", 17, False, ACCENT_LIGHT, font="Golos Text")
add_text(slide, 0.75, 2.8, 6.1, 1.3, "Веб-приложение для продажи архивного стритвира", 25, True, TEXT, font="Unbounded", line=1.02)
add_text(slide, 0.75, 4.2, 6.0, 0.7, "Задания 2 и 3: проект, интерфейс и рабочая часть функционала", 12.5, False, MUTED, line=1.25)
add_text(slide, 0.75, 5.55, 6.0, 0.3, "Фронтенд: [ФИО 1]", 10.5, False, MUTED)
add_text(slide, 0.75, 5.85, 6.0, 0.3, "Бэкенд: [ФИО 2]", 10.5, False, MUTED)
add_text(slide, 0.75, 6.15, 6.0, 0.3, "База данных и деплой: [ФИО 3]", 10.5, False, MUTED)
add_text(slide, 0.75, 6.72, 2.0, 0.3, "2026", 10, False, MUTED)
add_screenshot(slide, SHOTS / "01-home-light-crop.png", 7.05, 1.15, 5.6, "Главная, светлая тема", max_h=5.2)
add_notes(slide, "Здравствуйте! Мы команда AvitoType. Я [имя], отвечаю за фронтенд. "
                 "Со мной [имя] на бэкенде и [имя] на базе данных и деплое. "
                 "Покажем, как устроен магазин архивного стритвира, что мы проверили и где границы проекта.")

# 2. Проблема
slide = add_slide("01 / проблема", "Архив продают хаотично", 2,
                  "Авито даёт массовость, Telegram скорость, но не даёт структуры. "
                  "Покупателю приходится выяснять состояние, дефекты и замеры в переписке.")
add_bullets(slide, [
    "Одна вещь, один экземпляр: после заказа вещь становится проданной",
    "Нужны состояние A/B/C, дефекты, замеры и цена, а не только фото",
    "Наличие и цена должны проверяться на сервере, а не в браузере",
], 0.7, 2.45, 5.35, 3.7, 15, TEXT, 1.2, 12)
for index, (value, label) in enumerate([
    ("11", "лотов в демо-дропе"),
    ("5", "категорий"),
    ("1", "экземпляр каждой вещи"),
]):
    left = 6.55 + index * 2.05
    add_text(slide, left, 2.5, 1.8, 0.8, value, 38, True, ACCENT_LIGHT, font="Unbounded")
    add_text(slide, left, 3.25, 1.8, 0.6, label, 9, False, MUTED, font="Cascadia Mono", line=1.15)
add_screenshot(slide, SHOTS / "03-catalog-light-crop.png", 6.55, 3.9, 6.1, "Каталог: 11 позиций", max_h=3.0)
add_notes(slide, "Архивную одежду обычно продают в объявлениях и чатах. Состояние и замеры "
                 "приходится выяснять в переписке. Мы сделали маленький курируемый дроп: "
                 "11 лотов, пять категорий, у каждой вещи один экземпляр и честная карточка.")

# 3. Продукт
slide = add_slide("02 / продукт", "Что умеет приложение", 3,
                  "12 экранов: каталог, карточка, избранное, корзина, оформление, успех, "
                  "история, калькулятор, контакты, о проекте и 404.")
add_bullets(slide, [
    "Поиск, фильтры и сортировка по серверу",
    "Карточка вещи: состояние, дефекты, замеры",
    "Избранное и корзина в браузере",
    "Заказы и отмена на сервере",
    "Калькулятор выручки и контакты",
    "Две темы, адаптив от 360 px, клавиатура",
], 0.7, 2.45, 5.5, 4.2, 14, TEXT, 1.15, 8)
add_screenshot(slide, SHOTS / "02-home-dark-crop.png", 6.6, 2.2, 6.0, "Главная, тёмная тема", max_h=4.7)
add_notes(slide, "В приложении двенадцать экранов. Каталог с серверными фильтрами, карточка "
                 "с состоянием и замерами, избранное, корзина, оформление, успех, история заказов, "
                 "отмена, калькулятор продавца и контакты. Всё работает в двух темах и на мобильном.")

# 4. Дизайн
slide = add_slide("03 / дизайн", "Редакционная витрина", 4,
                  "Unbounded для крупных заголовков, Golos Text для текста, оранжевый акцент, "
                  "сетка 1280 px и прямые углы. Светлая тема по умолчанию, тёмная переключается.")
add_screenshot(slide, SHOTS / "01-home-light-crop.png", 0.7, 2.5, 5.8, "Светлая тема", max_h=3.8)
add_screenshot(slide, SHOTS / "02-home-dark-crop.png", 6.85, 2.5, 5.8, "Тёмная тема", max_h=3.8)
add_text(slide, 0.7, 6.55, 11.8, 0.3, "Токены: #F7F5F0 / #141413 / #FF6A3D / #151410", 9, False, MUTED, font="Cascadia Mono")
add_notes(slide, "Визуальный язык: редакционная витрина с оранжевым акцентом. Светлая тема "
                 "по умолчанию, тёмная переключается. Крупная типографика Unbounded, спокойный "
                 "Golos Text, сетка 1280 пикселей и прямые углы. Фото не приукрашиваются.")

# 5. Главная
slide = add_slide("04 / главная", "Один фокус и быстрый поиск", 5,
                  "Герой показывает вещь в фокусе, поиск ведёт в каталог, "
                  "ниже четыре последних лота и правила состояния.")
add_screenshot(slide, SHOTS / "01-home-light-crop.png", 0.7, 2.15, 7.2, "Главная: герой, поиск, первый дроп", max_h=4.7)
add_bullets(slide, [
    "Поиск по названию и описанию",
    "Кнопка «Смотреть в наличии»",
    "Четыре последних лота",
    "Правила состояния и доставки",
    "Переход к калькулятору продавца",
], 8.25, 2.25, 4.2, 4.0, 14, TEXT, 1.2, 10)
add_notes(slide, "На главной один фокус: крупный заголовок и вещь в рамке. Поиск ведёт в каталог, "
                 "блок «Первый дроп» показывает четыре последних лота, ниже объясняются состояния "
                 "и доставка. Отдельная кнопка ведёт к калькулятору продавца.")

# 6. Карточка
slide = add_slide("05 / вещь", "Правда о вещи до покупки", 6,
                  "Карточка показывает состояние, дефекты, замеры и статус. "
                  "Цена и наличие приходят с сервера.")
add_screenshot(slide, SHOTS / "04-product-light.png", 0.7, 2.1, 6.1, "Карточка вещи", max_h=4.8)
add_bullets(slide, [
    "Состояние A/B/C и расшифровка",
    "Список дефектов без обещаний «как новое»",
    "Замеры: грудь, длина, рукав, плечи",
    "Цена, размер, дроп и статус",
    "«В корзину» и «В избранное»",
], 7.15, 2.2, 5.25, 4.2, 14.5, TEXT, 1.2, 10)
add_notes(slide, "Карточка вещи показывает главное до покупки: состояние, дефекты и замеры. "
                 "Описание честное, без обещаний «как новое». Дальше идут кнопки «В корзину» "
                 "и «В избранное». Цена и наличие приходят с сервера.")

# 7. Путь заказа
slide = add_slide("06 / заказ", "Пять шагов до заказа", 7,
                  "Каталог, вещь, корзина, оформление, успех. На каждом шаге есть загрузка, "
                  "пустое состояние и ошибка.")
steps = [
    ("01", "Каталог", "Поиск и фильтры"),
    ("02", "Вещь", "Состояние и замеры"),
    ("03", "Корзина", "Снимки позиций"),
    ("04", "Оформление", "Валидация и доставка"),
    ("05", "Успех", "Номер и история"),
]
for index, (number, title, text) in enumerate(steps):
    top = 2.15 + index * 0.82
    add_text(slide, 0.75, top, 0.55, 0.35, number, 11, True, ACCENT_LIGHT, font="Cascadia Mono")
    add_text(slide, 1.35, top - 0.02, 4.0, 0.3, title, 14, True, TEXT, font="Golos Text")
    add_text(slide, 1.35, top + 0.28, 4.0, 0.3, text, 10, False, MUTED)
add_screenshot(slide, SHOTS / "06-checkout-light.png", 6.15, 2.1, 6.4, "Оформление: контакты, доставка, итог", max_h=4.5)
add_notes(slide, "Путь покупателя: каталог, вещь, корзина, оформление, успех. На каждом шаге "
                 "есть свои состояния. Если вещь продана между корзиной и оформлением, сервер "
                 "вернёт 409 и попросит убрать её. После заказа появляется номер и история, "
                 "а отмена возвращает вещь в наличие.")

# 8. Архитектура
slide = add_slide("07 / архитектура", "SPA, API и SQLite на одном origin", 8,
                  "Express 5 отдаёт статику и REST API. SQLite через встроенный node:sqlite. "
                  "Корзина и избранное в localStorage, заказы в базе.")
add_bullets(slide, [
    "HTML, CSS и JavaScript без сборки",
    "Express 5: статика и REST API",
    "node:sqlite без нативных зависимостей",
    "Подготовленные запросы и транзакции",
    "Один origin: CSP и защитные заголовки",
], 0.7, 2.5, 4.6, 4.0, 14, TEXT, 1.2, 9)
add_panel(slide, 5.6, 2.05, 7.05, 4.9)
add_fit_picture(slide, DIAGRAMS / "architecture.png", 5.75, 2.2, 6.75, 4.55)
add_notes(slide, "Фронтенд это SPA на обычных HTML, CSS и JavaScript, без сборки. Сервер на Express 5 "
                 "отдаёт статику и REST API с одного origin. База SQLite через встроенный node:sqlite, "
                 "без нативных зависимостей. Корзина и избранное лежат в localStorage, заказы в базе.")

# 9. Данные и API
slide = add_slide("08 / данные", "Четыре таблицы и понятный API", 9,
                  "products, orders, order_items, messages. Позиции заказа хранят снимок цены "
                  "и названия, поэтому история не меняется.")
add_panel(slide, 0.7, 2.05, 5.7, 4.8)
add_text(slide, 0.95, 2.25, 4.8, 0.3, "Схема данных", 12, True, ACCENT_LIGHT, font="Cascadia Mono")
rows = [
    ("products", "11 вещей: цена, статус, дефекты, замеры"),
    ("orders", "номер, клиент, доставка, суммы, статус"),
    ("order_items", "снимок названия, цены и размера"),
    ("messages", "имя, email и текст сообщения"),
]
for index, (name, text) in enumerate(rows):
    top = 2.72 + index * 0.9
    add_text(slide, 0.95, top, 1.65, 0.3, name, 10.5, True, ACCENT_LIGHT, font="Cascadia Mono")
    add_text(slide, 2.6, top - 0.02, 3.5, 0.55, text, 11, False, TEXT, line=1.1)
    add_rule(slide, 0.95, top + 0.62, 4.9, LINE)
add_text(slide, 0.95, 6.25, 5.0, 0.35, "Позиции заказа не зависят от правок каталога.", 8.5, False, MUTED, font="Cascadia Mono")
add_bullets(slide, [
    "8 маршрутов API: каталог, заказ, отмена, сообщения",
    "Цены и доставка считаются только на сервере",
    "Ошибки: 400, 404, 409, 500 в едином формате",
    "Подготовленные запросы и CSP",
    "X-Client-Id привязывает заказы к браузеру",
], 6.7, 2.35, 5.8, 4.2, 14, TEXT, 1.2, 10)
add_notes(slide, "В базе четыре таблицы: товары, заказы, позиции заказа и сообщения. "
                 "Позиции хранят снимок названия, цены и размера, чтобы история не менялась. "
                 "API отдаёт каталог, создаёт заказ, отменяет его и сохраняет сообщения. "
                 "Цены и доставку считает только сервер.")

# 10. Тесты
slide = add_slide("09 / проверки", "18 тестов и серверная правда", 10,
                  "18 интеграционных тестов. Отдельно проверены подмена цены, двойная продажа, "
                  "отмена, чужой заказ, рестарт базы и битый JSON.")
add_text(slide, 0.8, 2.2, 3.2, 1.2, "18 / 18", 44, True, OK, font="Unbounded")
add_text(slide, 0.8, 3.2, 3.2, 0.4, "npm test", 11, False, MUTED, font="Cascadia Mono")
add_bullets(slide, [
    "Подмена цены игнорируется",
    "Два заказа одной вещи: 201 и 409",
    "Отмена возвращает вещь",
    "Чужой заказ: 404",
    "Битый JSON: 400 без стектрейса",
], 0.8, 4.0, 4.4, 2.4, 12.5, TEXT, 1.15, 6)
add_text(slide, 6.15, 2.2, 5.7, 0.4, "Проверки интерфейса", 12, True, ACCENT_LIGHT, font="Cascadia Mono")
add_bullets(slide, [
    "360, 390, 768, 1024 и 1440 px",
    "Клавиатура и видимый фокус",
    "Обе темы и контраст",
    "Lighthouse: 100 accessibility",
    "Lighthouse: 100 best practices и SEO",
    "Битый localStorage и падение API",
], 6.15, 2.7, 6.1, 3.6, 13.5, TEXT, 1.2, 8)
add_notes(slide, "У нас 18 интеграционных тестов, все зелёные. Отдельно проверили подмену цены, "
                 "двойную продажу, отмену, чужой заказ, рестарт базы и битый JSON. Ручные проверки: "
                 "пять разрешений, клавиатура, обе темы, контраст и Lighthouse.")

# 11. Деплой
slide = add_slide("10 / деплой", "Docker, Nginx и CI как артефакты", 11,
                  "Dockerfile на Node 24 Alpine, именованные volume, healthcheck, Nginx с TLS "
                  "и CI на GitHub Actions. Docker локально не проверялся.")
add_bullets(slide, [
    "Dockerfile: Node 24 Alpine, пользователь node",
    "Compose: loopback 3000, volume /data",
    "Healthcheck на /api/health",
    "Nginx: TLS, gzip, прокси на 3000",
    "CI: npm ci и npm test на Node 24",
    "Честно: docker compose up не запускался",
], 0.7, 2.2, 5.6, 4.2, 13.5, TEXT, 1.15, 8)
add_panel(slide, 6.5, 2.2, 6.2, 3.05)
add_text(slide, 6.75, 2.4, 4.8, 0.3, "Стек деплоя", 11, True, ACCENT_LIGHT, font="Cascadia Mono")
deploy_rows = [
    ("01", "Nginx", "TLS, gzip, прокси на 3000"),
    ("02", "Express 5", "Node 24, 127.0.0.1:3000"),
    ("03", "SQLite", "volume /data, healthcheck"),
]
for index, (number, name, text) in enumerate(deploy_rows):
    top = 2.82 + index * 0.78
    add_text(slide, 6.75, top, 0.45, 0.3, number, 10, True, ACCENT_LIGHT, font="Cascadia Mono")
    add_text(slide, 7.3, top - 0.02, 1.6, 0.3, name, 12.5, True, TEXT, font="Golos Text")
    add_text(slide, 8.95, top, 3.5, 0.35, text, 10.5, False, MUTED)
    add_rule(slide, 6.75, top + 0.55, 5.6, LINE)
add_text(slide, 6.5, 5.55, 6.2, 0.35, "Локально: npm ci, npm test, npm start.", 11, False, MUTED)
add_text(slide, 6.5, 5.9, 6.2, 0.35, "Публичного адреса нет: сдаются файлы и инструкция.", 11, False, MUTED)
add_notes(slide, "Dockerfile на Node 24 Alpine, compose с именованным volume и публикацией только "
                 "на loopback, healthcheck на /api/health. В продакшене Nginx с TLS проксирует на 3000. "
                 "CI на GitHub Actions запускает npm ci и npm test. Честно: Docker в окружении не установлен, "
                 "поэтому compose локально не запускался.")

# 12. Итоги
slide = add_slide("11 / итоги", "Что получилось", 12,
                  "Проект закрывает задания 2 и 3: документация, макет, работающая часть "
                  "функционала, тесты и артефакты деплоя.")
numbers = [
    ("12", "экранов"),
    ("11", "лотов"),
    ("18", "тестов"),
    ("2", "темы"),
]
for index, (value, label) in enumerate(numbers):
    left = 0.7 + index * 3.0
    add_text(slide, left, 2.25, 2.4, 0.8, value, 40, True, ACCENT_LIGHT, font="Unbounded")
    add_text(slide, left, 3.1, 2.4, 0.35, label, 11, False, MUTED, font="Cascadia Mono")
add_text(slide, 0.7, 4.35, 11.6, 0.4, "Следующие шаги: авторизация, оплата, PostgreSQL, админка и реальный деплой.", 13, False, TEXT)
add_text(slide, 0.7, 5.3, 11.6, 0.7, "Спасибо. Вопросы?", 30, True, TEXT, font="Unbounded")
add_text(slide, 0.7, 6.2, 11.6, 0.3, "Документация: docs/design.md, docs/verification.md, docs/report-compact/.", 9.5, False, MUTED, font="Cascadia Mono")
add_notes(slide, "Получилось 12 экранов, 11 лотов в демо-каталоге, 18 тестов и две темы. "
                 "У каждой роли есть реальный код и артефакт. Дальше: авторизация, оплата, PostgreSQL, "
                 "админка и реальный деплой. Спасибо! Готовы ответить на вопросы.")

prs.save(OUT)
print("saved", OUT)
print("slides", len(prs.slides))
