# Critérios Territoriais (`vinculo_territorial`)

Este documento define as categorias e regras conservadoras usadas para preencher `vinculo_territorial` em `data/jogos.json`, sem presumir naturalidade de pessoas ou vínculos não declarados.

## Categorias

- `producao_no_ceara`: atribuída quando `cidade` está preenchida com um município cearense.
- `estudio_cearense`: atribuída quando `estudio` e `cidade` estão preenchidos conjuntamente no registro.
- `projeto_institucional`: atribuída quando `contexto` menciona editais, órgãos públicos ou iniciativas locais (ex.: Secult CE, SECULTFOR, Lei Paulo Gustavo, Aldir Blanc, Rede CUCA, IGDA Fortaleza).
- `desenvolvedor_cearense` / `coproducao`: reservadas para curadoria manual quando houver evidência documental explícita.

## Evidência

O campo `evidencia` registra exatamente os valores dos campos (`cidade`, `contexto`, `estudio`) que fundamentaram a classificação.
