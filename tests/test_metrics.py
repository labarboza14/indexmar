from pathlib import Path
import pytest

from scripts.build_metrics import (
    calculate_point_score,
    classify_categoria,
    load_and_clean_csv,
    normalize_balneario,
    parse_ecoli,
)


def test_score_perfect_point_is_100():
    res = calculate_point_score(["PRÓPRIA"] * 12)
    assert res["score"] == 100.0
    assert res["faixa"] == "Estável"
    assert res["transicoes"] == 0


def test_score_always_impropria_is_zero():
    # Regra critica: ponto 0% proprio NAO pode ganhar pontos por "estabilidade"
    res = calculate_point_score(["IMPRÓPRIA"] * 12)
    assert res["score"] == 0.0
    assert res["faixa"] == "Crítico"
    assert res["transicoes"] == 0


def test_score_insufficient_history_returns_none():
    res = calculate_point_score(["PRÓPRIA"] * 7)
    assert res["score"] is None
    assert res["faixa"] == "Histórico insuficiente"


def test_oscillating_point_penalized_vs_stable_block():
    # Ambos tem 50% de permanencia e mesmas ultimas 4 coletas, mas um oscila muito mais
    oscillating = ["PRÓPRIA", "IMPRÓPRIA"] * 6
    block = ["IMPRÓPRIA"] * 6 + ["PRÓPRIA"] * 6
    res_osc = calculate_point_score(oscillating)
    res_blk = calculate_point_score(block)
    assert res_osc["transicoes"] > res_blk["transicoes"]
    assert res_osc["score"] < res_blk["score"]


def test_invalid_status_raises_value_error():
    with pytest.raises(ValueError):
        calculate_point_score(["PRÓPRIA", "DESCONHECIDA"])


def test_normalize_balneario_fixes_double_spaces_and_aliases():
    assert normalize_balneario("Praia da Armação  do Pântano do Sul") == "Praia da Armação do Pântano do Sul"
    assert normalize_balneario("Praia do Cachoeira do Bom Jesus") == "Praia da Cachoeira do Bom Jesus"


def test_parse_ecoli_handles_qualifiers_and_spaces():
    assert parse_ecoli("<10") == {"raw": "<10", "numeric": 10.0, "qualifier": "<"}
    assert parse_ecoli("> 24196") == {"raw": "> 24196", "numeric": 24196.0, "qualifier": ">"}
    assert parse_ecoli("161") == {"raw": "161", "numeric": 161.0, "qualifier": "="}


def test_classify_categoria_official_tags():
    assert classify_categoria("Ponto 94") == "suspenso"
    assert classify_categoria("Ponto 73") == "complementar"
    assert classify_categoria("Ponto 58") == "regular"


def test_real_dataset_integrity_if_present():
    csv_path = Path("data/raw/ima_florianopolis_2026.csv")
    if not csv_path.exists():
        pytest.skip("CSV real nao presente no ambiente.")
    df = load_and_clean_csv(csv_path)
    assert len(df) == 2784
    assert df["ponto_coleta"].nunique() == 88
    assert df["balneario"].nunique() == 40
