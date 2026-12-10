#!/usr/bin/env python3
"""
Varre as páginas do Itch.io em um navegador real (Chromium via Playwright),
clica em "More information" e extrai a data de publicação (Published / Release date)
para atualizar `ano` e `data_lancamento` em data/jogos.json.

Instalação (apenas 1 vez):
    pip install playwright
    playwright install chromium

Uso:
    python scripts/varrer_datas_itch.py
    python scripts/varrer_datas_itch.py --visivel   # abre a janela do navegador pra acompanhar
"""

import argparse
import json
import re
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT_DIR / "data" / "jogos.json"

MONTH_MAP = {
    "january": "jan.", "february": "fev.", "march": "mar.", "april": "abr.",
    "may": "mai.", "june": "jun.", "july": "jul.", "august": "ago.",
    "september": "set.", "october": "out.", "november": "nov.", "december": "dez.",
    "jan": "jan.", "feb": "fev.", "mar": "mar.", "apr": "abr.",
    "jun": "jun.", "jul": "jul.", "aug": "ago.", "sep": "set.",
    "oct": "out.", "nov": "nov.", "dec": "dez.",
}


def parse_itch_date(raw: str):
    raw = (raw or "").strip()
    m1 = re.search(r"([A-Za-z]+)\s+(\d{1,2}),?\s+(20\d{2}|19\d{2})", raw)
    if m1:
        mon = MONTH_MAP.get(m1.group(1).lower())
        if mon:
            return int(m1.group(3)), f"{int(m1.group(2))} {mon} {m1.group(3)}"
    m2 = re.search(r"(\d{1,2})\s+([A-Za-z]+)\s+(20\d{2}|19\d{2})", raw)
    if m2:
        mon = MONTH_MAP.get(m2.group(2).lower())
        if mon:
            return int(m2.group(3)), f"{int(m2.group(1))} {mon} {m2.group(3)}"
    m3 = re.search(r"(20\d{2}|19\d{2})-(\d{2})-(\d{2})", raw)
    if m3:
        mons = ["", "jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."]
        mi = int(m3.group(2))
        if 1 <= mi <= 12:
            return int(m3.group(1)), f"{int(m3.group(3))} {mons[mi]} {m3.group(1)}"
    m4 = re.search(r"(20\d{2}|19\d{2})", raw)
    if m4:
        return int(m4.group(1)), m4.group(1)
    return None, None


def main() -> int:
    parser = argparse.ArgumentParser(description="Varre datas de publicação no Itch.io via Playwright.")
    parser.add_argument("--visivel", action="store_true", help="Mostra a janela do navegador durante a varredura")
    parser.add_argument("--todos", action="store_true", help="Revarre mesmo jogos que já têm data_lancamento")
    args = parser.parse_args()

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("Playwright não está instalado. Rode uma vez no terminal:", file=sys.stderr)
        print("  pip install playwright", file=sys.stderr)
        print("  playwright install chromium", file=sys.stderr)
        return 1

    catalogo = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    jogos = catalogo.get("jogos", [])

    alvos = [
        j for j in jogos
        if (j.get("links") or {}).get("itch")
        and "itch.io/" in (j.get("links") or {}).get("itch", "")
        and (args.todos or not j.get("data_lancamento"))
    ]
    print(f"Total de jogos do Itch.io para varrer: {len(alvos)}")

    atualizados = 0
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=not args.visivel)
        page = browser.new_page()

        for idx, j in enumerate(alvos, 1):
            url = j["links"]["itch"]
            print(f"[{idx}/{len(alvos)}] {j['titulo']} -> {url}")
            try:
                page.goto(url, wait_until="domcontentloaded", timeout=20000)

                # Clica em "More information" se existir
                toggle = page.locator("a.toggle_info_btn").first
                if toggle.count() > 0:
                    try:
                        toggle.click(timeout=3000)
                        page.wait_for_timeout(400)
                    except Exception:
                        pass

                # Procura Published / Release date / Updated na tabela
                raw_date = ""
                for label in ("Published", "Release date", "Updated"):
                    row = page.locator(f".info_panel_wrapper tr:has(td:text-is('{label}'))").first
                    if row.count() > 0:
                        abbr = row.locator("abbr").first
                        if abbr.count() > 0:
                            raw_date = abbr.get_attribute("title") or abbr.inner_text()
                        else:
                            raw_date = row.locator("td").nth(1).inner_text()
                        if raw_date:
                            break

                if raw_date:
                    yr, fmt = parse_itch_date(raw_date)
                    if yr and fmt:
                        j["ano"] = yr
                        j["data_lancamento"] = fmt
                        atualizados += 1
                        print(f"   -> OK: {fmt} (ano {yr})")
                    else:
                        print(f"   -> Data não reconhecida: {raw_date}")
                else:
                    print("   -> Sem campo Published/Release date visível")
            except Exception as exc:
                print(f"   -> Erro: {exc}")

        browser.close()

    if atualizados:
        DATA_FILE.write_text(json.dumps(catalogo, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"\nConcluído! Datas atualizadas: {atualizados} de {len(alvos)}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
