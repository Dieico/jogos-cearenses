# Relatório Final de Auditoria — Jogos do Ceará (Etapas 1 a 10)

Este documento consolida os entregáveis técnicos, diagnósticos, correções e recomendações de curadoria humana produzidos ao longo das Etapas 1 a 10 para o repositório `jogos-do-ceara`.

## 1. Resumo dos Entregáveis por Etapa

- **Etapa 1 — Backup e Diagnóstico Inicial:**
  - Backup preservado em `data/backups/jogos_etapa1_backup.json`.
  - Diagnóstico de dados em `docs/diagnostico_etapa1_dados.md` (115 jogos, 0 duplicatas por título/AppID/URL, 0 registros sem `ano`, 0 registros sem fonte/evidência).
  - Diagnóstico de código e links em `docs/diagnostico_etapa1_codigo.md` (padronização de fallback/validação de `status` em `app.js`, `estatisticas.js`, `timeline.js` e `arrecadacao.js`).
- **Etapa 3 — Validação e Fontes:**
  - Adicionados `validacao_geral` e `fontes` em todos os 115 registros de `data/jogos.json`, populados exclusivamente com URLs primárias já existentes em `links`.
  - Exibição discreta de `validacao_geral` e `fontes` no popup de detalhes em `app.js`.
- **Etapa 4 — Taxonomia Padronizada:**
  - Adicionado `taxonomia` (`generos`, `subgeneros`, `mecanicas`, `estetica`, `engines`, `plataformas`, `distribuicao`, `origem`) em todos os 115 registros, mantendo campos originais intactos.
  - Vocabulário controlado documentado em `docs/taxonomia_padronizada.md`.
- **Etapa 5 — Critérios Territoriais:**
  - Adicionado `vinculo_territorial` (`categorias`, `evidencia`) em todos os 115 registros com base conservadora em `cidade`, `contexto` e `estudio`.
  - Regras documentadas em `docs/criterios_territoriais.md`.
- **Etapa 6 — Cronologia:**
  - Adicionado `cronologia` em todos os 115 registros a partir de `ano`, `data_lancamento` e `status`.
- **Etapa 7 — Qualidade Documental:**
  - Script `scripts/quality_report.py` criado e executado, gerando `docs/qualidade_documental.md`.
- **Etapa 8 — Metodologia nas Estatísticas:**
  - Notas metodológicas de atualização (`atualizado_em`), total de registros e completude por gráfico adicionadas em `estatisticas.js`.
- **Etapa 10 — Integridade e Relatório Final:**
  - Validação automatizada via `scripts/test_integrity.py` e consolidação neste relatório (`docs/relatorio_auditoria_final.md`).

## 2. Tabela de Problemas, Evidências e Correções

| Problema | Registro afetado | Evidência | Correção realizada | Status |
|---|---|---|---|---|
| URL malformada em `links.steam` (duas URLs concatenadas) | `the-deep-horde` | `links.steam` continha URL da Steam seguida da URL do itch.io | `links.steam` limpo para `https://store.steampowered.com/app/5636090/` (URL do itch.io já constava em `links.itch`) | Corrigido |
| Protótipo marcado como `Lançado` | `fortalstep-prototype` | Título `FortalStep (Prototype)` e sinopse descrevendo primeira versão jogável em desenvolvimento | `status` ajustado de `Lançado` para `Em desenvolvimento` | Corrigido |
| Inconsistência no fallback/validação de `status` no frontend | `app.js`, `estatisticas.js`, `arrecadacao.js` | `app.js` sobrescrevia status customizados; `estatisticas.js` e `arrecadacao.js` usavam fallback diferente de `"Sem status"` | `app.js` preserva status customizados; `estatisticas.js` e `arrecadacao.js` padronizados para `"Sem status"` | Corrigido |
| Ausência de metadados de validação e fontes estruturadas | Todos os 115 registros de `data/jogos.json` | Campos `validacao_geral` e `fontes` inexistentes | Adicionados `validacao_geral` (`parcialmente_verificado`) e `fontes` a partir de `links` existentes | Corrigido |
| Variações de taxonomia e ausência de vínculo territorial/cronologia estruturados | Todos os 115 registros de `data/jogos.json` | Campos originais heterogêneos sem `taxonomia`, `vinculo_territorial` ou `cronologia` | Adicionados `taxonomia`, `vinculo_territorial` e `cronologia` preservando os campos originais | Corrigido |

## 3. O que Depende de Validação Humana (Curadoria)

- **Elevação de `parcialmente_verificado` para `verificado`:** confirmar manualmente cada página oficial/loja e marcar `validacao_geral: "verificado"`.
- **Preenchimento de `engine` e `cidade`:** completar registros que ainda estão sem `engine` ou sem município (`cidade`) preenchidos (listados em `docs/qualidade_documental.md`).
- **Vínculos territoriais específicos:** atribuir `desenvolvedor_cearense` ou `coproducao` apenas quando houver comprovação documental explícita.
- **Links `itch.io` com rate limit (HTTP 429):** revalidar pontualmente em ambiente com menor concorrência, caso necessário.
