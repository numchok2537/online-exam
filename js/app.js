const STORAGE_KEY = "onlineExam.session";

let subjects = [];
let state = null; // active exam session state
let timerHandle = null;
let tabSwitchCount = 0;

const el = (id) => document.getElementById(id);

function showScreen(name) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  el(`screen-${name}`).classList.add("active");
}

async function loadJson(path) {
  const res = await fetch(path);
  return res.json();
}

function saveSession() {
  if (!state) return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function clearSession() {
  localStorage.removeItem(STORAGE_KEY);
}

function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

/* ---------------- login ---------------- */

function getUrlSubjectId() {
  return new URLSearchParams(window.location.search).get("subject");
}

function initLogin() {
  el("login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const student = {
      name: el("f-name").value.trim(),
      className: el("f-class").value.trim(),
      number: el("f-number").value.trim(),
    };
    if (!student.name || !student.className || !student.number) return;
    sessionStorage.setItem("student", JSON.stringify(student));
    const urlSubjectId = getUrlSubjectId();
    const direct = urlSubjectId && subjects.find((s) => s.id === urlSubjectId && s._questionCount > 0);
    if (direct) {
      startInstructions(direct);
      return;
    }
    renderSubjectList();
    showScreen("subject");
  });
}

/* ---------------- subject select ---------------- */

function renderSubjectList() {
  const list = el("subject-list");
  list.innerHTML = "";
  subjects.forEach((subj) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "subject-card";
    const ready = subj._questionCount > 0;
    if (!ready) card.disabled = true;
    card.innerHTML = `
      <h3>${escapeHtml(subj.name)}</h3>
      <p class="muted">${escapeHtml(subj.topic || "")}</p>
      <p class="subject-meta">${ready ? `${subj._questionCount} ข้อ · ${subj.timeLimitMinutes} นาที` : "ยังไม่เปิดสอบ"}</p>
    `;
    if (ready) card.addEventListener("click", () => startInstructions(subj));
    list.appendChild(card);
  });
}

function escapeHtml(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/* ---------------- instructions ---------------- */

let pendingSubject = null;

function startInstructions(subj) {
  pendingSubject = subj;
  const student = JSON.parse(sessionStorage.getItem("student"));
  el("inst-subject-name").textContent = subj.name;
  el("inst-topic").textContent = subj.topic || "";
  el("inst-count").textContent = subj._questionCount;
  el("inst-time").textContent = subj.timeLimitMinutes;
  el("inst-student").textContent = `${student.name}  ชั้น ${student.className}  เลขที่ ${student.number}`;
  showScreen("instructions");
}

function initInstructions() {
  el("btn-start-exam").addEventListener("click", () => {
    beginExam(pendingSubject);
  });
  el("btn-back-subject").addEventListener("click", () => showScreen("subject"));
}

/* ---------------- exam ---------------- */

async function beginExam(subj) {
  const questions = await loadJson(subj.file);
  const student = JSON.parse(sessionStorage.getItem("student"));
  const now = Date.now();
  state = {
    student,
    subjectId: subj.id,
    subjectName: subj.name,
    passPercent: subj.passPercent,
    maxPoints: subj.maxPoints,
    questions,
    answers: {},
    flagged: {},
    currentIndex: 0,
    startTime: now,
    endTime: now + subj.timeLimitMinutes * 60 * 1000,
  };
  tabSwitchCount = 0;
  saveSession();
  renderExam();
  startTimer();
  showScreen("exam");
}

function resumeExam() {
  const saved = loadSession();
  if (!saved) return false;
  if (Date.now() >= saved.endTime) {
    clearSession();
    return false;
  }
  state = saved;
  renderExam();
  startTimer();
  showScreen("exam");
  return true;
}

function startTimer() {
  clearInterval(timerHandle);
  updateTimerDisplay();
  timerHandle = setInterval(() => {
    updateTimerDisplay();
    if (Date.now() >= state.endTime) {
      clearInterval(timerHandle);
      alert("หมดเวลาทำข้อสอบ ระบบจะส่งคำตอบให้อัตโนมัติ");
      submitExam(true);
    }
  }, 1000);
}

function updateTimerDisplay() {
  const remainingMs = Math.max(0, state.endTime - Date.now());
  const totalSec = Math.floor(remainingMs / 1000);
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  const timerEl = el("exam-timer");
  timerEl.textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  timerEl.classList.toggle("timer-low", totalSec <= 300);
}

function currentQuestion() {
  return state.questions[state.currentIndex];
}

function renderExam() {
  el("exam-subject-name").textContent = state.subjectName;
  renderQuestion();
  renderStatusGrid();
}

function renderQuestion() {
  const q = currentQuestion();
  el("exam-progress").textContent = `ข้อที่ ${state.currentIndex + 1} จาก ${state.questions.length}`;
  el("exam-question").textContent = q.question;
  const labels = ["ก", "ข", "ค", "ง"];
  const choicesEl = el("exam-choices");
  choicesEl.innerHTML = "";
  q.choices.forEach((choice, i) => {
    const selected = state.answers[q.id] === i;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "choice-btn" + (selected ? " selected" : "");
    btn.innerHTML = `<span class="choice-label">${labels[i]}</span><span>${escapeHtml(choice)}</span>`;
    btn.addEventListener("click", () => {
      state.answers[q.id] = i;
      saveSession();
      renderQuestion();
      renderStatusGrid();
    });
    choicesEl.appendChild(btn);
  });

  const flagBtn = el("btn-flag");
  const isFlagged = !!state.flagged[q.id];
  flagBtn.classList.toggle("active", isFlagged);
  flagBtn.textContent = isFlagged ? "★ ทำเครื่องหมายไว้แล้ว" : "☆ ทำเครื่องหมายข้อนี้ (ยังไม่แน่ใจ)";

  el("btn-prev").disabled = state.currentIndex === 0;
  el("btn-next").hidden = state.currentIndex === state.questions.length - 1;
  el("btn-submit").hidden = state.currentIndex !== state.questions.length - 1;
}

function renderStatusGrid() {
  const grid = el("status-grid");
  grid.innerHTML = "";
  state.questions.forEach((q, i) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "status-btn";
    if (i === state.currentIndex) btn.classList.add("current");
    if (state.answers[q.id] !== undefined) btn.classList.add("answered");
    if (state.flagged[q.id]) btn.classList.add("flagged");
    btn.textContent = i + 1;
    btn.addEventListener("click", () => {
      state.currentIndex = i;
      saveSession();
      renderQuestion();
      renderStatusGrid();
    });
    grid.appendChild(btn);
  });
}

function initExam() {
  el("btn-prev").addEventListener("click", () => {
    state.currentIndex = Math.max(0, state.currentIndex - 1);
    saveSession();
    renderQuestion();
    renderStatusGrid();
  });
  el("btn-next").addEventListener("click", () => {
    state.currentIndex = Math.min(state.questions.length - 1, state.currentIndex + 1);
    saveSession();
    renderQuestion();
    renderStatusGrid();
  });
  el("btn-flag").addEventListener("click", () => {
    const q = currentQuestion();
    state.flagged[q.id] = !state.flagged[q.id];
    saveSession();
    renderQuestion();
    renderStatusGrid();
  });
  el("btn-submit").addEventListener("click", () => openConfirmSubmit());

  el("confirm-cancel").addEventListener("click", () => el("confirm-modal").close());
  el("confirm-ok").addEventListener("click", () => {
    el("confirm-modal").close();
    submitExam(false);
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden && state && !state.submitted) tabSwitchCount += 1;
  });

  window.addEventListener("beforeunload", (e) => {
    if (state && !state.submitted) {
      e.preventDefault();
      e.returnValue = "";
    }
  });
}

function openConfirmSubmit() {
  const unanswered = state.questions.filter((q) => state.answers[q.id] === undefined).length;
  el("confirm-text").textContent =
    unanswered > 0
      ? `ยังไม่ได้ตอบ ${unanswered} ข้อ ต้องการส่งข้อสอบเลยหรือไม่?`
      : "ตอบครบทุกข้อแล้ว ต้องการส่งข้อสอบหรือไม่?";
  el("confirm-modal").showModal();
}

async function submitExam(auto) {
  clearInterval(timerHandle);
  state.submitted = true;
  let score = 0;
  state.questions.forEach((q) => {
    if (state.answers[q.id] === q.answer) score += 1;
  });
  const total = state.questions.length;
  const percentage = Math.round((score / total) * 1000) / 10;
  const passed = percentage >= state.passPercent;
  const durationMinutes = Math.round((Date.now() - state.startTime) / 60000);
  const flaggedCount = Object.values(state.flagged).filter(Boolean).length;
  const maxPoints = state.maxPoints || total;
  const convertedScore = Math.round((score / total) * maxPoints * 10) / 10;

  const payload = {
    timestamp: new Date().toISOString(),
    name: state.student.name,
    className: state.student.className,
    number: state.student.number,
    subjectId: state.subjectId,
    subjectName: state.subjectName,
    score,
    total,
    maxPoints,
    convertedScore,
    percentage,
    passed,
    flaggedCount,
    tabSwitchCount,
    durationMinutes,
    autoSubmitted: auto,
  };

  clearSession();

  el("result-score").textContent = `${score} / ${total} ข้อ  (${convertedScore} / ${maxPoints} คะแนน)`;
  el("result-percentage").textContent = `${percentage}%`;
  el("result-status").textContent = passed ? "ผ่าน" : "ไม่ผ่าน";
  el("result-status").className = passed ? "pass" : "fail";
  el("result-meta").textContent = `${state.student.name} · ${state.subjectName} · ใช้เวลา ${durationMinutes} นาที`;

  showScreen("results");

  const sendResult = await sendResultToSheet(payload);
  el("result-sync-note").textContent = sendResult.sent
    ? "ส่งผลเข้าระบบของครูเรียบร้อยแล้ว"
    : "ยังไม่ได้ตั้งค่าส่งผลอัตโนมัติ — กดปุ่มด้านล่างเพื่อดาวน์โหลดผลสอบเก็บไว้";

  el("btn-download-result").onclick = () => downloadResultCsv(payload);
  el("btn-another-subject").onclick = () => {
    renderSubjectList();
    showScreen("subject");
  };
}

/* ---------------- init ---------------- */

async function init() {
  subjects = await loadJson("data/subjects.json");
  for (const subj of subjects) {
    const questions = await loadJson(subj.file);
    subj._questionCount = questions.length;
  }
  initLogin();
  initInstructions();
  initExam();

  if (resumeExam()) return;
  showScreen("login");
}

init();
