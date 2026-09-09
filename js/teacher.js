const REFRESH_MS = 6000;
const el = (id) => document.getElementById(id);

function fmtNum(n, digits) {
  if (n === "" || n === null || n === undefined || Number.isNaN(Number(n))) return "-";
  return Number(n).toFixed(digits == null ? 1 : digits);
}

function average(arr) {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + Number(b || 0), 0) / arr.length;
}

async function fetchResults() {
  const res = await fetch(CONFIG.SHEET_WEBHOOK_URL, { cache: "no-store" });
  const data = await res.json();
  return data.results || [];
}

function renderSummaries(results) {
  const bySubject = {};
  results.forEach((r) => {
    if (!bySubject[r.subjectName]) bySubject[r.subjectName] = [];
    bySubject[r.subjectName].push(r);
  });

  const grid = el("subject-summaries");
  grid.innerHTML = "";
  Object.keys(bySubject).forEach((subjectName) => {
    const rows = bySubject[subjectName];
    const count = rows.length;
    const avgScore = average(rows.map((r) => r.score));
    const avgTotal = rows[0].total;
    const avgConverted = average(rows.map((r) => r.convertedScore));
    const maxPoints = rows[0].maxPoints;
    const avgPercent = average(rows.map((r) => r.percentage));
    const passCount = rows.filter((r) => r.status === "ผ่าน").length;
    const passRate = count ? (passCount / count) * 100 : 0;

    const card = document.createElement("div");
    card.className = "card summary-card";
    card.innerHTML = `
      <h3>${escapeHtml(subjectName)}</h3>
      <div class="stat-row"><span>จำนวนผู้เข้าสอบ</span><b>${count}</b></div>
      <div class="stat-row"><span>คะแนนเฉลี่ย (ข้อ)</span><b>${fmtNum(avgScore)} / ${avgTotal}</b></div>
      <div class="stat-row"><span>คะแนนเฉลี่ย (แปลง)</span><b>${fmtNum(avgConverted)} / ${maxPoints}</b></div>
      <div class="stat-row"><span>ร้อยละเฉลี่ย</span><b>${fmtNum(avgPercent)}%</b></div>
      <div class="stat-row"><span>อัตราผ่าน</span><b>${passCount}/${count} (${fmtNum(passRate)}%)</b></div>
    `;
    grid.appendChild(card);
  });
}

function escapeHtml(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function renderTable(results) {
  const sorted = [...results].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  const tbody = el("results-tbody");
  tbody.innerHTML = sorted
    .map(
      (r) => `
      <tr class="${r.status === "ผ่าน" ? "row-pass" : "row-fail"}">
        <td>${escapeHtml(formatTime(r.timestamp))}</td>
        <td>${escapeHtml(r.name)}</td>
        <td>${escapeHtml(r.className)}</td>
        <td>${escapeHtml(r.number)}</td>
        <td>${escapeHtml(r.subjectName)}</td>
        <td class="num">${r.score} / ${r.total}</td>
        <td class="num">${r.convertedScore} / ${r.maxPoints}</td>
        <td class="num">${r.percentage}%</td>
        <td>${escapeHtml(r.status)}</td>
        <td class="num">${r.tabSwitchCount}</td>
        <td class="num">${r.durationMinutes} นาที</td>
      </tr>`
    )
    .join("");
}

function formatTime(iso) {
  try {
    return new Date(iso).toLocaleString("th-TH", { dateStyle: "short", timeStyle: "medium" });
  } catch (e) {
    return iso;
  }
}

async function refresh() {
  try {
    const results = await fetchResults();
    renderSummaries(results);
    renderTable(results);
    el("last-updated").textContent = "อัปเดตล่าสุด " + new Date().toLocaleTimeString("th-TH");
  } catch (e) {
    el("last-updated").textContent = "โหลดข้อมูลไม่สำเร็จ: " + e.message;
  }
}

function init() {
  if (!CONFIG.SHEET_WEBHOOK_URL || !CONFIG.SHEET_WEBHOOK_URL.trim()) {
    el("not-configured").hidden = false;
    return;
  }
  el("dashboard").hidden = false;
  el("btn-refresh").addEventListener("click", refresh);
  refresh();
  setInterval(refresh, REFRESH_MS);
}

init();
