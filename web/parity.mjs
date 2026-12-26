// Optional developer check. No npm packages required.
import {strict as assert} from "node:assert";
import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {check} from "./check.mjs";

const read = name => readFileSync("examples/" + name + ".txt", "utf8");
const cases = ["case1", "case2", "case3"].map(name => [read("reference"), read(name)]);
cases.push(
  [read("reference"), "Return shipping costs are covered worldwide automatically."],
  [read("reference"), "Return shipping costs aren't covered. The policy takes effect on January 2, 2026."],
  ["Pickup costs ₹99.", "Pickup costs Rs. 99. Pickup costs INR 49."],
  ["Refunds take 30 days. Refunds take 60 days.", "Refunds take 60 days."],
  ["", "No evidence."],
  ["Some text.", ""]
);
const script = `import json, sys
from checker import check
print(json.dumps([check(*pair) for pair in json.load(sys.stdin)]))`;
const expected = JSON.parse(execFileSync("python3", ["-c", script], {input: JSON.stringify(cases)}));
assert.deepEqual(cases.map(pair => check(...pair)), expected);
console.log("Browser and Python results agree on", cases.length, "cases.");
