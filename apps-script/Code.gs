function doPost(e) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("ผลสอบ") || ss.insertSheet("ผลสอบ");

  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "เวลาที่บันทึก",
      "เวลาที่ส่ง (จากเครื่องนักเรียน)",
      "ชื่อ-สกุล",
      "ชั้น",
      "เลขที่",
      "วิชา",
      "คะแนน",
      "เต็ม",
      "ร้อยละ",
      "ผลการสอบ",
      "จำนวนข้อที่ทำเครื่องหมาย",
      "สลับแท็บ (ครั้ง)",
      "ใช้เวลา (นาที)",
      "ส่งอัตโนมัติเมื่อหมดเวลา",
    ]);
  }

  var data = JSON.parse(e.postData.contents);
  sheet.appendRow([
    new Date(),
    data.timestamp,
    data.name,
    data.className,
    data.number,
    data.subjectName,
    data.score,
    data.total,
    data.percentage,
    data.passed ? "ผ่าน" : "ไม่ผ่าน",
    data.flaggedCount,
    data.tabSwitchCount,
    data.durationMinutes,
    data.autoSubmitted ? "ใช่" : "ไม่",
  ]);

  return ContentService.createTextOutput(JSON.stringify({ status: "ok" })).setMimeType(
    ContentService.MimeType.JSON
  );
}
