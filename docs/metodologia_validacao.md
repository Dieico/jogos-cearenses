# Nota Metodológica: Curadoria Documental, Rastreabilidade e Análise Quantitativa

**Projeto:** Catálogo Jogos Cearenses (`https://jogoscearenses.com.br`)  
**Base de dados:** `data/jogos.json` | **Licença:** Creative Commons Atribuição 4.0 Internacional (CC BY 4.0)

---

## 1. Objeto, Escopo e Critérios de Inclusão

O **Catálogo Jogos Cearenses** constitui um acervo digital aberto voltado à documentação, preservação histórica e análise quantitativa da produção de jogos (digitais e analógicos) vinculados ao estado do Ceará.

Para fins de delimitação do corpus, adota-se critério territorial compatível com os editais públicos estaduais recentes (Lei Paulo Gustavo — Secult CE / Secultfor e PNAB), incluindo obras que atendam a pelo menos um dos seguintes requisitos:
1. Desenvolvimento conduzido por estúdio, coletivo ou empresa sediada no Ceará;
2. Criação ou direção protagonizada por pessoa(s) natural(is) ou residente(s) no Ceará durante o período de produção;
3. Produção realizada no âmbito de instituições de ensino, oficinas formativas, *game jams* ou editais de fomento no estado.

Coproduções são admitidas mediante comprovação de participação central cearense nos créditos. Não há restrição temática ou comercial (incluem-se títulos comerciais, independentes gratuitos, protótipos funcionais, *demos*, trabalhos de conclusão de curso e jogos de *game jam*).

---

## 2. Arquitetura Documental: Dados da Obra vs. Metadados

Com o objetivo de preservar a integridade dos registros históricos e evitar a contaminação entre atributos descritivos da obra e atributos de auditoria, cada registro em `data/jogos.json` separa explicitamente:

- **Atributos da obra (nível principal):** identificação (`id`, `titulo`, `tipo`), autoria (`autor_tipo`, `estudio`), territorialidade (`cidade`), cronologia (`ano`, `data_lancamento`), estágio (`status`), contexto de origem (`contexto`), ficha técnica (`engine`, `estetica`, `generos`, `plataformas`, `uso_ia`) e `taxonomia` normalizada.
- **Metadados de proveniência (`metadados`):** camada dedicada à rastreabilidade, contendo `validacao_geral`, `ultima_validacao`, `fontes`, `vinculo_territorial` e `cronologia`.

Valores originais coletados em fontes primárias são preservados mesmo após a normalização taxonômica, garantindo auditabilidade retroativa.

---

## 3. Protocolo de Validação e Tipologia de Fontes

### 3.1 Estados de Validação (`validacao_geral`)
Cada registro recebe um indicador de maturidade documental:
- **`nao_verificado`:** ausência de fonte ou evidência documental suficiente.
- **`parcialmente_verificado`:** existência de ao menos uma fonte primária oficial (página de loja ou repositório), porém pendente de conferência humana campo a campo.
- **`verificado`:** conferência manual concluída contra fontes confiáveis, confirmando autoria, cronologia, estágio e vínculo territorial.
- **`divergente`:** conflito identificado entre fontes confiáveis, demandando arbitragem editorial.

### 3.2 Classificação das Fontes (`metadados.fontes`)
Cada evidência registra `url`, `tipo`, `comprova`, `data_consulta`, `responsavel` e `validacao`, segundo quatro níveis:
1. **Fonte primária (`primaria`):** páginas oficiais do jogo, lojas digitais (Steam, itch.io, Google Play), créditos da obra ou editais públicos.
2. **Fonte secundária (`secundaria`):** reportagens jornalísticas, entrevistas e publicações especializadas.
3. **Fonte declaratória (`declaratoria`):** informações submetidas diretamente por desenvolvedores ou colaboradores via formulário.
4. **Fonte não confirmada (`nao_confirmada`):** registro preliminar sem lastro documental suficiente.

---

## 4. Critérios de Pertencimento Territorial (`vinculo_territorial`)

O vínculo com o Ceará é registrado de forma não excludente nas categorias `estudio_cearense`, `desenvolvedor_cearense`, `producao_no_ceara`, `projeto_institucional` e `coproducao`, acompanhado do campo `evidencia`. Evita-se inferir naturalidade ou residência pessoal sem documentação explícita.

---

## 5. Metodologia Quantitativa e Limitações

### 5.1 Estatísticas do Catálogo (`estatisticas.html`)
- **Transparência amostral:** os painéis informam a data de atualização (`atualizado_em`), o total de registros considerados (`N`) e a contagem explícita de registros sem preenchimento (*missing data*) nas variáveis principais (cidades, gêneros, engines e uso de IA).
- **Atributos multivalorados:** campos com múltiplos valores separados por vírgula (coautoria, múltiplos gêneros ou plataformas) são desagregados e contabilizados individualmente por ocorrência.
- **Linha do tempo:** contempla exclusivamente obras com marco temporal identificado (`ano` ou `data_lancamento`), agrupando lançamentos simultâneos (como *game jams*) por data.

### 5.2 Estimativas Comerciais Steam (`arrecadacao.html`)
- **Fonte e natureza dos dados:** os valores baseiam-se em estimativas públicas da **Steam** e da base **Gamalytic**, expressos em intervalos (mínimo–máximo) de cópias e faturamento bruto.
- **Faturamento bruto vs. líquido (~65%):** o faturamento líquido estimado aplica um fator aproximado de `0,65` sobre o bruto, descontando a comissão padrão da plataforma (~30%) e margem para impostos, estornos e variações regionais de preço.
- **Conversão cambial:** a exibição em Reais (BRL) utiliza a cotação do dólar obtida no momento da consulta.
- **Limitação metodológica:** trata-se de estimativas indiretas sujeitas a margem de erro; não devem ser interpretadas como demonstrações contábeis oficiais dos estúdios.

---

## 6. Citação Recomendada (ABNT)

> JOGOS CEARENSES. **Catálogo aberto de jogos digitais feitos no Ceará**. Disponível em: `<https://jogoscearenses.com.br>`. Acesso em: [data].
