import dayjs from 'dayjs';
import { useRef, useMemo, useState, useEffect } from 'react';
import { toast } from 'sonner';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import CardHeader from '@mui/material/CardHeader';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import LoadingButton from '@mui/lab/LoadingButton';
import Autocomplete from '@mui/material/Autocomplete';
import ToggleButton from '@mui/material/ToggleButton';
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

import { paths } from 'src/routes/paths';
import { useRouter, useParams } from 'src/routes/hooks';

import { useBoolean } from 'src/hooks/use-boolean';
import { useVehicleTypes } from 'src/hooks/use-vehicle-types';

import { endpoints } from 'src/utils/axios';
import { formatStr } from 'src/utils/format-time';

import {
  BILLING_BASIS_OPTIONS,
  EXTRA_HOUR_BASIS_OPTIONS,
} from 'src/constants/billing';

import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { DialogSelectButton } from 'src/components/dialog-select-button';
import {
  CustomerSelectDialog,
  TransporterSelectDialog,
} from 'src/components/entity-dialogs';

import { useResourceItem, useResourceMutations } from 'src/query/use-resource';

const EMPTY_SLAB = {
  vehicleType: '',
  monthlyDays: 30,
  contractHours: 12,
  monthlyKm: 3000,
  baseRate: 68000,
  extraKmRate: 10,
  extraHourRate: 100,
};

export function ContractFormView() {
  const router = useRouter();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const customerDialog = useBoolean();
  const transporterDialog = useBoolean();
  const hasInitializedDefaultSlab = useRef(false);
  const { vehicleTypes, defaultVehicleType, getVehicleTypeLabel } = useVehicleTypes();
  const vehicleTypeValues = useMemo(() => vehicleTypes.map((opt) => opt.value), [vehicleTypes]);
  const { data: existing } = useResourceItem('contracts', endpoints.contracts, id);
  const { createMutation, updateMutation } = useResourceMutations('contracts', endpoints.contracts);

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [selectedTransporter, setSelectedTransporter] = useState(null);
  const [form, setForm] = useState({
    partyType: 'customer',
    customerId: '',
    transporterId: '',
    title: '',
    city: '',
    hub: '',
    billingBasis: 'full',
    extraHourBasis: 'daily',
    effectiveFrom: dayjs().startOf('month').format('YYYY-MM-DD'),
    effectiveTo: dayjs().add(1, 'year').endOf('month').format('YYYY-MM-DD'),
    status: 'active',
    notes: '',
    slabs: [{ ...EMPTY_SLAB }],
  });

  useEffect(() => {
    if (!existing) return;
    setForm({
      partyType: existing.partyType || 'customer',
      customerId: existing.customerId?._id || existing.customerId || '',
      transporterId: existing.transporterId?._id || existing.transporterId || '',
      title: existing.title || '',
      city: existing.city || '',
      hub: existing.hub || '',
      billingBasis: existing.billingBasis || 'full',
      extraHourBasis: existing.extraHourBasis || 'daily',
      effectiveFrom: existing.effectiveFrom ? dayjs(existing.effectiveFrom).format('YYYY-MM-DD') : '',
      effectiveTo: existing.effectiveTo ? dayjs(existing.effectiveTo).format('YYYY-MM-DD') : '',
      status: existing.status || 'active',
      notes: existing.notes || '',
      slabs: existing.slabs?.length ? existing.slabs : [{ ...EMPTY_SLAB }],
    });
    if (existing.customerId && typeof existing.customerId === 'object') {
      setSelectedCustomer(existing.customerId);
    }
    if (existing.transporterId && typeof existing.transporterId === 'object') {
      setSelectedTransporter(existing.transporterId);
    }
  }, [existing]);

  useEffect(() => {
    if (isEdit || hasInitializedDefaultSlab.current || !defaultVehicleType) return;
    hasInitializedDefaultSlab.current = true;
    setForm((prev) => ({
      ...prev,
      slabs: prev.slabs.map((slab, idx) =>
        idx === 0 && !slab.vehicleType ? { ...slab, vehicleType: defaultVehicleType } : slab
      ),
    }));
  }, [isEdit, defaultVehicleType]);

  const updateSlab = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      slabs: prev.slabs.map((slab, i) => (i === index ? { ...slab, [field]: value } : slab)),
    }));
  };

  const handleDuplicateSlab = (index) => {
    const base = form.slabs[index];
    setForm((prev) => ({
      ...prev,
      slabs: [
        ...prev.slabs.slice(0, index + 1),
        { ...base, monthlyKm: Number(base.monthlyKm || 0) + 500 },
        ...prev.slabs.slice(index + 1),
      ],
    }));
  };

  const handleRemoveSlab = (index) => {
    if (form.slabs.length === 1) return;
    setForm((prev) => ({
      ...prev,
      slabs: prev.slabs.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.effectiveFrom || !form.effectiveTo) {
      toast.error('Effective date range is required');
      return;
    }
    if (form.partyType === 'customer' && !form.customerId) {
      toast.error('Please select a customer');
      return;
    }
    if (form.partyType === 'transporter' && !form.transporterId) {
      toast.error('Please select a transporter');
      return;
    }
    try {
      const payload = {
        ...form,
        slabs: form.slabs.map((s) => ({
          vehicleType: String(s.vehicleType).trim(),
          monthlyDays: Number(s.monthlyDays) || 30,
          contractHours: Number(s.contractHours) || 12,
          monthlyKm: Number(s.monthlyKm) || 0,
          baseRate: Number(s.baseRate) || 0,
          extraKmRate: Number(s.extraKmRate) || 0,
          extraHourRate: Number(s.extraHourRate) || 0,
        })),
      };

      if (isEdit) {
        await updateMutation.mutateAsync({ id, payload });
        toast.success('Contract updated');
      } else {
        await createMutation.mutateAsync(payload);
        toast.success('Contract created');
      }
      router.push(paths.dashboard.contract.root);
    } catch (err) {
      toast.error(err?.message || 'Failed to save contract');
    }
  };

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={isEdit ? 'Edit Contract' : 'Create Contract'}
        links={[
          { name: 'Dashboard', href: paths.dashboard.root },
          { name: 'Contracts', href: paths.dashboard.contract.root },
          { name: isEdit ? 'Edit' : 'Create' },
        ]}
        sx={{ mb: { xs: 3, md: 4 } }}
      />

      <Stack alignItems="center" sx={{ mb: { xs: 3, md: 4 } }}>
        <ToggleButtonGroup
          exclusive
          color="warning"
          value={form.partyType}
          onChange={(_, val) => {
            if (val) setForm((prev) => ({ ...prev, partyType: val }));
          }}
        >
          <ToggleButton value="customer">Customer</ToggleButton>
          <ToggleButton value="transporter">Transporter</ToggleButton>
        </ToggleButtonGroup>
      </Stack>

      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={3}>
          <Card>
            <CardHeader title="Contract Details" sx={{ mb: 2 }} />
            <Divider />
            <Stack spacing={2.5} sx={{ p: 3 }}>
              <Grid container spacing={2}>
                <Grid item xs={12} md={4}>
                  {form.partyType === 'customer' ? (
                    <DialogSelectButton
                      onClick={customerDialog.onTrue}
                      placeholder="Select Customer *"
                      selected={selectedCustomer?.customerName}
                      iconName="solar:user"
                      iconNameSelected="solar:user-bold"
                    />
                  ) : (
                    <DialogSelectButton
                      onClick={transporterDialog.onTrue}
                      placeholder="Select Transporter *"
                      selected={selectedTransporter?.transportName}
                      iconName="mdi:truck"
                      iconNameSelected="mdi:truck-outline"
                    />
                  )}
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField
                    fullWidth
                    label="Contract Title (Optional)"
                    value={form.title}
                    onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  />
                </Grid>
                <Grid item xs={6} md={2}>
                  <TextField
                    fullWidth
                    label="City (Optional)"
                    value={form.city}
                    onChange={(e) => setForm((prev) => ({ ...prev, city: e.target.value }))}
                  />
                </Grid>
                <Grid item xs={6} md={2}>
                  <TextField
                    fullWidth
                    label="Hub (Optional)"
                    value={form.hub}
                    onChange={(e) => setForm((prev) => ({ ...prev, hub: e.target.value }))}
                  />
                </Grid>

                {/* Effective date range + status in one line */}
                <Grid item xs={12} md={4}>
                  <DatePicker
                    label="Effective From"
                    format={formatStr.split.date}
                    value={form.effectiveFrom ? dayjs(form.effectiveFrom) : null}
                    onChange={(newValue) =>
                      setForm((prev) => ({
                        ...prev,
                        effectiveFrom:
                          newValue && newValue.isValid() ? newValue.format('YYYY-MM-DD') : '',
                      }))
                    }
                    slotProps={{ textField: { fullWidth: true, required: true } }}
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <DatePicker
                    label="Effective To"
                    format={formatStr.split.date}
                    value={form.effectiveTo ? dayjs(form.effectiveTo) : null}
                    onChange={(newValue) =>
                      setForm((prev) => ({
                        ...prev,
                        effectiveTo:
                          newValue && newValue.isValid() ? newValue.format('YYYY-MM-DD') : '',
                      }))
                    }
                    slotProps={{ textField: { fullWidth: true, required: true } }}
                  />
                </Grid>
                <Grid item xs={12} md={4}>
                  <TextField
                    select
                    fullWidth
                    label="Status"
                    value={form.status}
                    onChange={(e) => setForm((prev) => ({ ...prev, status: e.target.value }))}
                  >
                    <MenuItem value="active">Active</MenuItem>
                    <MenuItem value="inactive">Inactive</MenuItem>
                  </TextField>
                </Grid>

                <Grid item xs={12} md={6}>
                  <TextField
                    select
                    fullWidth
                    label="Billing Basis"
                    value={form.billingBasis}
                    onChange={(e) => setForm((prev) => ({ ...prev, billingBasis: e.target.value }))}
                  >
                    {BILLING_BASIS_OPTIONS.map((o) => (
                      <MenuItem key={o.value} value={o.value}>
                        {o.label}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>
                <Grid item xs={12} md={6}>
                  <TextField
                    select
                    fullWidth
                    label="Extra Hour Basis"
                    value={form.extraHourBasis}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, extraHourBasis: e.target.value }))
                    }
                  >
                    {EXTRA_HOUR_BASIS_OPTIONS.map((o) => (
                      <MenuItem key={o.value} value={o.value}>
                        {o.label}
                      </MenuItem>
                    ))}
                  </TextField>
                </Grid>

                <Grid item xs={12}>
                  <TextField
                    fullWidth
                    multiline
                    rows={2}
                    label="Notes (Optional)"
                    value={form.notes}
                    onChange={(e) => setForm((prev) => ({ ...prev, notes: e.target.value }))}
                  />
                </Grid>
              </Grid>
            </Stack>
          </Card>

          <Card>
            <CardHeader
              title="Monthly Rate Slabs"
              subheader="Define vehicle-wise monthly KM & hours slabs with extra KM / extra hour rates."
              action={
                <Button
                  variant="outlined"
                  startIcon={<Iconify icon="mingcute:add-line" />}
                  onClick={() =>
                    setForm((prev) => ({
                      ...prev,
                      slabs: [...prev.slabs, { ...EMPTY_SLAB, vehicleType: defaultVehicleType }],
                    }))
                  }
                >
                  Add Slab
                </Button>
              }
              sx={{ mb: 2 }}
            />
            <Divider />
            <Stack spacing={1.5} sx={{ p: 3, overflowX: 'auto' }}>
              {form.slabs.map((slab, idx) => (
                <Stack
                  key={idx}
                  direction="row"
                  spacing={1.5}
                  alignItems="center"
                  sx={{ minWidth: 920 }}
                >
                  <Autocomplete
                    freeSolo
                    size="small"
                    options={vehicleTypeValues}
                    value={slab.vehicleType || ''}
                    getOptionLabel={(option) =>
                      typeof option === 'string' ? getVehicleTypeLabel(option) : ''
                    }
                    onChange={(_, newValue) => updateSlab(idx, 'vehicleType', newValue || '')}
                    onInputChange={(_, newInputValue, reason) => {
                      if (reason === 'input' || reason === 'clear') {
                        updateSlab(idx, 'vehicleType', newInputValue);
                      }
                    }}
                    renderInput={(params) => (
                      <TextField
                        {...params}
                        required
                        label={idx === 0 ? 'Vehicle Type' : undefined}
                        placeholder="Select or type"
                      />
                    )}
                    sx={{ flex: 2, minWidth: 160 }}
                  />
                  <TextField
                    size="small"
                    type="number"
                    label={idx === 0 ? 'Days' : undefined}
                    value={slab.monthlyDays}
                    onChange={(e) => updateSlab(idx, 'monthlyDays', e.target.value)}
                    sx={{ width: 90 }}
                  />
                  <TextField
                    size="small"
                    required
                    type="number"
                    label={idx === 0 ? 'Hrs' : undefined}
                    value={slab.contractHours}
                    onChange={(e) => updateSlab(idx, 'contractHours', e.target.value)}
                    sx={{ width: 90 }}
                  />
                  <TextField
                    size="small"
                    required
                    type="number"
                    label={idx === 0 ? 'Monthly KM' : undefined}
                    value={slab.monthlyKm}
                    onChange={(e) => updateSlab(idx, 'monthlyKm', e.target.value)}
                    sx={{ width: 130 }}
                  />
                  <TextField
                    size="small"
                    required
                    type="number"
                    label={idx === 0 ? 'Base Rate (₹)' : undefined}
                    value={slab.baseRate}
                    onChange={(e) => updateSlab(idx, 'baseRate', e.target.value)}
                    sx={{ width: 140 }}
                  />
                  <TextField
                    size="small"
                    type="number"
                    label={idx === 0 ? 'Extra KM (₹)' : undefined}
                    value={slab.extraKmRate}
                    onChange={(e) => updateSlab(idx, 'extraKmRate', e.target.value)}
                    sx={{ width: 120 }}
                  />
                  <TextField
                    size="small"
                    type="number"
                    label={idx === 0 ? 'Extra Hr (₹)' : undefined}
                    value={slab.extraHourRate}
                    onChange={(e) => updateSlab(idx, 'extraHourRate', e.target.value)}
                    sx={{ width: 120 }}
                  />
                  <Stack direction="row" spacing={0.5} sx={{ width: 80, justifyContent: 'flex-end' }}>
                    <IconButton
                      aria-label="Duplicate slab (+500 KM)"
                      onClick={() => handleDuplicateSlab(idx)}
                      size="small"
                    >
                      <Iconify icon="solar:copy-bold" width={18} />
                    </IconButton>
                    <IconButton
                      aria-label="Remove slab"
                      color="error"
                      disabled={form.slabs.length === 1}
                      onClick={() => handleRemoveSlab(idx)}
                      size="small"
                    >
                      <Iconify icon="solar:trash-bin-trash-bold" width={18} />
                    </IconButton>
                  </Stack>
                </Stack>
              ))}
              <Typography variant="caption" color="text.secondary">
                Tip: click the copy icon to duplicate a slab and automatically increment Monthly KM by 500.
              </Typography>
            </Stack>
          </Card>

          <Stack direction="row" justifyContent="flex-end" spacing={2}>
            <Button
              color="inherit"
              variant="outlined"
              onClick={() => router.push(paths.dashboard.contract.root)}
            >
              Cancel
            </Button>
            <LoadingButton
              type="submit"
              variant="contained"
              loading={createMutation.isPending || updateMutation.isPending}
            >
              {isEdit ? 'Save Contract' : 'Create Contract'}
            </LoadingButton>
          </Stack>
        </Stack>
      </Box>
      <CustomerSelectDialog
        open={customerDialog.value}
        onClose={customerDialog.onFalse}
        selectedCustomer={selectedCustomer}
        onCustomerChange={(customer) => {
          setSelectedCustomer(customer);
          setForm((prev) => ({ ...prev, customerId: customer?._id || '' }));
        }}
      />

      <TransporterSelectDialog
        open={transporterDialog.value}
        onClose={transporterDialog.onFalse}
        selectedTransporter={selectedTransporter}
        onTransporterChange={(transporter) => {
          setSelectedTransporter(transporter);
          setForm((prev) => ({ ...prev, transporterId: transporter?._id || '' }));
        }}
      />
    </DashboardContent>
  );
}
