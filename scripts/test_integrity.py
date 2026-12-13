#!/usr/bin/env python3
"""
Validação automática de integridade do repositório Jogos do Ceará:
1. data/jogos.json válido e com os campos estruturados obrigatórios nos registros.
2. Nenhuma URL malformada (ex.: espaços / URLs concatenadas) em links ou capa.
3. py_compile nos scripts Python e node --check nos arquivos JS principais.
"""

from __future__ import annotations

import json
import py_compile
import subprocess
import sys
from pathlib import Path
from urllib.parse import urlparse

ROOT_DIR = Path(__file__).resolve().parent.parent
JOGOS_PATH = ROOT_DIR / "data" / "jogos.json"
REQUIRED_FIELDS = ("taxonomia", "metadados")
REQUIRED_META_FIELDS = (
    "validacao_geral",
    "fontes",
    "vinculo_territorial",
    "cronologia",
)
JS_FILES = ("app.js", "estatisticas.js", "arrecadacao.js", "timeline.js")


def check_jogos_json() -> list[str]:
    errors: list[str] = []
    if not JOGOS_PATH.exists():
        return [f"Arquivo não encontrado: {JOGOS_PATH}"]

    try:
        data = json.loads(JOGOS_PATH.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        return [f"JSON inválido em {JOGOS_PATH}: {exc}"]

    jogos = data.get("jogos")
    if not isinstance(jogos, list) or not jogos:
        return ["Campo 'jogos' ausente ou vazio em data/jogos.json"]

    for idx, jogo in enumerate(jogos):
        gid = jogo.get("id") or jogo.get("titulo") or f"#{idx}"
        for field in REQUIRED_FIELDS:
            if field not in jogo:
                errors.append(f"[{gid}] Campo obrigatório ausente: {field}")

        meta = jogo.get("metadados")
        if not isinstance(meta, dict):
            errors.append(f"[{gid}] Campo 'metadados' ausente ou inválido")
        else:
            for mfield in REQUIRED_META_FIELDS:
                if mfield not in meta:
                    errors.append(f"[{gid}] Campo obrigatório ausente em metadados: {mfield}")

        links = jogo.get("links") or {}
        if isinstance(links, dict):
            for key, url in links.items():
                if not url:
                    continue
                s = str(url).strip()
                if " " in s or s.count("http://") + s.count("https://") > 1:
                    errors.append(f"[{gid}] URL malformada em links.{key}: {s!r}")
                else:
                    parsed = urlparse(s)
                    if parsed.scheme not in ("http", "https") or not parsed.netloc:
                        errors.append(f"[{gid}] URL inválida em links.{key}: {s!r}")

        capa = jogo.get("capa")
        if capa:
            s = str(capa).strip()
            if " " in s or s.count("http://") + s.count("https://") > 1:
                errors.append(f"[{gid}] URL malformada em capa: {s!r}")

    return errors


def check_python_scripts() -> list[str]:
    errors: list[str] = []
    for py_file in sorted((ROOT_DIR / "scripts").glob("*.py")):
        try:
            py_compile.compile(str(py_file), doraise=True)
        except py_compile.PyCompileError as exc:
            errors.append(f"py_compile falhou em {py_file.name}: {exc}")
    return errors


def check_js_files() -> list[str]:
    errors: list[str] = []
    for js_name in JS_FILES:
        js_path = ROOT_DIR / js_name
        if not js_path.exists():
            errors.append(f"JS não encontrado: {js_name}")
            continue
        res = subprocess.run(
            ["node", "--check", str(js_path)],
            capture_output=True,
            text=True,
        )
        if res.returncode != 0:
            errors.append(f"node --check falhou em {js_name}: {res.stderr.strip()}")
    return errors


def main() -> int:
    all_errors: list[str] = []
    all_errors.extend(check_jogos_json())
    all_errors.extend(check_python_scripts())
    all_errors.extend(check_js_files())

    if all_errors:
        print("FALHA DE INTEGRIDADE:")
        for err in all_errors:
            print(f" - {err}")
        return 1

    data = json.loads(JOGOS_PATH.read_text(encoding="utf-8"))
    print(f"OK: {len(data.get('jogos', []))} jogos validados, URLs íntegras, py_compile e node --check aprovados.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
