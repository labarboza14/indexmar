Aqui está o `README.md` completo, revisado, **sem travessões**, com o bloco de código fechado corretamente e pronto para copiar e colar direto no GitHub.

Use o botão **Copy** no canto superior direito da caixa abaixo para levar toda a formatação intacta:

```markdown
# IndexMar: Estabilidade de Balneabilidade em Florianópolis

[![Deploy IndexMar Pages](https://github.com/labarboza14/indexmar/actions/workflows/pages.yml/badge.svg)](https://github.com/labarboza14/indexmar/actions/workflows/pages.yml)

**Painel ao vivo:** [labarboza14.github.io/indexmar](https://labarboza14.github.io/indexmar/)  
**Fonte oficial dos dados:** [Portal de Balneabilidade do IMA-SC](https://balneabilidade.ima.sc.gov.br/)

---

## 1. Sobre o projeto (Visão de Produto)

Quem mora em Florianópolis ou visita a ilha costuma consultar o boletim do IMA-SC para responder a uma pergunta imediata: *"esta praia está própria hoje?"*. Essa informação é indispensável, mas funciona como uma fotografia do momento. Ela não mostra se um ponto costuma manter boas condições ao longo do ano ou se alterna entre próprio e impróprio com frequência.

O **IndexMar** reúne o histórico de 12 meses de coletas oficiais de Florianópolis (2026) e transforma esses registros em um **Índice de Estabilidade de 0 a 100**. O objetivo é somar contexto histórico à consulta do dia, em um formato visual, rápido e simples de interpretar tanto para quem não é da área de tecnologia quanto para profissionais de Produto, Dados e Engenharia.

### Problema, público e proposta de valor
* **O problema:** endereços isolados (nome de rua e número) dizem pouco sobre onde fica o ponto exato na areia, e tabelas semanais dificultam enxergar tendências anuais.
* **Para quem é:** pessoas moradoras e turistas que buscam contexto antes do passeio, além de recrutadores e profissionais avaliando um estudo de caso completo com dados públicos reais.
* **A proposta:** entregar um painel estático, gratuito e de baixa manutenção, combinando mapa interativo, linha do tempo anual e transparência metodológica em um único lugar.

---

## 2. O que você encontra no painel

* **Indicadores de resumo:** visão imediata dos 88 pontos monitorados (40 balneários e 2.784 coletas auditadas), distribuídos entre *Estáveis*, *Oscilantes* e *Críticos*.
* **Mapa interativo (Leaflet + OpenStreetMap):** marcadores coloridos pela faixa de estabilidade que acompanham os filtros da tela em tempo real, sem necessidade de chaves de API ou custos recorrentes.
* **Atalho direto para o Google Maps:** tanto nos popups do mapa quanto nos cartões há um botão **Abrir no Google Maps** para visualizar satélite, Street View, pontos de referência e rotas até o local.
* **Linha do tempo por ponto:** cada barra representa uma coleta do ano. Ao passar o mouse ou tocar em cada barra, a interface exibe a data, a condição (*Própria* ou *Imprópria*), a chuva e a contagem de *E. coli*.
* **Filtros e recortes rápidos:** busca por praia, ponto ou rua, além de atalhos prontos para explorar pontos mais oscilantes, nota 100 em 2026, o contraste interno na Praia dos Ingleses e pontos complementares ou suspensos.

---

## 3. Como a nota é calculada (Metodologia)

O **IndexMar** não cria um novo status sanitário; ele organiza o histórico oficial em uma escala de `0` a `100` usando três critérios complementares:

```text
IndexMar = 0,60 * P + 0,25 * (P * E / 100) + 0,15 * S
```

* **P (Permanência, 60%):** proporção de coletas classificadas como *Própria* no período.
* **E (Estabilidade ponderada, 25%):** mede a ausência de trocas bruscas de estado (viragens), ponderada por P para evitar distorções: um ponto que ficou impróprio o ano inteiro é constante, mas não pode ganhar nota alta por isso.
* **S (Sequência recente, 15%):** taxa de aprovação nas últimas 4 coletas, dando peso ao comportamento mais próximo.

### Faixas de leitura

* **Estável (80 a 100):** comportamento historicamente favorável na maior parte do ano.
* **Oscilante (50 a 79):** alternância frequente ao longo do ano; exige conferência atenta do boletim do dia.
* **Crítico (0 a 49):** predominância de registros impróprios no histórico analisado.

> **Aviso de uso responsável:** o IndexMar reflete o *comportamento histórico* e **não substitui** o boletim oficial do dia. Evite o banho de mar nas 24h a 48h após chuvas intensas e em áreas com floração de algas. Consulte sempre o [portal oficial do IMA-SC](https://balneabilidade.ima.sc.gov.br/).

---

## 4. Qualidade e governança dos dados

Um dos pilares deste estudo é tratar dados públicos com o rigor que um produto real exige:

* **Critério de amostra mínima:** pontos com menos de `8` coletas no ano ficam marcados como *Histórico insuficiente* e não recebem nota.
* **Padronização e limpeza:** o pipeline normaliza variações de grafia nos nomes de balneários e corrige cabeçalhos inconsistentes vindos da fonte oficial.
* **Separação de categorias:** diferencia visualmente pontos do *Programa Regular*, *Monitoramento Complementar* e *Coleta suspensa*.
* **Rastreabilidade (Auditoria):** o rodapé do site exibe o nome do arquivo de origem, o volume total de coletas auditadas e o hash `SHA-256` usado para garantir a integridade da base processada.

---

## 5. Decisões técnicas e trade-offs (Visão de Desenvolvimento)

O projeto foi desenhado sob a restrição prática de **custo zero**, **sem chaves de API** e com **baixa necessidade de manutenção**.

| Decisão | Alternativa descartada | Motivo prático |
| :--- | :--- | :--- |
| Leaflet + OpenStreetMap (CDN) | Google Maps JS API | Zero cadastro de faturamento, sem chave exposta e sem limite de cota em um site estático aberto. |
| Link externo para o Google Maps | Embutir Street View no site | Aproveita os apps nativos de mapa, satélite e rotas no celular sem peso extra na página. |
| Atualização semiautomática do CSV | Download automático via CI | A rota `/relatorio/exportarCSV` do IMA-SC apresentou timeouts frequentes em testes de rede; manter o upload manual do CSV evita falhas recorrentes no workflow. |
| Leitura do JSON bruto de coordenadas | Conversão manual a cada troca | O `site/app.js` lê diretamente o array bruto do endpoint `/relatorio/mapa` salvo em `site/data/coords_florianopolis.json`, filtrando Florianópolis no navegador. |
| HTML, CSS e JS puro no GitHub Pages | Framework pesado ou servidor dedicado | Mantém o carregamento rápido, facilita a leitura didática do código e garante hospedagem gratuita em `main/site`. |

---

## 6. Estrutura do repositório

```text
indexmar/
├── data/
│   ├── raw/                        # CSVs brutos baixados do portal do IMA-SC
│   └── processed/                  # Saídas consolidadas após limpeza e cálculo
├── scripts/                        # Pipeline em Python para processamento e validação
├── site/
│   ├── index.html                  # Interface principal e importação do Leaflet via CDN
│   ├── styles.css                  # Estilos responsivos com foco em contraste (WCAG)
│   ├── app.js                      # Filtros, cards, linha do tempo e mapa interativo
│   └── data/
│       ├── metrics.json            # Base consolidada consumida pela interface
│       └── coords_florianopolis.json # Coordenadas oficiais (/relatorio/mapa do IMA-SC)
└── .github/workflows/
    └── pages.yml                   # Publicação automática no GitHub Pages (main/site)
```

---

## 7. Como rodar localmente e atualizar os dados

### Execução local
Como o site carrega arquivos `.json` via `fetch`, suba um servidor local simples na pasta `site/`:

```bash
git clone [https://github.com/labarboza14/indexmar.git](https://github.com/labarboza14/indexmar.git)
cd indexmar/site
python3 -m http.server 8000
```

Depois, abra `http://localhost:8000` no navegador.

### Fluxo de atualização (quando necessário)
1. Baixe o CSV filtrado de Florianópolis no [portal do IMA-SC](https://balneabilidade.ima.sc.gov.br/) e substitua o arquivo em `data/raw/`.
2. Se houver novos pontos de coleta ou alteração de coordenadas, atualize `site/data/coords_florianopolis.json` com a resposta JSON de `/relatorio/mapa` (encontrada no DevTools em `Network > Fetch/XHR`).
3. Faça o commit na branch `main`. O workflow **Deploy IndexMar Pages** publica as alterações automaticamente no GitHub Pages.

---

## 8. Aprendizados e próximos passos

* **Investigar a rede antes de automatizar:** inspecionar o tráfego `Fetch/XHR` no DevTools economizou tempo ao revelar o endpoint `/relatorio/mapa` (com coordenadas oficiais) e a instabilidade da exportação de CSV.
* **Resiliência no frontend:** adaptar o `app.js` para ler tanto um objeto indexado quanto o array bruto do IMA-SC reduziu etapas manuais e evitou erros de formatação.
* **Foco em produto:** combinar histórico, mapa e links externos resolveu uma dor real de localização sem inflar a arquitetura.

**Ideias para futuras iterações:**
* Incluir a série histórica de 2027 para comparação ano contra ano (sazonalidade).
* Adicionar filtro rápido por região da ilha (Norte, Sul, Leste e Centro/Continente).

---

## 9. Autoria

Projeto aberto de estudo e portfólio em **Produto, Dados e Governança**, desenvolvido por **Glória Barboza** ([@labarboza14](https://github.com/labarboza14)).

```


