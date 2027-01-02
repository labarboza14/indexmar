
let mapInstance = null;
let markersLayer = null;
let coordsLookup = {};

function normBaln(s) {
  return String(s || "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
    .replace("praia do cachoeira", "praia da cachoeira");
}

function normPontoNum(s) {
  const m = String(s || "").match(/(\d+)/);
  return m ? String(Number(m[1])) : "";
}

function getCoords(p) {
  const num = normPontoNum(p.ponto_id);
  const exact = coordsLookup[`${num}|${normBaln(p.balneario)}`];
  if (exact) return exact;
  return coordsLookup[`p_${num}`] || null;
}

function faixaColor(faixa) {
  if (faixa === "Estável") return "#047857";
  if (faixa === "Oscilante") return "#b45309";
  if (faixa === "Crítico") return "#be123c";
  return "#475569";
}

function googleMapsUrl(p) {
  const c = getCoords(p);
  if (c && typeof c.lat === "number" && typeof c.lon === "number") {
    return `https://www.google.com/maps/search/?api=1&query=${c.lat},${c.lon}`;
  }
  const q = encodeURIComponent(`${p.balneario}, ${p.localizacao}, Florianópolis, SC`);
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

function initMap() {
  if (!els.mapEl || typeof L === "undefined") return;
  mapInstance = L.map("map", { scrollWheelZoom: false }).setView([-27.59, -48.50], 11);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 18,
    attribution: "&copy; OpenStreetMap",
  }).addTo(mapInstance);
  markersLayer = L.layerGroup().addTo(mapInstance);
}

function renderMapMarkers(list) {
  if (!mapInstance || !markersLayer) return;
  markersLayer.clearLayers();
  const bounds = [];

  list.forEach((p) => {
    const c = getCoords(p);
    if (!c) return;
    const marker = L.circleMarker([c.lat, c.lon], {
      radius: 7,
      fillColor: faixaColor(p.faixa),
      color: "#ffffff",
      weight: 2,
      opacity: 1,
      fillOpacity: 0.92,
    });

    marker.bindPopup(`
      <div class="popup-content">
        <strong>${escapeHtml(p.balneario)}</strong> · ${escapeHtml(p.ponto_id)}<br/>
        Índice: <strong>${formatScore(p.score)}</strong> (${escapeHtml(p.faixa)})<br/>
        <small>${escapeHtml(p.localizacao)}</small><br/>
        <a class="popup-maps-btn" href="${googleMapsUrl(p)}" target="_blank" rel="noopener noreferrer">Abrir no Google Maps ↗</a>
      </div>
    `);
    marker.addTo(markersLayer);
    bounds.push([c.lat, c.lon]);
  });

  if (bounds.length > 0 && bounds.length < state.pontos.length) {
    mapInstance.fitBounds(bounds, { padding: [32, 32], maxZoom: 14 });
  } else if (bounds.length === state.pontos.length) {
    mapInstance.setView([-27.59, -48.50], 11);
  }
}

const state = {
  metadata: null,
  pontos: [],
  search: "",
  balneario: "all",
  faixa: "all",
  categoria: "all",
  sort: "score-desc",
  preset: "all",
};

const els = {
  headerMeta: document.getElementById("header-meta"),
  kpiTotal: document.getElementById("kpi-total"),
  kpiBalnearios: document.getElementById("kpi-balnearios"),
  kpiEstavel: document.getElementById("kpi-estavel"),
  kpiOscilante: document.getElementById("kpi-oscilante"),
  kpiCritico: document.getElementById("kpi-critico"),
  searchInput: document.getElementById("search-input"),
  balnearioSelect: document.getElementById("balneario-select"),
  faixaSelect: document.getElementById("faixa-select"),
  categoriaSelect: document.getElementById("categoria-select"),
  sortSelect: document.getElementById("sort-select"),
  resultsCount: document.getElementById("results-count"),
  cardsGrid: document.getElementById("cards-grid"),
  auditBox: document.getElementById("audit-box"),
  mapEl: document.getElementById("map"),
  presetBtns: document.querySelectorAll(".preset-btn"),
};

function formatDateBR(isoDate) {
  if (!isoDate) return "—";
  const [y, m, d] = isoDate.split("-");
  return `${d}/${m}/${y}`;
}

function formatScore(score) {
  if (score === null || score === undefined) return "—";
  return Number(score).toFixed(1).replace(".", ",");
}

function faixaClass(faixa) {
  if (faixa === "Estável") return "faixa-estavel";
  if (faixa === "Oscilante") return "faixa-oscilante";
  if (faixa === "Crítico") return "faixa-critico";
  return "";
}

function normalizeText(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function populateBalnearios(pontos) {
  const unique = [...new Set(pontos.map((p) => p.balneario))].sort((a, b) =>
    a.localeCompare(b, "pt-BR")
  );
  unique.forEach((name) => {
    const opt = document.createElement("option");
    opt.value = name;
    opt.textContent = name;
    els.balnearioSelect.appendChild(opt);
  });
}

function renderMetadata(meta) {
  const faixas = meta.distribuicao_faixas || {};
  els.kpiTotal.textContent = meta.total_pontos;
  els.kpiBalnearios.textContent = `${meta.total_balnearios} balneários · ${meta.total_coletas.toLocaleString("pt-BR")} coletas`;
  els.kpiEstavel.textContent = faixas["Estável"] || 0;
  els.kpiOscilante.textContent = faixas["Oscilante"] || 0;
  els.kpiCritico.textContent = faixas["Crítico"] || 0;

  els.headerMeta.innerHTML = `
    <div>Período: <strong>${formatDateBR(meta.periodo_inicio)} a ${formatDateBR(meta.periodo_fim)}</strong></div>
    <div>Fonte: ${escapeHtml(meta.fonte_oficial)}</div>
  `;

  els.auditBox.innerHTML = `
    <span><strong>Arquivo de origem:</strong> <code>${escapeHtml(meta.arquivo_origem)}</code></span>
    <span><strong>SHA-256:</strong> <code>${escapeHtml(meta.sha256_origem)}</code></span>
    <span><strong>Coletas auditadas:</strong> ${meta.total_coletas.toLocaleString("pt-BR")}</span>
  `;
}

function getFilteredPontos() {
  const q = normalizeText(state.search.trim());

  let list = state.pontos.filter((p) => {
    if (state.preset === "perfect" && p.score !== 100.0) return false;
    if (state.preset === "special" && p.categoria === "regular") return false;
    if (state.preset === "oscillating" && p.transicoes < 4) return false;

    if (state.balneario !== "all" && p.balneario !== state.balneario) return false;
    if (state.faixa !== "all" && p.faixa !== state.faixa) return false;
    if (state.categoria !== "all" && p.categoria !== state.categoria) return false;

    if (q) {
      const hay = normalizeText(`${p.balneario} ${p.ponto_id} ${p.localizacao}`);
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  list = [...list].sort((a, b) => {
    if (state.sort === "score-desc") {
      return (b.score ?? -1) - (a.score ?? -1) || a.balneario.localeCompare(b.balneario, "pt-BR");
    }
    if (state.sort === "score-asc") {
      return (a.score ?? 999) - (b.score ?? 999) || a.balneario.localeCompare(b.balneario, "pt-BR");
    }
    if (state.sort === "transitions-desc") {
      return b.transicoes - a.transicoes || (a.score ?? 999) - (b.score ?? 999);
    }
    return (
      a.balneario.localeCompare(b.balneario, "pt-BR") ||
      a.ponto_id.localeCompare(b.ponto_id, "pt-BR", { numeric: true })
    );
  });

  return list;
}

function renderCards() {
  const list = getFilteredPontos();
  els.resultsCount.textContent =
    list.length === 1
      ? "1 ponto encontrado"
      : `${list.length} pontos encontrados (de ${state.pontos.length})`;

  if (list.length === 0) {
    els.cardsGrid.innerHTML = `
      <div class="empty-state">
        <strong>Nenhum ponto corresponde aos filtros atuais.</strong>
        <p>Tente limpar a busca ou voltar para "Todos os pontos".</p>
      </div>
    `;
    return;
  }

  const fragment = document.createDocumentFragment();

  list.forEach((p) => {
    const card = document.createElement("article");
    card.className = `point-card ${faixaClass(p.faixa)}`;

    const catTag =
      p.categoria === "complementar"
        ? `<span class="tag tag-complementar">Complementar</span>`
        : p.categoria === "suspenso"
        ? `<span class="tag tag-suspenso">Coleta suspensa</span>`
        : "";

    const lastStatusClass = p.ultimo_status === "PRÓPRIA" ? "ok" : "bad";
    const lastEntry = p.historico[p.historico.length - 1];

    card.innerHTML = `
      <div class="card-top">
        <div class="card-title-block">
          <h3>${escapeHtml(p.balneario)}</h3>
          <div class="card-meta-tags">
            <span class="tag">${escapeHtml(p.ponto_id)}</span>
            ${catTag}
          </div>
        </div>
        <div class="score-box">
          <span class="score-num">${formatScore(p.score)}</span>
          <span class="badge-faixa">${escapeHtml(p.faixa)}</span>
        </div>
      </div>

      <p class="card-address">${escapeHtml(p.localizacao)}</p>

      <div class="metrics-row">
        <div class="metric-item">
          <span>Permanência</span>
          <strong>${String(p.permanencia_pct).replace(".", ",")}%</strong>
        </div>
        <div class="metric-item">
          <span>Viradas</span>
          <strong>${p.transicoes}</strong>
        </div>
        <div class="metric-item">
          <span>Últimas 4</span>
          <strong>${String(p.sequencia_recente_pct).replace(".", ",")}%</strong>
        </div>
      </div>

      <div class="card-actions">
        <a class="maps-link" href="${googleMapsUrl(p)}" target="_blank" rel="noopener noreferrer">Ver no Google Maps ↗</a>
      </div>

      <div class="timeline-wrap">
        <div class="timeline-header">
          <span>Histórico 2026 (${p.n_coletas} coletas)</span>
          <span>Última (${formatDateBR(p.ultima_coleta)}): <span class="status-pill ${lastStatusClass}">${escapeHtml(p.ultimo_status)}</span></span>
        </div>
        <div class="timeline-strip" role="list" aria-label="Linha do tempo de coletas em 2026"></div>
        <div class="timeline-detail">
          ${
            lastEntry
              ? `Última coleta: <strong>${formatDateBR(lastEntry.data)}</strong> · ${escapeHtml(lastEntry.condicao)} · Chuva: ${escapeHtml(lastEntry.chuva || "—")} · <em>E. coli</em>: ${escapeHtml(lastEntry.ecoli || "—")}`
              : "Passe o mouse ou toque em uma barra para ver os detalhes da coleta."
          }
        </div>
      </div>
    `;

    const strip = card.querySelector(".timeline-strip");
    const detail = card.querySelector(".timeline-detail");

    p.historico.forEach((item) => {
      const btn = document.createElement("button");
      const isOk = item.condicao === "PRÓPRIA";
      btn.type = "button";
      btn.className = `t-cell ${isOk ? "ok" : "bad"}`;
      const label = `${formatDateBR(item.data)} — ${item.condicao} (Chuva: ${item.chuva || "—"}, E. coli: ${item.ecoli || "—"})`;
      btn.title = label;
      btn.setAttribute("aria-label", label);

      const showDetail = () => {
        detail.innerHTML = `Coleta <strong>${formatDateBR(item.data)}</strong> · ${escapeHtml(item.condicao)} · Chuva: ${escapeHtml(item.chuva || "—")} · <em>E. coli</em>: ${escapeHtml(item.ecoli || "—")}`;
      };
      btn.addEventListener("mouseenter", showDetail);
      btn.addEventListener("focus", showDetail);
      btn.addEventListener("click", showDetail);
      strip.appendChild(btn);
    });

    fragment.appendChild(card);
  });

  els.cardsGrid.innerHTML = "";
  els.cardsGrid.appendChild(fragment);
  renderMapMarkers(list);
}

function applyPreset(preset) {
  state.preset = preset;
  state.search = "";
  state.balneario = "all";
  state.faixa = "all";
  state.categoria = "all";
  state.sort = "score-desc";

  if (preset === "oscillating") {
    state.sort = "transitions-desc";
  } else if (preset === "ingleses") {
    state.balneario = "Praia dos Ingleses";
  }

  els.searchInput.value = state.search;
  els.balnearioSelect.value = state.balneario;
  els.faixaSelect.value = state.faixa;
  els.categoriaSelect.value = state.categoria;
  els.sortSelect.value = state.sort;

  els.presetBtns.forEach((b) =>
    b.classList.toggle("active", b.dataset.preset === preset)
  );
  renderCards();
}

function bindEvents() {
  els.searchInput.addEventListener("input", (e) => {
    state.search = e.target.value;
    renderCards();
  });
  els.balnearioSelect.addEventListener("change", (e) => {
    state.balneario = e.target.value;
    renderCards();
  });
  els.faixaSelect.addEventListener("change", (e) => {
    state.faixa = e.target.value;
    renderCards();
  });
  els.categoriaSelect.addEventListener("change", (e) => {
    state.categoria = e.target.value;
    renderCards();
  });
  els.sortSelect.addEventListener("change", (e) => {
    state.sort = e.target.value;
    renderCards();
  });
  els.presetBtns.forEach((btn) => {
    btn.addEventListener("click", () => applyPreset(btn.dataset.preset));
  });
}

async function init() {
  try {
    const [resp, coordsResp] = await Promise.all([
      fetch("./data/metrics.json", { cache: "no-store" }),
      fetch("./data/coords_florianopolis.json", { cache: "no-store" }).catch(() => null),
  ]);
    if (coordsResp && coordsResp.ok) {
      const rawCoords = await coordsResp.json();
      if (Array.isArray(rawCoords)) {
        const lookup = {};
        rawCoords
          .filter((r) => r.MUNICIPIO === "Florianópolis" && r.LATITUDE && r.LONGITUDE)
          .forEach((r) => {
            const num = normPontoNum(r.PONTO_NOME);
            const baln = normBaln(r.BALNEARIO);
            const entry = {
              ponto_id: r.PONTO_NOME,
              balneario: r.BALNEARIO,
              lat: parseFloat(r.LATITUDE),
              lon: parseFloat(r.LONGITUDE),
            };
            lookup[`${num}|${baln}`] = entry;
            if (!lookup[`p_${num}`]) {
              lookup[`p_${num}`] = { lat: entry.lat, lon: entry.lon };
            }
          });
        coordsLookup = lookup;
      } else {
        coordsLookup = rawCoords;
      }
    }
    
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    const data = await resp.json();
    state.metadata = data.metadata;
    state.pontos = data.pontos || [];

    renderMetadata(state.metadata);
    populateBalnearios(state.pontos);
    initMap();
    bindEvents();
    renderCards();
  } catch (err) {
    els.resultsCount.textContent = "Erro ao carregar metrics.json.";
    els.cardsGrid.innerHTML = `
      <div class="empty-state">
        <strong>Não foi possível carregar os dados do IndexMar.</strong>
        <p>Detalhe técnico: ${escapeHtml(err.message)}</p>
      </div>
    `;
  }
}

init();
