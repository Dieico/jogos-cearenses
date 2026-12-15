#!/usr/bin/env python3
"""
Sisteminha local para cadastrar, editar, importar da Steam e remover jogos em data/jogos.json.
Sem dependências externas — usa apenas a biblioteca padrão do Python.

Uso:
    python scripts/admin.py
Depois abra: http://127.0.0.1:8001
"""

import hashlib
import html
import json
import mimetypes
import re
import subprocess
import sys
import threading
import unicodedata
import urllib.request
from datetime import date, datetime
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from urllib.parse import parse_qs, unquote, urlparse

from importar_steam import buscar_dados_steam, extrair_appid, montar_jogo

HEADERS = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) JogosCearenses/1.0"}


ITCH_GENRE_MAP = {
    "action": "Ação",
    "adventure": "Aventura",
    "rhythm": "Ritmo",
    "role playing": "RPG",
    "rpg": "RPG",
    "simulation": "Simulação",
    "strategy": "Estratégia",
    "platformer": "Plataforma",
    "fighting": "Luta",
    "racing": "Corrida",
    "survival": "Sobrevivência",
    "visual novel": "Visual Novel",
    "puzzle": "Puzzle",
    "card game": "Cartas",
    "shooter": "Tiro",
    "educational": "Educativo",
    "interactive fiction": "Narrativo",
    "sports": "Esportes",
}

ITCH_EN_TO_PT_MON = {
    "jan": "jan.", "feb": "fev.", "mar": "mar.", "apr": "abr.",
    "may": "mai.", "jun": "jun.", "jul": "jul.", "aug": "ago.",
    "sep": "set.", "oct": "out.", "nov": "nov.", "dec": "dez.",
}


def extrair_more_info_itch(html_body: str) -> dict:
    m_panel = re.search(
        r'<div[^>]+class="[^"]*game_info_panel_widget[^"]*"[^>]*>(.*?)</table>',
        html_body,
        re.S | re.I,
    )
    if not m_panel:
        return {}

    rows = re.findall(
        r"<tr[^>]*>\s*<td[^>]*>(.*?)</td>\s*<td[^>]*>(.*?)</td>\s*</tr>",
        m_panel.group(1),
        re.S | re.I,
    )
    raw_info = {}
    for k_html, v_html in rows:
        k = html.unescape(re.sub(r"<[^>]+>", "", k_html)).strip().lower()
        v = html.unescape(re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", v_html))).strip()
        v = re.sub(r"\s+,", ",", v)
        if k and v:
            raw_info[k] = v

    parsed = {}

    authors = raw_info.get("authors") or raw_info.get("author")
    if authors:
        parsed["estudio"] = authors

    if raw_info.get("platforms"):
        plats = []
        for p in raw_info["platforms"].split(","):
            pl = p.strip()
            if not pl:
                continue
            low = pl.lower()
            if low == "html5":
                pl = "Web"
            elif low == "windows":
                pl = "Windows"
            elif low == "macos" or low == "osx":
                pl = "macOS"
            elif low == "linux":
                pl = "Linux"
            elif low == "android":
                pl = "Android"
            elif low == "ios":
                pl = "iOS"
            if pl not in plats:
                plats.append(pl)
        if plats:
            parsed["plataformas"] = plats

    if raw_info.get("genre"):
        gens = []
        for g in raw_info["genre"].split(","):
            gl = g.strip()
            if not gl or gl.lower() == "other":
                continue
            mapped = ITCH_GENRE_MAP.get(gl.lower(), gl)
            if mapped not in gens:
                gens.append(mapped)
        if gens:
            parsed["generos"] = gens

    if raw_info.get("made with"):
        parsed["engine"] = raw_info["made with"]

    if raw_info.get("languages"):
        langs = [x.strip() for x in raw_info["languages"].split(",") if x.strip()]
        if langs:
            parsed["idiomas"] = ", ".join(langs)

    if raw_info.get("content"):
        c_low = raw_info["content"].lower()
        if "no generative ai" in c_low:
            parsed["uso_ia"] = "NoIA"
        elif "generative ai" in c_low or "ai generated" in c_low:
            parsed["uso_ia"] = "Usa IA"

    if raw_info.get("published"):
        pub = raw_info["published"].strip()
        m_dt = re.search(r"\b([A-Za-z]{3})\s+0?(\d{1,2}),\s*(\d{4})\b", pub)
        if m_dt:
            mon_pt = ITCH_EN_TO_PT_MON.get(m_dt.group(1).lower())
            if mon_pt:
                parsed["data_lancamento"] = f"{int(m_dt.group(2))} {mon_pt} {m_dt.group(3)}"
                parsed["ano"] = int(m_dt.group(3))

    return parsed


def importar_do_itch(url: str, cidade: str) -> dict:
    clean_u = url.strip().rstrip("/").split("?")[0]
    m = re.match(r"https?://([^.]+)\.itch\.io/([^/]+)$", clean_u, re.I)
    if not m:
        raise ValueError("URL inválida do Itch.io. Use o formato https://autor.itch.io/nome-do-jogo")
    author_slug, game_slug = m.group(1), m.group(2)
    req = urllib.request.Request(clean_u, headers=HEADERS)
    gh = urllib.request.urlopen(req, timeout=15).read().decode("utf-8", errors="ignore")

    more = extrair_more_info_itch(gh)

    m_title = re.search(r'<meta[^>]+property="og:title"[^>]+content="([^"]+)"', gh, re.I)
    if not m_title:
        m_title = re.search(r"<title>([^<]+)</title>", gh, re.I)
    raw_title = html.unescape(m_title.group(1)).strip() if m_title else game_slug
    titulo = re.sub(r"\s+by\s+.*$", "", raw_title, flags=re.I).strip()

    m_author = re.search(r"\s+by\s+(.+)$", raw_title, flags=re.I)
    estudio = more.get("estudio") or (
        m_author.group(1).strip() if m_author else " ".join(w.capitalize() for w in re.split(r"[-_]+", author_slug) if w)
    )

    m_desc = re.search(r'<meta[^>]+property="og:description"[^>]+content="([^"]+)"', gh, re.I)
    sinopse = html.unescape(m_desc.group(1)).strip() if m_desc else ""
    if sinopse.lower().startswith("available for "):
        sinopse = ""

    m_img = re.search(r'<meta[^>]+property="og:image"[^>]+content="([^"]+)"', gh, re.I)
    capa = m_img.group(1) if (m_img and "itch.zone" in m_img.group(1)) else ""

    generos = more.get("generos") or ["Indie"]
    if "Indie" not in generos:
        generos = ["Indie"] + generos

    return {
        "id": slugify(titulo),
        "titulo": titulo,
        "autor_tipo": "Desenvolvedor",
        "estudio": estudio,
        "cidade": cidade or "Fortaleza",
        "ano": more.get("ano") or date.today().year,
        "data_lancamento": more.get("data_lancamento", ""),
        "status": "Lançado",
        "generos": generos,
        "plataformas": more.get("plataformas") or ["PC", "Web"],
        "engine": more.get("engine", ""),
        "idiomas": more.get("idiomas", ""),
        "uso_ia": more.get("uso_ia", ""),
        "sinopse": sinopse,
        "capa": capa,
        "cor_destaque": "#7AB8FF",
        "links": {"itch": clean_u},
    }

ROOT_DIR = Path(__file__).resolve().parent.parent
DATA_FILE = ROOT_DIR / "data" / "jogos.json"
ARREC_FILE = ROOT_DIR / "data" / "arrecadacao.json"
HOST = "127.0.0.1"
PORT = 8001


def agendar_arrecadacao_steam(jogo: dict) -> None:
    if not jogo or str(jogo.get("status") or "").strip().lower() != "lançado":
        return
    steam_url = ((jogo.get("links") or {}).get("steam") or "").strip()
    m = re.search(r"/app/(\d+)", steam_url)
    if not m:
        return
    appid = m.group(1)
    try:
        if ARREC_FILE.exists():
            arr = json.loads(ARREC_FILE.read_text(encoding="utf-8"))
            if any(str(x.get("appid")) == appid for x in arr.get("jogos", [])):
                return
    except Exception:
        pass

    def _run():
        try:
            subprocess.run(
                [sys.executable, str(ROOT_DIR / "scripts" / "atualizar_arrecadacao.py"), "--appid", appid],
                cwd=str(ROOT_DIR),
                capture_output=True,
                text=True,
                timeout=60,
            )
        except Exception:
            pass

    threading.Thread(target=_run, daemon=True).start()


def slugify(texto: str) -> str:
    texto = unicodedata.normalize("NFKD", texto).encode("ascii", "ignore").decode("ascii")
    texto = re.sub(r"[^a-zA-Z0-9]+", "-", texto.lower()).strip("-")
    return texto or "jogo"


def esc(valor: object) -> str:
    return html.escape(str(valor if valor is not None else ""), quote=True)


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


def render_pagina(mensagem: str = "", erro: str = "", editando: dict | None = None) -> str:
    catalogo = carregar_catalogo()
    jogos = catalogo.get("jogos", [])

    aviso_html = ""
    if mensagem:
        aviso_html = f'<div class="msg ok">{esc(mensagem)}</div>'
    elif erro:
        aviso_html = f'<div class="msg err">{esc(erro)}</div>'

    e = editando or {}
    links_e = e.get("links") or {}
    is_edit = bool(editando)
    form_title = f"Editar: {e.get('titulo', '')}" if is_edit else "+ Cadastrar manualmente"
    btn_label = "Salvar alterações" if is_edit else "Salvar no catálogo"
    cancel_link = ' <a href="/" style="margin-left:10px; font-size:0.85rem;">[cancelar edição]</a>' if is_edit else ""

    # Quebrar data_lancamento em dia / mês / ano ao editar
    meses_lista = [
        ("", "Mês (opc.)"),
        ("jan.", "Janeiro"), ("fev.", "Fevereiro"), ("mar.", "Março"),
        ("abr.", "Abril"), ("mai.", "Maio"), ("jun.", "Junho"),
        ("jul.", "Julho"), ("ago.", "Agosto"), ("set.", "Setembro"),
        ("out.", "Outubro"), ("nov.", "Novembro"), ("dez.", "Dezembro"),
    ]
    raw_dl = str(e.get("data_lancamento") or "").strip().lower()
    dia_val = ""
    mes_val = ""
    ano_val_form = e.get("ano", date.today().year)
    m_dm = re.search(r"(\d{1,2})\s+(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)\.?", raw_dl)
    if m_dm:
        dia_val = m_dm.group(1)
        mes_val = m_dm.group(2) + "."
    else:
        m_m = re.search(r"\b(jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)\.?", raw_dl)
        if m_m:
            mes_val = m_m.group(1) + "."

    mes_options = ""
    for val, lbl in meses_lista:
        sel = " selected" if val == mes_val else ""
        mes_options += f'<option value="{val}"{sel}>{lbl}</option>'

    status_atual = e.get("status", "Lançado")

    linhas = []
    for j in jogos:
        jid = esc(j.get("id", ""))
        jtit = esc(j.get("titulo", ""))
        linhas.append(
            f"""
            <tr>
              <td>{jtit}</td>
              <td>{esc(j.get("estudio", ""))}</td>
              <td>{esc(j.get("cidade", ""))}</td>
              <td>{esc(j.get("ano", ""))}</td>
              <td>{esc(j.get("status", ""))}</td>
              <td>{esc(", ".join(j.get("plataformas", [])))}</td>
              <td style="white-space:nowrap;">
                <a href="/?editar={jid}" class="btn-edit">[editar]</a>
                <form method="POST" action="/remover" style="display:inline; margin:0" onsubmit="return confirm('Remover {jtit}?')">
                  <input type="hidden" name="id" value="{jid}">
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
      max-width: 1040px; margin: 24px auto; padding: 0 16px;
      line-height: 1.5;
    }}
    h1, h2 {{ font-size: 1.15rem; margin: 0 0 12px; }}
    hr {{ border: 0; border-top: 1px solid #333; margin: 20px 0; }}
    .grid {{ display: grid; grid-template-columns: 1.3fr 0.7fr; gap: 16px; }}
    @media (max-width: 780px) {{ .grid {{ grid-template-columns: 1fr; }} }}
    .box {{ border: 1px solid #333; padding: 14px; background: #181818; }}
    .box.editing {{ border-color: #7ab8ff; }}
    .row2 {{ display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }}
    label {{ display: block; font-size: 0.82rem; margin: 8px 0 3px; color: #bbb; }}
    input, select, textarea {{
      width: 100%; box-sizing: border-box; padding: 7px 8px;
      background: #101010; color: #eee; border: 1px solid #444;
      font-family: inherit; font-size: 0.88rem;
    }}
    textarea {{ resize: vertical; min-height: 64px; }}
    button {{
      margin-top: 12px; padding: 8px 14px; cursor: pointer;
      background: #7ab8ff; color: #111; border: 0; font-family: inherit; font-weight: bold;
    }}
    button:hover {{ opacity: 0.9; }}
    .btn-edit {{ color: #7ab8ff; text-decoration: none; margin-right: 6px; }}
    .btn-edit:hover {{ text-decoration: underline; }}
    .btn-del {{
      margin: 0; padding: 2px 4px; background: transparent;
      color: #ff7b7b; font-weight: normal;
    }}
    .msg {{ padding: 10px 12px; margin-bottom: 16px; border: 1px solid; font-size: 0.9rem; }}
    .msg.ok {{ border-color: #4caf50; color: #9be79f; background: #142416; }}
    .msg.err {{ border-color: #f44336; color: #ff9b94; background: #261414; }}
    table {{ width: 100%; border-collapse: collapse; font-size: 0.86rem; }}
    th, td {{ text-align: left; padding: 6px 8px; border-bottom: 1px solid #2a2a2a; }}
    th {{ color: #999; }}
    a {{ color: #7ab8ff; }}
  </style>
</head>
<body>
  <h1>Admin Local — /jogos-cearenses/</h1>
  <p style="margin:0 0 12px; color:#aaa; font-size:0.9rem; display:flex; flex-wrap:wrap; align-items:center; gap:10px;">
    <span>Salva direto em <code>data/jogos.json</code> ({len(jogos)} jogos cadastrados) ·
    <a href="http://127.0.0.1:8000" target="_blank">abrir site local</a> ·
    <a href="https://jogoscearenses.com.br" target="_blank">abrir site no ar</a></span>
    <form method="POST" action="/publicar" style="display:inline; margin:0;">
      <button type="submit" style="margin:0; padding:5px 12px; background:#4caf50; color:#fff;">Publicar no GitHub (git push)</button>
    </form>
  </p>
  {aviso_html}

  <div class="grid">
    <div class="box {'editing' if is_edit else ''}">
      <h2>{esc(form_title)}</h2>
      <form method="POST" action="/salvar">
        <input type="hidden" name="original_id" value="{esc(e.get('id', ''))}">

        <div class="row2">
          <div>
            <label>Nome do jogo *</label>
            <input name="titulo" required value="{esc(e.get('titulo', ''))}" placeholder="Ex: Cordels & Spells">
          </div>
          <div>
            <label>Estúdio / Dev *</label>
            <input name="estudio" required value="{esc(e.get('estudio', ''))}" placeholder="Ex: Supernova Games">
          </div>
        </div>

        <label>Cidade *</label>
        <input name="cidade" required value="{esc(e.get('cidade', 'Fortaleza'))}">

        <label>Data de lançamento (Dia e Mês opcionais, Ano obrigatório *)</label>
        <div style="display:grid; grid-template-columns: 0.7fr 1.2fr 1fr; gap:8px;">
          <input name="dia" type="number" min="1" max="31" value="{esc(dia_val)}" placeholder="Dia">
          <select name="mes">{mes_options}</select>
          <input name="ano" type="number" min="1970" max="2040" required value="{esc(ano_val_form)}" placeholder="Ano *">
        </div>

        <div class="row2">
          <div>
            <label>Status *</label>
            <input name="status" list="status-sugestoes" required value="{esc(status_atual)}" placeholder="Ex: Lançado">
            <datalist id="status-sugestoes">
              <option value="Lançado">
              <option value="Em desenvolvimento">
              <option value="Demo">
            </datalist>
          </div>
          <div>
            <label>Contexto / Origem / Edital (opcional)</label>
            <input name="contexto" list="contexto-sugestoes" value="{esc(e.get('contexto', ''))}" placeholder="Ex: Lei Paulo Gustavo (Secult CE, 2023) ou Game Jam">
            <datalist id="contexto-sugestoes">
              <option value="Comercial">
              <option value="Game Jam">
              <option value="Acadêmico / TCC">
              <option value="Independente / Hobby">
              <option value="Lei Paulo Gustavo (Secult CE, 2023)">
              <option value="Lei Paulo Gustavo (Secultfor, 2023)">
              <option value="Game Jam Horizonte Digital (Rede CUCA)">
            </datalist>
          </div>
        </div>

        <label>Publicadora (opcional)</label>
        <input name="publicadora" value="{esc(e.get('publicadora', ''))}" placeholder="Ex: Autopublicado, QUByte, Nuuvem...">

        <label>Plataformas (separadas por vírgula)</label>
        <input name="plataformas" value="{esc(', '.join(e.get('plataformas', ['PC'])))}" placeholder="PC, Android, Web">

        <div class="row2">
          <div>
            <label>Gêneros (separados por vírgula)</label>
            <input name="generos" value="{esc(', '.join(e.get('generos', ['Indie'])))}" placeholder="Ação, Aventura">
          </div>
          <div>
            <label>URL da Capa (imagem)</label>
            <input name="capa" value="{esc(e.get('capa', ''))}" placeholder="https://...">
          </div>
        </div>

        <label>Sinopse</label>
        <textarea name="sinopse" placeholder="Descrição curta do jogo...">{esc(e.get('sinopse', ''))}</textarea>

        <div class="row2">
          <div>
            <label>Link Steam</label>
            <input name="link_steam" value="{esc(links_e.get('steam', ''))}" placeholder="https://store.steampowered.com/app/...">
          </div>
          <div>
            <label>Link Itch.io</label>
            <input name="link_itch" value="{esc(links_e.get('itch', ''))}" placeholder="https://....itch.io/...">
          </div>
        </div>

        <label>Site / Outro link</label>
        <input name="link_site" value="{esc(links_e.get('site', ''))}" placeholder="https://...">

        <button type="submit">{btn_label}</button>{cancel_link}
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
        Puxa automaticamente nome, estúdio, ano, status, gêneros, capa e plataformas usando a API pública da Steam.
      </p>

      <hr>
      <h2>+ Importar direto do Itch.io</h2>
      <form method="POST" action="/itch">
        <label>URL do jogo no Itch.io *</label>
        <input name="itch_url" required placeholder="Ex: https://studiobravika.itch.io/bicho-solto">

        <label>Cidade do estúdio</label>
        <input name="cidade" value="Fortaleza" required>

        <button type="submit">Puxar do Itch.io e salvar</button>
      </form>
      <p style="color:#888; font-size:0.82rem; margin-top:10px;">
        Puxa automaticamente título, autor, capa e descrição da página do Itch.io.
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
        <th>Ações</th>
      </tr>
    </thead>
    <tbody>
      {tabela_html}
    </tbody>
  </table>
</body>
</html>"""


class AdminHandler(BaseHTTPRequestHandler):
    def _send_html(self, body_str: str, status: int = 200) -> None:
        body = body_str.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _send_json(self, payload: dict, status: int = 200) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _serve_static(self, rel_path: str) -> bool:
        clean = unquote(rel_path).lstrip("/") or "index.html"
        target = (ROOT_DIR / clean).resolve()
        if not str(target).startswith(str(ROOT_DIR.resolve())) or not target.is_file():
            return False
        ctype, _ = mimetypes.guess_type(str(target))
        data = target.read_bytes()
        if target.suffix.lower() == ".html":
            text = data.decode("utf-8", errors="ignore")
            inject = '\n  <script src="/game-form.js?v=2" defer></script>\n  <script src="/local-admin.js?v=3" defer></script>\n</body>'
            if "</body>" in text:
                text = text.replace("</body>", inject, 1)
            else:
                text += inject
            data = text.encode("utf-8")
        self.send_response(200)
        self.send_header("Content-Type", (ctype or "application/octet-stream") + ("; charset=utf-8" if (ctype or "").startswith(("text/", "application/javascript", "application/json")) else ""))
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)
        return True

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        params = parse_qs(parsed.query)

        if parsed.path == "/local-admin.js":
            script_path = ROOT_DIR / "scripts" / "local_admin.js"
            if script_path.is_file():
                data = script_path.read_bytes()
                self.send_response(200)
                self.send_header("Content-Type", "application/javascript; charset=utf-8")
                self.send_header("Content-Length", str(len(data)))
                self.send_header("Cache-Control", "no-store")
                self.end_headers()
                self.wfile.write(data)
                return

        # Painel admin completo em /admin (ou quando vier ?editar=...)
        if parsed.path == "/admin" or "editar" in params:
            editar_id = params.get("editar", [""])[0].strip()
            editando = None
            if editar_id:
                catalogo = carregar_catalogo()
                for j in catalogo.get("jogos", []):
                    if j.get("id") == editar_id:
                        editando = j
                        break
            self._send_html(render_pagina(editando=editando))
            return

        # Serve o próprio site estático em http://127.0.0.1:8001/
        if self._serve_static(parsed.path):
            return
        self._send_html("Arquivo não encontrado.", status=404)

    def do_POST(self) -> None:
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length).decode("utf-8")

        # API JSON para edição inline direto na tabela
        if self.path == "/api/inline-update":
            try:
                body = json.loads(raw)
                jid = str(body.get("id") or "").strip()
                field = str(body.get("field") or "").strip()
                value = str(body.get("value") or "").strip()
                catalogo = carregar_catalogo()
                jogos = catalogo.get("jogos", [])
                alvo = next((j for j in jogos if j.get("id") == jid), None)
                if not alvo:
                    self._send_json({"ok": False, "error": "Jogo não encontrado"}, status=404)
                    return

                if field in ("titulo", "estudio", "cidade", "status", "contexto", "publicadora", "capa", "engine", "distribuicao", "tematica", "idiomas", "uso_ia"):
                    if field in ("titulo", "estudio") and not value:
                        self._send_json({"ok": False, "error": "Campo obrigatório"}, status=400)
                        return
                    alvo[field] = value
                elif field == "plataformas":
                    alvo["plataformas"] = [p.strip() for p in value.split(",") if p.strip()] or ["PC"]
                elif field == "link":
                    links = dict(alvo.get("links") or {})
                    if not value:
                        links.pop("site", None)
                    elif "steampowered.com" in value.lower():
                        links["steam"] = value
                    elif "itch.io" in value.lower():
                        links["itch"] = value
                    elif "play.google.com" in value.lower():
                        links["google_play"] = value
                    else:
                        links["site"] = value
                    alvo["links"] = links
                elif field == "data_lancamento":
                    mons = ["", "jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."]
                    m_dmy = re.fullmatch(r"(\d{1,2})/(\d{1,2})/((?:19|20)\d{2})", value)
                    m_my = re.fullmatch(r"(\d{1,2})/((?:19|20)\d{2})", value)
                    if m_dmy and 1 <= int(m_dmy.group(2)) <= 12:
                        d_i, m_i, y_i = int(m_dmy.group(1)), int(m_dmy.group(2)), int(m_dmy.group(3))
                        alvo["ano"] = y_i
                        alvo["data_lancamento"] = f"{d_i} {mons[m_i]} {y_i}"
                    elif m_my and 1 <= int(m_my.group(1)) <= 12:
                        m_i, y_i = int(m_my.group(1)), int(m_my.group(2))
                        alvo["ano"] = y_i
                        alvo["data_lancamento"] = f"{mons[m_i]} {y_i}"
                    else:
                        m_ano = re.search(r"(19|20)\d{2}", value)
                        if m_ano:
                            alvo["ano"] = int(m_ano.group(0))
                        if re.fullmatch(r"(19|20)\d{2}", value):
                            alvo["data_lancamento"] = ""
                        else:
                            alvo["data_lancamento"] = value
                else:
                    self._send_json({"ok": False, "error": "Campo inválido"}, status=400)
                    return

                salvar_catalogo(catalogo)
                self._send_json({"ok": True, "jogo": alvo})
            except Exception as exc:
                self._send_json({"ok": False, "error": str(exc)}, status=400)
            return

        if self.path == "/api/save-game":
            try:
                body = json.loads(raw)
                titulo = str(body.get("titulo") or "").strip()
                estudio = str(body.get("estudio") or "").strip()
                if not titulo or not estudio:
                    self._send_json({"ok": False, "error": "Preencha Nome do jogo e Desenvolvedor."}, status=400)
                    return

                catalogo = carregar_catalogo()
                jogos = catalogo.get("jogos", [])
                original_id = str(body.get("original_id") or "").strip()
                existing = next((j for j in jogos if j.get("id") == original_id), None) if original_id else None

                # Parse data_lancamento / ano
                raw_date = str(body.get("data_lancamento") or "").strip()
                mons = ["", "jan.", "fev.", "mar.", "abr.", "mai.", "jun.", "jul.", "ago.", "set.", "out.", "nov.", "dez."]
                m_dmy = re.fullmatch(r"(\d{1,2})/(\d{1,2})/((?:19|20)\d{2})", raw_date)
                m_my = re.fullmatch(r"(\d{1,2})/((?:19|20)\d{2})", raw_date)
                if m_dmy and 1 <= int(m_dmy.group(2)) <= 12:
                    ano_val = int(m_dmy.group(3))
                    data_lanc = f"{int(m_dmy.group(1))} {mons[int(m_dmy.group(2))]} {ano_val}"
                elif m_my and 1 <= int(m_my.group(1)) <= 12:
                    ano_val = int(m_my.group(2))
                    data_lanc = f"{mons[int(m_my.group(1))]} {ano_val}"
                else:
                    m_ano = re.search(r"(19|20)\d{2}", raw_date)
                    ano_val = int(m_ano.group(0)) if m_ano else int(body.get("ano") or (existing or {}).get("ano") or date.today().year)
                    data_lanc = "" if re.fullmatch(r"(19|20)\d{2}", raw_date) else raw_date

                links = {}
                for k in ("steam", "itch", "google_play", "site", "instagram"):
                    val = str((body.get("links") or {}).get(k) or "").strip()
                    if val:
                        links[k] = val

                def to_list(val, default):
                    if isinstance(val, list):
                        res = [str(x).strip() for x in val if str(x).strip()]
                    else:
                        res = [x.strip() for x in str(val or "").split(",") if x.strip()]
                    return res or default

                def clean_csv(val):
                    if isinstance(val, list):
                        return ", ".join(str(x).strip() for x in val if str(x).strip())
                    s = str(val or "").strip()
                    if s.startswith("[") and s.endswith("]"):
                        try:
                            import ast
                            parsed = ast.literal_eval(s)
                            if isinstance(parsed, list):
                                return ", ".join(str(x).strip() for x in parsed if str(x).strip())
                        except Exception:
                            pass
                    return s

                novo = {
                    "id": original_id or slugify(titulo),
                    "titulo": titulo,
                    "tipo": str(body.get("tipo") or (existing or {}).get("tipo") or "Digital").strip() or "Digital",
                    "autor_tipo": str(body.get("autor_tipo") or (existing or {}).get("autor_tipo") or "").strip(),
                    "estudio": estudio,
                    "cidade": str(body.get("cidade") or "Fortaleza").strip() or "Fortaleza",
                    "ano": ano_val,
                    "data_lancamento": data_lanc,
                    "status": str(body.get("status") or "Lançado").strip() or "Lançado",
                    "contexto": str(body.get("contexto") or "").strip(),
                    "publicadora": str(body.get("publicadora") or "").strip(),
                    "engine": str(body.get("engine") or "").strip(),
                    "distribuicao": str(body.get("distribuicao") or "").strip(),
                    "estetica": str(body.get("estetica") or "").strip(),
                    "tematica": str(body.get("tematica") or "").strip(),
                    "idiomas": clean_csv(body.get("idiomas")),
                    "uso_ia": str(body.get("uso_ia") or "").strip(),
                    "generos": to_list(body.get("generos"), ["Indie"]),
                    "plataformas": to_list(body.get("plataformas"), ["PC"]),
                    "sinopse": str(body.get("sinopse") or "").strip(),
                    "capa": str(body.get("capa") or "").strip(),
                    "cor_destaque": (existing or {}).get("cor_destaque", "#0b57d0"),
                    "links": links,
                }
                if existing and "taxonomia" in existing:
                    novo["taxonomia"] = existing["taxonomia"]

                meta = dict((existing or {}).get("metadados") or {})
                meta_upd = body.get("metadados_update") or {}
                if isinstance(meta_upd, dict):
                    if meta_upd.get("validacao_geral"):
                        meta["validacao_geral"] = str(meta_upd["validacao_geral"]).strip()
                    if "vinculo_evidencia" in meta_upd:
                        vt = dict(meta.get("vinculo_territorial") or {"categorias": [], "evidencia": ""})
                        vt["evidencia"] = str(meta_upd.get("vinculo_evidencia") or "").strip()
                        meta["vinculo_territorial"] = vt
                if meta:
                    novo["metadados"] = meta

                if existing:
                    jogos[jogos.index(existing)] = novo
                else:
                    jogos = [j for j in jogos if j.get("id") != novo["id"]]
                    jogos.append(novo)
                catalogo["jogos"] = jogos
                salvar_catalogo(catalogo)
                agendar_arrecadacao_steam(novo)
                self._send_json({"ok": True, "jogo": novo})
            except Exception as exc:
                self._send_json({"ok": False, "error": str(exc)}, status=400)
            return

        if self.path == "/api/import-steam":
            try:
                body = json.loads(raw)
                appid = extrair_appid(str(body.get("steam_input") or ""))
                dados = buscar_dados_steam(appid)
                novo = montar_jogo(appid, dados, str(body.get("cidade") or "Fortaleza").strip() or "Fortaleza", "#0b57d0", None)
                novo["contexto"] = novo.pop("financiamento", "")
                novo["autor_tipo"] = "Estúdio"
                catalogo = carregar_catalogo()
                jogos = [j for j in catalogo.get("jogos", []) if j.get("id") != novo["id"]]
                jogos.append(novo)
                catalogo["jogos"] = jogos
                salvar_catalogo(catalogo)
                agendar_arrecadacao_steam(novo)
                self._send_json({"ok": True, "jogo": novo})
            except Exception as exc:
                self._send_json({"ok": False, "error": str(exc)}, status=400)
            return

        if self.path == "/api/import-itch":
            try:
                body = json.loads(raw)
                novo = importar_do_itch(str(body.get("itch_url") or ""), str(body.get("cidade") or "Fortaleza").strip() or "Fortaleza")
                novo["contexto"] = ""
                catalogo = carregar_catalogo()
                jogos = [j for j in catalogo.get("jogos", []) if j.get("id") != novo["id"]]
                jogos.append(novo)
                catalogo["jogos"] = jogos
                salvar_catalogo(catalogo)
                self._send_json({"ok": True, "jogo": novo})
            except Exception as exc:
                self._send_json({"ok": False, "error": str(exc)}, status=400)
            return

        if self.path == "/api/inline-delete":
            try:
                body = json.loads(raw)
                jid = str(body.get("id") or "").strip()
                catalogo = carregar_catalogo()
                jogos = catalogo.get("jogos", [])
                novos = [j for j in jogos if j.get("id") != jid]
                if len(novos) == len(jogos):
                    self._send_json({"ok": False, "error": "Jogo não encontrado"}, status=404)
                    return
                catalogo["jogos"] = novos
                salvar_catalogo(catalogo)
                self._send_json({"ok": True, "id": jid})
            except Exception as exc:
                self._send_json({"ok": False, "error": str(exc)}, status=400)
            return

        if self.path == "/api/publish":
            try:
                hist_dir = ROOT_DIR / "data" / "historico"
                hist_dir.mkdir(parents=True, exist_ok=True)
                index_file = hist_dir / "index.json"
                raw_jogos = DATA_FILE.read_text(encoding="utf-8")
                parsed_jogos = json.loads(raw_jogos)
                digest = hashlib.sha256(raw_jogos.encode("utf-8")).hexdigest()

                try:
                    hist_entries = json.loads(index_file.read_text(encoding="utf-8")) if index_file.exists() else []
                    if not isinstance(hist_entries, list):
                        hist_entries = []
                except Exception:
                    hist_entries = []

                latest_digest = None
                if hist_entries:
                    latest_path = hist_dir / hist_entries[0].get("file", "")
                    if latest_path.exists():
                        latest_digest = hashlib.sha256(latest_path.read_text(encoding="utf-8").encode("utf-8")).hexdigest()

                if digest != latest_digest:
                    now_dt = datetime.now()
                    snap_name = f"jogos-{now_dt.strftime('%Y-%m-%d-%H%M%S')}.json"
                    (hist_dir / snap_name).write_text(raw_jogos, encoding="utf-8")
                    hist_entries.insert(0, {
                        "file": snap_name,
                        "date": now_dt.strftime("%Y-%m-%d %H:%M"),
                        "jogos": len(parsed_jogos.get("jogos", [])),
                        "label": f"Publicação de {now_dt.strftime('%d/%m/%Y %H:%M')}",
                    })
                    hist_entries = hist_entries[:30]
                    index_file.write_text(json.dumps(hist_entries, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

                subprocess.run(["git", "add", "."], cwd=str(ROOT_DIR), check=True, capture_output=True, text=True)
                status_out = subprocess.run(["git", "status", "--porcelain"], cwd=str(ROOT_DIR), check=True, capture_output=True, text=True).stdout.strip()
                if status_out:
                    subprocess.run(
                        ["git", "commit", "-m", f"Atualizar catalogo Jogos Cearenses ({date.today()})"],
                        cwd=str(ROOT_DIR),
                        check=True,
                        capture_output=True,
                        text=True,
                    )
                push = subprocess.run(["git", "push"], cwd=str(ROOT_DIR), capture_output=True, text=True)
                if push.returncode != 0:
                    err_msg = (push.stderr or push.stdout or "Falha no git push").strip()
                    self._send_json({"ok": False, "error": err_msg}, status=500)
                    return
                self._send_json({"ok": True, "message": "Publicado no GitHub!"})
            except Exception as exc:
                self._send_json({"ok": False, "error": str(exc)}, status=500)
            return

        if self.path == "/api/update-arrecadacao":
            try:
                script_path = ROOT_DIR / "scripts" / "atualizar_arrecadacao.py"
                proc = subprocess.run(
                    [sys.executable, str(script_path)],
                    cwd=str(ROOT_DIR),
                    capture_output=True,
                    text=True,
                    timeout=180,
                )
                if proc.returncode != 0:
                    err_msg = (proc.stderr or proc.stdout or "Falha ao atualizar arrecadação").strip()
                    self._send_json({"ok": False, "error": err_msg}, status=500)
                    return
                last_line = (proc.stdout or "").strip().splitlines()[-1] if (proc.stdout or "").strip() else "Arrecadação atualizada!"
                self._send_json({"ok": True, "message": last_line})
            except Exception as exc:
                self._send_json({"ok": False, "error": str(exc)}, status=500)
            return

        form = {k: v[0].strip() for k, v in parse_qs(raw).items()}

        try:
            catalogo = carregar_catalogo()
            jogos = catalogo.get("jogos", [])

            if self.path in ("/salvar", "/adicionar"):
                titulo = form.get("titulo", "")
                estudio = form.get("estudio", "")
                if not titulo or not estudio:
                    raise ValueError("Preencha pelo menos Nome do jogo e Estúdio.")

                original_id = form.get("original_id", "")
                existing = next((j for j in jogos if j.get("id") == original_id), None) if original_id else None

                links = dict((existing or {}).get("links") or {})
                for key, field in (("steam", "link_steam"), ("itch", "link_itch"), ("site", "link_site")):
                    val = form.get(field, "")
                    if val:
                        links[key] = val
                    else:
                        links.pop(key, None)

                ano_val = int(form.get("ano") or date.today().year)
                dia_str = form.get("dia", "").strip()
                mes_str = form.get("mes", "").strip()
                if dia_str and mes_str:
                    data_lanc = f"{int(dia_str)} {mes_str} {ano_val}"
                elif mes_str:
                    data_lanc = f"{mes_str} {ano_val}"
                else:
                    data_lanc = ""

                novo = {
                    "id": original_id or slugify(titulo),
                    "titulo": titulo,
                    "tipo": str(body.get("tipo") or (existing or {}).get("tipo") or "Digital").strip() or "Digital",
                    "autor_tipo": str(body.get("autor_tipo") or (existing or {}).get("autor_tipo") or "").strip(),
                    "estudio": estudio,
                    "cidade": form.get("cidade") or "Fortaleza",
                    "ano": ano_val,
                    "data_lancamento": data_lanc,
                    "status": form.get("status") or "Lançado",
                    "contexto": form.get("contexto", ""),
                    "publicadora": form.get("publicadora", ""),
                    "generos": [g.strip() for g in form.get("generos", "Indie").split(",") if g.strip()] or ["Indie"],
                    "plataformas": [p.strip() for p in form.get("plataformas", "PC").split(",") if p.strip()] or ["PC"],
                    "sinopse": form.get("sinopse", ""),
                    "capa": form.get("capa", ""),
                    "cor_destaque": (existing or {}).get("cor_destaque", "#7AB8FF"),
                    "links": links,
                }

                if existing:
                    idx = jogos.index(existing)
                    jogos[idx] = novo
                    msg = f"Alterações em '{titulo}' salvas com sucesso!"
                else:
                    jogos = [j for j in jogos if j.get("id") != novo["id"]]
                    jogos.append(novo)
                    msg = f"Jogo '{titulo}' salvo com sucesso!"

                catalogo["jogos"] = jogos
                salvar_catalogo(catalogo)
                agendar_arrecadacao_steam(novo)
                self._send_html(render_pagina(mensagem=msg))
                return

            if self.path == "/steam":
                appid = extrair_appid(form.get("steam_input", ""))
                dados = buscar_dados_steam(appid)
                novo = montar_jogo(appid, dados, form.get("cidade") or "Fortaleza", "#7AB8FF", None)
                jogos = [j for j in jogos if j.get("id") != novo["id"]]
                jogos.append(novo)
                catalogo["jogos"] = jogos
                salvar_catalogo(catalogo)
                agendar_arrecadacao_steam(novo)
                self._send_html(render_pagina(mensagem=f"Jogo '{novo['titulo']}' importado da Steam e salvo!"))
                return

            if self.path == "/itch":
                novo = importar_do_itch(form.get("itch_url", ""), form.get("cidade") or "Fortaleza")
                jogos = [j for j in jogos if j.get("id") != novo["id"]]
                jogos.append(novo)
                catalogo["jogos"] = jogos
                salvar_catalogo(catalogo)
                self._send_html(render_pagina(mensagem=f"Jogo '{novo['titulo']}' importado do Itch.io e salvo!"))
                return

            if self.path == "/publicar":
                subprocess.run(["git", "add", "."], cwd=str(ROOT_DIR), check=True, capture_output=True, text=True)
                status_out = subprocess.run(["git", "status", "--porcelain"], cwd=str(ROOT_DIR), check=True, capture_output=True, text=True).stdout.strip()
                if status_out:
                    subprocess.run(
                        ["git", "commit", "-m", f"Atualizar catalogo Jogos Cearenses ({date.today()})"],
                        cwd=str(ROOT_DIR),
                        check=True,
                        capture_output=True,
                        text=True,
                    )
                push = subprocess.run(["git", "push"], cwd=str(ROOT_DIR), capture_output=True, text=True)
                if push.returncode != 0:
                    err_msg = (push.stderr or push.stdout or "Falha no git push").strip()
                    self._send_html(render_pagina(erro=f"Erro ao publicar no GitHub: {err_msg}"), status=500)
                    return
                self._send_html(render_pagina(mensagem="Publicado no GitHub com sucesso! Em ~1 minuto as alterações aparecem em https://jogoscearenses.com.br."))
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
