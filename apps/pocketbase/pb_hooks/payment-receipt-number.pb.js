/// <reference path="../pb_data/types.d.ts" />
onRecordCreate((e) => {
  // Auto-generate receipt number in format: RCP-YYYYMMDD-XXXXX
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const dateStr = year + month + day;
  
  // Generate random 5-digit number
  const randomNum = String(Math.floor(Math.random() * 100000)).padStart(5, '0');
  
  const receiptNumber = 'RCP-' + dateStr + '-' + randomNum;
  e.record.set('receiptNumber', receiptNumber);
  
  e.next();
}, "payments");