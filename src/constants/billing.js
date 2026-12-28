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
  { value: 'EXEMPT_0', label: 'Exempt' },
  { value: 'RCM_5', label: 'RCM - 5%' },
  { value: 'FCM_5', label: 'FCM - 5%' },
  { value: 'FCM_18', label: 'FCM - 18%' },
];

export const TRANSPORTER_TAX_OPTIONS = [
  { value: 'EXEMPT_0', label: 'Exempt' },
  { value: 'RCM_5', label: 'RCM - 5%' },
  { value: 'RCM_18', label: 'RCM - 18%' },
  { value: 'FCM_5', label: 'FCM - 5%' },
  { value: 'FCM_18', label: 'FCM - 18%' },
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

export const VEHICLE_TYPE_OPTIONS = [
  'BOLERO',
  'Pickup',
  'Tata 407',
  '14 FT',
  '17 FT',
  '20 FT',
  '24 FT',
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
  EXEMPT_0: { label: 'Exempt', mechanism: 'exempt', rate: 0 },
  RCM_5: { label: 'RCM - 5%', mechanism: 'rcm', rate: 5 },
  RCM_18: { label: 'RCM - 18%', mechanism: 'rcm', rate: 18 },
  FCM_5: { label: 'FCM - 5%', mechanism: 'fcm', rate: 5 },
  FCM_18: { label: 'FCM - 18%', mechanism: 'fcm', rate: 18 },
};

export const formatINR = (val) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(val) || 0);
