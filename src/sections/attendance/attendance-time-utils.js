import dayjs from 'dayjs';

const NON_WORKING_STATUSES = ['absent', 'week_off'];

export const isNonWorkingStatus = (status) => NON_WORKING_STATUSES.includes(status);

export const getDefaultShiftTimes = (shiftHours = 12) => ({
  startTime: '08:00',
  endTime: Number(shiftHours) === 24 ? '08:00' : '20:00',
});

export const toDayjsTime = (val) => {
  if (!val || !String(val).includes(':')) return null;
  const [h, m] = String(val).split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return dayjs().hour(h).minute(m).second(0).millisecond(0);
};

export const calcRowHours = (startTime, endTime, shiftHours = 12) => {
  if (!startTime || !endTime) return { dutyHours: 0, extraHours: 0 };
  const [sh, sm] = String(startTime).split(':').map(Number);
  const [eh, em] = String(endTime).split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => !Number.isFinite(n))) return { dutyHours: 0, extraHours: 0 };
  const startM = sh * 60 + sm;
  let endM = eh * 60 + em;
  // Treat identical start/end on a 24h shift as a full 24h duty rather than 0h.
  if (endM < startM || (endM === startM && Number(shiftHours) === 24)) {
    endM += 24 * 60;
  }
  const dutyHours = Math.round(((endM - startM) / 60) * 100) / 100;
  const extraHours = Math.max(0, Math.round((dutyHours - Number(shiftHours || 0)) * 100) / 100);
  return { dutyHours, extraHours };
};

export const calcRunKm = (startKm, endKm) => {
  if (
    startKm === '' ||
    startKm === null ||
    startKm === undefined ||
    endKm === '' ||
    endKm === null ||
    endKm === undefined
  ) {
    return null;
  }
  const startNum = Number(startKm);
  const endNum = Number(endKm);
  if (!Number.isFinite(startNum) || !Number.isFinite(endNum) || endNum < startNum) {
    return null;
  }
  return Math.round((endNum - startNum) * 100) / 100;
};
