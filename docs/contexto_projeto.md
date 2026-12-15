# Contexto do Projeto — Jogos Cearenses

**Portal:** `https://jogoscearenses.com.br`  
**Repositório local:** `C:\Users\Usuario\.gemini\antigravity\scratch\jogos-do-ceara`  
**Licença dos dados:** Creative Commons Atribuição 4.0 Internacional (`CC BY 4.0`)

---

## 1. O que é o projeto
O **Jogos Cearenses** é um catálogo aberto e independente voltado à documentação, preservação histórica e análise quantitativa da produção de jogos (digitais e analógicos) vinculados ao estado do Ceará — abrangendo títulos comerciais, independentes gratuitos, projetos acadêmicos/TCC, oficinas, *game jams* e editais públicos (como a Lei Paulo Gustavo).

---

## 2. Arquitetura Atual
- **Frontend estático (GitHub Pages):**
  - `index.html` + `app.js`: catálogo principal, busca e filtros, destaque aleatório, popup de detalhes, modais **Enviar jogo / Contato** e **Sugerir correção**.
  - `game-form.js`: formulário unificado (`window.JogosGameForm.mount`) compartilhado entre *Enviar jogo*, *Sugerir correção* e *Admin local*, com dicas `?`, inputs verdinhos (`.is-filled`), `Autor` (`Estúdio` / `Desenvolvedor` / `Outro`), `Tipo` (`Digital` / `Analógico`) e extração automática (Steam/itch.io).
  - `estatisticas.html` + `estatisticas.js` + `timeline.js`: gráficos gerais, mapa do Ceará com pizza por município, notas metodológicas de completude e linha do tempo com agrupamento por data.
  - `arrecadacao.html` + `arrecadacao.js`: estimativas comerciais Steam/Gamalytic com conversão USD → BRL e faixas de preço.
- **Extração online (`worker/import-proxy.js`):**
  - Cloudflare Worker (`https://jogos-import-proxy.diegolimd3.workers.dev`) com rotas `POST /api/import-steam` e `POST /api/import-itch` para preencher o formulário direto no site público.
- **Admin local (`scripts/admin.py` + `scripts/local_admin.js`):**
  - Roda apenas localmente (`http://127.0.0.1:8001/`) para edição rápida direto nas linhas da tabela, modal completo com `metadados`, importação Steam/itch.io, atualização do Gamalytic e publicação via Git (`[Publicar]`).

---

## 3. Estrutura dos Dados (`data/jogos.json`)
- **Total atual:** `183` jogos catalogados (incluindo seleções do CCBJ, GGJ Cariri 2026, Hero Game Brasil, Game Jam CE - Mar de Ideias, The Guardian Jam, *Shard Squad*, *Sertron* e *Anhangá*).
- **Separação documental:**
  - **Raiz do jogo:** dados descritivos (`id`, `titulo`, `tipo`, `autor_tipo`, `estudio`, `cidade`, `ano`, `data_lancamento`, `status`, `contexto`, `generos`, `plataformas`, `engine`, `estetica`, `uso_ia`, `links`, `taxonomia`).
  - **`metadados`:** camada de rastreabilidade (`validacao_geral`, `ultima_validacao`, `fontes`, `vinculo_territorial`, `cronologia`).

---

## 4. Documentação e Scripts de Apoio
- `docs/metodologia_validacao.md`: Nota Metodológica acadêmica (critérios de inclusão, protocolo de validação, fontes, limitações estatísticas e citação ABNT).
- `docs/taxonomia_padronizada.md` e `docs/criterios_territoriais.md`: vocabulário controlado e regras territoriais.
- `scripts/quality_report.py` e `scripts/test_integrity.py`: auditoria de completude e testes de integridade do JSON.

---

## 5. Próximos Passos / Pontos em Aberto
- Revisão humana contínua dos registros marcados como `parcialmente_verificado` para promovê-los a `verificado`.
- Avaliar futuramente se vale usar servidor próprio para substituir o FormSubmit (evitando lentidão/ad-blockers) e criar fila de aprovação online.
