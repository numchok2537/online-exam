function sheetWebhookConfigured() {
  return Boolean(CONFIG.SHEET_WEBHOOK_URL && CONFIG.SHEET_WEBHOOK_URL.trim());
}

async function sendResultToSheet(payload) {
  if (!sheetWebhookConfigured()) return { sent: false, reason: "not-configured" };
  try {
    await fetch(CONFIG.SHEET_WEBHOOK_URL, {
      method: "POST",
      mode: "no-cors",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
    });
    return { sent: true };
  } catch (e) {
    return { sent: false, reason: e.message };
  }
}

function resultToCsvRow(payload) {
  const cols = [
    payload.timestamp,
    payload.name,
    payload.className,
    payload.number,
    payload.subjectName,
    payload.score,
    payload.total,
    payload.percentage,
    payload.passed ? "ผ่าน" : "ไม่ผ่าน",
    payload.flaggedCount,
    payload.tabSwitchCount,
    payload.durationMinutes,
  ];
  return cols.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",");
}

function downloadResultCsv(payload) {
  const header =
    "เวลาที่ส่ง,ชื่อ-สกุล,ชั้น,เลขที่,วิชา,คะแนน,เต็ม,ร้อยละ,ผลการสอบ,จำนวนข้อที่ทำเครื่องหมาย,สลับแท็บ(ครั้ง),ใช้เวลา(นาที)";
  const csv = "﻿" + header + "\n" + resultToCsvRow(payload) + "\n";
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ผลสอบ-${payload.subjectId}-${payload.name}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
