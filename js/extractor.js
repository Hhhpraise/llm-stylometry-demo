/**
 * LLM Stylometry — JavaScript Feature Extractor
 * 25 stylometric features, identical logic to src/features.py
 * Pure functions — regex + arithmetic only. No external libraries.
 * Verified against Python via test_vectors.json (cross-platform consistency).
 */

// ---------------------------------------------------------------------------
// Static word lists (keep in sync with features.py)
// ---------------------------------------------------------------------------

const FUNCTION_WORDS = new Set([
  "the", "a", "an", "of", "in", "to", "for", "on", "with", "at", "by",
  "from", "and", "or", "but", "if", "that", "this", "it", "is", "are",
  "was", "were", "be", "been", "have", "has", "had", "do", "does", "did",
  "will", "would", "can", "could", "may", "might", "shall", "should", "not",
]);

const ADJECTIVES = new Set([
  "good", "great", "important", "crucial", "significant", "major", "key",
  "essential", "vital", "critical", "necessary", "relevant", "useful",
  "helpful", "effective", "efficient", "powerful", "excellent", "outstanding",
  "remarkable", "notable", "substantial", "considerable", "meaningful", "valuable",
]);

const ADVERB_BLACKLIST = new Set([
  "only", "early", "family", "apply", "reply", "supply", "multiply",
  "comply", "imply", "ally", "belly", "jelly", "jolly", "holly",
  "dolly", "folly", "golly", "lily", "rally", "rely", "silly",
  "tally", "ugly", "wally", "chilly", "daily", "dilly", "fully",
  "gaily", "girly", "hilly", "willy",
]);

const FIRST_PERSON_PRONOUNS = new Set([
  "i", "we", "my", "our", "me", "us", "myself", "ourselves",
]);

// 179-word NLTK English stopwords list
const STOPWORDS = new Set([
  "i", "me", "my", "myself", "we", "our", "ours", "ourselves", "you",
  "your", "yours", "yourself", "yourselves", "he", "him", "his", "himself",
  "she", "her", "hers", "herself", "it", "its", "itself", "they", "them",
  "their", "theirs", "themselves", "what", "which", "who", "whom", "this",
  "that", "these", "those", "am", "is", "are", "was", "were", "be", "been",
  "being", "have", "has", "had", "having", "do", "does", "did", "doing",
  "a", "an", "the", "and", "but", "if", "or", "because", "as", "until",
  "while", "of", "at", "by", "for", "with", "about", "against", "between",
  "into", "through", "during", "before", "after", "above", "below", "to",
  "from", "up", "down", "in", "out", "on", "off", "over", "under", "again",
  "further", "then", "once", "here", "there", "when", "where", "why", "how",
  "all", "both", "each", "few", "more", "most", "other", "some", "such",
  "no", "nor", "not", "only", "own", "same", "so", "than", "too", "very",
  "s", "t", "can", "will", "just", "don", "should", "now", "d", "ll", "m",
  "o", "re", "ve", "y", "ain", "aren", "couldn", "didn", "doesn", "hadn",
  "hasn", "haven", "isn", "ma", "mightn", "mustn", "needn", "shan", "shouldn",
  "wasn", "weren", "won", "wouldn",
]);

// ---------------------------------------------------------------------------
// Tokenization helpers
// ---------------------------------------------------------------------------

function tokenizeWords(text) {
  return text.toLowerCase().split(/\s+/).filter(w => w.length > 0);
}

function tokenizeSentences(text) {
  // Primary: .!? followed by whitespace then uppercase letter
  const parts = text.split(/(?<=[.!?])\s+(?=[A-Z])/);
  if (parts.length < 2) {
    // Fallback: split on any sentence-ending punctuation
    const fallback = text.split(/(?<=[.!?])\s+/);
    return fallback.map(s => s.trim()).filter(s => s.length > 0);
  }
  return parts.map(s => s.trim()).filter(s => s.length > 0);
}

function tokenizeParagraphs(text) {
  return text.split(/\n\s*\n/).map(p => p.trim()).filter(p => p.length > 0);
}

// ---------------------------------------------------------------------------
// Stats helpers
// ---------------------------------------------------------------------------

function mean(values) {
  if (values.length === 0) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function std(values, precomputedMean) {
  if (values.length < 2) return 0;
  const m = precomputedMean !== undefined ? precomputedMean : mean(values);
  const variance = values.reduce((sum, v) => sum + (v - m) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

// ---------------------------------------------------------------------------
// Lexical features (8)
// ---------------------------------------------------------------------------

function extractLexicalFeatures(words) {
  const n = words.length;
  if (n === 0) return [0, 0, 0, 0, 0, 0, 0, 0];

  const unique = new Set(words);
  const uniqueCount = unique.size;

  // 1. Type-token ratio
  const ttr = uniqueCount / n;

  // 2. Hapax legomena ratio
  const freq = new Map();
  for (const w of words) freq.set(w, (freq.get(w) || 0) + 1);
  let hapaxCount = 0;
  for (const c of freq.values()) if (c === 1) hapaxCount++;
  const hapaxRatio = hapaxCount / n;

  // 3. Word count
  const wordCount = n;

  // 4. Unique word count
  const uniqueWordCount = uniqueCount;

  // 5. Average word length
  const wordLengths = words.map(w => w.length);
  const avgWordLen = mean(wordLengths);

  // 6. Word length std dev
  const wordLenStd = std(wordLengths, avgWordLen);

  // 7. Function word ratio
  let funcCount = 0;
  for (const w of words) if (FUNCTION_WORDS.has(w)) funcCount++;
  const funcRatio = funcCount / n;

  // 8. Long word ratio (7+ chars)
  let longCount = 0;
  for (const w of words) if (w.length >= 7) longCount++;
  const longRatio = longCount / n;

  return [ttr, hapaxRatio, wordCount, uniqueWordCount, avgWordLen, wordLenStd, funcRatio, longRatio];
}

// ---------------------------------------------------------------------------
// Syntactic features (7)
// ---------------------------------------------------------------------------

function extractSyntacticFeatures(sentences, words, text) {
  const nSent = sentences.length;
  const nWords = words.length;

  // 9. Sentence count
  const sentenceCount = nSent;

  // 10-11. Sentence length stats
  const sentLengths = sentences.map(s => s.split(/\s+/).filter(w => w.length > 0).length);
  const avgSentLen = mean(sentLengths);
  const sentLenStd = std(sentLengths, avgSentLen);

  // 12. Short sentence ratio (<=8 words)
  const shortCount = sentLengths.filter(l => l <= 8).length;
  const shortRatio = nSent ? shortCount / nSent : 0;

  // 13. Long sentence ratio (>=30 words)
  const longSentCount = sentLengths.filter(l => l >= 30).length;
  const longRatio = nSent ? longSentCount / nSent : 0;

  // 14. Burstiness
  const burstiness = avgSentLen > 0 ? sentLenStd / avgSentLen : 0;

  // 15. Punctuation density
  const punctMatches = text.match(/[.,;:!?—]/g);
  const punctCount = punctMatches ? punctMatches.length : 0;
  const punctDensity = text.length > 0 ? punctCount / text.length : 0;

  return [sentenceCount, avgSentLen, sentLenStd, shortRatio, longRatio, burstiness, punctDensity];
}

// ---------------------------------------------------------------------------
// Stylistic features (5)
// ---------------------------------------------------------------------------

function extractStylisticFeatures(words, sentences, text) {
  const nWords = words.length;
  const nSent = sentences.length;

  // 16. Adjective ratio
  let adjCount = 0;
  for (const w of words) if (ADJECTIVES.has(w)) adjCount++;
  const adjRatio = nWords ? adjCount / nWords : 0;

  // 17. Adverb ratio (-ly words, excluding blacklist)
  let lyCount = 0;
  for (const w of words) {
    if (w.length > 3 && w.endsWith("ly") && !ADVERB_BLACKLIST.has(w)) lyCount++;
  }
  const advRatio = nWords ? lyCount / nWords : 0;

  // 18. Passive voice ratio
  const passivePatterns = [
    /was\s+\w+ed\b/gi, /were\s+\w+ed\b/gi,
    /is\s+being\b/gi, /are\s+being\b/gi,
    /has\s+been\b/gi, /have\s+been\b/gi,
  ];
  let passiveCount = 0;
  for (const pat of passivePatterns) {
    const matches = text.match(pat);
    if (matches) passiveCount += matches.length;
  }
  const passiveRatio = nSent ? passiveCount / nSent : 0;

  // 19. First-person pronoun ratio
  let fpCount = 0;
  for (const w of words) if (FIRST_PERSON_PRONOUNS.has(w)) fpCount++;
  const fpRatio = nWords ? fpCount / nWords : 0;

  // 20. Quotation density
  const doubleQuotes = (text.match(/"([^"]{3,})"/g) || []).length;
  const singleQuotes = (text.match(/'([^']{3,})'/g) || []).length;
  const quoteCount = doubleQuotes + singleQuotes;
  const quoteDensity = nSent ? quoteCount / nSent : 0;

  return [adjRatio, advRatio, passiveRatio, fpRatio, quoteDensity];
}

// ---------------------------------------------------------------------------
// Structural features (5)
// ---------------------------------------------------------------------------

function extractStructuralFeatures(paragraphs, words, text) {
  const nWords = words.length;
  const nPara = paragraphs.length;

  // 21-22. Paragraph length stats
  const paraLengths = paragraphs.map(p => p.split(/\s+/).filter(w => w.length > 0).length);
  const avgParaLen = mean(paraLengths);
  const paraLenStd = std(paraLengths, avgParaLen);

  // 23. Bullet list density
  const lines = text.split("\n");
  const nLines = lines.length;
  let bulletCount = 0;
  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed && /^(\s*[-*•]\s|\s*\d+[.)]\s)/.test(trimmed)) bulletCount++;
  }
  const bulletDensity = nLines ? bulletCount / nLines : 0;

  // 24. Capitalization ratio
  const alphaChars = text.match(/[A-Za-z]/g) || [];
  const upperChars = alphaChars.filter(c => c === c.toUpperCase()).length;
  const capRatio = alphaChars.length ? upperChars / alphaChars.length : 0;

  // 25. Stopword ratio
  let stopCount = 0;
  for (const w of words) if (STOPWORDS.has(w)) stopCount++;
  const stopRatio = nWords ? stopCount / nWords : 0;

  return [avgParaLen, paraLenStd, bulletDensity, capRatio, stopRatio];
}

// ---------------------------------------------------------------------------
// Main extraction function
// ---------------------------------------------------------------------------

function extractFeatures(text) {
  // Empty/whitespace guard
  if (!text || !text.trim()) {
    return new Array(25).fill(0);
  }

  const words = tokenizeWords(text);
  if (words.length < 10) {
    throw new Error(
      `Text must contain at least 10 words (found ${words.length}). Too few words for reliable stylometric analysis.`
    );
  }

  const sentences = tokenizeSentences(text);
  const paragraphs = tokenizeParagraphs(text);

  return [
    ...extractLexicalFeatures(words),
    ...extractSyntacticFeatures(sentences, words, text),
    ...extractStylisticFeatures(words, sentences, text),
    ...extractStructuralFeatures(paragraphs, words, text),
  ];
}

// Export
window.extractFeatures = extractFeatures;
