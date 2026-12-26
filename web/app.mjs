import { reviewClaims, split } from "./check.mjs?v=4";

const byId = (id) => document.getElementById(id);
const reference = byId("reference");
const answer = byId("answer");
const sample = byId("sample");
const form = document.querySelector("form");
const labels = {
  supported: "✓ Supported",
  "partially supported": "◐ Partially supported",
  unsupported: "✕ Unsupported",
};

function updateCounts() {
  for (const [field, id, unit] of [
    [reference, "sourceCount", "sentence"],
    [answer, "answerCount", "claim"],
  ]) {
    const count = split(field.value).length;
    byId(id).textContent = count + " " + unit + (count === 1 ? "" : "s");
    field.setCustomValidity(count ? "" : "Enter some text first.");
  }
}

// Use text nodes so pasted markup is always displayed as plain text.
function appendText(cell, text, other) {
  const amounts = /((?:₹|\b(?:inr|rs\.?))\s*\d+(?:[,.]\d+)*)/i;
  const normalize = (part) => part.replace(/^[^0-9]+/, "");
  const comparison = new Set(
    other
      ?.split(amounts)
      .filter((_, i) => i % 2)
      .map(normalize),
  );
  for (const part of text.split(amounts)) {
    if (other && amounts.test(part) && !comparison.has(normalize(part))) {
      const mark = document.createElement("mark");
      mark.textContent = part;
      cell.append(mark);
    } else cell.append(part);
  }
}

function review() {
  updateCounts();
  if (!form.reportValidity()) return;
  const results = reviewClaims(reference.value, answer.value);
  byId("counts").textContent = Object.keys(labels)
    .map((label) => results.filter((r) => r.verdict === label).length + " " + label)
    .join(" · ");
  const rows = byId("rows");
  rows.replaceChildren();
  for (const { claim, verdict, evidence, reason } of results) {
    const row = document.createElement("article");
    row.innerHTML = "<div><b></b><br></div><div><small>Closest evidence</small><br></div>";
    const badge = row.querySelector("b");
    badge.className = verdict === "partially supported" ? "partial" : verdict;
    badge.textContent = labels[verdict];
    const highlight = verdict === "unsupported" && evidence;
    appendText(row.firstChild, claim, highlight ? evidence : null);
    appendText(row.lastChild, evidence || "No matching sentence found.", highlight ? claim : null);
    const note = document.createElement("p");
    note.textContent = reason;
    row.firstChild.append(note);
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
form.onkeydown = (event) => {
  if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
    event.preventDefault();
    form.requestSubmit();
  }
};
form.onsubmit = (event) => {
  event.preventDefault();
  review();
  byId("results").focus();
};

async function loadExamples() {
  const files = ["reference", "case1", "case2", "case3", "case4", "case5", "case6"];
  const examples = await Promise.all(
    files.map(async (file) => {
      const response = await fetch("examples/" + file + ".txt?v=4");
      if (!response.ok) throw Error(file);
      return (await response.text()).trim();
    }),
  );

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
