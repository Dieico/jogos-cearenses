#!/usr/bin/env python3
"""
Atualiza data/arrecadacao.json lendo estimativas públicas das páginas do Gamalytic
para os jogos cearenses com status 'Lançado' e link da Steam em data/jogos.json.

Uso:
    python scripts/atualizar_arrecadacao.py           # atualiza todos os jogos Steam lançados
    python scripts/atualizar_arrecadacao.py --appid 4246300  # atualiza apenas 1 jogo e mescla
"""

import argparse
import json
import re
from datetime import date
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
JOGOS_PATH = ROOT_DIR / "data" / "jogos.json"
ARREC_PATH = ROOT_DIR / "data" / "arrecadacao.json"


def parse_short_number(token: str) -> float:
    s = token.strip().replace("$", "").replace(",", "").upper()
    mult = 1.0
    if s.endswith("K"):
        mult = 1000.0
        s = s[:-1]
    elif s.endswith("M"):
        mult = 1000000.0
        s = s[:-1]
    return float(s) * mult


def extract_stats(page_text: str) -> dict:
    res = {}
    m_rev = re.search(
        r"Gross revenue(?:\s*\([^)]*\))?:?\s*\n?\s*\$([0-9.,]+[KM]?)\s*\(\$([0-9.,]+[KM]?)\s*-\s*\$([0-9.,]+[KM]?)\)",
        page_text,
        re.I,
    )
    if m_rev:
        res["gross_revenue_usd"] = round(parse_short_number(m_rev.group(1)))
        res["revenue_min_usd"] = round(parse_short_number(m_rev.group(2)))
        res["revenue_max_usd"] = round(parse_short_number(m_rev.group(3)))
        res["revenue_range"] = f"${m_rev.group(2)} - ${m_rev.group(3)}"

    m_cop = re.search(
        r"Copies sold:?\s*\n?\s*([0-9.,]+[KM]?)\s*\(([0-9.,]+[KM]?\s*-\s*[0-9.,]+[KM]?)\)",
        page_text,
        re.I,
    )
    if m_cop:
        res["copies_sold_est"] = round(parse_short_number(m_cop.group(1)))
        res["copies_sold_label"] = f"{m_cop.group(1)} ({m_cop.group(2)})"

    m_price = re.search(r"Price:?\s*\n?\s*\$([0-9.,]+)", page_text, re.I)
    if m_price:
        res["price_usd"] = float(m_price.group(1).replace(",", ""))

    m_reviews = re.search(r"Reviews:?\s*\n?\s*([0-9.,]+)", page_text, re.I)
    if m_reviews:
        res["reviews"] = int(float(m_reviews.group(1).replace(",", "")))

    m_score = re.search(r"Review score:?\s*\n?\s*(\d+)%", page_text, re.I)
    if m_score:
        res["review_score"] = int(m_score.group(1))

    return res


def launch_browser(p):
    attempts = [
        {"headless": True},
        {"headless": True, "channel": "msedge"},
        {"headless": True, "channel": "chrome"},
    ]
    last_exc = None
    for kwargs in attempts:
        try:
            return p.chromium.launch(**kwargs)
        except Exception as exc:
            last_exc = exc
    raise last_exc


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--appid", help="Atualiza apenas um AppID específico e preserva os demais.")
    args = parser.parse_args()
    only_appid = str(args.appid or "").strip() or None

    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        print("Playwright não instalado. Execute: pip install playwright && python -m playwright install chromium")
        return 1

    catalog = json.loads(JOGOS_PATH.read_text(encoding="utf-8"))
    existing = json.loads(ARREC_PATH.read_text(encoding="utf-8")) if ARREC_PATH.exists() else {}
    existing_by_appid = {str(j.get("appid")): j for j in existing.get("jogos", []) if j.get("appid")}

    targets = []
    for j in catalog.get("jogos", []):
        if str(j.get("status") or "").strip().lower() != "lançado":
            continue
        steam_url = ((j.get("links") or {}).get("steam") or "").strip()
        m = re.search(r"/app/(\d+)", steam_url)
        if m:
            if only_appid and m.group(1) != only_appid:
                continue
            targets.append((j, m.group(1)))

    if only_appid and not targets:
        print(f"AppID {only_appid} não encontrado como jogo Lançado em jogos.json.")
        return 0

    merged_by_appid = dict(existing_by_appid) if only_appid else {}
    updated_count = 0

    with sync_playwright() as p:
        browser = launch_browser(p)
        page = browser.new_page()
        for jogo, appid in targets:
            prev = dict(existing_by_appid.get(appid) or {})
            entry = {
                "id": jogo.get("id", ""),
                "appid": appid,
                "titulo": jogo.get("titulo", ""),
                "estudio": jogo.get("estudio", ""),
                "ano": jogo.get("ano"),
                "release_date": jogo.get("data_lancamento") or str(jogo.get("ano") or ""),
                "price_usd": prev.get("price_usd"),
                "gross_revenue_usd": prev.get("gross_revenue_usd"),
                "revenue_min_usd": prev.get("revenue_min_usd"),
                "revenue_max_usd": prev.get("revenue_max_usd"),
                "revenue_range": prev.get("revenue_range", ""),
                "copies_sold_est": prev.get("copies_sold_est"),
                "copies_sold_label": prev.get("copies_sold_label", ""),
                "reviews": prev.get("reviews"),
                "review_score": prev.get("review_score"),
            }
            if prev.get("note"):
                entry["note"] = prev["note"]

            try:
                page.goto(f"https://gamalytic.com/game/{appid}", wait_until="networkidle", timeout=25000)
                page.wait_for_timeout(1200)
                text = page.inner_text("body")
                parsed = extract_stats(text)
                if parsed.get("gross_revenue_usd") is not None:
                    entry.update(parsed)
                    updated_count += 1
                    print(f"OK {jogo.get('titulo')} ({appid}): ${entry['gross_revenue_usd']}")
                else:
                    print(f"SEM DADOS {jogo.get('titulo')} ({appid})")
            except Exception as exc:
                print(f"ERRO {jogo.get('titulo')} ({appid}): {exc}")

            if entry.get("gross_revenue_usd") is not None:
                merged_by_appid[appid] = entry

        browser.close()

    updated_list = sorted(merged_by_appid.values(), key=lambda x: x.get("gross_revenue_usd") or 0, reverse=True)
    payload = {
        "fonte": "Gamalytic (estimativas públicas Steam)",
        "atualizado_em": str(date.today()),
        "moeda": "USD",
        "observacao": existing.get(
            "observacao",
            "Valores referem-se apenas às estimativas públicas de faturamento bruto (Gross Revenue) na Steam via Gamalytic. Não descontam taxa da loja (30%), impostos ou reembolsos, e não incluem vendas em consoles, Itch.io, mobile ou recursos de editais.",
        ),
        "jogos": updated_list,
    }
    ARREC_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Concluído: {updated_count}/{len(targets)} atualizados.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
