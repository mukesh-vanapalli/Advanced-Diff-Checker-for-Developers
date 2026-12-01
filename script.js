const $ = (id) => document.getElementById(id);
const SIGNS = { same: " ", added: "+", removed: "-" };

function splitLines(text) {
  return text === "" ? [] : text.split(/\r?\n/);
}

function setText(id, value) {
  $(id).value = value;
  $(id).dispatchEvent(new Event("input"));
}

function normalize(line) {
  // Collapse runs of spaces and trim the ends.
  if ($("ignore-space").checked) {
    line = line.replace(/\s+/g, " ").trim();
  }
  // Compare everything in lower case.
  if ($("ignore-case").checked) {
    line = line.toLowerCase();
  }
  return line;
}

// Compare two lists of lines using the longest common subsequence.
function diffLines(a, b) {
  const x = a.map(normalize);
  const y = b.map(normalize);
  const table = Array.from({ length: x.length + 1 }, () => new Array(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--) {
    for (let j = y.length - 1; j >= 0; j--) {
      table[i][j] = x[i] === y[j] ? table[i + 1][j + 1] + 1 : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }
  const rows = [];
  let i = 0;
  let j = 0;
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && x[i] === y[j]) {
      rows.push({ type: "same", text: b[j], left: ++i, right: ++j });
    } else if (i < x.length && (j === y.length || table[i + 1][j] >= table[i][j + 1])) {
      rows.push({ type: "removed", text: a[i], left: ++i });
    } else {
      rows.push({ type: "added", text: b[j], right: ++j });
    }
  }
  return rows;
}

function makeRow(row) {
  const el = document.createElement("div");
  el.className = "row " + row.type;
  const text = document.createElement("span");
  text.className = "text";
  text.textContent = row.text;
  el.append(SIGNS[row.type], text);
  // Old and new line numbers go in front of the row.
  const numbers = [row.left, row.right].map((value) => {
    const cell = document.createElement("span");
    cell.className = "num";
    cell.textContent = value || "";
    return cell;
  });
  el.prepend(...numbers);
  return el;
}

function compare() {
  const rows = diffLines(splitLines($("original").value), splitLines($("changed").value));
  $("result").replaceChildren(...rows.map(makeRow));
  showSummary(rows);
  showMatch(rows);
}

$("compare").addEventListener("click", compare);
// Count each kind of change.
function showSummary(rows) {
  const count = (type) => rows.filter((row) => row.type === type).length;
  const added = count("added");
  const removed = count("removed");
  $("summary").textContent = `${added} added, ${removed} removed`;
}
// Reset both inputs and the output.
function clearAll() {
  setText("original", "");
  setText("changed", "");
  compare();
  $("summary").textContent = "";
  $("original").focus();
}
$("clear").addEventListener("click", clearAll);
// Trade the contents of the two boxes.
function swapSides() {
  const left = $("original").value;
  const right = $("changed").value;
  setText("original", right);
  setText("changed", left);
  compare();
}
$("swap").addEventListener("click", swapSides);
$("ignore-space").addEventListener("change", compare);
$("ignore-case").addEventListener("change", compare);
function diffText() {
  const rows = diffLines(splitLines($("original").value), splitLines($("changed").value));
  return rows.map((row) => SIGNS[row.type] + " " + row.text).join("\n");
}
$("copy").addEventListener("click", async () => {
  const ok = await navigator.clipboard.writeText(diffText()).then(() => true, () => false);
  $("copy").textContent = ok ? "Copied" : "Copy failed";
  setTimeout(() => ($("copy").textContent = "Copy result"), 1500);
});
// Toggle a class that swaps the colour variables.
$("theme").addEventListener("click", () => {
  const dark = document.body.classList.toggle("dark");
  $("theme").textContent = dark ? "Light mode" : "Dark mode";
});
// Re-run the comparison on every edit when enabled.
function liveCompare() {
  if ($("live").checked) compare();
}
["original", "changed"].forEach((id) => $(id).addEventListener("input", liveCompare));
$("live").addEventListener("change", liveCompare);
// Show the size of each input.
["original", "changed"].forEach((id) => {
  $(id).addEventListener("input", () => {
    const value = $(id).value;
    $(id + "-count").textContent = `${splitLines(value).length} lines, ${value.length} characters`;
  });
});
function showMatch(rows) {
  const same = rows.every((row) => row.type === "same");
  $("match").hidden = !(same && rows.length > 0);
}
$("changes-only").addEventListener("change", (event) => {
  $("result").classList.toggle("changes-only", event.target.checked);
});
