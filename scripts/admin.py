#!/usr/bin/env python3
"""
Sisteminha local para cadastrar, importar da Steam e remover jogos em data/jogos.json.
Sem dependências externas — usa apenas a biblioteca padrão do Python.

Uso:
    python scripts/admin.py
Depois abra: http://127.0.0.1:8001
"""

import json
import re
import unicodedata
from datetime import date
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs

from importar_steam import buscar_dados_steam, extrair_appid, montar_jogo

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT_DIR / "data" / "jogos.json"
HOST = "127.0.0.1"
PORT = 8001


def slugify(texto: str) -> str:
    texto = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode("ascii")
    texto = re.sub(r"[^a-zA-Z0-9]+", "-", texto.lower()).strip("-")
    return texto or "jogo"


def carregar_catalogo() -> dict:
    if DATA_FILE.exists():
        return json.loads(DATA_FILE.read_text(encoding="utf-8"))
    return {"atualizado_em": str(date.today()), "jogos": []}


def salvar_catalogo(catalogo: dict) -> None:
    catalogo["atualizado_em"] = str(date.today())
    DATA_FILE.write_text(
        json.dumps(catalogo, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


def render_pagina(mensagem: str = "", erro: str = "") -> str:
    catalogo = carregar_catalogo()
    jogos = catalogo.get("jogos", [])

    aviso_html = ""
    if mensagem:
        aviso_html = f'<div class="msg ok">{mensagem}</div>'
    elif erro:
        aviso_html = f'<div class="msg err">{erro}</div>'

    linhas = []
    for j in jogos:
        linhas.append(
            f"""
            <tr>
              <td>{j.get("titulo", "")}</td>
              <td>{j.get("estudio", "")}</td>
              <td>{j.get("cidade", "")}</td>
              <td>{j.get("ano", "")}</td>
              <td>{j.get("status", "")}</td>
              <td>{", ".join(j.get("plataformas", []))}</td>
              <td>
                <form method="POST" action="/remover" style="margin:0" onsubmit="return confirm('Remover {j.get('titulo', '')}?')">
                  <input type="hidden" name="id" value="{j.get('id', '')}">
                  <button type="submit" class="btn-del">[remover]</button>
                </form>
              </td>
            </tr>
            """
        )

    tabela_html = "\n".join(linhas) if linhas else '<tr><td colspan="7">Nenhum jogo cadastrado.</td></tr>'

    return f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Admin — Jogos Cearenses</title>
  <style>
    body {{
      background: #121212; color: #e6e6e6;
      font-family: Consolas, 'JetBrains Mono', monospace;
      max-width: 980px; margin: 24px auto; padding: 0 16px;
      line-height: 1.5;
    }}
    h1, h2 {{ font-size: 1.15rem; margin: 0 0 12px; }}
    hr {{ border: 0; border-top: 1px solid #333; margin: 20px 0; }}
    .grid {{ display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }}
    @media (max-width: 720px) {{ .grid {{ grid-template-columns: 1fr; }} }}
    .box {{ border: 1px solid #333; padding: 14px; background: #181818; }}
    label {{ display: block; font-size: 0.85rem; margin: 8px 0 4px; color: #bbb; }}
    input, select {{
      width: 100%; box-sizing: border-box; padding: 7px 8px;
      background: #101010; color: #eee; border: 1px solid #444;
      font-family: inherit; font-size: 0.9rem;
    }}
    button {{
      margin-top: 12px; padding: 8px 14px; cursor: pointer;
      background: #7ab8ff; color: #111; border: 0; font-family: inherit; font-weight: bold;
    }}
    button:hover {{ opacity: 0.9; }}
    .btn-del {{
      margin: 0; padding: 2px 6px; background: transparent;
      color: #ff7b7b; font-weight: normal;
    }}
    .msg {{ padding: 10px 12px; margin-bottom: 16px; border: 1px solid; font-size: 0.9rem; }}
    .msg.ok {{ border-color: #4caf50; color: #9be79f; background: #142416; }}
    .msg.err {{ border-color: #f44336; color: #ff9b94; background: #261414; }}
    table {{ width: 100%; border-collapse: collapse; font-size: 0.88rem; }}
    th, td {{ text-align: left; padding: 6px 8px; border-bottom: 1px solid #2a2a2a; }}
    th {{ color: #999; }}
    a {{ color: #7ab8ff; }}
  </style>
</head>
<body>
  <h1>Admin Local — /jogos-cearenses/</h1>
  <p style="margin:0 0 12px; color:#aaa; font-size:0.9rem;">
    Salva direto em <code>data/jogos.json</code> ({len(jogos)} jogos cadastrados) ·
    <a href="http://127.0.0.1:8000" target="_blank">abrir site público</a>
  </p>
  {aviso_html}

  <div class="grid">
    <div class="box">
      <h2>+ Cadastrar manualmente</h2>
      <form method="POST" action="/adicionar">
        <label>Nome do jogo *</label>
        <input name="titulo" required placeholder="Ex: Cordels & Spells">

        <label>Estúdio / Dev *</label>
        <input name="estudio" required placeholder="Ex: Supernova Games">

        <label>Cidade *</label>
        <input name="cidade" value="Fortaleza" required>

        <label>Ano *</label>
        <input name="ano" type="number" value="{date.today().year}" required>

        <label>Status *</label>
        <select name="status">
          <option>Lançado</option>
          <option>Em desenvolvimento</option>
          <option>Demo</option>
          <option>Game Jam</option>
        </select>

        <label>Plataformas (separadas por vírgula)</label>
        <input name="plataformas" value="PC" placeholder="PC, Android, Web">

        <label>Gêneros (separados por vírgula)</label>
        <input name="generos" value="Indie" placeholder="Ação, Aventura">

        <button type="submit">Salvar no catálogo</button>
      </form>
    </div>

    <div class="box">
      <h2>+ Importar direto da Steam</h2>
      <form method="POST" action="/steam">
        <label>URL ou AppID da Steam *</label>
        <input name="steam_input" required placeholder="Ex: https://store.steampowered.com/app/1829270/">

        <label>Cidade do estúdio</label>
        <input name="cidade" value="Fortaleza" required>

        <button type="submit">Puxar da Steam e salvar</button>
      </form>
      <p style="color:#888; font-size:0.82rem; margin-top:14px;">
        Puxa automaticamente nome, estúdio, ano, status, gêneros e plataformas usando a API pública da Steam.
      </p>
    </div>
  </div>

  <hr>
  <h2>Jogos cadastrados ({len(jogos)})</h2>
  <table>
    <thead>
      <tr>
        <th>Jogo</th>
        <th>Estúdio</th>
        <th>Cidade</th>
        <th>Ano</th>
        <th>Status</th>
        <th>Plataformas</th>
        <th>Ação</th>
      </tr>
    </thead>
    <tbody>
      {tabela_html}
    </tbody>
  </table>
</body>
</html>"""


class AdminHandler(BaseHTTPRequestHandler):
    def _send_html(self, html: str, status: int = 200) -> None:
        body = html.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self) -> None:
        self._send_html(render_pagina())

    def do_POST(self) -> None:
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length).decode("utf-8")
        form = {k: v[0].strip() for k, v in parse_qs(raw).items()}

        try:
            catalogo = carregar_catalogo()
            jogos = catalogo.get("jogos", [])

            if self.path == "/adicionar":
                titulo = form.get("titulo", "")
                estudio = form.get("estudio", "")
                if not titulo or not estudio:
                    raise ValueError("Preencha pelo menos Nome do jogo e Estúdio.")

                novo = {
                    "id": slugify(titulo),
                    "titulo": titulo,
                    "estudio": estudio,
                    "cidade": form.get("cidade") or "Fortaleza",
                    "ano": int(form.get("ano") or date.today().year),
                    "status": form.get("status") or "Lançado",
                    "generos": [g.strip() for g in form.get("generos", "Indie").split(",") if g.strip()] or ["Indie"],
                    "plataformas": [p.strip() for p in form.get("plataformas", "PC").split(",") if p.strip()] or ["PC"],
                    "sinopse": "",
                    "capa": "",
                    "cor_destaque": "#C83E2B",
                    "links": {},
                }
                jogos = [j for j in jogos if j.get("id") != novo["id"]]
                jogos.append(novo)
                catalogo["jogos"] = jogos
                salvar_catalogo(catalogo)
                self._send_html(render_pagina(mensagem=f"Jogo '{titulo}' salvo com sucesso!"))
                return

            if self.path == "/steam":
                appid = extrair_appid(form.get("steam_input", ""))
                dados = buscar_dados_steam(appid)
                novo = montar_jogo(appid, dados, form.get("cidade") or "Fortaleza", "#C83E2B", None)
                jogos = [j for j in jogos if j.get("id") != novo["id"]]
                jogos.append(novo)
                catalogo["jogos"] = jogos
                salvar_catalogo(catalogo)
                self._send_html(render_pagina(mensagem=f"Jogo '{novo['titulo']}' importado da Steam e salvo!"))
                return

            if self.path == "/remover":
                alvo_id = form.get("id", "")
                antes = len(jogos)
                jogos = [j for j in jogos if j.get("id") != alvo_id]
                if len(jogos) < antes:
                    catalogo["jogos"] = jogos
                    salvar_catalogo(catalogo)
                    self._send_html(render_pagina(mensagem="Jogo removido do catálogo."))
                else:
                    self._send_html(render_pagina(erro="Jogo não encontrado."))
                return

            self._send_html(render_pagina(erro="Rota inválida."), status=404)
        except Exception as exc:
            self._send_html(render_pagina(erro=f"Erro: {exc}"), status=400)


if __name__ == "__main__":
    print(f"Admin local rodando em http://{HOST}:{PORT}/")
    HTTPServer((HOST, PORT), AdminHandler).serve_forever()
