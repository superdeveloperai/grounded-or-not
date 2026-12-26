"""Check each answer sentence against a single reference sentence."""

import argparse
import re
from collections import Counter
from pathlib import Path

STOP_WORDS = set("a an the is are was were be can do does did of on to in and for by you your will from".split())
NEGATIONS = set("no not never without neither nor cannot".split())
# Keep dates together so a matching year alone cannot validate a different date.
MONTH = r"(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)"
VALUE = re.compile(
    rf"\b{MONTH} \d{{1,2}}(?:,? \d{{4}})?\b|"
    rf"\b\d{{1,2}} {MONTH}(?: \d{{4}})?\b|"
    r"\d+(?:[-/.]\d+){2}|[$€£₹]?\d+(?:[.,]\d+)*%?"
)
VERDICTS = ("supported", "partially supported", "unsupported")


def sentences(text):
    # The period in "Rs. 99" is part of the currency abbreviation.
    return [s for s in re.split(r"(?i)(?<!\brs\.)(?<=[.!?])\s+", text.strip()) if s]


def features(sentence):
    text = sentence.lower().replace("’", "'").replace("n't", " not")
    # Treat ₹99, Rs. 99 and INR 99 as the same amount.
    text = re.sub(r"(?:₹|\b(?:inr|rs\.?))\s*(?=\d)", "₹", text)
    text = re.sub(r"\brefunds\b", "refund", text)
    values = set(VALUE.findall(text))
    words = set(re.findall(r"\w+", VALUE.sub(" ", text)))
    keywords = words - STOP_WORDS - NEGATIONS
    return keywords, values, bool(words & NEGATIONS)


def check(reference_text, answer_text):
    evidence = [(s, features(s)) for s in sentences(reference_text)]
    results = []
    for claim in sentences(answer_text):
        keywords, values, negated = features(claim)
        best = None
        best_rank = (0, 0)
        consistent = False
        for sentence, (words, facts, negative) in evidence:
            overlap = len(keywords & words)
            if not overlap:
                continue
            matches = values <= facts and negated == negative
            # Prefer consistent evidence when keyword counts tie.
            rank = (overlap, int(matches))
            if rank > best_rank:
                best_rank = rank
                best = sentence
                consistent = matches

        verdict = "unsupported"
        if consistent:
            score = best_rank[0] / len(keywords)
            if score >= 0.8:
                verdict = "supported"
            elif score >= 0.4:
                verdict = "partially supported"
        results.append({"claim": claim, "verdict": verdict, "evidence": best})
    return results


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("reference", type=Path)
    parser.add_argument("answer", type=Path)
    args = parser.parse_args()
    try:
        results = check(args.reference.read_text(encoding="utf-8"),
                        args.answer.read_text(encoding="utf-8"))
    except (OSError, UnicodeError) as error:
        parser.error(str(error))

    counts = Counter(item["verdict"] for item in results)
    for item in results:
        print("Claim:", item["claim"])
        print("Verdict:", item["verdict"])
        print("Evidence:", item["evidence"] or "No matching evidence found.")
        print()
    print("Summary:", ", ".join(f"{counts[v]} {v}" for v in VERDICTS))


if __name__ == "__main__":
    main()
