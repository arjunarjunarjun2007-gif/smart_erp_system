/**
 * Zero-dependency PDF Receipt Builder (ISO 32000-1 / PDF 1.4 compliant)
 * Generates crisp institutional Fee Payment Receipts as valid binary PDF buffers.
 */

function escapePdfText(text) {
  return String(text ?? '')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function generateFeeReceiptPdf({
  institutionName = 'EDUSMART UNIVERSITY & COLLEGE OF ENGINEERING',
  billNo = '',
  receiptNo = 'REC-2026-000000',
  transactionId = 'TXN-VERIFIED',
  paymentDate = new Date(),
  paymentMethod = 'Online (UPI)',
  studentName = 'Student',
  registerNumber = 'STU0000',
  department = 'Department',
  academicYear = '2025-2026',
  semester = '',
  feeTitle = 'Academic Tuition Fee',
  feeCategory = 'Tuition fee',
  originalAmount = null,
  concessionAmount = 0,
  concessionLabel = '',
  totalAmount = 0,
  paidAmount = 0,
  thisPaymentAmount = 0,
  pendingAmount = 0,
  status = 'Paid',
  isWaived = false,
  notes = ''
}) {
  const fmtCurrency = (num) => `INR ${Number(num || 0).toLocaleString('en-IN')}`;
  const fmtDate = (d) => {
    const dt = d ? new Date(d) : new Date();
    return Number.isNaN(dt.getTime()) ? String(d || '') : dt.toISOString().split('T')[0];
  };

  const lines = [];
  const text = (x, y, size, font, str) => {
    lines.push(`BT /${font} ${size} Tf ${x} ${y} Td (${escapePdfText(str)}) Tj ET`);
  };
  const rect = (x, y, w, h, fillRgb = null, strokeRgb = '0.82 0.85 0.90') => {
    if (fillRgb) {
      lines.push(`${fillRgb} rg ${x} ${y} ${w} ${h} re f`);
    }
    if (strokeRgb) {
      lines.push(`${strokeRgb} RG 0.8 w ${x} ${y} ${w} ${h} re S`);
    }
  };
  const hLine = (x1, x2, y, rgb = '0.86 0.88 0.92') => {
    lines.push(`${rgb} RG 0.7 w ${x1} ${y} m ${x2} ${y} l S`);
  };

  // Page dimensions: A4 Portrait 595 x 842
  // Outer card frame
  rect(36, 120, 523, 686, '1 1 1', '0.78 0.82 0.88');

  // Header band
  rect(36, 728, 523, 78, '0.07 0.14 0.28', null);
  lines.push('1 1 1 rg');
  text(54, 774, 15, 'F2', institutionName);
  lines.push('0.78 0.85 0.95 rg');
  text(54, 754, 10, 'F1', 'OFFICIAL STUDENT FEE PAYMENT RECEIPT & AUDIT SLIP');
  text(410, 774, 9, 'F1', 'BILL NO / RECEIPT NO');
  lines.push('1 1 1 rg');
  text(410, 758, 10, 'F2', `${billNo || receiptNo}`);
  text(410, 743, 9, 'F1', `REC: ${receiptNo}`);

  // Status banner
  const statusUpper = String(isWaived ? '100% GOVT SCHEME WAIVED' : status).toUpperCase();
  rect(54, 678, 487, 34, '0.93 0.98 0.95', '0.68 0.88 0.76');
  lines.push('0.06 0.45 0.26 rg');
  text(68, 691, 11, 'F2', `VERIFIED STATUS: ${statusUpper}`);
  lines.push('0.25 0.35 0.30 rg');
  text(340, 691, 10, 'F1', `Payment Date: ${fmtDate(paymentDate)}`);

  // Student Details Section
  lines.push('0.10 0.15 0.25 rg');
  text(54, 650, 11, 'F2', 'STUDENT DETAILS');
  hLine(54, 541, 642);

  lines.push('0.38 0.43 0.50 rg');
  text(54, 622, 9, 'F1', 'Student Name');
  text(310, 622, 9, 'F1', 'Register Number');
  text(54, 586, 9, 'F1', 'Department');
  text(310, 586, 9, 'F1', 'Academic Year & Semester');

  lines.push('0.07 0.10 0.18 rg');
  text(54, 606, 11, 'F2', studentName);
  text(310, 606, 11, 'F2', registerNumber);
  text(54, 570, 10, 'F2', department);
  text(310, 570, 10, 'F2', `${academicYear}  |  Semester ${semester || '-'}`);

  // Transaction Details Section
  lines.push('0.10 0.15 0.25 rg');
  text(54, 534, 11, 'F2', 'FEE & TRANSACTION BREAKDOWN');
  hLine(54, 541, 526);

  rect(54, 488, 487, 28, '0.96 0.97 0.99', '0.86 0.88 0.92');
  lines.push('0.22 0.28 0.36 rg');
  text(64, 498, 9, 'F2', 'DESCRIPTION');
  text(285, 498, 9, 'F2', 'CATEGORY');
  text(435, 498, 9, 'F2', 'AMOUNT');

  rect(54, 444, 487, 44, '1 1 1', '0.86 0.88 0.92');
  lines.push('0.07 0.10 0.18 rg');
  text(64, 464, 10, 'F2', String(feeTitle).slice(0, 38));
  lines.push('0.30 0.35 0.42 rg');
  text(285, 464, 10, 'F1', String(feeCategory).slice(0, 24));
  lines.push('0.07 0.10 0.18 rg');
  text(435, 464, 11, 'F2', fmtCurrency(thisPaymentAmount || paidAmount));

  // Financial Summary Box
  rect(54, 306, 487, 120, '0.98 0.98 0.99', '0.84 0.87 0.91');
  lines.push('0.30 0.35 0.42 rg');
  text(70, 404, 10, 'F1', 'Total Invoice Fee Amount:');
  text(70, 382, 10, 'F1', 'This Transaction Amount:');
  text(70, 360, 10, 'F1', 'Cumulative Amount Paid:');
  text(70, 338, 10, 'F2', 'Remaining Pending Balance:');
  text(70, 316, 9, 'F1', 'Transaction ID / Method:');

  lines.push('0.07 0.10 0.18 rg');
  text(390, 404, 10, 'F2', fmtCurrency(totalAmount));
  lines.push('0.06 0.45 0.26 rg');
  text(390, 382, 10, 'F2', fmtCurrency(thisPaymentAmount || paidAmount));
  text(390, 360, 10, 'F2', fmtCurrency(paidAmount));
  if (Number(pendingAmount) > 0) {
    lines.push('0.75 0.16 0.16 rg');
  } else {
    lines.push('0.06 0.45 0.26 rg');
  }
  text(390, 338, 11, 'F2', fmtCurrency(pendingAmount));

  lines.push('0.20 0.25 0.35 rg');
  text(230, 316, 9, 'F1', `${transactionId}  (${paymentMethod})`);

  if (Number(concessionAmount) > 0) {
    lines.push('0.06 0.45 0.26 rg');
    text(54, 288, 9, 'F2', `Concession (${concessionLabel || 'First Graduate / Scholarship'}): -${fmtCurrency(concessionAmount)} (Gross: ${fmtCurrency(originalAmount || (Number(totalAmount) + Number(concessionAmount)))})`);
  }
  if (notes) {
    lines.push('0.35 0.40 0.48 rg');
    text(54, 272, 9, 'F1', `Remarks: ${String(notes).slice(0, 75)}`);
  }

  // Verification Footer
  hLine(54, 541, 184);
  lines.push('0.35 0.40 0.48 rg');
  text(54, 162, 9, 'F2', 'Authorized Digital Fee Receipt - Smart College ERP System');
  text(54, 146, 8, 'F1', `Generated on ${new Date().toISOString()}. Valid without physical signature when verified by Receipt No ${receiptNo}.`);

  const contentStream = lines.join('\n') + '\n';
  const contentLen = Buffer.byteLength(contentStream, 'utf8');

  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>\nendobj\n',
    '4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n',
    `6 0 obj\n<< /Length ${contentLen} >>\nstream\n${contentStream}endstream\nendobj\n`
  ];

  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (const obj of objects) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += obj;
  }

  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}

module.exports = { generateFeeReceiptPdf };
