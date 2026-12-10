#!/usr/bin/env python3
"""
Importador de jogos da Steam para o catálogo Jogos do Ceará.

Uso:
    python scripts/importar_steam.py 1829270
    python scripts/importar_steam.py https://store.steampowered.com/app/1829270/RoadOut/
    python scripts/importar_steam.py 1829270 --cidade "Sobral" --cor "#E05A47"
"""

import argparse
import json
import re
import sys
import unicodedata
import urllib.error
import urllib.request
from datetime import date
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT_DIR / "data" / "jogos.json"


def extrair_appid(valor: str) -> str:
    valor = valor.strip()
    if valor.isdigit():
        return valor
    match = re.search(r"/app/(\d+)", valor)
    if match:
        return match.group(1)
    raise ValueError(f"Não foi possível extrair um AppID válido de: {valor}")


def slugify(texto: str) -> str:
    texto = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode("ascii")
    texto = re.sub(r"[^a-zA-Z0-9]+", "-", texto.lower()).strip("-")
    return texto or "jogo-steam"


def buscar_dados_steam(appid: str) -> dict:
    url = f"https://store.steampowered.com/api/appdetails?appids={appid}&l=portuguese"
    req = urllib.request.Request(
        url,
        headers={"User-Agent": "JogosDoCeara-Catalogo/1.0"},
    )
    try:
        with urllib.request.urlopen(req, timeout=15) as resp:
            payload = json.loads(resp.read().decode("utf-8"))
    except urllib.error.URLError as exc:
        raise RuntimeError(f"Erro ao acessar API da Steam: {exc}") from exc

    entry = payload.get(str(appid))
    if not entry or not entry.get("success"):
        raise RuntimeError(f"Jogo com AppID {appid} não encontrado na API da Steam.")
    return entry["data"]


def extrair_ano(release_date: dict) -> int:
    texto = str(release_date.get("date", ""))
    match = re.search(r"(19|20)\d{2}", texto)
    if match:
        return int(match.group(0))
    return date.today().year


def montar_jogo(appid: str, data: dict, cidade: str, cor: str, status_forcado: str | None) -> dict:
    titulo = data.get("name", f"Jogo {appid}").strip()
    desenvolvedores = data.get("developers") or []
    estudio = ", ".join(desenvolvedores) if desenvolvedores else "Estúdio Independente"

    release_info = data.get("release_date") or {}
    coming_soon = bool(release_info.get("coming_soon", False))
    status = status_forcado or ("Em desenvolvimento" if coming_soon else "Lançado")

    generos = [g.get("description", "").strip() for g in (data.get("genres") or []) if g.get("description")]
    if not generos:
        generos = ["Indie"]

    platforms_raw = data.get("platforms") or {}
    plataformas = []
    if platforms_raw.get("windows"):
        plataformas.append("PC")
    if platforms_raw.get("mac"):
        plataformas.append("macOS")
    if platforms_raw.get("linux"):
        plataformas.append("Linux")
    if not plataformas:
        plataformas = ["PC"]

    sinopse = (data.get("short_description") or "").strip()
    capa = (data.get("header_image") or "").strip()
    website = (data.get("website") or "").strip()

    links = {"steam": f"https://store.steampowered.com/app/{appid}/"}
    if website:
        links["site"] = website

    return {
        "id": slugify(titulo),
        "titulo": titulo,
        "estudio": estudio,
        "cidade": cidade,
        "ano": extrair_ano(release_info),
        "data_lancamento": str(release_info.get("date") or "").strip(),
        "status": status,
        "financiamento": "",
        "generos": generos,
        "plataformas": plataformas,
        "sinopse": sinopse,
        "capa": capa,
        "cor_destaque": cor,
        "links": links,
    }


def salvar_no_catalogo(novo_jogo: dict) -> str:
    if DATA_FILE.exists():
        catalogo = json.loads(DATA_FILE.read_text(encoding="utf-8"))
    else:
        catalogo = {"atualizado_em": str(date.today()), "jogos": []}

    jogos = catalogo.get("jogos", [])
    steam_url = novo_jogo["links"].get("steam", "")

    for idx, item in enumerate(jogos):
        if item.get("id") == novo_jogo["id"] or (
            steam_url and item.get("links", {}).get("steam", "").rstrip("/") == steam_url.rstrip("/")
        ):
            jogos[idx] = novo_jogo
            acao = "atualizado"
            break
    else:
        jogos.append(novo_jogo)
        acao = "adicionado"

    catalogo["atualizado_em"] = str(date.today())
    catalogo["jogos"] = jogos
    DATA_FILE.write_text(json.dumps(catalogo, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return acao


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Importa dados de um jogo da Steam para data/jogos.json."
    )
    parser.add_argument("steam_input", help="AppID ou URL da página do jogo na Steam")
    parser.add_argument("--cidade", default="Fortaleza", help="Cidade do estúdio no Ceará (padrão: Fortaleza)")
    parser.add_argument("--cor", default="#E05A47", help="Cor de destaque em hex (padrão: #E05A47)")
    parser.add_argument(
        "--status",
        choices=["Lançado", "Em desenvolvimento", "Demo", "Game Jam", "Edital"],
        default=None,
        help="Força o status do jogo (opcional)",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="Apenas exibe o JSON gerado sem salvar em data/jogos.json",
    )
    args = parser.parse_args()

    try:
        appid = extrair_appid(args.steam_input)
        dados = buscar_dados_steam(appid)
        jogo = montar_jogo(appid, dados, args.cidade, args.cor, args.status)
    except Exception as exc:
        print(f"Erro: {exc}", file=sys.stderr)
        return 1

    if args.dry_run:
        print(json.dumps(jogo, ensure_ascii=False, indent=2))
        return 0

    acao = salvar_no_catalogo(jogo)
    print(f"Sucesso! '{jogo['titulo']}' ({jogo['estudio']}) foi {acao} em {DATA_FILE}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
