// Browser version of checker.py. Keep matching rules in sync with the CLI.
const stop = new Set("a an the is are was were be can do does did of on to in and for by you your will from".split(" "));
const negatives = new Set("no not never without neither nor cannot".split(" "));
const month =
  "(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
const value = new RegExp(
  String.raw`\b${month} \d{1,2}(?:,? \d{4})?\b|\b\d{1,2} ${month}(?: \d{4})?\b|\d+(?:[-/.]\d+){2}|[$€£₹]?\d+(?:[.,]\d+)*%?`,
  "g",
);

export function split(text) {
  return text
    .trim()
    .split(/(?<!\brs\.)(?<=[.!?])\s+/i)
    .filter(Boolean);
}

function features(sentence) {
  const text = sentence
    .toLowerCase()
    .replace(/\brefunds\b/g, "refund")
    .replaceAll("’", "'")
    .replaceAll("n't", " not")
    .replace(/(?:₹|\b(?:inr|rs\.?))\s*(?=\d)/g, "₹");
  const words = text.replace(value, " ").match(/[\p{L}\p{N}_]+/gu) || [];
  return {
    sentence,
    keywords: new Set(words.filter((w) => !stop.has(w) && !negatives.has(w))),
    negated: words.some((w) => negatives.has(w)),
    values: text.match(value) || [],
  };
}

export function reviewClaims(reference, answer) {
  const sources = split(reference).map(features);
  return split(answer).map((claim) => {
    const input = features(claim);
    let best = null;
    let overlap = 0;
    let consistent = false;
    for (const source of sources) {
      const shared = [...input.keywords].filter((w) => source.keywords.has(w)).length;
      if (!shared) continue;
      const matches =
        input.negated === source.negated && input.values.every((v) => source.values.includes(v));
      if (shared > overlap || (shared === overlap && matches && !consistent)) {
        best = source;
        overlap = shared;
        consistent = matches;
      }
    }
    const score = consistent ? overlap / input.keywords.size : 0;
    const verdict = score >= 0.8 ? "supported" : score >= 0.4 ? "partially supported" : "unsupported";
    let reason;
    if (!best) reason = "No keywords match the reference.";
    else if (!input.values.every((v) => best.values.includes(v)))
      reason = "A number, date or amount differs or is missing.";
    else if (!consistent) reason = "The claim and evidence disagree on negation.";
    else reason = overlap + " of " + input.keywords.size + " claim keywords match.";
    return { claim, verdict, evidence: best?.sentence ?? null, reason };
  });
}
