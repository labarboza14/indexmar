"""Motor de limpeza, validacao e calculo do IndexMar (Florianopolis 2026).

Le o historico oficial do IMA-SC em CSV, normaliza inconsistencias conhecidas
(cabecalhos, nomes de praias, valores de E. coli), etiqueta categorias oficiais
(regular, complementar, suspenso), calcula o Indice de Estabilidade (0 a 100)
e exporta um JSON auditavel pronto para consumo estatico.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

# Pontos classificados fora do programa regular conforme Relatorio n 5 (29/12/2026) do IMA-SC
COMPLEMENTAR_PONTOS = {"Ponto 67", "Ponto 73", "Ponto 83"}
SUSPENSO_PONTOS = {"Ponto 94", "Ponto 96"}

# Normalizacao de inconsistencias nominais conhecidas na base oficial
BALNEARIO_ALIASES = {
    "Praia do Cachoeira do Bom Jesus": "Praia da Cachoeira do Bom Jesus",
    "Praia do Pantano do Sul": "Praia do Pântano do Sul",
}

MIN_COLETAS_SCORE = 8


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(65536), b""):
            h.update(chunk)
    return h.hexdigest()


def normalize_balneario(name: str) -> str:
    cleaned = re.sub(r"\s+", " ", str(name).strip())
    return BALNEARIO_ALIASES.get(cleaned, cleaned)


def parse_ecoli(value: Any) -> dict[str, Any]:
    raw = str(value).strip()
    compact = re.sub(r"\s+", "", raw)
    if compact.startswith("<"):
        return {"raw": raw, "numeric": float(compact[1:]), "qualifier": "<"}
    if compact.startswith(">"):
        return {"raw": raw, "numeric": float(compact[1:]), "qualifier": ">"}
    return {"raw": raw, "numeric": float(compact), "qualifier": "="}


def classify_categoria(ponto: str) -> str:
    if ponto in SUSPENSO_PONTOS:
        return "suspenso"
    if ponto in COMPLEMENTAR_PONTOS:
        return "complementar"
    return "regular"


def calculate_point_score(statuses: list[str]) -> dict[str, Any]:
    """Calcula o IndexMar (0 a 100) a partir da serie cronologica de status.

    Formula:
        IndexMar = 0.60 * P + 0.25 * (P * E / 100) + 0.15 * S

    Onde:
        P: Taxa de permanencia (% de coletas 'PRÓPRIA')
        E: Estabilidade (1 - transicoes / (n - 1)) * 100
        S: Sequencia recente (% de 'PRÓPRIA' nas ultimas 4 coletas)
    """
    n = len(statuses)
    if n == 0:
        raise ValueError("Lista de status vazia.")

    valid = {"PRÓPRIA", "IMPRÓPRIA"}
    invalid = set(statuses) - valid
    if invalid:
        raise ValueError(f"Status invalidos encontrados: {sorted(invalid)}")

    arr = np.array([1 if s == "PRÓPRIA" else 0 for s in statuses], dtype=int)
    p_rate = float(arr.mean() * 100.0)
    transitions = int(np.sum(np.abs(np.diff(arr)))) if n > 1 else 0
    e_rate = float((1.0 - transitions / (n - 1)) * 100.0) if n > 1 else 100.0
    recent_window = arr[-4:]
    s_rate = float(recent_window.mean() * 100.0)

    if n < MIN_COLETAS_SCORE:
        return {
            "n_coletas": n,
            "permanencia_pct": round(p_rate, 1),
            "transicoes": transitions,
            "estabilidade_pct": round(e_rate, 1),
            "sequencia_recente_pct": round(s_rate, 1),
            "score": None,
            "faixa": "Histórico insuficiente",
        }

    score = 0.60 * p_rate + 0.25 * (p_rate * e_rate / 100.0) + 0.15 * s_rate
    score_rounded = round(float(score), 1)

    if score_rounded >= 80.0:
        faixa = "Estável"
    elif score_rounded >= 50.0:
        faixa = "Oscilante"
    else:
        faixa = "Crítico"

    return {
        "n_coletas": n,
        "permanencia_pct": round(p_rate, 1),
        "transicoes": transitions,
        "estabilidade_pct": round(e_rate, 1),
        "sequencia_recente_pct": round(s_rate, 1),
        "score": score_rounded,
        "faixa": faixa,
    }


def load_and_clean_csv(csv_path: Path) -> pd.DataFrame:
    df = pd.read_csv(csv_path, encoding="utf-8-sig")

    # Corrigir cabecalhos conhecidos com erro de digitacao no arquivo oficial
    rename_map = {
        "Água (ºC}": "agua_c",
        "Água (ºC)": "agua_c",
        "Ar (ºC}": "ar_c",
        "Ar (ºC)": "ar_c",
        "Ponto Coleta": "ponto_coleta",
        "E. coli NMP*/100ml": "ecoli_raw",
        "Localização": "localizacao",
        "Condição": "condicao",
        "Municipio": "municipio",
        "Balneario": "balneario",
        "Data": "data",
        "Hora": "hora",
        "Vento": "vento",
        "Maré": "mare",
        "Chuva": "chuva",
    }
    df = df.rename(columns=rename_map)

    required = {"municipio", "balneario", "ponto_coleta", "localizacao", "data", "condicao"}
    missing = required - set(df.columns)
    if missing:
        raise ValueError(f"Colunas obrigatorias ausentes: {sorted(missing)}")

    df["balneario"] = df["balneario"].map(normalize_balneario)
    df["ponto_coleta"] = df["ponto_coleta"].astype(str).str.strip()
    df["localizacao"] = df["localizacao"].astype(str).str.replace(r"\s+", " ", regex=True).str.strip()
    df["condicao"] = df["condicao"].astype(str).str.strip().str.upper()
    df["data_dt"] = pd.to_datetime(df["data"], format="%d/%m/%Y", errors="raise")

    # Deduplicacao defensiva por (ponto_coleta, data_dt)
    df = df.sort_values(["ponto_coleta", "data_dt"]).drop_duplicates(
        subset=["ponto_coleta", "data_dt"], keep="last"
    )
    return df.reset_index(drop=True)


def build_metrics(csv_path: Path, output_path: Path) -> dict[str, Any]:
    df = load_and_clean_csv(csv_path)
    source_hash = sha256_file(csv_path)

    pontos_payload = []
    for ponto_id, g in df.groupby("ponto_coleta", sort=True):
        g = g.sort_values("data_dt")
        statuses = g["condicao"].tolist()
        metrics = calculate_point_score(statuses)

        history = [
            {
                "data": row["data_dt"].strftime("%Y-%m-%d"),
                "condicao": row["condicao"],
                "chuva": row.get("chuva", None),
                "ecoli": str(row.get("ecoli_raw", "")).strip(),
            }
            for _, row in g.iterrows()
        ]

        pontos_payload.append(
            {
                "ponto_id": ponto_id,
                "balneario": g["balneario"].iloc[-1],
                "localizacao": g["localizacao"].iloc[-1],
                "categoria": classify_categoria(ponto_id),
                "ultima_coleta": g["data_dt"].max().strftime("%Y-%m-%d"),
                "ultimo_status": statuses[-1],
                **metrics,
                "historico": history,
            }
        )

    pontos_payload.sort(
        key=lambda x: (x["score"] is None, -(x["score"] or -1.0), x["balneario"], x["ponto_id"])
    )

    faixas = {}
    for p in pontos_payload:
        faixas[p["faixa"]] = faixas.get(p["faixa"], 0) + 1

    payload = {
        "metadata": {
            "projeto": "IndexMar",
            "municipio": "Florianópolis",
            "fonte_oficial": "IMA-SC (balneabilidade.ima.sc.gov.br)",
            "arquivo_origem": csv_path.name,
            "sha256_origem": source_hash,
            "gerado_em": datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ"),
            "periodo_inicio": df["data_dt"].min().strftime("%Y-%m-%d"),
            "periodo_fim": df["data_dt"].max().strftime("%Y-%m-%d"),
            "total_coletas": int(len(df)),
            "total_pontos": len(pontos_payload),
            "total_balnearios": int(df["balneario"].nunique()),
            "distribuicao_faixas": faixas,
            "formula": "0.60 * P + 0.25 * (P * E / 100) + 0.15 * S",
            "min_coletas_score": MIN_COLETAS_SCORE,
        },
        "pontos": pontos_payload,
    }

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return payload


def main() -> None:
    parser = argparse.ArgumentParser(description="Gera metrics.json do IndexMar a partir do CSV do IMA-SC.")
    parser.add_argument("--input", type=Path, default=Path("data/raw/ima_florianopolis_2026.csv"))
    parser.add_argument("--output", type=Path, default=Path("data/processed/metrics.json"))
    args = parser.parse_args()

    result = build_metrics(args.input, args.output)
    meta = result["metadata"]
    print(
        f"IndexMar OK: {meta['total_pontos']} pontos, {meta['total_balnearios']} balnearios, "
        f"{meta['total_coletas']} coletas -> {args.output}"
    )


if __name__ == "__main__":
    main()
