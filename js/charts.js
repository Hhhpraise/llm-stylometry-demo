/* LLM Stylometry — Charts (focused: comparison radar + feature importance) */

const FEATURE_LABELS_SHORT = [
  "TTR","Hapax","Word Ct","Uniq Wds","Wd Len","WdLen SD","Func Wds","Long Wds",
  "Sent Ct","Sent Len","SntL SD","ShortSn","LongSn","Burst","Punct",
  "Adjs","Advbs","Passive","1stPers","Quotes",
  "Para Len","Para SD","Bullets","Caps","StopWds",
];

const F = {
  human: { bg: "rgba(20,122,64,0.12)", border: "#147A40" },
  ai: { bg: "rgba(217,56,44,0.12)", border: "#D9382C" },
  user: { bg: "rgba(41,98,217,0.08)", border: "#2962D9" },
};

let featureMins = [], featureMaxs = [];

function computeFeatureRange(fp) {
  const all = [];
  for (const k of Object.keys(fp)) {
    for (let i = 0; i < fp[k].length; i++) {
      if (!all[i]) all[i] = [];
      all[i].push(fp[k][i]);
    }
  }
  featureMins = all.map(v => Math.min(...v) * 0.9);
  featureMaxs = all.map(v => Math.max(...v) * 1.1);
}

function normalize(vals) {
  return vals.map((v, i) => {
    const r = featureMaxs[i] - featureMins[i];
    return r > 0 ? (v - featureMins[i]) / r : 0.5;
  });
}

function loadFingerprints() {
  return fetch("assets/fingerprints.json")
    .then(r => r.json())
    .then(fp => { window.fingerprints = fp; computeFeatureRange(fp); return fp; });
}

// ── Result radar: user overlay vs human & AI baselines ──

function renderResultRadar(userFeats, predictedLabel, conf) {
  const canvas = document.getElementById("resultRadar");
  if (!canvas || typeof Chart === "undefined") return;

  const existing = Chart.getChart(canvas);
  if (existing) existing.destroy();

  const fp = window.fingerprints;
  if (!fp) return;

  const nU = normalize(userFeats);
  const nH = normalize(fp.human);
  const nA = normalize(fp.ai);

  new Chart(canvas, {
    type: "radar",
    data: {
      labels: FEATURE_LABELS_SHORT,
      datasets: [
        {
          label: "Your text",
          data: nU,
          borderColor: F.user.border, backgroundColor: F.user.bg,
          borderWidth: 2.5, pointRadius: 2, pointBackgroundColor: F.user.border,
          pointBorderWidth: 0, fill: false,
        },
        {
          label: "Human baseline",
          data: nH,
          borderColor: F.human.border, backgroundColor: "transparent",
          borderWidth: 1, borderDash: [5,3], pointRadius: 0, fill: false,
        },
        {
          label: "AI baseline",
          data: nA,
          borderColor: F.ai.border, backgroundColor: "transparent",
          borderWidth: 1, borderDash: [5,3], pointRadius: 0, fill: false,
        },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: true,
      animation: { duration: 500, easing: "easeOutQuart" },
      plugins: {
        legend: { position: "bottom", labels: { boxWidth: 10, padding: 14, font: { size: 10, family: "'DM Sans',sans-serif" }, usePointStyle: true } },
        tooltip: { enabled: false },
      },
      scales: {
        r: {
          beginAtZero: true, max: 1, ticks: { stepSize: 0.2, display: false },
          pointLabels: { font: { size: 8, family: "'DM Sans',sans-serif" }, color: "#5F5F5D" },
          grid: { color: "rgba(0,0,0,0.05)" },
          angleLines: { color: "rgba(0,0,0,0.05)" },
        },
      },
    },
  });
}

// ── Comparison radar (methodology section) ──

function renderComparisonRadar() {
  const canvas = document.getElementById("comparisonRadar");
  if (!canvas || typeof Chart === "undefined") return;
  const fp = window.fingerprints;
  if (!fp) return;

  new Chart(canvas, {
    type: "radar",
    data: {
      labels: FEATURE_LABELS_SHORT,
      datasets: [
        {
          label: "Human writing",
          data: normalize(fp.human),
          borderColor: F.human.border, backgroundColor: F.human.bg,
          borderWidth: 2, pointRadius: 0, fill: true,
        },
        {
          label: "AI-generated",
          data: normalize(fp.ai),
          borderColor: F.ai.border, backgroundColor: F.ai.bg,
          borderWidth: 2, pointRadius: 0, fill: true,
        },
      ],
    },
    options: {
      responsive: true, maintainAspectRatio: true,
      animation: { duration: 600, easing: "easeOutQuart" },
      plugins: {
        legend: { position: "bottom", labels: { boxWidth: 10, padding: 14, font: { size: 11, family: "'DM Sans',sans-serif" }, usePointStyle: true } },
        tooltip: { enabled: false },
      },
      scales: {
        r: {
          beginAtZero: true, max: 1, ticks: { display: false },
          pointLabels: { font: { size: 8, family: "'DM Sans',sans-serif" }, color: "#5F5F5D" },
          grid: { color: "rgba(0,0,0,0.05)" },
          angleLines: { color: "rgba(0,0,0,0.05)" },
        },
      },
    },
  });
}

// ── Feature importance bar (top 12) ──

function renderFeatureImportanceBar() {
  const canvas = document.getElementById("featureImportanceChart");
  if (!canvas || typeof Chart === "undefined") return;

  const imp = [
    { name: "Word count", value: 0.1515 },
    { name: "Avg paragraph length", value: 0.0813 },
    { name: "Stopword ratio", value: 0.0466 },
    { name: "Unique word count", value: 0.0464 },
    { name: "Adverb ratio", value: 0.0462 },
    { name: "Short sentence ratio", value: 0.0462 },
    { name: "Avg sentence length", value: 0.0461 },
    { name: "Quotation density", value: 0.0460 },
    { name: "Adjective ratio", value: 0.0457 },
    { name: "Burstiness (CV)", value: 0.0443 },
    { name: "Function word ratio", value: 0.0397 },
    { name: "Punctuation density", value: 0.0382 },
  ];

  new Chart(canvas, {
    type: "bar",
    data: {
      labels: imp.map(d => d.name),
      datasets: [{
        label: "Gain",
        data: imp.map(d => Math.round(d.value * 10000) / 100),
        backgroundColor: imp.map((_,i) => i < 3 ? "#2962D9" : i < 6 ? "#507DE2" : "#8DAEF0"),
        borderWidth: 0,
        borderRadius: 3,
      }],
    },
    options: {
      indexAxis: "y",
      responsive: true, maintainAspectRatio: true,
      animation: { duration: 500, easing: "easeOutQuart" },
      plugins: {
        legend: { display: false },
        tooltip: { callbacks: { label: ctx => `${ctx.raw}%` } },
      },
      scales: {
        x: {
          title: { text: "Feature importance (%)", display: true, font: { size: 11, family: "'DM Sans',sans-serif" } },
          ticks: { callback: v => v + "%", font: { size: 10 } },
          grid: { color: "rgba(0,0,0,0.04)" },
        },
        y: {
          grid: { display: false },
          ticks: { font: { size: 10, family: "'DM Sans',sans-serif" } },
        },
      },
    },
  });
}

// ── Init ──

function initMethodologyCharts() {
  renderComparisonRadar();
  renderFeatureImportanceBar();
}
