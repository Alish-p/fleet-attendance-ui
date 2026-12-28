import dayjs from 'dayjs';
import { useState, useEffect, useCallback } from 'react';
import { toast } from 'sonner';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import axios, { endpoints } from 'src/utils/axios';
import { exportToExcel } from 'src/utils/export-to-excel';

import { ATTENDANCE_STATUS_MAP, ATTENDANCE_STATUS_OPTIONS } from 'src/constants/billing';

import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

export function AttendanceMatrixView() {
  const [month, setMonth] = useState(dayjs().format('YYYY-MM'));
  const [data, setData] = useState({ daysInMonth: 30, matrix: [] });
  const [isLoading, setIsLoading] = useState(false);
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

  const dayNumbers = Array.from({ length: data.daysInMonth || 30 }, (_, i) => i + 1);

  const handleSaveCell = async () => {
    if (!cellModal) return;
    try {
      await axios.put(endpoints.attendance, {
        deploymentId: cellModal.deployment._id,
        attendanceDate: cellModal.dateKey,
        status: cellModal.status,
        startKm: cellModal.startKm === '' ? null : Number(cellModal.startKm),
        endKm: cellModal.endKm === '' ? null : Number(cellModal.endKm),
        penaltyAmount: Number(cellModal.penaltyAmount) || 0,
        remarks: cellModal.remarks,
      });
      toast.success('Attendance updated');
      setCellModal(null);
      await loadMatrix();
    } catch (err) {
      toast.error(err?.message || 'Failed to update cell');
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
        </Stack>

        <TableContainer>
          <Table size="small" sx={{ minWidth: 1400 }}>
            <TableHead>
              <TableRow>
                <TableCell sx={{ minWidth: 170 }}>Slot / Vehicle</TableCell>
                {dayNumbers.map((d) => (
                  <TableCell key={d} align="center" sx={{ px: 0.5, minWidth: 34 }}>
                    {d}
                  </TableCell>
                ))}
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
                data.matrix.map((item) => (
                  <TableRow key={item.deployment._id} hover>
                    <TableCell>
                      <Typography variant="subtitle2">
                        {item.deployment.primaryVehicleId?.vehicleNo || item.deployment.deploymentCode}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {item.deployment.deploymentCode} • {item.deployment.customerId?.customerName}
                      </Typography>
                    </TableCell>
                    {dayNumbers.map((d) => {
                      const key = `${month}-${String(d).padStart(2, '0')}`;
                      const log = item.days[key];
                      const meta = log ? ATTENDANCE_STATUS_MAP[log.status] : null;
                      return (
                        <TableCell key={d} align="center" sx={{ px: 0.25 }}>
                          <Box
                            component="button"
                            type="button"
                            aria-label={`${item.deployment.deploymentCode} ${key}`}
                            onClick={() =>
                              setCellModal({
                                deployment: item.deployment,
                                dateKey: key,
                                status: log?.status || 'present',
                                startKm: log?.startKm ?? '',
                                endKm: log?.endKm ?? '',
                                penaltyAmount: log?.penaltyAmount ?? 0,
                                remarks: log?.remarks || '',
                              })
                            }
                            sx={{
                              width: 26,
                              height: 26,
                              border: 'none',
                              borderRadius: 0.75,
                              cursor: 'pointer',
                              fontSize: 11,
                              fontWeight: 700,
                              bgcolor: meta ? `${meta.color}.lighter` : 'background.neutral',
                              color: meta ? `${meta.color}.darker` : 'text.disabled',
                            }}
                          >
                            {meta ? meta.short : '-'}
                          </Box>
                        </TableCell>
                      );
                    })}
                    <TableCell align="right">{item.summary.present + item.summary.replacement}</TableCell>
                    <TableCell align="right">{item.summary.absent}</TableCell>
                    <TableCell align="right">{item.summary.totalKm}</TableCell>
                    <TableCell align="right">{item.summary.extraHours}</TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Dialog open={Boolean(cellModal)} onClose={() => setCellModal(null)} maxWidth="xs" fullWidth>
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
            <Stack direction="row" spacing={2}>
              <TextField
                fullWidth
                type="number"
                label="Start KM"
                value={cellModal?.startKm ?? ''}
                onChange={(e) => setCellModal((prev) => ({ ...prev, startKm: e.target.value }))}
              />
              <TextField
                fullWidth
                type="number"
                label="End KM"
                value={cellModal?.endKm ?? ''}
                onChange={(e) => setCellModal((prev) => ({ ...prev, endKm: e.target.value }))}
              />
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
          <Button onClick={() => setCellModal(null)} color="inherit">
            Cancel
          </Button>
          <Button variant="contained" onClick={handleSaveCell}>
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </DashboardContent>
  );
}
