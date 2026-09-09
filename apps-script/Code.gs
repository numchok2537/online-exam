var SHEET_NAME = "ผลสอบ";
var HEADERS = [
  "เวลาที่บันทึก",
  "เวลาที่ส่ง (จากเครื่องนักเรียน)",
  "ชื่อ-สกุล",
  "ชั้น",
  "เลขที่",
  "วิชา",
  "คะแนน (ข้อ)",
  "เต็ม (ข้อ)",
  "คะแนน (แปลง)",
  "เต็ม (แปลง)",
  "ร้อยละ",
  "ผลการสอบ",
  "จำนวนข้อที่ทำเครื่องหมาย",
  "สลับแท็บ (ครั้ง)",
  "ใช้เวลา (นาที)",
  "ส่งอัตโนมัติเมื่อหมดเวลา",
];

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) sheet.appendRow(HEADERS);
  return sheet;
}

function doPost(e) {
  var sheet = getSheet_();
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
    data.convertedScore,
    data.maxPoints,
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

// ให้หน้าแดชบอร์ดของครูเรียกดูผลสอบทั้งหมดแบบเรียลไทม์
function doGet(e) {
  var sheet = getSheet_();
  var values = sheet.getDataRange().getValues();
  var rows = values.slice(1).map(function (r) {
    return {
      loggedAt: r[0],
      timestamp: r[1],
      name: r[2],
      className: r[3],
      number: r[4],
      subjectName: r[5],
      score: r[6],
      total: r[7],
      convertedScore: r[8],
      maxPoints: r[9],
      percentage: r[10],
      status: r[11],
      flaggedCount: r[12],
      tabSwitchCount: r[13],
      durationMinutes: r[14],
      autoSubmitted: r[15],
    };
  });
  return ContentService.createTextOutput(JSON.stringify({ results: rows })).setMimeType(
    ContentService.MimeType.JSON
  );
}
