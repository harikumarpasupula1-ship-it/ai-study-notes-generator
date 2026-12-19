// Shortcut so we can write $("id") instead of document.getElementById("id")
const $ = (id) => document.getElementById(id);

// ---------- Sample data for the demo ----------
const sampleTopic = "Photosynthesis";

const sampleMaterial =
  "Photosynthesis is the process by which green plants make their own food using sunlight, " +
  "water and carbon dioxide. It takes place in the chloroplasts, which contain a green pigment " +
  "called chlorophyll. Chlorophyll absorbs sunlight. Plants take in water through roots and " +
  "carbon dioxide through tiny pores called stomata. The products are glucose and oxygen. " +
  "The equation is: 6CO2 + 6H2O + light energy -> C6H12O6 + 6O2.";

const sampleNotes = `# Photosynthesis

## Simple Notes
- Photosynthesis is how green plants make their own food.
- It needs **sunlight, water and carbon dioxide**.
- It happens in the **chloroplasts**, which contain **chlorophyll** (the green pigment).

## Summary
Plants absorb sunlight with chlorophyll, take in water from roots and carbon dioxide through stomata, and turn them into glucose (food) and oxygen.

## Key Points
- Chlorophyll absorbs sunlight.
- Stomata are tiny pores that let in carbon dioxide.
- Products: **glucose and oxygen**.
- Equation: 6CO2 + 6H2O + light -> C6H12O6 + 6O2

## MCQs
1. Which pigment absorbs sunlight?
- A) Haemoglobin  B) Chlorophyll  C) Keratin  D) Melanin
- **Answer: B) Chlorophyll**

2. Which gas is released during photosynthesis?
- A) Oxygen  B) Nitrogen  C) Hydrogen  D) Methane
- **Answer: A) Oxygen**

## Important Exam Questions
1. Define photosynthesis.
2. Write the chemical equation of photosynthesis.
3. What is the role of stomata and chlorophyll?`;

// ---------- Build the prompt ----------
function buildPrompt(topic, material) {
  return `You are an expert teacher. Create easy-to-understand study notes.

Topic: ${topic}

Study material:
"""
${material}
"""

Reply using exactly these headings (use # for the title, ## for sections, - for bullet points):
## Simple Notes (easy language, short bullets)
## Summary (3-4 sentences)
## Key Points (5-8 bullets)
## MCQs (5 questions, 4 options each, with the answer marked)
## Important Exam Questions (5 questions)`;
}

// ---------- Tiny formatter: turns Claude's text into nice HTML ----------
function escapeHtml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
function bold(text) {
  return text.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
}
function renderNotes(markdown) {
  const lines = escapeHtml(markdown).split("\n");
  let html = "";
  let inList = false;
  const closeList = () => { if (inList) { html += "</ul>"; inList = false; } };

  for (const raw of lines) {
    const line = raw.trim();
    if (!line) { closeList(); continue; }
    if (line.startsWith("### ")) { closeList(); html += `<h4>${bold(line.slice(4))}</h4>`; }
    else if (line.startsWith("## ")) { closeList(); html += `<h3>${bold(line.slice(3))}</h3>`; }
    else if (line.startsWith("# ")) { closeList(); html += `<h2>${bold(line.slice(2))}</h2>`; }
    else if (/^[-*] /.test(line)) {
      if (!inList) { html += "<ul>"; inList = true; }
      html += `<li>${bold(line.slice(2))}</li>`;
    } else { closeList(); html += `<p>${bold(line)}</p>`; }
  }
  closeList();
  return html;
}

// ---------- Helpers ----------
function showNotes(text) {
  $("notesOutput").innerHTML = renderNotes(text);
  $("notesOutput").dataset.raw = text; // keep original text for Copy/Download
  $("resultCard").hidden = false;
  $("resultCard").scrollIntoView({ behavior: "smooth" });
}

async function copyText(text, button) {
  try {
    await navigator.clipboard.writeText(text);
    const old = button.textContent;
    button.textContent = "✅ Copied!";
    setTimeout(() => (button.textContent = old), 1500);
  } catch (e) {
    alert("Copy failed. Please select the text and press Ctrl+C.");
  }
}

// ---------- Button actions ----------
$("generateBtn").addEventListener("click", () => {
  const topic = $("topic").value.trim();
  const material = $("material").value.trim();
  if (!topic || !material) {
    alert("Please enter both a topic and study material.");
    return;
  }
  $("promptOutput").value = buildPrompt(topic, material);
  $("promptCard").hidden = false;
  $("responseCard").hidden = false;
  $("promptCard").scrollIntoView({ behavior: "smooth" });
});

$("copyPromptBtn").addEventListener("click", (e) =>
  copyText($("promptOutput").value, e.target)
);

$("showNotesBtn").addEventListener("click", () => {
  const reply = $("aiResponse").value.trim();
  if (!reply) { alert("Please paste Claude's answer first."); return; }
  showNotes(reply);
});

$("copyNotesBtn").addEventListener("click", (e) =>
  copyText($("notesOutput").dataset.raw, e.target)
);

$("downloadBtn").addEventListener("click", () => {
  const text = $("notesOutput").dataset.raw;
  const blob = new Blob([text], { type: "text/plain" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = ($("topic").value.trim() || "study-notes") + ".txt";
  link.click();
  URL.revokeObjectURL(link.href);
});

$("sampleBtn").addEventListener("click", () => {
  $("topic").value = sampleTopic;
  $("material").value = sampleMaterial;
  $("promptOutput").value = buildPrompt(sampleTopic, sampleMaterial);
  $("promptCard").hidden = false;
  $("responseCard").hidden = false;
  showNotes(sampleNotes); // shows a ready demo result instantly
});

$("clearBtn").addEventListener("click", () => {
  ["topic", "material", "promptOutput", "aiResponse"].forEach((id) => ($(id).value = ""));
  ["promptCard", "responseCard", "resultCard"].forEach((id) => ($(id).hidden = true));
});
// =====================================================
// QUICK NOTES (works without AI, runs inside your browser)
// =====================================================

// Common words we ignore when finding important words
const stopWords = [
  "the", "and", "are", "for", "with", "that", "this", "from", "their", "they",
  "them", "these", "those", "into", "which", "also", "called", "have", "has",
  "was", "were", "been", "being", "can", "will", "its", "using", "used", "use",
  "such", "than", "then", "when", "what", "where", "while", "about", "other"
];

// Mixes up a list randomly (used for MCQ options)
function shuffle(list) {
  return [...list].sort(() => Math.random() - 0.5);
}

function quickNotes(topic, material) {
  // 1. Clean the text and split it into sentences
  const clean = material.replace(/\s+/g, " ").trim();
  const sentences = (clean.match(/[^.!?]+[.!?]*/g) || [])
    .map((s) => s.trim())
    .filter((s) => s.length > 20);

  if (sentences.length === 0) return null;

  // 2. Count how often each important word appears
  const allWords = clean.toLowerCase().match(/[a-z]{4,}/g) || [];
  const freq = {};
  allWords.forEach((w) => {
    if (!stopWords.includes(w)) freq[w] = (freq[w] || 0) + 1;
  });

  // 3. Give each sentence a score (more important words = higher score)
  const scored = sentences.map((s, i) => {
    const ws = s.toLowerCase().match(/[a-z]{4,}/g) || [];
    let score = 0;
    ws.forEach((w) => (score += freq[w] || 0));
    return { text: s, index: i, score: score };
  });

  // 4. Pick the top 5 sentences as Key Points (keep original order)
  const topSentences = [...scored]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .sort((a, b) => a.index - b.index);

  // 5. Build simple notes and summary
  const simpleNotes = sentences.slice(0, 8).map((s) => "- " + s).join("\n");
  const summary = sentences.slice(0, 3).join(" ");
  const keyPoints = topSentences.map((s) => "- " + s.text).join("\n");

  // 6. Build fill-in-the-blank MCQs
  const keyWordList = Object.keys(freq);
  let mcqs = "";
  let questionNumber = 1;

  for (const item of topSentences.slice(0, 3)) {
    const candidates = (item.text.toLowerCase().match(/[a-z]{5,}/g) || [])
      .filter((w) => !stopWords.includes(w));
    if (candidates.length === 0) continue;

    // Choose the most important word in the sentence as the answer
    candidates.sort((a, b) => (freq[b] || 0) - (freq[a] || 0) || b.length - a.length);
    const answer = candidates[0];

    // Pick 3 wrong options from other words in the material
    const wrong = shuffle(keyWordList.filter((w) => w !== answer && w.length >= 5)).slice(0, 3);
    if (wrong.length < 3) continue;

    const blanked = item.text.replace(new RegExp("\\b" + answer + "\\b", "i"), "_____");
    const options = shuffle([answer, ...wrong]);
    const letters = ["A", "B", "C", "D"];
    const optionText = options.map((o, i) => letters[i] + ") " + o).join("  ");
    const correctLetter = letters[options.indexOf(answer)];

    mcqs += questionNumber + ". Fill in the blank: " + blanked + "\n";
    mcqs += "- " + optionText + "\n";
    mcqs += "- **Answer: " + correctLetter + ") " + answer + "**\n\n";
    questionNumber++;
  }

  if (!mcqs) mcqs = "Not enough material to make MCQs. Paste a longer text.\n";

  // 7. Exam questions from simple templates
  const exam =
    "1. Define " + topic + ".\n" +
    "2. Explain " + topic + " in your own words.\n" +
    "3. Write a short note on " + topic + ".\n" +
    "4. List the key points of " + topic + ".\n" +
    "5. Why is " + topic + " important?";

  // 8. Put everything together
  return (
    "# " + topic + "\n\n" +
    "## Simple Notes\n" + simpleNotes + "\n\n" +
    "## Summary\n" + summary + "\n\n" +
    "## Key Points\n" + keyPoints + "\n\n" +
    "## MCQs\n" + mcqs + "\n" +
    "## Important Exam Questions\n" + exam
  );
}

// When the Quick Notes button is clicked
$("quickBtn").addEventListener("click", () => {
  const topic = $("topic").value.trim();
  const material = $("material").value.trim();

  if (!topic || !material) {
    alert("Please enter both a topic and study material.");
    return;
  }

  const notes = quickNotes(topic, material);
  if (!notes) {
    alert("Your material is too short. Please paste a few full sentences.");
    return;
  }
  showNotes(notes);
});