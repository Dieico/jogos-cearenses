# Metodologia de Validação e Metadados — Jogos Cearenses

Este documento descreve como o portal **Jogos Cearenses** organiza, comprova e classifica a confiabilidade dos dados de cada jogo no catálogo (`data/jogos.json`).

---

## 1. Separação entre Dados do Jogo e Metadados

Cada registro em `data/jogos.json` separa:
- **Dados do jogo (raiz do objeto):** título, estúdio/desenvolvedor, cidade, ano, status, sinopse, capa, links e `taxonomia` padronizada.
- **Metadados (`metadados`):** informações sobre a **origem, rastreabilidade e validação** daquela ficha:
  - `validacao_geral`
  - `fontes`
  - `vinculo_territorial`
  - `cronologia`

---

## 2. Estados de Validação (`validacao_geral`)

1. **Não verificado (`nao_verificado`):** Não há fonte ou evidência suficiente registrada para comprovar os dados.
2. **Parcialmente verificado (`parcialmente_verificado`):** Existe pelo menos uma fonte primária/oficial (Steam, itch.io, site oficial), mas os campos ainda aguardam conferência humana completa.
3. **Verificado (`verificado`):** Um curador conferiu os dados contra fontes confiáveis e confirmou título, autoria, datas, status e vínculo com o Ceará.
4. **Informação divergente (`divergente`):** Existem fontes confiáveis que se contradizem (ex.: datas diferentes entre lojas ou dúvida de autoria) e o registro aguarda desempate.

---

## 3. Classificação de Fontes (`metadados.fontes`)

Cada fonte registra `url`, `tipo`, `comprova`, `data_consulta`, `responsavel` e `validacao`:
- **Primária (`primaria`):** página oficial do jogo, loja oficial (Steam, itch.io, Google Play), créditos ou edital público.
- **Secundária (`secundaria`):** matérias jornalísticas, entrevistas e publicações especializadas.
- **Declaratória (`declaratoria`):** informações enviadas diretamente pelo desenvolvedor ou colaborador.
- **Não confirmada (`nao_confirmada`):** informação encontrada sem evidência suficiente.

---

## 4. Vínculo Territorial (`metadados.vinculo_territorial`)

Registra de forma transparente por que o jogo integra o acervo cearense (`estudio_cearense`, `desenvolvedor_cearense`, `producao_no_ceara`, `projeto_institucional`, `coproducao`) e a `evidencia` documental correspondente, sem presumir naturalidade pessoal sem comprovação.

---

## 5. Metodologia das Páginas de Análise

### Estatísticas (`estatisticas.html`)
- **Transparência de amostra:** a página informa a data da última atualização (`atualizado_em`), o total de registros considerados e, nos gráficos principais (cidades, gêneros, engines e uso de IA), quantos jogos não possuem o campo preenchido.
- **Campos múltiplos:** registros com múltiplos desenvolvedores, gêneros ou plataformas separados por vírgula são contabilizados individualmente em cada categoria.
- **Linha do tempo:** exibe apenas jogos com data/ano cadastrado.

### Arrecadação Steam (`arrecadacao.html`)
- **Fonte dos números:** estimativas baseadas em dados públicos da Steam e da API/base do **Gamalytic** (faixa mínima e máxima de faturamento bruto e cópias estimadas).
- **Bruto vs. Líquido (~65%):** o faturamento líquido é uma estimativa aproximada de **65% do valor bruto**, descontando a comissão padrão da loja (~30%) e margem para impostos/reembolsos.
- **Conversão de moeda (USD → BRL):** quando exibido em Reais, o cálculo usa a cotação do dólar obtida no momento do pedido.
- **Faixas de preço:** os jogos são agrupados em ticket baixo (`Até $4.99`), médio (`$5–$9.99`) e premium (`$10+`).
