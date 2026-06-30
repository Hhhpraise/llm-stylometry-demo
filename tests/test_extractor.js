/**
 * Cross-platform validation — Node.js test runner.
 *
 * Usage: node tests/test_extractor.js
 *
 * Loads test_vectors.json, runs JS extractFeatures() on each text,
 * compares all 25 features against expected values from Python.
 * Exits 0 if all pass within tolerance 1e-6, 1 otherwise.
 */

const fs = require("fs");
const path = require("path");
const vm = require("vm");

// Load the JS extractor source
const extractorSrc = fs.readFileSync(
  path.join(__dirname, "..", "js", "extractor.js"),
  "utf-8"
);

// Strip the window export line, run in isolated VM context
const sandbox = { global: {}, console, Error, Set, Map, RegExp, Math };
vm.createContext(sandbox);
vm.runInContext(extractorSrc.replace(/^window\.extractFeatures\s*=.*/m, ""), sandbox);

const extractFeatures = sandbox.extractFeatures;
if (typeof extractFeatures !== "function") {
  console.error("ERROR: extractFeatures not found after eval");
  process.exit(1);
}

// Load test vectors
const vectorsPath = path.join(__dirname, "test_vectors.json");
const vectors = JSON.parse(fs.readFileSync(vectorsPath, "utf-8"));

console.log(`Loaded ${vectors.length} test vectors\n`);

const TOLERANCE = 1e-6;
let mismatches = 0;
let totalFeatures = 0;

for (let i = 0; i < vectors.length; i++) {
  const { text, features: expected, label } = vectors[i];

  let actual;
  try {
    actual = extractFeatures(text);
  } catch (err) {
    console.error(`  Vector ${i}: extractFeatures threw — ${err.message}`);
    mismatches += 25; // count all features as mismatched
    totalFeatures += 25;
    continue;
  }

  totalFeatures += 25;

  for (let j = 0; j < 25; j++) {
    const diff = Math.abs(actual[j] - expected[j]);
    if (diff > TOLERANCE) {
      mismatches++;
      if (mismatches <= 10) {
        console.log(
          `  MISMATCH vector ${i}, feature ${j}: JS=${actual[j].toFixed(8)}, PY=${expected[j].toFixed(8)}, diff=${diff.toExponential(3)}`
        );
      }
    }
  }

  if (i % 200 === 0) {
    process.stdout.write(`  ${i}/${vectors.length}...\r`);
  }
}

const passRate = ((totalFeatures - mismatches) / totalFeatures * 100).toFixed(4);
console.log(`\n${vectors.length - mismatches / 25}/${vectors.length} vectors pass`);
console.log(`${totalFeatures - mismatches}/${totalFeatures} features match (${passRate}%)`);

if (mismatches === 0) {
  console.log("\n✓ ALL PASS — JS extractor matches Python output exactly.");
  process.exit(0);
} else {
  console.log(`\n✗ ${mismatches} feature mismatches found (tolerance: ${TOLERANCE}).`);
  process.exit(1);
}
