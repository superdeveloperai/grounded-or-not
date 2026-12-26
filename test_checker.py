import unittest
from pathlib import Path

from checker import check

EXAMPLES = Path(__file__).parent / "examples"


def example(name):
    return (EXAMPLES / f"{name}.txt").read_text(encoding="utf-8")


class CheckerTests(unittest.TestCase):
    def test_supported(self):
        claim = example("case1").strip()
        self.assertEqual(check(example("reference"), claim), [
            {"claim": claim, "verdict": "supported", "evidence": "Customers can request refunds within 30 days of purchase."}
        ])

    def test_invented_fact(self):
        result = check(example("reference"), example("case2"))[0]
        self.assertEqual(result["verdict"], "unsupported")
        # "Return" overlaps, but the shipping policy never promises cashback.
        self.assertEqual(result["evidence"], "Return shipping costs are covered.")

    def test_mixed(self):
        results = check(example("reference"), example("case3"))
        self.assertEqual([r["verdict"] for r in results], ["supported", "unsupported"])
        self.assertEqual(results[1]["evidence"], "Express pickup costs ₹99 per order.")

    def test_corrected_pickup_fee(self):
        answer = example("case3").replace("₹49", "₹99")
        results = check(example("reference"), answer)
        self.assertEqual([r["verdict"] for r in results], ["supported", "supported"])

    def test_rupee_formats(self):
        for amount in ("₹99", "₹ 99", "INR 99", "Rs. 99", "Rs 99"):
            with self.subTest(amount=amount):
                claim = f"Express pickup costs {amount} per order."
                results = check(example("reference"), claim)
                self.assertEqual([r["verdict"] for r in results], ["supported"])

    def test_currency_is_part_of_amount(self):
        reference = "The refund limit is ₹1,00,000."
        for amount in ("₹1,00,001", "$1,00,000", "1,00,000"):
            claim = f"The refund limit is {amount}."
            self.assertEqual(check(reference, claim)[0]["verdict"], "unsupported")
        self.assertEqual(check(reference, reference)[0]["verdict"], "supported")

    def test_extra_examples(self):
        for name, verdict in [("case4", "partially supported"),
                              ("case5", "unsupported"), ("case6", "unsupported")]:
            with self.subTest(name=name):
                result = check(example("reference"), example(name))
                self.assertEqual([item["verdict"] for item in result], [verdict])

    def test_thresholds(self):
        claim = "Standard pickup fees apply weekly."
        for source, verdict in [("Standard pickup fees apply.", "supported"),
                                ("Pickup fees.", "partially supported"),
                                ("Pickup.", "unsupported")]:
            with self.subTest(source=source):
                self.assertEqual(check(source, claim)[0]["verdict"], verdict)

    def test_partial(self):
        result = check(example("reference"), "Return shipping costs are covered worldwide automatically.")
        self.assertEqual(result[0]["verdict"], "partially supported")
        self.assertEqual(result[0]["evidence"], "Return shipping costs are covered.")

    def test_numbers(self):
        for days in ("60", "3", "30.5"):
            claim = f"Customers can request refunds within {days} days of purchase."
            self.assertEqual(check(example("reference"), claim)[0]["verdict"], "unsupported")

    def test_dates(self):
        for date in ("January 2, 2026", "February 1, 2026", "2026-01-02"):
            claim = f"The policy takes effect on {date}."
            self.assertEqual(check(example("reference"), claim)[0]["verdict"], "unsupported")

    def test_same_line_and_wrapped_sentences(self):
        answer = "Return shipping\ncosts are covered. Gift wrapping is free."
        results = check(example("reference"), answer)
        self.assertEqual([r["verdict"] for r in results], ["supported", "unsupported"])

    def test_matching_date(self):
        claim = "The policy takes effect on January 1, 2026."
        self.assertEqual(check(example("reference"), claim)[0]["verdict"], "supported")

    def test_negation(self):
        yes = "Return shipping costs are covered."
        for no in ("Return shipping costs are not covered.", "Return shipping costs aren't covered."):
            self.assertEqual(check(yes, no)[0]["verdict"], "unsupported")
            self.assertEqual(check(no, yes)[0]["verdict"], "unsupported")


if __name__ == "__main__":
    unittest.main()
