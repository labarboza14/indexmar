[README.md](https://github.com/user-attachments/files/37024633/README.md)
# IndexMar — Estabilidade de Balneabilidade (Florianópolis 2026)

[![Deploy IndexMar Pages](https://github.com/labarboza14/indexmar/actions/workflows/pages.yml/badge.svg)](https://github.com/labarboza14/indexmar/actions/workflows/pages.yml)

**Aplicação publicada:** [labarboza14.github.io/indexmar](https://labarboza14.github.io/indexmar/)

## O problema (além da foto do dia)

Os boletins oficiais de balneabilidade respondem a uma pergunta pontual: *"esse ponto estava Próprio ou Impróprio na última coleta?"*. Porém, a foto isolada esconde o comportamento histórico da praia. Em 2026, na mesma **Praia dos Ingleses**, o comportamento variou de **100,0 (Estável)** nos Pontos 58 e 78 até **61,6 (Oscilante, com 8 viradas de status)** no Ponto 27 e **0,0 (Crítico)** no Ponto 98.

O **IndexMar** transforma 1 ano de histórico público oficial do **IMA-SC** (`2.784` coletas em `88` pontos de coleta de Florianópolis) em um **Índice de Estabilidade (0 a 100)** transparente, testado automaticamente e auditável.

---

## Fórmula da Métrica

```text
IndexMar = 0,60 × P + 0,25 × (P × E / 100) + 0,15 × S
```

* **P — Taxa de Permanência (60%):** percentual de coletas em que o ponto esteve `PRÓPRIA` no período.
* **E — Estabilidade ponderada (25%):** mede a ausência de trocas consecutivas de status (`PRÓPRIA ↔ IMPRÓPRIA`), ponderada por `P` para evitar que pontos 0% próprios ganhem pontuação por serem "estavelmente impróprios".
* **S — Sequência recente (15%):** taxa de aprovação nas últimas 4 coletas.

### Faixas de leitura e trava de qualidade
* **Estável (`80 – 100`):** historicamente próprio e com baixa oscilação (`50` pontos em 2026).
* **Oscilante (`50 – 79`):** alterna com frequência; exige atenção extra à data da coleta e chuvas (`14` pontos em 2026).
* **Crítico (`0 – 49`):** predominantemente impróprio no período (`24` pontos em 2026).
* **Histórico insuficiente (`n < 8`):** trava de QA que impede o sistema de emitir nota sem amostra mínima.

---

## Achados reais de QA tratados no pipeline (`scripts/build_metrics.py`)

1. **Cabeçalhos com erro de digitação na base oficial:** normalização automática de `Água (ºC}` e `Ar (ºC}`.
2. **Nomes duplicados de balneários:** remoção de espaços duplos e padronização de artigos (consolidando `43` variações brutas em `40` balneários oficiais).
3. **Valores de *E. coli* mistos:** parser dedicado para lidar com qualificadores (`<10`, `> 24196`, `>24196`).
4. **Categorias oficiais do IMA-SC:** etiquetagem explícita dos `3` pontos de *Monitoramento Complementar* e `2` pontos de *Monitoramento Suspenso*, separados do programa regular (Resolução CONAMA nº 274/2000).
5. **Deduplicação defensiva:** chave única por `(ponto_coleta, data)` para proteger contra repetição de coletas em casos de amostra perdida no transporte.

---

## Arquitetura e Execução Local

```text
data/raw/ima_florianopolis_2026.csv  ──▶  scripts/build_metrics.py  ──▶  data/processed/metrics.json
                                                    │                                 │
                                          tests/test_metrics.py              site/ (HTML/CSS/JS)
                                            (9 testes pytest)             GitHub Actions → GitHub Pages
```

```bash
python -m pip install -r requirements-dev.txt
python -m pytest -v
python -m scripts.build_metrics
```

## Aviso metodológico
O IndexMar é um indicador histórico baseado em dados públicos oficiais do **IMA-SC** ([balneabilidade.ima.sc.gov.br](https://balneabilidade.ima.sc.gov.br/)) e **não substitui** o boletim oficial do dia. Evite o banho de mar nas 24h a 48h após chuvas intensas e em áreas com floração de algas.
