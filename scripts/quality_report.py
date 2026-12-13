import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA_PATH = ROOT / "data" / "jogos.json"
OUT_PATH = ROOT / "docs" / "qualidade_documental.md"


def is_empty(v) -> bool:
    if v is None:
        return True
    if isinstance(v, str):
        return v.strip() == ""
    if isinstance(v, (list, dict)):
        return len(v) == 0
    return False


def main():
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        data = json.load(f)

    jogos = data.get("jogos", [])
    total = len(jogos)

    key_fields = ["titulo", "estudio", "cidade", "ano", "status", "engine", "contexto", "uso_ia", "generos", "plataformas"]
    completeness = {k: sum(1 for g in jogos if not is_empty(g.get(k))) for k in key_fields}

    val_counts = Counter((g.get("metadados") or {}).get("validacao_geral", "ausente") for g in jogos)
    with_fontes = sum(1 for g in jogos if not is_empty((g.get("metadados") or {}).get("fontes")))
    with_tax = sum(1 for g in jogos if not is_empty(g.get("taxonomia")))
    with_vinc = sum(1 for g in jogos if not is_empty(((g.get("metadados") or {}).get("vinculo_territorial") or {}).get("categorias")))
    with_cron = sum(1 for g in jogos if not is_empty((g.get("metadados") or {}).get("cronologia")))

    sem_engine = [g.get("id") for g in jogos if is_empty(g.get("engine"))]
    sem_cidade = [g.get("id") for g in jogos if is_empty(g.get("cidade"))]
    demos_ou_dev = [g.get("id") for g in jogos if g.get("status") in ("Demo", "Em desenvolvimento")]

    lines = [
        "# Relatório de Qualidade Documental (`data/jogos.json`)",
        "",
        f"- **Gerado em:** {datetime.now(timezone.utc).strftime('%Y-%m-%d %H:%M:%S UTC')}",
        f"- **`atualizado_em`:** `{data.get('atualizado_em', 'N/A')}`",
        f"- **Total de jogos:** **{total}**",
        "",
        "## 1. Completude dos Campos Principais",
        "",
        "| Campo | Preenchidos | % |",
        "|---|---:|---:|",
    ]
    for k in key_fields:
        c = completeness[k]
        pct = (c / total * 100) if total else 0
        lines.append(f"| `{k}` | {c}/{total} | {pct:.1f}% |")

    lines.extend([
        "",
        "## 2. Rastreabilidade e Estrutura Enriquecida",
        "",
        f"- **Registros com `fontes` preenchidas:** {with_fontes}/{total}",
        f"- **Registros com `taxonomia`:** {with_tax}/{total}",
        f"- **Registros com `vinculo_territorial.categorias`:** {with_vinc}/{total}",
        f"- **Registros com `cronologia`:** {with_cron}/{total}",
        f"- **Distribuição de `validacao_geral`:** {dict(val_counts)}",
        "",
        "## 3. Pendências de Curadoria",
        "",
        f"- **Sem `engine` preenchida:** {len(sem_engine)} registro(s)",
        f"- **Sem `cidade` (município) preenchida:** {len(sem_cidade)} registro(s)",
        f"- **Status `Demo` ou `Em desenvolvimento`:** {len(demos_ou_dev)} registro(s) ({', '.join(f'`{x}`' for x in demos_ou_dev)})",
        "",
    ])

    OUT_PATH.write_text("\n".join(lines), encoding="utf-8")
    print(f"Wrote {OUT_PATH} ({total} jogos)")


if __name__ == "__main__":
    main()
