#!/usr/bin/env python3
"""Рендер Mermaid-диаграмм в PNG через mermaid.ink.

Запуск из папки docs/diagrams:
    python render.py
    python render.py --force
"""

import base64
import json
import sys
import time
import urllib.request
import zlib
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent
THEME = {
    "theme": "neutral",
    "themeVariables": {
        "fontFamily": "Arial, sans-serif",
        "fontSize": "16px",
        "primaryColor": "#EFE7F8",
        "primaryTextColor": "#1A1A1A",
        "primaryBorderColor": "#6B21A8",
        "lineColor": "#4A4A4A",
        "secondaryColor": "#F3EFE7",
        "tertiaryColor": "#FFFFFF",
    },
}


def render(code: str) -> bytes:
    payload = {"code": code, "mermaid": THEME}
    raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
    compressor = zlib.compressobj(9, zlib.DEFLATED, 15, 8, zlib.Z_DEFAULT_STRATEGY)
    packed = base64.urlsafe_b64encode(
        compressor.compress(raw) + compressor.flush()
    ).decode("ascii")
    url = (
        "https://mermaid.ink/img/pako:"
        + packed
        + "?type=png&bgColor=FFFFFF&width=1600"
    )
    request = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(request, timeout=120) as response:
        return response.read()


def main() -> int:
    force = "--force" in sys.argv
    failures = []
    for source in sorted(ROOT.glob("*.mmd")):
        target = source.with_suffix(".png")
        if target.exists() and not force:
            print("skip", target.name)
            continue

        code = source.read_text(encoding="utf-8")
        for attempt in range(1, 4):
            try:
                data = render(code)
                if len(data) < 1000:
                    raise ValueError("слишком маленький ответ")
                target.write_bytes(data)
                with Image.open(target) as image:
                    print("ok", target.name, image.size, len(data))
                break
            except Exception as error:  # noqa: BLE001
                print("retry", source.name, attempt, error)
                time.sleep(3)
        else:
            failures.append(source.name)
            print("FAIL", source.name)

    if failures:
        print("Не отрендерены:", ", ".join(failures))
        return 1

    print("Готово.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
