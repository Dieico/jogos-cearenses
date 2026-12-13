# Taxonomia Padronizada e Modelo de Validação (`data/jogos.json`)

Este documento define o vocabulário controlado do campo `taxonomia` e as regras de preenchimento de `validacao_geral` e `fontes` em `data/jogos.json`.
Todos os campos originais (`generos`, `engine`, `plataformas`, `contexto`, `distribuicao`, `links`, etc.) foram preservados para rastreabilidade.

## 1. Validação e Fontes

- **`validacao_geral`**:
  - `nao_verificado`: registro sem URLs em `fontes`.
  - `parcialmente_verificado`: registro com ao menos uma URL primária em `fontes` (`links.steam`, `links.itch`, `links.site`, `links.google_play`).
  - `verificado`: reservado para registros revisados manualmente com todas as evidências confirmadas.
  - `divergente`: reservado para registros com conflito entre fontes.
- **`fontes`**: lista de objetos `{ url, tipo, comprova, data_consulta, responsavel, validacao }` populada exclusivamente a partir das URLs já existentes em `links`.

## 2. Vocabulário Controlado (`taxonomia`)

| Subcampo | Descrição | Exemplos de Padronização |
|---|---|---|
| `generos` | Gêneros principais normalizados | `Action` → `Ação`, `Adventure` → `Aventura`, `Platformer` → `Plataforma`, `Puzzle` → `Quebra-Cabeça` |
| `subgeneros` | Subgêneros específicos | `Roguelike`, `Roguelite`, `Metroidvania`, `Visual Novel`, `Point & Click`, `Tower Defense` |
| `mecanicas` | Mecânicas centrais (quando identificáveis) | Lista controlada de mecânicas |
| `estetica` | Estilo visual/estético | `Pixelart` / `Pixel Art` → `Pixel Art`, `2D`, `3D`, `Low Poly`, `Isométrico` |
| `engines` | Motores de jogo (exclui ferramentas auxiliares como Aseprite/FL Studio) | `Godot`, `Unity`, `Unreal Engine`, `GameMaker`, `Construct`, `GDevelop` |
| `plataformas` | Plataformas alvo normalizadas | `Windows` → `PC`, `Browser`/`HTML5` → `Web`, `Mac` → `macOS` |
| `distribuicao` | Modelo de distribuição | `Gratuito`, `Pago`, `Freemium`, `Demo` |
| `origem` | Contexto de origem derivado de `contexto` | `Game Jam`, `Edital Público`, `Comercial`, `Independente`, `Acadêmico` |
