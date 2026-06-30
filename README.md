# LLM Stylometry — Demo Site

[![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-Live-blue)](https://hhhpraise.github.io/llm-stylometry-demo)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)
[![Zero Server](https://img.shields.io/badge/Server-None-brightgreen)]()

**Browser-based AI vs Human text detection using 25-dimensional stylometric fingerprinting.** Paste text → get a verdict with confidence score, interactive radar comparison, and top discriminating features. Model runs entirely client-side — no server, no API keys, no data leaves your browser.

**[Try it live](https://hhhpraise.github.io/llm-stylometry-demo)** · [Research Repo](https://github.com/Hhhpraise/llm-stylometry) · [Portfolio](https://hhhpraise.github.io/portfolio/)

---

## How It Works

Three steps, all computed in your browser:

1. **Extract** — 25 stylometric features computed from your text in JavaScript. Lexical diversity, sentence rhythm, punctuation patterns, word choice, and structural markers. Pure regex + arithmetic — identical logic to the Python research pipeline.

2. **Classify** — An XGBoost model (200 trees, max depth 6) transpiled to JavaScript via m2cgen scores the 25-dimensional feature vector. Inference takes under 10ms. The model was trained on 3,356 human and AI-generated texts across 6 domains.

3. **Visualize** — Your text's fingerprint plotted against human and AI baselines on an interactive radar chart. The top 5 discriminating features are highlighted with deviation bars showing exactly where your text differs.

---

## Technology

| Component | Stack |
|-----------|-------|
| Logic | Vanilla JavaScript (ES6+) |
| Charts | Chart.js 4.5 (bundled, no CDN dependency) |
| Model | XGBoost → m2cgen → JavaScript |
| Hosting | GitHub Pages (static) |
| Dependencies | **1** (Chart.js only) |

No frameworks, no build step, no server, no API keys.

---

## Validation

The JavaScript feature extractor produces **identical output** to the Python implementation across 700 test samples, verified to within floating-point tolerance (1e-6). Browser inference yields the **same classification** as the Python-trained model for 100% of test samples.

```bash
# Run the validation yourself
node tests/test_extractor.js
# → 700/700 vectors pass · 17500/17500 features match (100.0000%)
```

---

## Files

```
llm-stylometry-demo/
  index.html              # Single-page site
  css/style.css           # Editorial theme, responsive
  js/
    extractor.js          # 25-feature JS extractor
    model.js              # m2cgen-transpiled XGBoost
    demo.js               # Orchestrator: extract → classify → render
    charts.js             # Chart.js radar + bar charts
    ui.js                 # Nav, scroll reveal, animations
    chart.umd.js          # Chart.js 4.5.0 (bundled)
  assets/
    fingerprints.json     # Reference feature vectors
  tests/
    test_extractor.js     # JS validation runner
    test_vectors.json     # Cross-platform test vectors
```

To update the model: re-run the research pipeline (`python src/train.py` + `python src/export_model.py`), then copy the output `model.js` and `fingerprints.json` into this repo.

---

## License

MIT

---

Built by [Praise](https://hhhpraise.github.io/portfolio/) · [Research Repo](https://github.com/Hhhpraise/llm-stylometry)
