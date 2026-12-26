import {check, split} from "./check.mjs";

const byId = id => document.getElementById(id);
const reference = byId("reference");
const answer = byId("answer");
const sample = byId("sample");
const form = document.querySelector("form");
const labels = {
  supported: "✓ Supported",
  "partially supported": "◐ Partially supported",
  unsupported: "✕ Unsupported"
};

function updateCounts() {
  for (const [field, id, unit] of [[reference, "sourceCount", "sentence"], [answer, "answerCount", "claim"]]) {
    const count = split(field.value).length;
    byId(id).textContent = count + " " + unit + (count === 1 ? "" : "s");
    field.setCustomValidity(count ? "" : "Enter some text first.");
  }
}

// Use text nodes so pasted markup is always displayed as plain text.
function appendText(cell, text, other) {
  for (const part of text.split(/(₹\s*\d+(?:[,.]\d+)*)/)) {
    if (part.startsWith("₹") && other && !other.split(/(₹\s*\d+(?:[,.]\d+)*)/).includes(part)) {
      const mark = document.createElement("mark");
      mark.textContent = part;
      cell.append(mark);
    } else cell.append(part);
  }
}

function review() {
  updateCounts();
  if (!form.reportValidity()) return;
  const results = check(reference.value, answer.value);
  byId("counts").textContent = Object.keys(labels).map(label =>
    results.filter(r => r.verdict === label).length + " " + label
  ).join(" · ");
  const rows = byId("rows");
  rows.replaceChildren();
  for (const {claim, verdict, evidence} of results) {
    const row = document.createElement("article");
    row.innerHTML = "<div><b></b><br></div><div><small>Closest evidence</small><br></div>";
    const badge = row.querySelector("b");
    badge.className = verdict.split(" ")[0] === "partially" ? "partial" : verdict;
    badge.textContent = labels[verdict];
    const highlight = verdict === "unsupported" && evidence;
    appendText(row.firstChild, claim, highlight ? evidence : null);
    appendText(row.lastChild, evidence || "No matching sentence found.", highlight ? claim : null);
    rows.append(row);
  }
}

form.oninput = () => {
  sample.value = "";
  updateCounts();
  byId("rows").replaceChildren();
  byId("counts").textContent = "Select Check claims to review your edits.";
};
byId("clear").onclick = () => {
  reference.value = answer.value = "";
  form.oninput();
  reference.focus();
};
form.onsubmit = event => {
  event.preventDefault();
  review();
  byId("results").focus();
};

async function loadExamples() {
  const files = ["reference", "case1", "case2", "case3"];
  const examples = await Promise.all(files.map(async file => {
    const response = await fetch("examples/" + file + ".txt");
    if (!response.ok) throw Error(file);
    return (await response.text()).trim();
  }));
  examples.push("Return shipping costs are covered worldwide automatically.");
  sample.onchange = () => {
    reference.value = examples[0];
    answer.value = examples[sample.value];
    review();
  };
  if (sample.value) sample.onchange();
}

loadExamples().catch(() => {
  sample.disabled = true;
  byId("counts").textContent = "Examples unavailable. Paste your own text above.";
});
