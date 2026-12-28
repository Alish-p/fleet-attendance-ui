import dayjs from 'dayjs';
import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Tooltip from '@mui/material/Tooltip';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import LoadingButton from '@mui/lab/LoadingButton';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import axios, { endpoints } from 'src/utils/axios';
import { exportToExcel } from 'src/utils/export-to-excel';

import { varAlpha } from 'src/theme/styles';
import { ATTENDANCE_STATUS_MAP, ATTENDANCE_STATUS_OPTIONS } from 'src/constants/billing';

import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import {
  calcRunKm,
  toDayjsTime,
  calcRowHours,
  isNonWorkingStatus,
  getDefaultShiftTimes,
} from './attendance-time-utils';

function getTodayColumnSx(theme, { isHeader = false, isBottomEdge = false } = {}) {
  const edgeColor = varAlpha(theme.vars.palette.primary.mainChannel, 0.32);
  const shadows = [`inset 1px 0 0 0 ${edgeColor}`, `inset -1px 0 0 0 ${edgeColor}`];

  if (isHeader) {
    shadows.push(`inset 0 2px 0 0 ${theme.vars.palette.primary.main}`);
  }
  if (isBottomEdge) {
    shadows.push(`inset 0 -2px 0 0 ${theme.vars.palette.primary.main}`);
  }

  return {
    bgcolor: varAlpha(theme.vars.palette.primary.mainChannel, isHeader ? 0.14 : 0.08),
    boxShadow: shadows.join(', '),
  };
}

export function AttendanceMatrixView() {
  const [month, setMonth] = useState(dayjs().format('YYYY-MM'));
  const [data, setData] = useState({ daysInMonth: 30, matrix: [] });
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [cellModal, setCellModal] = useState(null);

  const loadMatrix = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await axios.get(`${endpoints.attendance}/matrix`, { params: { month } });
      setData(res.data);
    } catch (err) {
      toast.error(err?.message || 'Failed to load monthly matrix');
    } finally {
      setIsLoading(false);
    }
  }, [month]);

  useEffect(() => {
    loadMatrix();
  }, [loadMatrix]);

  const today = dayjs();
  const todayKey = today.format('YYYY-MM-DD');
  const isCurrentMonth = month === today.format('YYYY-MM');
  const hasMatrixRows = !isLoading && data.matrix.length > 0;
  const dayNumbers = Array.from({ length: data.daysInMonth || 30 }, (_, i) => i + 1);

  const modalShiftHours = Number(cellModal?.deployment?.shiftHours) || 12;
  const isModalNonWorking = isNonWorkingStatus(cellModal?.status);
  const hasBothTimes = Boolean(cellModal?.startTime && cellModal?.endTime);
  const modalHours =
    cellModal && !isModalNonWorking && hasBothTimes
      ? calcRowHours(cellModal.startTime, cellModal.endTime, modalShiftHours)
      : { dutyHours: 0, extraHours: 0 };

  const hasBothKm =
    cellModal &&
    cellModal.startKm !== '' &&
    cellModal.startKm !== null &&
    cellModal.startKm !== undefined &&
    cellModal.endKm !== '' &&
    cellModal.endKm !== null &&
    cellModal.endKm !== undefined;
  const isKmInvalid =
    Boolean(cellModal) &&
    !isModalNonWorking &&
    hasBothKm &&
    Number(cellModal.endKm) < Number(cellModal.startKm);
  const modalTotalKm =
    cellModal && !isModalNonWorking ? calcRunKm(cellModal.startKm, cellModal.endKm) : null;

  const openCellModal = (deployment, dateKey, log) => {
    const defaultTimes = getDefaultShiftTimes(deployment.shiftHours);
    setCellModal({
      deployment,
      dateKey,
      status: log?.status || 'present',
      actualVehicleId: log?.actualVehicleId || null,
      driverId: log?.driverId || null,
      proofUrls: Array.isArray(log?.proofUrls) ? log.proofUrls : [],
      startTime: log?.startTime || defaultTimes.startTime,
      endTime: log?.endTime || defaultTimes.endTime,
      startKm: log?.startKm ?? '',
      endKm: log?.endKm ?? '',
      penaltyAmount: log?.penaltyAmount ?? 0,
      remarks: log?.remarks || '',
    });
  };

  const handleSaveCell = async () => {
    if (!cellModal) return;
    if (isKmInvalid) {
      toast.error('End KM cannot be less than Start KM');
      return;
    }

    setIsSaving(true);
    try {
      await axios.put(endpoints.attendance, {
        deploymentId: cellModal.deployment._id,
        attendanceDate: cellModal.dateKey,
        status: cellModal.status,
        actualVehicleId: cellModal.actualVehicleId,
        driverId: cellModal.driverId,
        proofUrls: cellModal.proofUrls,
        startTime: isModalNonWorking ? '' : cellModal.startTime,
        endTime: isModalNonWorking ? '' : cellModal.endTime,
        dutyHours: modalHours.dutyHours,
        extraHours: modalHours.extraHours,
        startKm: isModalNonWorking || cellModal.startKm === '' ? null : Number(cellModal.startKm),
        endKm: isModalNonWorking || cellModal.endKm === '' ? null : Number(cellModal.endKm),
        penaltyAmount: Number(cellModal.penaltyAmount) || 0,
        remarks: cellModal.remarks,
      });
      toast.success('Attendance updated');
      setCellModal(null);
      await loadMatrix();
    } catch (err) {
      toast.error(err?.message || 'Failed to update cell');
    } finally {
      setIsSaving(false);
    }
  };

  const handleExport = () => {
    const rows = data.matrix.map((item) => {
      const obj = {
        Slot: item.deployment.deploymentCode,
        Vehicle: item.deployment.primaryVehicleId?.vehicleNo || '',
        Customer: item.deployment.customerId?.customerName || '',
        Present: item.summary.present,
        Absent: item.summary.absent,
        TotalKM: item.summary.totalKm,
        ExtraHrs: item.summary.extraHours,
        Penalty: item.summary.penaltyAmount,
      };
      dayNumbers.forEach((d) => {
        const key = `${month}-${String(d).padStart(2, '0')}`;
        const log = item.days[key];
        obj[`D${d}`] = log ? ATTENDANCE_STATUS_MAP[log.status]?.short || '' : '';
      });
      return obj;
    });
    exportToExcel(rows, `attendance-${month}`);
  };

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading="Monthly Attendance Matrix"
        links={[
          { name: 'Dashboard', href: paths.dashboard.root },
          { name: 'Attendance', href: paths.dashboard.attendance.root },
          { name: 'Monthly Matrix' },
        ]}
        action={
          <Stack direction="row" spacing={1.5}>
            <Button
              component={RouterLink}
              href={paths.dashboard.attendance.root}
              variant="outlined"
              startIcon={<Iconify icon="solar:pen-bold" />}
            >
              Daily Sheet
            </Button>
            <Button
              variant="soft"
              startIcon={<Iconify icon="solar:export-bold" />}
              onClick={handleExport}
              disabled={data.matrix.length === 0}
            >
              Export Excel
            </Button>
          </Stack>
        }
        sx={{ mb: 3 }}
      />

      <Card>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems="center" sx={{ p: 2 }}>
          <DatePicker
            label="Month"
            views={['year', 'month']}
            openTo="month"
            format="MMM YYYY"
            value={month ? dayjs(month, 'YYYY-MM') : null}
            onChange={(newValue) => {
              if (newValue && newValue.isValid()) {
                setMonth(newValue.format('YYYY-MM'));
              }
            }}
            slotProps={{
              textField: {
                size: 'small',
                sx: { width: 200 },
              },
            }}
          />
          <Stack direction="row" spacing={1} flexWrap="wrap">
            {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
              <Label key={opt.value} color={opt.color} variant="soft">
                {opt.short} = {opt.label}
              </Label>
            ))}
          </Stack>
          {isCurrentMonth && (
            <Label color="primary" variant="filled" sx={{ ml: { sm: 'auto' }, flexShrink: 0 }}>
              {`Today: ${today.format('DD MMM')}`}
            </Label>
          )}
        </Stack>

        <TableContainer>
          <Table size="small" sx={{ minWidth: 1400 }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ minWidth: 170 }}>Slot / Vehicle</TableCell>
                {dayNumbers.map((d) => {
                  const dateKey = `${month}-${String(d).padStart(2, '0')}`;
                  const isToday = dateKey === todayKey;
                  return (
                    <TableCell
                      key={d}
                      align="center"
                      aria-current={isToday ? 'date' : undefined}
                      sx={(theme) => ({
                        px: 0.5,
                        minWidth: 34,
                        ...(isToday &&
                          getTodayColumnSx(theme, {
                            isHeader: true,
                            isBottomEdge: !hasMatrixRows,
                          })),
                      })}
                    >
                      {isToday ? (
                        <Tooltip title={`Today (${today.format('DD MMM YYYY')})`} arrow>
                          <Box
                            component="span"
                            sx={{
                              width: 24,
                              height: 24,
                              borderRadius: '50%',
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              bgcolor: 'primary.main',
                              color: 'primary.contrastText',
                              fontSize: 12,
                              fontWeight: 700,
                              lineHeight: 1,
                            }}
                          >
                            {d}
                          </Box>
                        </Tooltip>
                      ) : (
                        d
                      )}
                    </TableCell>
                  );
                })}
                <TableCell align="right">P</TableCell>
                <TableCell align="right">A</TableCell>
                <TableCell align="right">KM</TableCell>
                <TableCell align="right">Ex Hrs</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={dayNumbers.length + 5} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={28} />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && data.matrix.length === 0 && (
                <TableRow>
                  <TableCell colSpan={dayNumbers.length + 5}>
                    <EmptyContent title="No deployments found" sx={{ py: 4 }} />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading &&
                data.matrix.map((item, rowIndex) => {
                  const isLastRow = rowIndex === data.matrix.length - 1;
                  return (
                    <TableRow key={item.deployment._id} hover>
                      <TableCell>
                        <Typography variant="subtitle2">
                          {item.deployment.primaryVehicleId?.vehicleNo ||
                            item.deployment.deploymentCode}
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          {item.deployment.deploymentCode} •{' '}
                          {item.deployment.customerId?.customerName}
                        </Typography>
                      </TableCell>
                      {dayNumbers.map((d) => {
                        const key = `${month}-${String(d).padStart(2, '0')}`;
                        const isToday = key === todayKey;
                        const log = item.days[key];
                        const meta = log ? ATTENDANCE_STATUS_MAP[log.status] : null;
                        return (
                          <TableCell
                            key={d}
                            align="center"
                            sx={(theme) => ({
                              px: 0.25,
                              ...(isToday &&
                                getTodayColumnSx(theme, { isBottomEdge: isLastRow })),
                            })}
                          >
                            <Box
                              component="button"
                              type="button"
                              aria-label={`${item.deployment.deploymentCode} ${key}${isToday ? ' (Today)' : ''}`}
                              onClick={() => openCellModal(item.deployment, key, log)}
                              sx={{
                                width: 26,
                                height: 26,
                                border: 'none',
                                borderRadius: 0.75,
                                cursor: 'pointer',
                                fontSize: 11,
                                fontWeight: 700,
                                bgcolor: meta
                                  ? `${meta.color}.lighter`
                                  : isToday
                                    ? 'background.paper'
                                    : 'background.neutral',
                                color: meta ? `${meta.color}.darker` : 'text.disabled',
                              }}
                            >
                              {meta ? meta.short : '-'}
                            </Box>
                          </TableCell>
                        );
                      })}
                      <TableCell align="right">
                        {item.summary.present + item.summary.replacement}
                      </TableCell>
                      <TableCell align="right">{item.summary.absent}</TableCell>
                      <TableCell align="right">{item.summary.totalKm}</TableCell>
                      <TableCell align="right">{item.summary.extraHours}</TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Dialog
        open={Boolean(cellModal)}
        onClose={() => !isSaving && setCellModal(null)}
        maxWidth="xs"
        fullWidth
      >
        <DialogTitle>
          {cellModal?.deployment?.deploymentCode} — {cellModal?.dateKey}
        </DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              select
              label="Status"
              value={cellModal?.status || 'present'}
              onChange={(e) => setCellModal((prev) => ({ ...prev, status: e.target.value }))}
            >
              {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                <MenuItem key={opt.value} value={opt.value}>
                  {opt.label}
                </MenuItem>
              ))}
            </TextField>

            <Stack spacing={0.5}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TimePicker
                  label="Start Time"
                  format="hh:mm A"
                  disabled={isModalNonWorking}
                  value={toDayjsTime(cellModal?.startTime)}
                  onChange={(newValue) =>
                    setCellModal((prev) => ({
                      ...prev,
                      startTime: newValue && newValue.isValid() ? newValue.format('HH:mm') : '',
                    }))
                  }
                  slotProps={{ textField: { fullWidth: true } }}
                />
                <TimePicker
                  label="End Time"
                  format="hh:mm A"
                  disabled={isModalNonWorking}
                  value={toDayjsTime(cellModal?.endTime)}
                  onChange={(newValue) =>
                    setCellModal((prev) => ({
                      ...prev,
                      endTime: newValue && newValue.isValid() ? newValue.format('HH:mm') : '',
                    }))
                  }
                  slotProps={{ textField: { fullWidth: true } }}
                />
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ px: 0.5 }}>
                {isModalNonWorking
                  ? 'Total time: —'
                  : hasBothTimes
                    ? `Total time: ${modalHours.dutyHours}h${
                        modalHours.extraHours > 0
                          ? ` (+${modalHours.extraHours}h extra • ${modalShiftHours}h shift)`
                          : ` (${modalShiftHours}h shift)`
                      }`
                    : 'Total time: —'}
              </Typography>
            </Stack>

            <Stack spacing={0.5}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  fullWidth
                  type="number"
                  label="Start KM"
                  disabled={isModalNonWorking}
                  value={cellModal?.startKm ?? ''}
                  onChange={(e) => setCellModal((prev) => ({ ...prev, startKm: e.target.value }))}
                />
                <TextField
                  fullWidth
                  type="number"
                  label="End KM"
                  disabled={isModalNonWorking}
                  error={isKmInvalid}
                  value={cellModal?.endKm ?? ''}
                  onChange={(e) => setCellModal((prev) => ({ ...prev, endKm: e.target.value }))}
                />
              </Stack>
              <Typography
                variant="caption"
                color={isKmInvalid ? 'error.main' : 'text.secondary'}
                sx={{ px: 0.5 }}
              >
                {isKmInvalid
                  ? 'End KM cannot be less than Start KM'
                  : modalTotalKm !== null
                    ? `Total KM: ${modalTotalKm} km`
                    : 'Total KM: —'}
              </Typography>
            </Stack>

            <TextField
              type="number"
              label="Penalty (₹)"
              value={cellModal?.penaltyAmount ?? 0}
              onChange={(e) =>
                setCellModal((prev) => ({ ...prev, penaltyAmount: e.target.value }))
              }
            />
            <TextField
              label="Remarks"
              value={cellModal?.remarks || ''}
              onChange={(e) => setCellModal((prev) => ({ ...prev, remarks: e.target.value }))}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCellModal(null)} color="inherit" disabled={isSaving}>
            Cancel
          </Button>
          <LoadingButton
            variant="contained"
            loading={isSaving}
            disabled={isKmInvalid}
            onClick={handleSaveCell}
          >
            Save
          </LoadingButton>
        </DialogActions>
      </Dialog>
    </DashboardContent>
  );
}
