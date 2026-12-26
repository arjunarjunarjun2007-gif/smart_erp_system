/**
 * Shared Canonical Institutional Fee Rules & Calculations
 * Single source of truth for:
 * - 7.5% Government School Reservation Scheme (Tuition/Campus fees sponsored, Placement Fee remains payable)
 * - First Graduate Tuition Reduction (reduces ₹25,000 from Tuition fee)
 * - Institutional Bill Number generation & online transaction method detection
 */

const FIRST_GRADUATE_TUITION_DISCOUNT = 25000;
const PLACEMENT_FEE_DEFAULT = 6000;
const PLACEMENT_FEE_MQ = 8000;

function normalizeFeeCategory(rawCategory = 'Tuition fee') {
  const s = String(rawCategory || '').trim().toLowerCase();
  if (!s) return 'Tuition fee';
  if (s === 'tuition' || s === 'tuition fee') return 'Tuition fee';
  if (s === 'bus' || s === 'bus fee' || s === 'transportation' || s === 'transport fee') return 'Bus fee';
  if (s === 'hostel' || s === 'hostel fee') return 'Hostel fee';
  if (s === 'placement' || s === 'placement fee' || s === 'library') return 'Placement fee';
  if (s === 'exam' || s === 'semester exam fee' || s === 'examination fee') return 'Semester exam fee';
  if (s === 'other' || s === 'other fees') return 'Other fees';
  return rawCategory;
}

function isStudent75Quota(student) {
  return Boolean(student && (student.admissionQuota === '7.5' || student.isFeeExempted === true));
}

/**
 * 7.5% Govt Reservation waives Tuition/Bus/Hostel/Exam/Other,
 * EXCEPT Placement fee — 7.5 students MUST pay the Placement fee.
 */
function isWaivedForStudent(student, feeCategory) {
  if (!isStudent75Quota(student)) return false;
  return normalizeFeeCategory(feeCategory) !== 'Placement fee';
}

/**
 * Compute originalAmount, concessionAmount, concessionLabel, isWaived, waiverReason, and net finalAmount.
 */
function calculateNetFeeAmount({ baseAmount = 0, feeCategory = 'Tuition fee', student = null }) {
  const canonicalCategory = normalizeFeeCategory(feeCategory);
  const gross = Math.max(0, Number(baseAmount || 0));

  if (isWaivedForStudent(student, canonicalCategory)) {
    return {
      feeCategory: canonicalCategory,
      originalAmount: gross,
      concessionAmount: gross,
      concessionLabel: '7.5% Govt Reservation Waiver (Placement Fee Remains Payable)',
      isWaived: true,
      waiverReason: '7.5% Government School Reservation Scheme (Academic/Campus Fees Sponsored; Placement Fee Payable)',
      finalAmount: 0
    };
  }

  if (Boolean(student?.isFirstGraduate) && canonicalCategory === 'Tuition fee') {
    const discount = Math.min(FIRST_GRADUATE_TUITION_DISCOUNT, gross);
    const net = Math.max(0, gross - discount);
    return {
      feeCategory: canonicalCategory,
      originalAmount: gross,
      concessionAmount: discount,
      concessionLabel: `First Graduate Tuition Reduction (-₹${discount.toLocaleString('en-IN')})`,
      isWaived: false,
      waiverReason: '',
      finalAmount: net
    };
  }

  return {
    feeCategory: canonicalCategory,
    originalAmount: gross,
    concessionAmount: 0,
    concessionLabel: '',
    isWaived: false,
    waiverReason: '',
    finalAmount: gross
  };
}

let billSeqCounter = 1;
function generateBillNo(seedNumber = null) {
  const year = new Date().getFullYear();
  if (seedNumber !== null && seedNumber !== undefined) {
    return `BILL-${year}-${String(seedNumber).padStart(4, '0')}`;
  }
  billSeqCounter += 1;
  const rand = Math.floor(100000 + Math.random() * 900000);
  return `BILL-${year}-${rand}`;
}

function isOnlinePaymentMethod(method = '') {
  return /online|upi|card|net\s*banking/i.test(String(method || ''));
}

module.exports = {
  FIRST_GRADUATE_TUITION_DISCOUNT,
  PLACEMENT_FEE_DEFAULT,
  PLACEMENT_FEE_MQ,
  normalizeFeeCategory,
  isStudent75Quota,
  isWaivedForStudent,
  calculateNetFeeAmount,
  generateBillNo,
  isOnlinePaymentMethod
};
