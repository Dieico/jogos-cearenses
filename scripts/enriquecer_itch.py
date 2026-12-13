#!/usr/bin/env python3
"""
Enriquece jogos já cadastrados no data/jogos.json que possuem link do Itch.io,
extraindo campos vazios da gaveta 'More information' (game_info_panel_widget)
sem sobrescrever dados já preenchidos manualmente.
"""

import json
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT_DIR / "scripts"))

from admin import HEADERS, extrair_more_info_itch

JOGOS_PATH = ROOT_DIR / "data" / "jogos.json"


def main() -> int:
    catalog = json.loads(JOGOS_PATH.read_text(encoding="utf-8"))
    jogos = catalog.get("jogos", [])

    stats = {
        "verificados": 0,
        "falhas": 0,
        "rate_limited": False,
        "engine": 0,
        "idiomas": 0,
        "uso_ia": 0,
        "generos": 0,
        "data_lancamento": 0,
    }

    for j in jogos:
        itch_url = ((j.get("links") or {}).get("itch") or "").strip()
        if not itch_url or "itch.io/" not in itch_url.lower():
            continue

        stats["verificados"] += 1
        try:
            req = urllib.request.Request(itch_url, headers=HEADERS)
            html_body = urllib.request.urlopen(req, timeout=12).read().decode("utf-8", errors="ignore")
            more = extrair_more_info_itch(html_body)
        except urllib.error.HTTPError as exc:
            stats["falhas"] += 1
            if exc.code == 429:
                stats["rate_limited"] = True
                print(f"HTTP 429 em {itch_url} — parando cedo para preservar progresso.")
                break
            continue
        except Exception:
            stats["falhas"] += 1
            continue

        if not j.get("engine") and more.get("engine"):
            j["engine"] = more["engine"]
            stats["engine"] += 1

        if not j.get("idiomas") and more.get("idiomas"):
            j["idiomas"] = more["idiomas"]
            stats["idiomas"] += 1

        if not j.get("uso_ia") and more.get("uso_ia"):
            j["uso_ia"] = more["uso_ia"]
            stats["uso_ia"] += 1

        if not str(j.get("data_lancamento") or "").strip() and more.get("data_lancamento"):
            j["data_lancamento"] = more["data_lancamento"]
            if not j.get("ano") and more.get("ano"):
                j["ano"] = more["ano"]
            stats["data_lancamento"] += 1

        cur_gen = j.get("generos") or []
        if (not cur_gen or cur_gen == ["Indie"]) and more.get("generos"):
            merged = list(cur_gen) if cur_gen else ["Indie"]
            for g in more["generos"]:
                if g not in merged:
                    merged.append(g)
            if merged != cur_gen:
                j["generos"] = merged
                stats["generos"] += 1

        time.sleep(0.15)

    JOGOS_PATH.write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(stats, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
