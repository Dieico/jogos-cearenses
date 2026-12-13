# Diagnóstico Etapa 1 — Código, Dados e Links Externos

## 1. Estrutura do Projeto e Tecnologias
- **Stack estática (client-side):** HTML5, CSS3 (`styles.css` + Tailwind CSS via CDN) e JavaScript vanilla (`app.js?v=10`, `estatisticas.js?v=8`, `timeline.js?v=5`, `arrecadacao.js?v=9`, `chart-utils.js?v=4`). Gráficos utilizam Chart.js via CDN.
- **Páginas HTML encontradas:** `index.html`, `estatisticas.html`, `arrecadacao.html`. *(Nota: `sobre.html` não existe no repositório.)*
- **Base de dados:** `data/jogos.json` (115 jogos, estrutura `{ "atualizado_em": ..., "jogos": [...] }`), `data/arrecadacao.json` e snapshots em `data/historico/`.
- **Carregamento de dados e cache-busting:**
  - Todos os scripts principais (`app.js`, `estatisticas.js`, `arrecadacao.js`, `timeline.js`, `scripts/local_admin.js`) carregam os JSONs via `fetch` com `?v=${Date.now()}` e `{ cache: "no-store" }`, usando `fetchJsonWithRetry`.
  - As tags `<script>` nos HTMLs também usam query strings estáticas de versão (`?v=4`, `?v=8`, `?v=9`, `?v=10`).
  - `arrecadacao.js` consulta APIs externas de câmbio USD-BRL (`economia.awesomeapi.com.br` com fallback para `open.er-api.com`).
- **Deploy estático vs. Admin local:**
  - Em produção (GitHub Pages / estático), o site consome apenas os arquivos JSON estáticos.
  - Localmente, `scripts/admin.py` sobe um `http.server.HTTPServer` que serve os arquivos estáticos, integra `scripts/local_admin.js` e expõe endpoints `/api/*` (`/api/import-steam`, `/api/import-itch`, `/api/save-game`, `/api/inline-delete`, `/api/update-arrecadacao`, `/api/publish`) para escrita direta em `data/jogos.json` e `data/arrecadacao.json`.

## 2. Inconsistências entre Páginas
- **Tratamento de `status`:**
  - `index.html` (`app.js`): popula o filtro `<select>` dinamicamente com todos os valores de `status` existentes, mas no modal de correção (`corrStatus`) restringe `validStatuses` a `["Lançado", "Em desenvolvimento", "Demo", "Game Jam"]`, fazendo fallback para `"Lançado"` quando o valor é diferente (ex.: nome de edital). No detalhe, exibe `"Sem status"` se vazio.
  - `estatisticas.html` (`estatisticas.js` + `timeline.js`): `estatisticas.js` agrupa valores vazios como `"Não informado"`, enquanto `timeline.js` exibe `"Sem status"` no detalhe e separa explicitamente `normalizeText(jogo.status) === "em desenvolvimento"` na lógica da linha do tempo.
  - `arrecadacao.html` (`arrecadacao.js`): analisa apenas jogos Steam lançados presentes em `data/arrecadacao.json` (cruzando metadados com `data/jogos.json` via `cachedJogos`) e exibe `"—"` quando `status` está vazio.
- **Tratamento de `uso_ia`:** `estatisticas.js` normaliza via `normKey(j.uso_ia)` para agregação em gráficos; `app.js`, `timeline.js` e `arrecadacao.js` exibem apenas como campo opcional textual no modal de detalhes.

## 3. Mecanismos de Cadastro e Atualização
- **Admin Local (`scripts/admin.py` + `scripts/local_admin.js`):** CRUD local em `data/jogos.json`, com importação automática da Steam (`scripts/importar_steam.py`: `buscar_dados_steam`, `extrair_appid`, `montar_jogo`) e do Itch.io (`importar_do_itch`, `extrair_more_info_itch`). Ao cadastrar/salvar jogo com link Steam, `agendar_arrecadacao_steam` dispara atualização de arrecadação.
- **Scripts de Enriquecimento e Sincronização (`scripts/`):**
  - `importar_steam.py`: consulta API pública da Steam.
  - `enriquecer_itch.py` e `varrer_datas_itch.py`: raspagem de metadados e datas de lançamento no Itch.io.
  - `atualizar_arrecadacao.py`: utiliza Playwright para extrair estimativas públicas de faturamento bruto (Gross Revenue) no Gamalytic (`https://gamalytic.com/game/{appid}`) para jogos com `status == 'Lançado'` e link Steam, salvando em `data/arrecadacao.json`.
- **Formulários Públicos (`app.js`):** Sugestões de novos jogos e correções enviadas pelo público no `index.html` são submetidas via `fetch` para `https://formsubmit.co/ajax/${CONTACT_EMAIL}`, sem alteração automática dos JSONs.

## 4. Integridade de Links Externos (`data/jogos.json`)
Verificação executada via script Python (timeout de 5s, `HEAD` com fallback `GET`) sobre todas as **223 URLs HTTP(S) únicas** (`capa` e `links.*`) dos 115 jogos:
- **171 URLs OK** (HTTP 2xx–3xx).
- **1 URL malformada (erro):**
  - Jogo `the-deep-horde` (`links.steam`): `"https://store.steampowered.com/app/5636090/ https://frozenbraingames.itch.io/the-deep-horde"` (duas URLs concatenadas com espaço, gerando erro de caractere de controle na requisição).
- **51 URLs com HTTP 429 (`Too Many Requests`):** todas do domínio `itch.io`, devido ao rate limit durante a verificação concorrente (20 threads). Recomenda-se revalidação sequencial com intervalo entre requisições para confirmar se alguma página foi removida.
