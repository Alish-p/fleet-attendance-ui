import dayjs from 'dayjs';
import { useState, useMemo } from 'react';
import { toast } from 'sonner';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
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
import LinearProgress from '@mui/material/LinearProgress';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';
import { RouterLink } from 'src/routes/components';

import { useBoolean } from 'src/hooks/use-boolean';
import { useVehicleTypes } from 'src/hooks/use-vehicle-types';

import { endpoints } from 'src/utils/axios';
import { formatStr } from 'src/utils/format-time';

import { SHIFT_OPTIONS } from 'src/constants/billing';

import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { CustomerSelectDialog } from 'src/components/entity-dialogs';
import { DialogSelectButton } from 'src/components/dialog-select-button';
import { RowActionsMenu } from 'src/components/table/row-actions-menu';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { useTable, TablePaginationCustom } from 'src/components/table';

import { useResourceList, useResourceMutations } from 'src/query/use-resource';

const STATUS_COLORS = {
  open: 'warning',
  partially_fulfilled: 'info',
  fulfilled: 'success',
  closed: 'default',
  cancelled: 'error',
};

const EMPTY_FORM = {
  customerId: '',
  customerContractId: '',
  city: '',
  hub: '',
  vehicleType: '',
  shiftHours: 12,
  monthlyDays: 30,
  quantity: 1,
  startDate: dayjs().format('YYYY-MM-DD'),
  notes: '',
};

export function VehicleRequestListView() {
  const router = useRouter();
  const table = useTable({ defaultRowsPerPage: 10, syncToUrl: true });
  const customerDialog = useBoolean();
  const { vehicleTypes, defaultVehicleType, getVehicleTypeLabel } = useVehicleTypes();
  const [open, setOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);

  const { data, isLoading } = useResourceList('requests', endpoints.requests, {
    page: table.page + 1,
    rowsPerPage: table.rowsPerPage,
  });
  const { data: contractsData } = useResourceList('contracts', endpoints.contracts, {
    partyType: 'customer',
    status: 'active',
    limit: 200,
  });
  const { createMutation } = useResourceMutations('requests', endpoints.requests);

  const rows = data?.results || [];
  const totalCount = data?.total || 0;
  const customerContracts = useMemo(
    () =>
      (contractsData?.results || []).filter(
        (c) => !form.customerId || String(c.customerId?._id || c.customerId) === form.customerId
      ),
    [contractsData, form.customerId]
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.customerId) {
      toast.error('Please select a customer');
      return;
    }
    try {
      await createMutation.mutateAsync({
        ...form,
        customerContractId: form.customerContractId || null,
        quantity: Number(form.quantity) || 1,
        shiftHours: Number(form.shiftHours) || 12,
        monthlyDays: Number(form.monthlyDays) || 30,
      });
      toast.success('Client request created');
      setOpen(false);
      setSelectedCustomer(null);
      setForm({ ...EMPTY_FORM, vehicleType: defaultVehicleType });
    } catch (err) {
      toast.error(err?.message || 'Failed to create request');
    }
  };

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading="Client Requests"
        links={[{ name: 'Dashboard', href: paths.dashboard.root }, { name: 'Client Requests' }]}
        action={
          <Button
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={() => {
              setForm((prev) => ({
                ...prev,
                vehicleType: prev.vehicleType || defaultVehicleType,
              }));
              setOpen(true);
            }}
          >
            New Request
          </Button>
        }
        sx={{ mb: 3 }}
      />

      <Card>
        <TableContainer>
          <Table size="small" sx={{ minWidth: 820 }}>
            <TableHead>
              <TableRow>
                <TableCell>Request</TableCell>
                <TableCell>Customer</TableCell>
                <TableCell>City / Hub</TableCell>
                <TableCell>Vehicle / Shift</TableCell>
                <TableCell>Fulfillment</TableCell>
                <TableCell>Start Date</TableCell>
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
                    <EmptyContent title="No client requests yet" sx={{ py: 4 }} />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading &&
                rows.map((row) => {
                  const pct = Math.min(100, Math.round(((row.fulfilledCount || 0) / Math.max(1, row.quantity)) * 100));
                  return (
                    <TableRow key={row._id} hover>
                      <TableCell>
                        <Typography variant="subtitle2">{row.requestNo}</Typography>
                        {row.customerContractId?.contractNo && (
                          <Typography variant="caption" color="text.secondary">
                            {row.customerContractId.contractNo}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        {row.customerId?._id ? (
                          <Link
                            component={RouterLink}
                            href={paths.dashboard.customer.details(row.customerId._id)}
                            color="inherit"
                            underline="hover"
                          >
                            {row.customerId.customerName}
                          </Link>
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell>{[row.city, row.hub].filter(Boolean).join(' / ')}</TableCell>
                      <TableCell>
                        {getVehicleTypeLabel(row.vehicleType) || '-'} • {row.shiftHours}h
                      </TableCell>
                      <TableCell sx={{ width: 160 }}>
                        <Typography variant="caption">
                          {row.fulfilledCount || 0} / {row.quantity} deployed
                        </Typography>
                        <LinearProgress
                          variant="determinate"
                          value={pct}
                          color={pct >= 100 ? 'success' : 'warning'}
                          sx={{ mt: 0.5, height: 6, borderRadius: 1 }}
                        />
                      </TableCell>
                      <TableCell>{dayjs(row.startDate).format('DD MMM YYYY')}</TableCell>
                      <TableCell>
                        <Label color={STATUS_COLORS[row.status] || 'default'} variant="soft">
                          {row.status.replace('_', ' ')}
                        </Label>
                      </TableCell>
                      <TableCell align="right" sx={{ px: 1 }}>
                        <RowActionsMenu
                          row={row}
                          ariaLabel={`Actions for ${row.requestNo}`}
                          actions={[
                            {
                              label: 'Deploy Vehicle',
                              icon: 'mingcute:truck-line',
                              disabled: row.fulfilledCount >= row.quantity,
                              disabledReason: 'All requested vehicles deployed',
                              onClick: (item) =>
                                router.push(`${paths.dashboard.deployment.root}?requestId=${item._id}`),
                            },
                          ]}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePaginationCustom
          count={totalCount}
          page={table.page}
          rowsPerPage={table.rowsPerPage}
          onPageChange={table.onChangePage}
          onRowsPerPageChange={table.onChangeRowsPerPage}
        />
      </Card>

      <Dialog open={open} onClose={() => setOpen(false)} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleSubmit}>
          <DialogTitle>New Client Request</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2.5} sx={{ pt: 1 }}>
              <DialogSelectButton
                onClick={customerDialog.onTrue}
                placeholder="Select Customer *"
                selected={selectedCustomer?.customerName}
                iconName="solar:user"
                iconNameSelected="solar:user-bold"
              />
              <TextField
                select
                label="Customer Contract (Optional)"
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
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  select
                  fullWidth
                  required
                  label="Vehicle Type"
                  value={form.vehicleType}
                  onChange={(e) => setForm((prev) => ({ ...prev, vehicleType: e.target.value }))}
                >
                  {vehicleTypes.map((v) => (
                    <MenuItem key={v.value} value={v.value}>
                      {v.label}
                    </MenuItem>
                  ))}
                  {form.vehicleType &&
                    !vehicleTypes.some((v) => v.value === form.vehicleType) && (
                      <MenuItem value={form.vehicleType}>{form.vehicleType}</MenuItem>
                    )}
                </TextField>
                <TextField
                  select
                  fullWidth
                  label="Shift Hours"
                  value={form.shiftHours}
                  onChange={(e) => setForm((prev) => ({ ...prev, shiftHours: e.target.value }))}
                >
                  {SHIFT_OPTIONS.map((h) => (
                    <MenuItem key={h} value={h}>
                      {h} hrs
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  fullWidth
                  required
                  type="number"
                  label="Vehicles Needed"
                  value={form.quantity}
                  onChange={(e) => setForm((prev) => ({ ...prev, quantity: e.target.value }))}
                />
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
              <TextField
                multiline
                rows={2}
                label="Notes"
                value={form.notes}
                onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setOpen(false)} color="inherit">
              Cancel
            </Button>
            <LoadingButton type="submit" variant="contained" loading={createMutation.isPending}>
              Create Request
            </LoadingButton>
          </DialogActions>
        </Box>
      </Dialog>
      <CustomerSelectDialog
        open={customerDialog.value}
        onClose={customerDialog.onFalse}
        selectedCustomer={selectedCustomer}
        onCustomerChange={(customer) => {
          setSelectedCustomer(customer);
          setForm((prev) => ({
            ...prev,
            customerId: customer?._id || '',
            customerContractId: '',
          }));
        }}
      />
    </DashboardContent>
  );
}
