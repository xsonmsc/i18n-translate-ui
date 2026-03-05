const fileInput = document.getElementById("fileInput");
const fileMeta = document.getElementById("fileMeta");
const preview = document.getElementById("preview");
const output = document.getElementById("output");
const translateBtn = document.getElementById("translateBtn");
const languageSelect = document.getElementById("languageSelect");
const sourceSelect = document.getElementById("sourceSelect");
const protectedTermsInput = document.getElementById("protectedTerms");
const status = document.getElementById("status");
const progressBar = document.getElementById("progressBar");
const progressLabel = document.getElementById("progressLabel");
const progressValue = document.getElementById("progressValue");
const ollamaStatus = document.getElementById("ollamaStatus");
const ollamaModel = document.getElementById("ollamaModel");
const ollamaCompute = document.getElementById("ollamaCompute");
const stats = document.getElementById("stats");
const warmupBtn = document.getElementById("warmupBtn");

let currentJson = null;
let progressPercent = 0;
let progressPoll = null;
let healthPoll = null;

function setStatus(message, tone = "info") {
  status.textContent = message;
  status.className =
    "mt-3 text-xs " +
    (tone === "error"
      ? "text-rose-400"
      : tone === "success"
      ? "text-emerald-300"
      : "text-slate-400");
}

function setOllamaStatus(message, ok) {
  ollamaStatus.textContent = message;
  ollamaStatus.className = "mt-1 text-sm " + (ok ? "text-emerald-300" : "text-rose-400");
}

function formatJson(value) {
  return JSON.stringify(value, null, 2);
}

function setProgress(percent, label) {
  const safe = Math.max(0, Math.min(100, percent));
  progressPercent = safe;
  progressBar.style.width = `${safe}%`;
  progressValue.textContent = `${Math.round(safe)}%`;
  if (label) {
    progressLabel.textContent = label;
  }
}

function startProgress() {
  setProgress(1, "Starting");
}

function completeProgress(label) {
  setProgress(100, label || "Completed");
  setTimeout(() => {
    setProgress(0, "Idle");
  }, 2000);
}

function failProgress(label) {
  setProgress(100, label || "Error");
  progressBar.classList.remove("bg-emerald-400");
  progressBar.classList.add("bg-rose-400");
  setTimeout(() => {
    progressBar.classList.remove("bg-rose-400");
    progressBar.classList.add("bg-emerald-400");
    setProgress(0, "Idle");
  }, 2000);
}

async function loadHealth() {
  try {
    const res = await fetch("/api/health");
    const data = await res.json();
    if (data.model) ollamaModel.textContent = data.model;
    if (data.compute) ollamaCompute.textContent = data.compute;
    if (data.ok) {
      setOllamaStatus("Ollama ready", true);
    } else {
      setOllamaStatus(data.error || "Ollama not reachable", false);
    }
  } catch (err) {
    setOllamaStatus("Ollama not reachable", false);
  }
}

function renderStats(progress) {
  if (!progress) {
    stats.innerHTML = "";
    return;
  }
  const rows = [];
  if (progress.totalStrings != null) {
    rows.push(
      `<div>Total strings: <span class="text-slate-300">${progress.totalStrings}</span></div>`,
    );
  }
  if (progress.translationSeconds != null) {
    rows.push(
      `<div>Translation time: <span class="text-slate-300">${progress.translationSeconds}s</span></div>`,
    );
  }
  if (progress.verificationSeconds != null) {
    rows.push(
      `<div>Verification time: <span class="text-slate-300">${progress.verificationSeconds}s</span></div>`,
    );
  }
  if (progress.startedAt && progress.finishedAt) {
    const total = Math.round((progress.finishedAt - progress.startedAt) / 1000);
    rows.push(
      `<div>Total time: <span class="text-slate-300">${total}s</span></div>`,
    );
  }
  stats.innerHTML = rows.join("");
}

async function pollProgress() {
  try {
    const res = await fetch("/api/progress");
    const data = await res.json();
    if (!data.ok) return;
    const p = data.progress;
    if (p?.phase) {
      const eta = p.etaSeconds != null ? ` | ETA: ${p.etaSeconds}s` : "";
      setProgress(
        p.percent ?? 0,
        `${p.phase} | Completed ${p.percent ?? 0}%${eta}`,
      );
    }
    renderStats(p);
  } catch (err) {
    // ignore
  }
}

function startProgressPolling() {
  clearInterval(progressPoll);
  progressPoll = setInterval(pollProgress, 1000);
}

function stopProgressPolling() {
  clearInterval(progressPoll);
  progressPoll = null;
}

function startHealthPolling() {
  clearInterval(healthPoll);
  healthPoll = setInterval(loadHealth, 4000);
}

function stopHealthPolling() {
  clearInterval(healthPoll);
  healthPoll = null;
}

fileInput.addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) {
    fileMeta.textContent = "No file selected.";
    preview.textContent = "{}";
    currentJson = null;
    return;
  }
  fileMeta.textContent = `${file.name} • ${(file.size / 1024).toFixed(1)} KB`;
  try {
    const text = await file.text();
    const parsed = JSON.parse(text);
    currentJson = parsed;
    preview.textContent = formatJson(parsed);
    output.textContent = "{}";
    setStatus("File loaded.");
  } catch (err) {
    currentJson = null;
    preview.textContent = "{}";
    output.textContent = "{}";
    setStatus("Invalid JSON file.", "error");
  }
});

translateBtn.addEventListener("click", async () => {
  if (!currentJson) {
    setStatus("Select a JSON file first.", "error");
    return;
  }
  translateBtn.disabled = true;
  setStatus("Translating...");
  startProgress();
  startProgressPolling();
  startHealthPolling();

  try {
    const res = await fetch("/api/translate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        json: currentJson,
        target: languageSelect.value,
        source: sourceSelect.value,
        protectedTerms: protectedTermsInput.value
      })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || "Translation failed.");
    }
    output.textContent = formatJson(data.translated);
    downloadJson(data.translated, languageSelect.value);
    setStatus("Translation completed. File downloaded.", "success");
    completeProgress("Completed");
  } catch (err) {
    setStatus(err.message || "Translation failed.", "error");
    failProgress("Error");
  } finally {
    translateBtn.disabled = false;
    await pollProgress();
    stopProgressPolling();
    stopHealthPolling();
    loadHealth();
  }
});

warmupBtn.addEventListener("click", async () => {
  warmupBtn.disabled = true;
  setStatus("Warming up model...");
  startHealthPolling();
  try {
    const res = await fetch("/api/warmup", { method: "POST" });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      throw new Error(data.error || "Warmup failed.");
    }
    await loadHealth();
    setStatus("Warmup completed. Check compute status.", "success");
  } catch (err) {
    setStatus(err.message || "Warmup failed.", "error");
  } finally {
    warmupBtn.disabled = false;
    stopHealthPolling();
  }
});

function downloadJson(payload, lang) {
  const blob = new Blob([formatJson(payload)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `translation-${lang}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

loadHealth();
