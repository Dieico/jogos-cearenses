# Diagnóstico de Dados — Etapa 1 (`data/jogos.json`)

- **Data da auditoria:** 2026-12-13 13:37:29 UTC
- **`atualizado_em` no JSON:** `2026-12-13`
- **Total de jogos:** **115**
- **Backup criado em:** `data/backups/jogos_etapa1_backup.json`

## 1. Schema e Campos Vazios/Ausentes

Total de campos distintos encontrados: **20**

| Campo | Tipos | Preenchidos | Vazios (`""`/`[]`/`null`) | Ausentes | Total não-preenchidos |
|---|---|---:|---:|---:|---:|
| `id` | `str` | 115 | 0 | 0 | 0 |
| `titulo` | `str` | 115 | 0 | 0 | 0 |
| `estudio` | `str` | 115 | 0 | 0 | 0 |
| `cidade` | `str` | 115 | 0 | 0 | 0 |
| `ano` | `int` | 115 | 0 | 0 | 0 |
| `status` | `str` | 115 | 0 | 0 | 0 |
| `generos` | `list` | 115 | 0 | 0 | 0 |
| `plataformas` | `list` | 115 | 0 | 0 | 0 |
| `sinopse` | `str` | 52 | 63 | 0 | 63 |
| `capa` | `str` | 106 | 9 | 0 | 9 |
| `cor_destaque` | `str` | 115 | 0 | 0 | 0 |
| `links` | `dict` | 115 | 0 | 0 | 0 |
| `data_lancamento` | `str` | 107 | 2 | 6 | 8 |
| `contexto` | `str` | 53 | 62 | 0 | 62 |
| `engine` | `str` | 35 | 10 | 70 | 80 |
| `uso_ia` | `str` | 37 | 4 | 74 | 78 |
| `idiomas` | `str` | 16 | 9 | 90 | 99 |
| `publicadora` | `str` | 0 | 1 | 114 | 115 |
| `distribuicao` | `str` | 3 | 10 | 102 | 112 |
| `tematica` | `str` | 0 | 13 | 102 | 115 |

## 2. Variações de Taxonomia

### `engine`
- Valores brutos distintos: **9** | Valores após split (`[,;/|]`): **12**
- Nenhuma variação simples de caixa/acentuação detectada após split.
- Top valores: `Godot` (16), `Unity` (12), `Unreal Engine` (3), `GameMaker` (2), `Aseprite` (1), `FL Studio` (1), `Construct` (1), `Inkscape` (1), `Adobe Photoshop` (1), `LMMS` (1), `Blender` (1), `GDevelop` (1)

### `contexto`
- Valores brutos distintos: **10** | Valores após split (`[,;/|]`): **11**
- Nenhuma variação simples de caixa/acentuação detectada após split.
- Top valores: `Lei Paulo Gustavo (Secult CE` (13), `2023)` (13), `IGDA Fortaleza (Game Jam) 2023` (13), `Game Jam Horizonte Digital (Rede CUCA) 2026` (12), `IGDA Fortaleza (Game Jam) 2024` (7), `Lei Paulo Gustavo (SECULTFOR)` (2), `Comercial` (2), `Política Nacional Aldir Blanc de Fomento à Cultura 2024` (1), `Independente` (1), `Comfy Jam: Autumn 2026` (1), `Comfy Jam: Spring 🌺` (1)

### `status`
- Valores brutos distintos: **3** | Valores após split (`[,;/|]`): **3**
- Nenhuma variação simples de caixa/acentuação detectada após split.
- Top valores: `Lançado` (105), `Demo` (5), `Em desenvolvimento` (5)

### `uso_ia`
- Valores brutos distintos: **2** | Valores após split (`[,;/|]`): **2**
- Nenhuma variação simples de caixa/acentuação detectada após split.
- Top valores: `NoIA` (35), `Usa IA` (2)

## 3. Possíveis Duplicatas

- **Por título normalizado:** 0 grupo(s)
- **Por `steam_appid`:** 0 grupo(s)
- **Por URL:** 0 grupo(s)

## 4. Anomalias Cronológicas e de Status

- **Registros sem `ano`:** 0
- **Registros com `ano` inválido/fora do intervalo (1980–2027):** 0
- **Possível protótipo/demo/WIP marcado como `Lançado`:** 1
  - `fortalstep-prototype` — FortalStep (Prototype) (status: `Lançado`, ano: `2023`)

## 5. Registros sem Campos de Fonte/Evidência

Campos considerados como fonte/evidência: `links`

- **Total sem nenhuma fonte/evidência preenchida:** 0
