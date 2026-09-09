// วางลิงก์ Web App ของ Google Apps Script ที่นี่ หลัง deploy แล้ว (ดูวิธีทำใน apps-script/README.md)
// ถ้าปล่อยว่างไว้ ระบบจะยังทำข้อสอบได้ปกติ แค่จะไม่ส่งผลเข้า Google Sheet อัตโนมัติ
// (นักเรียนจะดาวน์โหลดผลเป็นไฟล์ CSV แทนได้จากหน้าแสดงผลคะแนน)
const CONFIG = {
  SHEET_WEBHOOK_URL: "https://script.google.com/macros/s/AKfycbysIdfAHtoy8qtrq6MsJ-BR5217sazxmKDgPNXa8Ie4YURktqR082IOm-42CszseGtjvQ/exec",
};
