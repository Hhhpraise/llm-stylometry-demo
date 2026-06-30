/* LLM Stylometry — Demo Orchestrator
   Extract features → classify → render results */

const FEATURE_NAMES = [
  "Type-Token Ratio", "Hapax Legomena", "Word Count", "Unique Words",
  "Avg Word Length", "Word Length SD", "Function Words", "Long Words",
  "Sentence Count", "Avg Sentence Length", "Sentence Length SD",
  "Short Sentences", "Long Sentences", "Burstiness", "Punctuation",
  "Adjectives", "Adverbs", "Passive Voice", "First Person", "Quotations",
  "Avg Paragraph", "Paragraph SD", "Bullet Lists", "Capitalization",
  "Stopwords",
];

const MIN_WORDS = 50;
const CLASS_LABELS = ["human", "ai"];

let textarea, analyzeBtn, wordCount, loadingBar, resultPanel, resultContent;

function init() {
  textarea = document.getElementById("detectorInput");
  analyzeBtn = document.getElementById("analyzeBtn");
  wordCount = document.getElementById("wordCount");
  loadingBar = document.getElementById("loadingBar");
  resultPanel = document.getElementById("resultPanel");
  resultContent = document.getElementById("resultContent");

  if (!textarea || !analyzeBtn) return;

  analyzeBtn.addEventListener("click", runAnalysis);

  textarea.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      runAnalysis();
    }
  });

  textarea.addEventListener("input", () => {
    const words = textarea.value.trim().split(/\s+/).filter(w => w.length > 0);
    analyzeBtn.disabled = words.length === 0;
    textarea.classList.remove("warning");
    updateWordCount();
  });

  analyzeBtn.disabled = true;
}

function updateWordCount() {
  const text = textarea.value;
  const words = text.trim().split(/\s+/).filter(w => w.length > 0);
  const needMore = words.length > 0 && words.length < MIN_WORDS
    ? ` · need ${MIN_WORDS - words.length} more`
    : "";
  wordCount.textContent = `${words.length} words · ${text.length} chars${needMore}`;
  wordCount.classList.toggle("warning", words.length > 0 && words.length < MIN_WORDS);
}

async function runAnalysis() {
  const text = textarea.value.trim();
  const words = text.split(/\s+/).filter(w => w.length > 0);

  if (words.length < MIN_WORDS) {
    textarea.classList.add("warning");
    return;
  }
  textarea.classList.remove("warning");

  showLoading(true);
  await sleep(60);

  try {
    const features = window.extractFeatures(text);
    const probs = window.score(features);
    const aiProb = probs[1];
    const predictedIdx = aiProb > 0.5 ? 1 : 0;
    const predictedLabel = CLASS_LABELS[predictedIdx];
    const confidence = Math.round(predictedIdx === 1 ? aiProb * 100 : (1 - aiProb) * 100);

    renderResult(features, predictedLabel, confidence, probs);
  } catch (err) {
    renderError(err.message);
  } finally {
    showLoading(false);
  }
}

function renderResult(features, predictedLabel, confidence, probs) {
  const isAI = predictedLabel === "ai";
  const badgeClass = isAI ? "ai" : "human";
  const badgeText = isAI ? "AI-Generated" : "Human-Written";
  const isAmbiguous = confidence < 55;

  if (isAmbiguous) {
    resultContent.innerHTML = `
      <div class="result-ambiguous">
        <p><strong>Uncertain</strong> — this text doesn't strongly match either fingerprint.</p>
        <p style="margin-top:6px;font-size:0.875rem;opacity:0.8">AI probability: ${Math.round(probs[1]*100)}% · Human: ${Math.round(probs[0]*100)}%</p>
      </div>`;
  } else {
    // Top discriminating features
    const fp = window.fingerprints;
    let topFeatures = [];
    if (fp) {
      const baseline = fp.human;
      topFeatures = features.map((v, i) => ({
        idx: i,
        name: FEATURE_NAMES[i],
        value: v,
        deviation: baseline ? Math.abs(v - baseline[i]) / (Math.abs(baseline[i]) + 1e-8) : 0,
      }));
      topFeatures.sort((a, b) => b.deviation - a.deviation);
      topFeatures = topFeatures.slice(0, 5);
    }

    const topFeaturesHtml = topFeatures.map(f => `
      <div class="result-feature">
        <span class="result-feature-name">${f.name}</span>
        <div class="result-feature-bar-wrap">
          <div class="result-feature-bar-fill" style="width:${Math.min(100, f.deviation * 50)}%" data-width="${Math.min(100, f.deviation * 50)}%"></div>
        </div>
        <span class="result-feature-value">${f.value.toFixed(3)}</span>
      </div>
    `).join("");

    resultContent.innerHTML = `
      <div class="result-header">
        <span class="result-badge ${badgeClass}">
          <span class="result-badge-dot"></span>
          ${badgeText}
        </span>
        <span class="result-confidence">
          Confidence: <strong class="confidence-num" data-target="${confidence}">0</strong>%
        </span>
      </div>
      <div class="result-chart-wrap">
        <canvas id="resultRadar" height="300"></canvas>
      </div>
      <div class="result-section-label">Top Discriminating Features</div>
      <div class="result-features">${topFeaturesHtml}</div>
      <div class="result-actions">
        <button class="btn btn-primary" onclick="copyResult('${predictedLabel}', ${confidence})">Copy Result</button>
        <button class="btn btn-secondary" onclick="resetAnalysis()">Clear</button>
      </div>`;

    // Animate feature bars
    requestAnimationFrame(() => {
      document.querySelectorAll(".result-feature-bar-fill").forEach(bar => {
        bar.style.width = bar.dataset.width;
      });
    });

    try { renderResultRadar(features, predictedLabel, confidence); } catch (e) {
      console.warn("Radar render failed:", e.message);
    }

    animateConfidence(confidence);
  }

  resultPanel.classList.add("visible");
  resultPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function renderError(message) {
  resultContent.innerHTML = `
    <div class="result-error">
      <p><strong>Analysis failed</strong></p>
      <p style="margin-top:6px;font-size:0.875rem;opacity:0.8">${escapeHtml(message)}</p>
      <p style="margin-top:6px;font-size:0.8125rem">Try pasting a longer text (${MIN_WORDS}+ words).</p>
    </div>`;
  resultPanel.classList.add("visible");
}

function showLoading(show) {
  if (show) {
    loadingBar.classList.add("active");
    analyzeBtn.disabled = true;
    analyzeBtn.textContent = "Analyzing...";
  } else {
    loadingBar.classList.remove("active");
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = "Analyze Text";
  }
}

function animateConfidence(target) {
  const el = document.querySelector(".confidence-num");
  if (!el) return;
  const duration = 500;
  const start = performance.now();
  function tick(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(eased * target);
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

function copyResult(label, confidence) {
  const text = `I analyzed this text with LLM Stylometry: ${label === "ai" ? "AI-Generated" : "Human-Written"} (${confidence}% confidence). Try it: https://hhhpraise.github.io/llm-stylometry-demo`;
  navigator.clipboard.writeText(text).then(() => showToast("Copied to clipboard"));
}

function resetAnalysis() {
  resultPanel.classList.remove("visible");
  resultContent.innerHTML = "";
  textarea.value = "";
  textarea.focus();
  updateWordCount();
  analyzeBtn.disabled = true;
}

function showToast(msg) {
  let t = document.querySelector(".toast");
  if (!t) { t = document.createElement("div"); t.className = "toast"; document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 2200);
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
function escapeHtml(s) { const d = document.createElement("div"); d.textContent = s; return d.innerHTML; }

document.addEventListener("DOMContentLoaded", init);
