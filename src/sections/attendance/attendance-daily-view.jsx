import dayjs from 'dayjs';
import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';

import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Tooltip from '@mui/material/Tooltip';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import LoadingButton from '@mui/lab/LoadingButton';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';
import { TimePicker } from '@mui/x-date-pickers/TimePicker';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import axios, { endpoints } from 'src/utils/axios';
import { formatStr } from 'src/utils/format-time';

import { ATTENDANCE_STATUS_OPTIONS } from 'src/constants/billing';

import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { useResourceList } from 'src/query/use-resource';

const toDayjsTime = (val) => {
  if (!val || !String(val).includes(':')) return null;
  const [h, m] = String(val).split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return dayjs().hour(h).minute(m).second(0).millisecond(0);
};

const calcRowHours = (startTime, endTime, shiftHours = 12) => {
  if (!startTime || !endTime) return { dutyHours: 0, extraHours: 0 };
  const [sh, sm] = String(startTime).split(':').map(Number);
  const [eh, em] = String(endTime).split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => !Number.isFinite(n))) return { dutyHours: 0, extraHours: 0 };
  let startM = sh * 60 + sm;
  let endM = eh * 60 + em;
  if (endM < startM) endM += 24 * 60;
  const dutyHours = Math.round(((endM - startM) / 60) * 100) / 100;
  const extraHours = Math.max(0, Math.round((dutyHours - Number(shiftHours || 0)) * 100) / 100);
  return { dutyHours, extraHours };
};

export function AttendanceDailyView() {
  const [date, setDate] = useState(dayjs().format('YYYY-MM-DD'));
  const [city, setCity] = useState('');
  const [rows, setRows] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const { data: vehiclesData } = useResourceList('vehicles', endpoints.vehicles, { limit: 300 });
  const vehicles = vehiclesData?.results || [];

  const loadDaily = useCallback(async () => {
    setIsLoading(true);
    try {
      const { data } = await axios.get(`${endpoints.attendance}/daily`, {
        params: { date, city: city || undefined },
      });
      setRows(
        (data.rows || []).map(({ deployment, log, previousEndKm, previousDateKey }) => ({
          deployment,
          previousEndKm,
          previousDateKey,
          isLocked: Boolean(log?.customerInvoiceId || log?.transporterPaymentId),
          status: log?.status || 'present',
          actualVehicleId:
            log?.actualVehicleId?._id ||
            log?.actualVehicleId ||
            deployment.primaryVehicleId?._id ||
            '',
          startTime: log?.startTime || '08:00',
          endTime: log?.endTime || (deployment.shiftHours === 24 ? '08:00' : '20:00'),
          startKm: log?.startKm ?? previousEndKm ?? '',
          endKm: log?.endKm ?? '',
          penaltyAmount: log?.penaltyAmount ?? 0,
          remarks: log?.remarks || '',
        }))
      );
    } catch (err) {
      toast.error(err?.message || 'Failed to load daily attendance');
    } finally {
      setIsLoading(false);
    }
  }, [date, city]);

  useEffect(() => {
    loadDaily();
  }, [loadDaily]);

  const updateRow = (idx, field, value) => {
    setRows((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
  };

  const handleMarkAllPresent = () => {
    setRows((prev) => prev.map((r) => (r.isLocked ? r : { ...r, status: 'present' })));
  };

  const handleSaveAll = async () => {
    setIsSaving(true);
    try {
      const editable = rows.filter((r) => !r.isLocked);
      const entries = editable.map((r) => {
        const hrs = calcRowHours(r.startTime, r.endTime, r.deployment.shiftHours);
        return {
          deploymentId: r.deployment._id,
          attendanceDate: date,
          status: r.status,
          actualVehicleId: r.actualVehicleId || null,
          startTime: r.startTime,
          endTime: r.endTime,
          dutyHours: hrs.dutyHours,
          extraHours: hrs.extraHours,
          startKm: r.startKm === '' ? null : Number(r.startKm),
          endKm: r.endKm === '' ? null : Number(r.endKm),
          penaltyAmount: Number(r.penaltyAmount) || 0,
          remarks: r.remarks,
        };
      });
      await axios.post(`${endpoints.attendance}/bulk`, { entries });
      toast.success(`Saved ${entries.length} attendance records`);
      await loadDaily();
    } catch (err) {
      toast.error(err?.message || 'Failed to save attendance');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading="Daily Attendance"
        links={[
          { name: 'Dashboard', href: paths.dashboard.root },
          { name: 'Attendance' },
          { name: 'Daily Sheet' },
        ]}
        action={
          <Stack direction="row" spacing={1.5}>
            <Button
              component={RouterLink}
              href={paths.dashboard.attendance.matrix}
              variant="outlined"
              startIcon={<Iconify icon="solar:calendar-bold-duotone" />}
            >
              Monthly Matrix
            </Button>
            <Button variant="soft" color="success" onClick={handleMarkAllPresent}>
              Mark All Present
            </Button>
            <LoadingButton
              variant="contained"
              loading={isSaving}
              disabled={rows.length === 0}
              startIcon={<Iconify icon="solar:diskette-bold" />}
              onClick={handleSaveAll}
            >
              Save All
            </LoadingButton>
          </Stack>
        }
        sx={{ mb: 3 }}
      />

      <Card>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ p: 2 }}>
          <DatePicker
            label="Attendance Date"
            format={formatStr.split.date}
            value={date ? dayjs(date) : null}
            onChange={(newValue) => {
              if (newValue && newValue.isValid()) {
                setDate(newValue.format('YYYY-MM-DD'));
              }
            }}
            slotProps={{
              textField: {
                size: 'small',
                sx: { width: { xs: '100%', sm: 200 } },
              },
            }}
          />
          <TextField
            size="small"
            label="Filter by City"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="e.g. HYD"
            sx={{ width: { xs: '100%', sm: 220 } }}
          />
        </Stack>

        <TableContainer>
          <Table sx={{ minWidth: 1240 }} size="small">
            <TableHead>
              <TableRow>
                <TableCell>Slot / Customer</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Actual Vehicle</TableCell>
                <TableCell>Start Time</TableCell>
                <TableCell>End Time</TableCell>
                <TableCell>Extra Hrs</TableCell>
                <TableCell>Start KM</TableCell>
                <TableCell>End KM</TableCell>
                <TableCell>Run KM</TableCell>
                <TableCell>Penalty (₹)</TableCell>
                <TableCell>Remarks</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={11} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={28} />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={11}>
                    <EmptyContent
                      title="No active deployments found"
                      description="Create a deployment first to start logging daily vehicle attendance."
                      sx={{ py: 4 }}
                    />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading &&
                rows.map((row, idx) => {
                  const isNonWorking = ['absent', 'week_off'].includes(row.status);
                  const startNum = row.startKm === '' ? null : Number(row.startKm);
                  const endNum = row.endKm === '' ? null : Number(row.endKm);
                  const hasGap =
                    !isNonWorking &&
                    row.previousEndKm !== null &&
                    startNum !== null &&
                    startNum !== Number(row.previousEndKm);
                  const runKm =
                    !isNonWorking && startNum !== null && endNum !== null && endNum >= startNum
                      ? Math.round((endNum - startNum) * 100) / 100
                      : 0;
                  const { dutyHours, extraHours } = isNonWorking
                    ? { dutyHours: 0, extraHours: 0 }
                    : calcRowHours(row.startTime, row.endTime, row.deployment.shiftHours);

                  return (
                    <TableRow key={row.deployment._id} hover>
                      <TableCell sx={{ minWidth: 165 }}>
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          <Typography variant="subtitle2" color="warning.main">
                            {row.deployment.deploymentCode}
                          </Typography>
                          {row.isLocked && (
                            <Label color="info" variant="soft">
                              Billed
                            </Label>
                          )}
                        </Stack>
                        <Typography variant="caption" color="text.secondary">
                          {row.deployment.customerId?.customerName} • {row.deployment.shiftHours}h
                        </Typography>
                      </TableCell>
                      <TableCell>
                        <TextField
                          select
                          size="small"
                          disabled={row.isLocked}
                          value={row.status}
                          onChange={(e) => updateRow(idx, 'status', e.target.value)}
                          sx={{ width: 132 }}
                        >
                          {ATTENDANCE_STATUS_OPTIONS.map((opt) => (
                            <MenuItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </MenuItem>
                          ))}
                        </TextField>
                      </TableCell>
                      <TableCell>
                        <TextField
                          select
                          size="small"
                          disabled={row.isLocked}
                          value={row.actualVehicleId}
                          onChange={(e) => updateRow(idx, 'actualVehicleId', e.target.value)}
                          sx={{ width: 150 }}
                        >
                          {vehicles.map((v) => (
                            <MenuItem key={v._id} value={v._id}>
                              {v.vehicleNo}
                            </MenuItem>
                          ))}
                        </TextField>
                      </TableCell>
                      <TableCell>
                        <TimePicker
                          format="hh:mm A"
                          disabled={row.isLocked || isNonWorking}
                          value={toDayjsTime(row.startTime)}
                          onChange={(newValue) =>
                            updateRow(
                              idx,
                              'startTime',
                              newValue && newValue.isValid() ? newValue.format('HH:mm') : ''
                            )
                          }
                          slotProps={{
                            textField: {
                              size: 'small',
                              sx: { width: 148 },
                            },
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <TimePicker
                          format="hh:mm A"
                          disabled={row.isLocked || isNonWorking}
                          value={toDayjsTime(row.endTime)}
                          onChange={(newValue) =>
                            updateRow(
                              idx,
                              'endTime',
                              newValue && newValue.isValid() ? newValue.format('HH:mm') : ''
                            )
                          }
                          slotProps={{
                            textField: {
                              size: 'small',
                              sx: { width: 148 },
                            },
                          }}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{dutyHours}h</Typography>
                        {extraHours > 0 && (
                          <Typography variant="caption" color="warning.main">
                            +{extraHours}h extra
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        <Stack direction="row" spacing={0.5} alignItems="center">
                          <TextField
                            size="small"
                            type="number"
                            disabled={row.isLocked || isNonWorking}
                            value={row.startKm}
                            onChange={(e) => updateRow(idx, 'startKm', e.target.value)}
                            sx={{ width: 100 }}
                          />
                          {hasGap && (
                            <Tooltip
                              title={`Previous closing KM was ${row.previousEndKm} (${row.previousDateKey || 'last reading'})`}
                            >
                              <Iconify icon="solar:danger-triangle-bold" color="warning.main" width={18} />
                            </Tooltip>
                          )}
                        </Stack>
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          type="number"
                          disabled={row.isLocked || isNonWorking}
                          value={row.endKm}
                          onChange={(e) => updateRow(idx, 'endKm', e.target.value)}
                          sx={{ width: 100 }}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="subtitle2">{runKm}</Typography>
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          type="number"
                          disabled={row.isLocked}
                          value={row.penaltyAmount}
                          onChange={(e) => updateRow(idx, 'penaltyAmount', e.target.value)}
                          sx={{ width: 88 }}
                        />
                      </TableCell>
                      <TableCell>
                        <TextField
                          size="small"
                          disabled={row.isLocked}
                          value={row.remarks}
                          onChange={(e) => updateRow(idx, 'remarks', e.target.value)}
                          placeholder="Optional"
                          sx={{ width: 140 }}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </DashboardContent>
  );
}
