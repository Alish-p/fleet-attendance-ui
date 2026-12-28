import dayjs from 'dayjs';
import { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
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
import LoadingButton from '@mui/lab/LoadingButton';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

import { paths } from 'src/routes/paths';

import axios, { endpoints } from 'src/utils/axios';
import { formatStr } from 'src/utils/format-time';

import { SHIFT_OPTIONS, VEHICLE_TYPE_OPTIONS } from 'src/constants/billing';

import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { RowActionsMenu } from 'src/components/table/row-actions-menu';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { useResourceList, useResourceMutations } from 'src/query/use-resource';

const EMPTY_FORM = {
  requestId: '',
  customerId: '',
  customerContractId: '',
  transporterId: '',
  transporterContractId: '',
  primaryVehicleId: '',
  driverId: '',
  billedVehicleType: 'BOLERO',
  vendorVehicleType: 'Pickup',
  city: '',
  hub: '',
  shiftHours: 12,
  monthlyDays: 30,
  startDate: dayjs().format('YYYY-MM-DD'),
};

export function DeploymentListView() {
  const [searchParams] = useSearchParams();
  const initialRequestId = searchParams.get('requestId') || '';

  const [createOpen, setCreateOpen] = useState(Boolean(initialRequestId));
  const [form, setForm] = useState(EMPTY_FORM);
  const [replaceTarget, setReplaceTarget] = useState(null);
  const [replaceForm, setReplaceForm] = useState({
    newVehicleId: '',
    driverId: '',
    effectiveDate: dayjs().format('YYYY-MM-DD'),
    reason: 'Breakdown replacement',
  });

  const { data, isLoading, refetch } = useResourceList('deployments', endpoints.deployments, {
    limit: 100,
  });
  const { data: requestsData } = useResourceList('requests', endpoints.requests, { limit: 200 });
  const { data: customersData } = useResourceList('customers', endpoints.customers, { limit: 200 });
  const { data: transportersData } = useResourceList('transporters', endpoints.transporters, {
    limit: 200,
  });
  const { data: vehiclesData } = useResourceList('vehicles', endpoints.vehicles, { limit: 300 });
  const { data: driversData } = useResourceList('drivers', endpoints.drivers, { limit: 300 });
  const { data: contractsData } = useResourceList('contracts', endpoints.contracts, {
    status: 'active',
    limit: 200,
  });
  const { createMutation } = useResourceMutations('deployments', endpoints.deployments);

  const rows = data?.results || [];
  const requests = requestsData?.results || [];
  const customers = customersData?.results || [];
  const transporters = transportersData?.results || [];
  const vehicles = vehiclesData?.results || [];
  const drivers = driversData?.results || [];
  const contracts = contractsData?.results || [];

  useEffect(() => {
    if (!initialRequestId || requests.length === 0) return;
    const reqDoc = requests.find((r) => r._id === initialRequestId);
    if (reqDoc) {
      setForm((prev) => ({
        ...prev,
        requestId: reqDoc._id,
        customerId: reqDoc.customerId?._id || reqDoc.customerId || '',
        customerContractId: reqDoc.customerContractId?._id || reqDoc.customerContractId || '',
        billedVehicleType: reqDoc.vehicleType || prev.billedVehicleType,
        vendorVehicleType: reqDoc.vehicleType || prev.vendorVehicleType,
        city: reqDoc.city || '',
        hub: reqDoc.hub || '',
        shiftHours: reqDoc.shiftHours || 12,
        monthlyDays: reqDoc.monthlyDays || 30,
      }));
    }
  }, [initialRequestId, requests]);

  const customerContracts = useMemo(
    () =>
      contracts.filter(
        (c) =>
          c.partyType === 'customer' &&
          (!form.customerId || String(c.customerId?._id || c.customerId) === form.customerId)
      ),
    [contracts, form.customerId]
  );

  const transporterContracts = useMemo(
    () =>
      contracts.filter(
        (c) =>
          c.partyType === 'transporter' &&
          (!form.transporterId ||
            String(c.transporterId?._id || c.transporterId) === form.transporterId)
      ),
    [contracts, form.transporterId]
  );

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      await createMutation.mutateAsync({
        ...form,
        requestId: form.requestId || null,
        customerContractId: form.customerContractId || null,
        transporterId: form.transporterId || null,
        transporterContractId: form.transporterContractId || null,
        driverId: form.driverId || null,
      });
      toast.success('Vehicle deployed');
      setCreateOpen(false);
      setForm(EMPTY_FORM);
    } catch (err) {
      toast.error(err?.message || 'Failed to deploy vehicle');
    }
  };

  const handleReplace = async (e) => {
    e.preventDefault();
    if (!replaceTarget) return;
    try {
      await axios.post(`${endpoints.deployments}/${replaceTarget._id}/replace-vehicle`, {
        ...replaceForm,
        driverId: replaceForm.driverId || undefined,
      });
      toast.success('Replacement vehicle recorded');
      setReplaceTarget(null);
      await refetch();
    } catch (err) {
      toast.error(err?.message || 'Failed to replace vehicle');
    }
  };

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading="Deployments"
        links={[{ name: 'Dashboard', href: paths.dashboard.root }, { name: 'Deployments' }]}
        action={
          <Button
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={() => setCreateOpen(true)}
          >
            Deploy Vehicle
          </Button>
        }
        sx={{ mb: 3 }}
      />

      <Card>
        <TableContainer>
          <Table size="small" sx={{ minWidth: 960 }}>
            <TableHead>
              <TableRow>
                <TableCell>Slot</TableCell>
                <TableCell>Customer / Billed As</TableCell>
                <TableCell>Transporter / Vendor As</TableCell>
                <TableCell>Active Vehicle</TableCell>
                <TableCell>City / Hub</TableCell>
                <TableCell>Shift</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right" sx={{ width: 56 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={28} />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8}>
                    <EmptyContent title="No vehicle deployments yet" sx={{ py: 4 }} />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading &&
                rows.map((row) => (
                  <TableRow key={row._id} hover>
                    <TableCell>
                      <Typography variant="subtitle2" color="warning.main">
                        {row.deploymentCode}
                      </Typography>
                      {row.requestId?.requestNo && (
                        <Typography variant="caption" color="text.secondary">
                          {row.requestId.requestNo}
                        </Typography>
                      )}
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">{row.customerId?.customerName || '-'}</Typography>
                      <Typography variant="caption" color="text.secondary">
                        {row.billedVehicleType}{' '}
                        {row.customerContractId?.contractNo
                          ? `• ${row.customerContractId.contractNo}`
                          : ''}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="body2">
                        {row.transporterId?.transportName || 'Own Fleet'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {row.vendorVehicleType || row.billedVehicleType}{' '}
                        {row.transporterContractId?.contractNo
                          ? `• ${row.transporterContractId.contractNo}`
                          : ''}
                      </Typography>
                    </TableCell>
                    <TableCell>
                      <Typography variant="subtitle2">
                        {row.primaryVehicleId?.vehicleNo || '-'}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {row.driverId?.driverName || 'No driver'}
                      </Typography>
                    </TableCell>
                    <TableCell>{[row.city, row.hub].filter(Boolean).join(' / ')}</TableCell>
                    <TableCell>{row.shiftHours}h</TableCell>
                    <TableCell>
                      <Label
                        color={
                          row.status === 'active'
                            ? 'success'
                            : row.status === 'paused'
                              ? 'warning'
                              : 'default'
                        }
                        variant="soft"
                      >
                        {row.status}
                      </Label>
                    </TableCell>
                    <TableCell align="right" sx={{ px: 1 }}>
                      <RowActionsMenu
                        row={row}
                        ariaLabel={`Actions for ${row.deploymentCode}`}
                        actions={[
                          {
                            label: 'Replace Vehicle',
                            icon: 'solar:refresh-circle-bold',
                            onClick: (item) => {
                              setReplaceTarget(item);
                              setReplaceForm({
                                newVehicleId: '',
                                driverId: item.driverId?._id || '',
                                effectiveDate: dayjs().format('YYYY-MM-DD'),
                                reason: 'Breakdown replacement',
                              });
                            },
                          },
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>

      <Dialog open={createOpen} onClose={() => setCreateOpen(false)} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleCreate}>
          <DialogTitle>Deploy Vehicle Slot</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                select
                label="Link Client Request (Optional)"
                value={form.requestId}
                onChange={(e) => setForm((prev) => ({ ...prev, requestId: e.target.value }))}
              >
                <MenuItem value="">Standalone</MenuItem>
                {requests.map((r) => (
                  <MenuItem key={r._id} value={r._id}>
                    {r.requestNo} — {r.customerId?.customerName} ({r.vehicleType}, {r.city})
                  </MenuItem>
                ))}
              </TextField>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  select
                  fullWidth
                  required
                  label="Customer"
                  value={form.customerId}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, customerId: e.target.value, customerContractId: '' }))
                  }
                >
                  {customers.map((c) => (
                    <MenuItem key={c._id} value={c._id}>
                      {c.customerName}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  fullWidth
                  label="Customer Contract"
                  value={form.customerContractId}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, customerContractId: e.target.value }))
                  }
                >
                  <MenuItem value="">None</MenuItem>
                  {customerContracts.map((c) => (
                    <MenuItem key={c._id} value={c._id}>
                      {c.contractNo} {c.title ? `— ${c.title}` : ''}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  select
                  fullWidth
                  label="Transporter"
                  value={form.transporterId}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      transporterId: e.target.value,
                      transporterContractId: '',
                    }))
                  }
                >
                  <MenuItem value="">Own Fleet</MenuItem>
                  {transporters.map((t) => (
                    <MenuItem key={t._id} value={t._id}>
                      {t.transportName}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  fullWidth
                  label="Vendor Contract"
                  value={form.transporterContractId}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, transporterContractId: e.target.value }))
                  }
                >
                  <MenuItem value="">None</MenuItem>
                  {transporterContracts.map((c) => (
                    <MenuItem key={c._id} value={c._id}>
                      {c.contractNo} {c.title ? `— ${c.title}` : ''}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  select
                  fullWidth
                  required
                  label="Primary Vehicle"
                  value={form.primaryVehicleId}
                  onChange={(e) => setForm((prev) => ({ ...prev, primaryVehicleId: e.target.value }))}
                >
                  {vehicles.map((v) => (
                    <MenuItem key={v._id} value={v._id}>
                      {v.vehicleNo} ({v.vehicleType})
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  fullWidth
                  label="Driver"
                  value={form.driverId}
                  onChange={(e) => setForm((prev) => ({ ...prev, driverId: e.target.value }))}
                >
                  <MenuItem value="">Unassigned</MenuItem>
                  {drivers.map((d) => (
                    <MenuItem key={d._id} value={d._id}>
                      {d.driverName}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  select
                  fullWidth
                  required
                  label="Billed Vehicle Type"
                  value={form.billedVehicleType}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, billedVehicleType: e.target.value }))
                  }
                >
                  {VEHICLE_TYPE_OPTIONS.map((v) => (
                    <MenuItem key={v} value={v}>
                      {v}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  select
                  fullWidth
                  label="Vendor Vehicle Type"
                  value={form.vendorVehicleType}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, vendorVehicleType: e.target.value }))
                  }
                >
                  {VEHICLE_TYPE_OPTIONS.map((v) => (
                    <MenuItem key={v} value={v}>
                      {v}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  fullWidth
                  required
                  label="City"
                  value={form.city}
                  onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                />
                <TextField
                  fullWidth
                  label="Hub / Site"
                  value={form.hub}
                  onChange={(e) => setForm((prev) => ({ ...prev, hub: e.target.value }))}
                />
                <TextField
                  select
                  fullWidth
                  label="Shift"
                  value={form.shiftHours}
                  onChange={(e) => setForm((prev) => ({ ...prev, shiftHours: e.target.value }))}
                >
                  {SHIFT_OPTIONS.map((h) => (
                    <MenuItem key={h} value={h}>
                      {h}h
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
              <DatePicker
                label="Start Date"
                format={formatStr.split.date}
                value={form.startDate ? dayjs(form.startDate) : null}
                onChange={(newValue) =>
                  setForm((prev) => ({
                    ...prev,
                    startDate: newValue && newValue.isValid() ? newValue.format('YYYY-MM-DD') : '',
                  }))
                }
                slotProps={{ textField: { fullWidth: true, required: true } }}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setCreateOpen(false)} color="inherit">
              Cancel
            </Button>
            <LoadingButton type="submit" variant="contained" loading={createMutation.isPending}>
              Deploy
            </LoadingButton>
          </DialogActions>
        </Box>
      </Dialog>

      <Dialog open={Boolean(replaceTarget)} onClose={() => setReplaceTarget(null)} maxWidth="xs" fullWidth>
        <Box component="form" onSubmit={handleReplace}>
          <DialogTitle>Replace Vehicle — {replaceTarget?.deploymentCode}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                select
                required
                label="Replacement Vehicle"
                value={replaceForm.newVehicleId}
                onChange={(e) =>
                  setReplaceForm((prev) => ({ ...prev, newVehicleId: e.target.value }))
                }
              >
                {vehicles.map((v) => (
                  <MenuItem key={v._id} value={v._id}>
                    {v.vehicleNo} ({v.vehicleType})
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                select
                label="Driver"
                value={replaceForm.driverId}
                onChange={(e) => setReplaceForm((prev) => ({ ...prev, driverId: e.target.value }))}
              >
                <MenuItem value="">Keep existing</MenuItem>
                {drivers.map((d) => (
                  <MenuItem key={d._id} value={d._id}>
                    {d.driverName}
                  </MenuItem>
                ))}
              </TextField>
              <DatePicker
                label="Effective Date"
                format={formatStr.split.date}
                value={replaceForm.effectiveDate ? dayjs(replaceForm.effectiveDate) : null}
                onChange={(newValue) =>
                  setReplaceForm((prev) => ({
                    ...prev,
                    effectiveDate:
                      newValue && newValue.isValid() ? newValue.format('YYYY-MM-DD') : '',
                  }))
                }
                slotProps={{ textField: { fullWidth: true, required: true } }}
              />
              <TextField
                label="Reason"
                value={replaceForm.reason}
                onChange={(e) => setReplaceForm((prev) => ({ ...prev, reason: e.target.value }))}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setReplaceTarget(null)} color="inherit">
              Cancel
            </Button>
            <Button type="submit" variant="contained">
              Save Replacement
            </Button>
          </DialogActions>
        </Box>
      </Dialog>
    </DashboardContent>
  );
}
