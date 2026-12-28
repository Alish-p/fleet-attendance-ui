import { getStateCode } from 'src/utils/helper';
import { fCurrencyInWords } from 'src/utils/format-number';

import CORE_COLORS from 'src/theme/core/colors.json';
import PRIMARY_COLOR from 'src/theme/with-settings/primary-color.json';
import { TAX_RATE_META, ATTENDANCE_STATUS_MAP } from 'src/constants/billing';

// ----------------------------------------------------------------------

const DEFAULT_SAC_CODE = '996511';

export const PDF_COLORS = {
  ink: CORE_COLORS.grey[800],
  inkDark: CORE_COLORS.grey[900],
  textSecondary: CORE_COLORS.grey[600],
  textMuted: CORE_COLORS.grey[500],
  border: CORE_COLORS.grey[300],
  borderStrong: CORE_COLORS.grey[400],
  surface: CORE_COLORS.grey[100],
  surfaceAlt: CORE_COLORS.grey[200],
  white: CORE_COLORS.common.white,
  danger: CORE_COLORS.error.dark,
  dangerBg: '#FFF1EE',
  dangerBorder: '#FFC1AC',
  success: CORE_COLORS.success.dark,
  successBg: '#ECFDF3',
  successBorder: '#B7EBC6',
  warning: CORE_COLORS.warning.dark,
  warningBg: '#FFF8E6',
  warningBorder: '#FFE08A',
  info: CORE_COLORS.info.dark,
  infoBg: '#ECFAFD',
  infoBorder: '#A9E8F5',
};

export function getAccentPalette(tenant) {
  const themeKey = String(tenant?.theme || 'default').toLowerCase();
  const themed = themeKey === 'default' ? CORE_COLORS.primary : PRIMARY_COLOR[themeKey];
  const primary = themed || CORE_COLORS.primary;

  return {
    main: primary.main,
    dark: primary.dark,
    darker: primary.darker,
    tint: themeKey === 'default' ? '#EEF9F4' : '#F4F6F8',
    border: primary.light,
  };
}

export function formatMoney(value, { showSign = false } = {}) {
  const num = Number(value) || 0;
  const abs = Math.abs(num).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  if (num < 0) return `-₹${abs}`;
  if (showSign && num > 0) return `+₹${abs}`;
  return `₹${abs}`;
}

export function formatQty(value, maxDecimals = 2) {
  const num = Number(value) || 0;
  return num.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDecimals,
  });
}

function toTitleCaseWords(text) {
  const minor = new Set(['and', 'of']);
  return String(text || '')
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word, idx) =>
      idx > 0 && minor.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1)
    )
    .join(' ');
}

export function formatAmountInWords(value) {
  const numeric = Number(value) || 0;
  const isNegative = numeric < 0;
  const abs = Math.abs(numeric);

  let rupees = Math.floor(abs);
  let paise = Math.round((abs - rupees) * 100);
  if (paise === 100) {
    rupees += 1;
    paise = 0;
  }

  const parts = [];
  if (rupees > 0) {
    const rupeeWords = fCurrencyInWords(rupees).replace(/\s+RUPEES ONLY$/i, '');
    parts.push(`${toTitleCaseWords(rupeeWords)} Rupees`);
  }

  if (paise > 0) {
    const paiseWords = fCurrencyInWords(paise).replace(/\s+RUPEES ONLY$/i, '');
    parts.push(`${toTitleCaseWords(paiseWords)} Paise`);
  }

  if (parts.length === 0) {
    return 'INR Zero Rupees Only';
  }

  const prefix = isNegative ? 'INR Minus' : 'INR';
  return `${prefix} ${parts.join(' and ')} Only`;
}

export function formatStateWithCode(state) {
  const cleanState = String(state || '').trim();
  if (!cleanState) return '';
  const code = getStateCode(cleanState);
  return code ? `${cleanState} (${code})` : cleanState;
}

function dedupeAddressSegment(baseText, candidate) {
  const cleanCandidate = String(candidate || '').trim();
  if (!cleanCandidate) return '';
  if (baseText.toLowerCase().includes(cleanCandidate.toLowerCase())) return '';
  return cleanCandidate;
}

export function formatTenantAddress(address) {
  if (!address) return '';
  const line1 = [address.line1, address.line2]
    .map((v) => String(v || '').trim())
    .filter(Boolean)
    .join(', ');
  const city = dedupeAddressSegment(line1, address.city);
  const state = dedupeAddressSegment([line1, city].join(', '), address.state);
  const pin = String(address.pincode || '').trim();

  const cityState = [city, state].filter(Boolean).join(', ');
  const withPin = cityState && pin ? `${cityState} - ${pin}` : cityState || pin;

  return [line1, withPin].filter(Boolean).join(', ');
}

export function formatPartyAddress(party) {
  if (!party) return '';
  const base = String(party.address || '').trim();
  const city = dedupeAddressSegment(base, party.city);
  const state = dedupeAddressSegment([base, city].join(', '), party.state);
  const pin = String(party.pinCode || party.pinNo || '').trim();

  const trailing = [city, state].filter(Boolean).join(', ');
  const trailingWithPin = trailing && pin ? `${trailing} - ${pin}` : trailing || pin;

  return [base, trailingWithPin].filter(Boolean).join(', ');
}

export function isRasterImageSrc(src) {
  if (!src || typeof src !== 'string') return false;
  const lower = src.trim().toLowerCase();
  if (!lower) return false;
  if (lower.startsWith('data:image/svg+xml') || /\.svg(\?.*)?$/.test(lower)) return false;
  if (lower.startsWith('data:image/')) {
    return (
      lower.startsWith('data:image/png') ||
      lower.startsWith('data:image/jpg') ||
      lower.startsWith('data:image/jpeg') ||
      lower.startsWith('data:image/gif') ||
      lower.startsWith('data:image/bmp')
    );
  }
  return /(\.png|\.jpe?g|\.gif|\.bmp)(\?.*)?$/.test(lower);
}

export function getStatusStyle(status) {
  const raw = String(status || '').trim();
  const key = raw.toLowerCase();

  if (key === 'cancelled') {
    return {
      label: 'CANCELLED',
      color: PDF_COLORS.danger,
      bg: PDF_COLORS.dangerBg,
      border: PDF_COLORS.dangerBorder,
    };
  }
  if (key === 'received' || key === 'paid') {
    return {
      label: raw.toUpperCase(),
      color: PDF_COLORS.success,
      bg: PDF_COLORS.successBg,
      border: PDF_COLORS.successBorder,
    };
  }
  if (key === 'partial received' || key === 'generated') {
    return {
      label: raw.toUpperCase(),
      color: PDF_COLORS.info,
      bg: PDF_COLORS.infoBg,
      border: PDF_COLORS.infoBorder,
    };
  }

  return {
    label: (raw || 'PENDING').toUpperCase(),
    color: PDF_COLORS.warning,
    bg: PDF_COLORS.warningBg,
    border: PDF_COLORS.warningBorder,
  };
}

export function getAttendanceStatusStyle(status) {
  const meta = ATTENDANCE_STATUS_MAP[status];
  const label = meta?.label || String(status || '-').replace(/_/g, ' ');
  const tone = meta?.color || 'default';

  const palette = {
    success: { color: PDF_COLORS.success, bg: PDF_COLORS.successBg },
    error: { color: PDF_COLORS.danger, bg: PDF_COLORS.dangerBg },
    warning: { color: PDF_COLORS.warning, bg: PDF_COLORS.warningBg },
    info: { color: PDF_COLORS.info, bg: PDF_COLORS.infoBg },
    default: { color: PDF_COLORS.textSecondary, bg: PDF_COLORS.surfaceAlt },
  }[tone] || { color: PDF_COLORS.textSecondary, bg: PDF_COLORS.surfaceAlt };

  return { label, ...palette };
}

export function getDocumentMeta({ doc, tenant, isVendor }) {
  const taxMeta = TAX_RATE_META[doc?.taxType];
  const mechanism = taxMeta?.mechanism || 'exempt';
  const isRcm = mechanism === 'rcm';
  const isExempt = mechanism === 'exempt';
  const status = isVendor ? doc?.status : doc?.invoiceStatus;
  const isCancelled = String(status || '').toLowerCase() === 'cancelled';

  const title = isVendor ? 'PAYMENT ADVICE' : isExempt ? 'BILL OF SUPPLY' : 'TAX INVOICE';
  const subtitle = isVendor ? 'Monthly Slab Settlement' : 'Monthly Slab Billing';
  const sacCode = String(tenant?.config?.invoice?.sacCode || DEFAULT_SAC_CODE).trim();

  let declarationTitle = 'DECLARATION';
  let declarationBody =
    tenant?.config?.invoice?.termsAndConditions?.trim() ||
    'We declare that this invoice shows the actual price of the services described and that all particulars are true and correct. Payment is requested on or before the due date.';

  if (isVendor) {
    declarationTitle = 'SETTLEMENT NOTE';
    declarationBody =
      'This payment advice summarizes verified vehicle deployments, attendance days, applicable taxes, TDS deductions, and recovered advances for the stated billing period.';
  } else if (isRcm) {
    declarationTitle = 'REVERSE CHARGE MECHANISM (RCM)';
    declarationBody =
      'GST on this invoice is payable by the recipient under Reverse Charge Mechanism as per Section 9(3) of the CGST Act, 2017. Accordingly, GST is excluded from the net invoice total.';
  } else if (isExempt) {
    declarationTitle = 'TAX STATUS: EXEMPT';
    declarationBody =
      'Supply of services covered under this Bill of Supply is exempt from GST under applicable notifications.';
  }

  return {
    title,
    subtitle,
    isRcm,
    isExempt,
    isCancelled,
    status,
    taxLabel: taxMeta?.label || doc?.taxType || '—',
    sacCode,
    declarationTitle,
    declarationBody,
    signatoryLabel: tenant?.name ? `For ${tenant.name}` : 'Authorised Signatory',
  };
}

export function summarizeLines(lines = []) {
  return lines.reduce(
    (acc, line) => ({
      billableDays: acc.billableDays + (Number(line?.billableDays) || 0),
      actualKm: acc.actualKm + (Number(line?.actualKm) || 0),
      baseRate: acc.baseRate + (Number(line?.effectiveBaseRate ?? line?.baseRate) || 0),
      extraKmAmount: acc.extraKmAmount + (Number(line?.extraKmAmount) || 0),
      extraHourAmount: acc.extraHourAmount + (Number(line?.extraHourAmount) || 0),
      penaltyAmount: acc.penaltyAmount + (Number(line?.penaltyAmount) || 0),
      lineTotal: acc.lineTotal + (Number(line?.lineTotal) || 0),
    }),
    {
      billableDays: 0,
      actualKm: 0,
      baseRate: 0,
      extraKmAmount: 0,
      extraHourAmount: 0,
      penaltyAmount: 0,
      lineTotal: 0,
    }
  );
}

export function summarizeLogs(logs = []) {
  return logs.reduce(
    (acc, log) => {
      const status = String(log?.status || '').toLowerCase();
      if (status === 'present') acc.present += 1;
      else if (status === 'replacement') acc.replacement += 1;
      else if (status === 'half_day') acc.halfDay += 1;
      else if (status === 'absent') acc.absent += 1;
      else if (status === 'breakdown') acc.breakdown += 1;
      else if (status === 'week_off') acc.weekOff += 1;

      const penalty = Number(log?.penaltyAmount) || 0;
      const startTime = String(log?.startTime || '').trim();
      const endTime = String(log?.endTime || '').trim();
      const remarks = String(log?.remarks || '').trim();

      acc.totalKm += Number(log?.totalKm) || 0;
      acc.dutyHours += Number(log?.dutyHours) || 0;
      acc.extraHours += Number(log?.extraHours) || 0;
      acc.penaltyAmount += penalty;
      if (penalty > 0) acc.hasPenalties = true;
      if (startTime || endTime) acc.hasShiftTimes = true;
      if (remarks) acc.hasRemarks = true;

      return acc;
    },
    {
      present: 0,
      replacement: 0,
      halfDay: 0,
      absent: 0,
      breakdown: 0,
      weekOff: 0,
      totalKm: 0,
      dutyHours: 0,
      extraHours: 0,
      penaltyAmount: 0,
      hasPenalties: false,
      hasShiftTimes: false,
      hasRemarks: false,
    }
  );
}

export function getBankDetailEntries(bankDetails) {
  if (!bankDetails) return [];
  const branchPlace = [bankDetails.branch, bankDetails.place]
    .map((v) => String(v || '').trim())
    .filter(Boolean)
    .join(', ');

  return [
    ['Bank', String(bankDetails.name || '').trim()],
    ['Account No', String(bankDetails.accNo || '').trim()],
    ['IFSC Code', String(bankDetails.ifsc || '').trim().toUpperCase()],
    ['Branch', branchPlace],
  ].filter(([, value]) => Boolean(value));
}

export function buildSafePdfFilename(docNo, fallback = 'statement') {
  const clean = String(docNo || fallback)
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return `${clean || fallback}.pdf`;
}
