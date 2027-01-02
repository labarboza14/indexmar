# IndexMar

[![Deploy IndexMar Pages](https://github.com/labarboza14/indexmar/actions/workflows/pages.yml/badge.svg)](https://github.com/labarboza14/indexmar/actions/workflows/pages.yml)

**Para além da fotografia do boletim:** o IndexMar apresenta o comportamento histórico da balneabilidade de **Florianópolis** ao longo de 2026 a partir dos dados oficiais do **IMA-SC**, transformando coletas semanais em um Índice de Estabilidade de `0` a `100`.

🌐 **Acesse o painel ao vivo:** [https://labarboza14.github.io/indexmar/](https://labarboza14.github.io/indexmar/)

---

## O que o projeto entrega

* **Índice de Estabilidade (0 a 100):** classifica os 88 pontos monitorados (40 balneários, 2.784 coletas auditadas) em *Estável* (80–100), *Oscilante* (50–79) e *Crítico* (0–49).
* **Mapa interativo (Leaflet + OpenStreetMap):** marcadores coloridos pela faixa de estabilidade que acompanham os filtros da tela em tempo real, sem necessidade de chaves de API ou custos recorrentes.
* **Localização prática:** popups no mapa e botões nos cards com link direto para **Abrir no Google Maps**, facilitando visualizar referências reais, satélite, Street View e rotas.
* **Linha do tempo por ponto:** histórico visual de todas as coletas do ano, com detalhes de data, condição, chuva e *E. coli* ao passar o mouse ou tocar em cada barra.
* **Recortes rápidos e filtros:** busca por praia, ponto ou rua, além de atalhos para pontos mais oscilantes, nota 100, contraste na Praia dos Ingleses e pontos complementares/suspensos.

---

## Metodologia

O cálculo do **IndexMar** pondera três dimensões complementares:

```text
IndexMar = 0,60 × P + 0,25 × (P × E / 100) + 0,15 × S
