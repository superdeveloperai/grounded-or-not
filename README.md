# Grounded or not?

This offline Python 3 checker compares each sentence in an AI answer with the closest sentence in a reference document. It uses only the standard library.

## Run

From this folder, run the mixed example with one command.

```sh
python checker.py examples/reference.txt examples/case3.txt
```

If your system calls Python 3 `python3`, use that name in both commands. To check your own UTF-8 files, replace the two paths with `reference.txt` and `answer.txt`.

Run the tests with `python -m unittest -v`.

You can also import `check` from `checker.py`. Calling `check(reference_text, answer_text)` returns a list of dictionaries with `claim`, `verdict`, and `evidence`. Evidence is the original reference sentence or `None` when no keywords overlap.

## Refund policy examples

The fictional [policy](examples/reference.txt) sets a ₹99 express pickup fee. To try your own wording, edit the answer files below and rerun the tests.

| Answer | Expected result |
| --- | --- |
| [Case 1](examples/case1.txt) | The 30-day refund window is supported. |
| [Case 2](examples/case2.txt) | The assistant invents a ₹500 welcome voucher. No evidence matches. |
| [Case 3](examples/case3.txt) | The payment method is correct, but the assistant quotes the wrong fee. |

The mixed example prints the closest policy sentence even when it contradicts the answer.

```text
Claim: Refunds go back to the original payment method.
Verdict: supported
Evidence: Refunds go back to the original payment method.

Claim: Express pickup costs ₹49 per order.
Verdict: unsupported
Evidence: Express pickup costs ₹99 per order.

Summary: 1 supported, 0 partially supported, 1 unsupported
```

## How it decides

1. Split both texts after a period, question mark or exclamation mark followed by whitespace.
2. Lowercase each sentence and collect unique keywords. Set aside common words, numbers, dates and negation markers.
3. Choose the reference sentence sharing the most keywords. Break ties by preferring matching values and negation, then document order.
4. If any extracted claim value is missing or negation differs, mark the claim unsupported. The checker treats ₹99, Rs. 99 and INR 99 as equivalent. Otherwise, extracted values must match as written after lowercasing. For example, 60 days conflicts with 30 days. The checker recognizes digits, common numeric dates and English month names with a day.
5. Divide shared keywords by total claim keywords. At least 80% is supported, 40% to under 80% is partially supported, and less than 40% is unsupported. No keyword match means unsupported.

The thresholds are starting heuristics chosen to allow some wording variation. A single claim can be partial. “Return shipping costs are covered worldwide automatically” matches four of six keywords. Case 3 instead has two separate verdicts.

## How I used Codex

I specified the interface, examples and edge cases, then reviewed and approved the plan. Codex wrote the checker, sample files, tests and documentation, and ran the tests and examples. I then asked for Indian currency support. Codex updated the examples and tested rupee amounts and currency mismatches.

## Limitations and next improvement

Paraphrases and synonyms such as “money back” and “refund” may have little overlap. The checker misses implied facts and cannot combine evidence across sentences. Abbreviations can cause extra splits. Negation is checked across the whole sentence, so it can attach to the wrong phrase. Numbers are compared as a set, so swapping two deadlines can fool the checker.

With more time, I would match each deadline to the action it describes and test policies with separate return and refund deadlines.
