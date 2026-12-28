export const ATTENDANCE_STATUS_OPTIONS = [
  { value: 'present', label: 'Present', short: 'P', color: 'success' },
  { value: 'absent', label: 'Absent', short: 'A', color: 'error' },
  { value: 'half_day', label: 'Half Day', short: 'H', color: 'warning' },
  { value: 'replacement', label: 'Replacement', short: 'R', color: 'info' },
  { value: 'breakdown', label: 'Breakdown', short: 'B', color: 'error' },
  { value: 'week_off', label: 'Week Off', short: 'W', color: 'default' },
];

export const ATTENDANCE_STATUS_MAP = Object.fromEntries(
  ATTENDANCE_STATUS_OPTIONS.map((item) => [item.value, item])
);

export const CUSTOMER_TAX_OPTIONS = [
  { value: 'EXEMPT_0', label: 'Exempt', color: 'default' },
  { value: 'RCM_5', label: 'RCM - 5%', color: 'info' },
  { value: 'FCM_5', label: 'FCM - 5%', color: 'success' },
  { value: 'FCM_18', label: 'FCM - 18%', color: 'success' },
];

export const TRANSPORTER_TAX_OPTIONS = [
  { value: 'EXEMPT_0', label: 'Exempt', color: 'default' },
  { value: 'RCM_5', label: 'RCM - 5%', color: 'info' },
  { value: 'RCM_18', label: 'RCM - 18%', color: 'info' },
  { value: 'FCM_5', label: 'FCM - 5%', color: 'success' },
  { value: 'FCM_18', label: 'FCM - 18%', color: 'success' },
];

export const ADVANCE_TYPES = [
  'Diesel',
  'Driver Advance',
  'Vehicle Advance',
  'Maintenance',
  'Toll',
  'Penalty Recovery',
  'Other',
];

export const DEFAULT_VEHICLE_TYPES = [
  { label: 'Bolero', value: 'BOLERO' },
  { label: 'Pickup', value: 'Pickup' },
  { label: 'Tata 407', value: 'Tata 407' },
  { label: '14 FT', value: '14 FT' },
  { label: '17 FT', value: '17 FT' },
  { label: '20 FT', value: '20 FT' },
  { label: '24 FT', value: '24 FT' },
];

export const SHIFT_OPTIONS = [12, 24];

export const BILLING_BASIS_OPTIONS = [
  { value: 'full', label: 'Full Base Rate' },
  { value: 'prorata', label: 'Pro-rata (Billable Days / Monthly Days)' },
];

export const EXTRA_HOUR_BASIS_OPTIONS = [
  { value: 'daily', label: 'Daily Overtime' },
  { value: 'monthly', label: 'Monthly Total Hours' },
];

export const TAX_RATE_META = {
  EXEMPT_0: { label: 'Exempt', color: 'default', mechanism: 'exempt', rate: 0 },
  RCM_5: { label: 'RCM - 5%', color: 'info', mechanism: 'rcm', rate: 5 },
  RCM_18: { label: 'RCM - 18%', color: 'info', mechanism: 'rcm', rate: 18 },
  FCM_5: { label: 'FCM - 5%', color: 'success', mechanism: 'fcm', rate: 5 },
  FCM_18: { label: 'FCM - 18%', color: 'success', mechanism: 'fcm', rate: 18 },
};

export const getTaxTypeColor = (taxType) => TAX_RATE_META[taxType]?.color || 'default';

export const formatTaxTypeLabel = (taxType) => TAX_RATE_META[taxType]?.label || taxType || '-';

export const formatINR = (val) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(val) || 0);
