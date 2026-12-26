# Grounded or Not?

[**Try the live checker**](https://superdeveloperai.github.io/grounded-or-not/) · [Python checker](checker.py) · [Tests](test_checker.py) · [Architecture](#architecture)

A support assistant quotes ₹49 for express pickup. The policy says ₹99. Almost every word matches, but the price changes the answer. This checker shows the verdict and the closest policy sentence for each claim.

[![The checker highlights the difference between ₹49 and ₹99](web/preview.png)](https://superdeveloperai.github.io/grounded-or-not/)

## Try it in the browser

Choose an example or paste a document and an answer, then select **Check claims**. Use **⌘ Return** on Mac or **Ctrl Enter** on Windows and Linux to check while editing. Changing the example replaces both fields. The browser checks the text locally. It sends no pasted text to a server.

## Run the Python CLI

Python 3 is the only requirement. No packages, API keys or network access are needed.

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
| [Case 2](examples/case2.txt) | The assistant invents ₹500 cashback. The closest sentence mentions return shipping, but promises no cashback. |
| [Case 3](examples/case3.txt) | The payment method is correct, but the assistant quotes the wrong fee. |
| [Case 4](examples/case4.txt) | Partial support. The policy covers return shipping but says nothing about automatic worldwide coverage. |
| [Case 5](examples/case5.txt) | Contradiction. The answer reverses the shipping rule. |
| [Case 6](examples/case6.txt) | Off topic. The weather forecast shares no keywords with the policy. |

The mixed example prints the closest policy sentence even when it contradicts the answer.

```text
Claim: Your refund will be credited back to your original payment method.
Verdict: supported
Evidence: Refunds go back to the original payment method.

Claim: You will be charged ₹49 per order for express pickup.
Verdict: unsupported
Evidence: Express pickup costs ₹99 per order.

Summary: 1 supported, 0 partially supported, 1 unsupported
```

## How it decides

1. Split both texts after a period, question mark or exclamation mark followed by whitespace.
2. Lowercase each sentence and collect unique keywords. Treat “refund” and “refunds” as the same keyword. Set aside common words such as “you” and “your”, numbers, dates and negation markers.
3. Choose the reference sentence sharing the most keywords. Break ties by preferring matching values and negation, then document order.
4. If any extracted claim value is missing or negation differs, mark the claim unsupported. The checker treats ₹99, Rs. 99 and INR 99 as equivalent. Otherwise, extracted values must match as written after lowercasing. For example, 60 days conflicts with 30 days. The checker recognizes digits, common numeric dates and English month names with a day.
5. Divide shared keywords by total claim keywords. At least 80% is supported, 40% to under 80% is partially supported, and less than 40% is unsupported. No keyword match means unsupported.

The thresholds are starting heuristics chosen to allow some wording variation. A single claim can be partial. “Return shipping costs are covered worldwide automatically” matches four of six keywords. Case 3 instead has two separate verdicts.

## Architecture

```mermaid
flowchart TD
    Pages["GitHub Pages"] -->|Static files and examples| UI["Browser editor"]
    UI -->|Local text| JS["JavaScript · web/check.mjs"]
    JS --> View["Verdicts, reasons and evidence"]
    Files["Two UTF-8 files"] --> Python["Python · checker.py"]
    Python --> Output["CLI summary or list of dictionaries"]
    Cases["Shared test cases"] --> Parity["web/parity.mjs"]
    Parity -. compares .-> JS
    Parity -. compares .-> Python
```

**Hosting and privacy.** The page downloads the interface and fictional examples on load. Editing and checking text require no API calls, accounts, database or cloud compute. The app stores no pasted text in local storage. For sensitive documents, the offline CLI avoids loading a website entirely.

**Trade-off.** GitHub Pages serves [index.html](index.html) from the main branch. [The interface](web/app.mjs) loads the same example files as the CLI. [The JavaScript checker](web/check.mjs) mirrors the Python rules so the demo needs no backend. Changes to the rules need to be made in both versions.

For a local preview, run `python3 -m http.server 8000 --bind 127.0.0.1` and open [localhost:8000](http://localhost:8000). With Node.js installed, run `node web/parity.mjs` to compare both implementations on the sample files and edge cases.

## Verification

From the repository root, run the Python suite first. The optional comparison also needs Node.js 18+ and a `python3` command.

```sh
python3 -m unittest -v
node web/parity.mjs
```

The Python tests check the six example answers, threshold boundaries, sentence splitting, currencies, dates and negation. The comparison checks claim text, verdict and selected evidence in both implementations. The reason shown in the browser is a UI addition.

To check the interface manually, open **Mixed answer** and change ₹49 to ₹99. The old results should disappear. Select **Check claims** and expect two supported claims. Choose **Contradiction** to see the negation warning. **Clear both** should return focus to the reference and prevent an empty submission.

## How I used Codex

I reviewed the plan and wrote the three core answers in my own words. Codex implemented the checker, drafted the extra cases, and ran the tests. My wording exposed two false partial matches, so we adjusted the common word list and normalised “refunds” to “refund” in both implementations. Codex also built and deployed the browser demo.

## Limitations and next improvement

Paraphrases and synonyms such as “money back” and “refund” may have little overlap. The checker misses implied facts and cannot combine evidence across sentences. Abbreviations can cause extra splits. Negation is checked across the whole sentence, so it can attach to the wrong phrase. Numbers are compared as a set, so swapping two deadlines can fool the checker.

A high overlap can hide an invented detail. “Return shipping costs are covered worldwide” scores 4/5 and passes even though the policy never mentions worldwide coverage. The checker evaluates statements the answer makes. It does not flag omitted policy facts.

With more time, I would match each deadline to the action it describes and test policies with separate return and refund deadlines.
