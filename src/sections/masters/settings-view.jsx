import { useMemo, useState, useEffect } from 'react';
import { toast } from 'sonner';

import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import CardHeader from '@mui/material/CardHeader';
import LoadingButton from '@mui/lab/LoadingButton';
import Autocomplete, { createFilterOptions } from '@mui/material/Autocomplete';

import { normalizeVehicleTypes } from 'src/hooks/use-vehicle-types';

import { STATES } from 'src/constants/states';
import {
  SHIFT_OPTIONS,
  BILLING_BASIS_OPTIONS,
  CUSTOMER_TAX_OPTIONS,
  DEFAULT_VEHICLE_TYPES,
  EXTRA_HOUR_BASIS_OPTIONS,
  TRANSPORTER_TAX_OPTIONS,
} from 'src/constants/billing';

import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { useTenant, useUpdateTenant } from 'src/query/use-tenant';

const filterVehicleTypes = createFilterOptions();

export function SettingsView() {
  const { data: tenant } = useTenant();
  const updateTenant = useUpdateTenant();

  const [form, setForm] = useState({
    name: '',
    tagline: '',
    addressLine1: '',
    city: '',
    state: '',
    pincode: '',
    email: '',
    phone: '',
    gstNumber: '',
    panNumber: '',
    bankName: '',
    accNo: '',
    ifsc: '',
    vehicleTypes: DEFAULT_VEHICLE_TYPES,
    defaultShiftHours: 12,
    defaultMonthlyDays: 30,
    defaultBillingBasis: 'full',
    defaultExtraHourBasis: 'daily',
    invoiceTaxType: 'FCM_18',
    invoiceDueInDays: 10,
    sacCode: '996511',
    transporterTaxType: 'EXEMPT_0',
    defaultTdsPercentage: 1,
  });

  const vehicleTypeOptions = useMemo(
    () => normalizeVehicleTypes([...form.vehicleTypes, ...DEFAULT_VEHICLE_TYPES]),
    [form.vehicleTypes]
  );

  useEffect(() => {
    if (!tenant) return;
    const configuredTypes = normalizeVehicleTypes(tenant.config?.vehicle?.types);
    setForm({
      name: tenant.name || '',
      tagline: tenant.tagline || '',
      addressLine1: tenant.address?.line1 || '',
      city: tenant.address?.city || '',
      state: tenant.address?.state || '',
      pincode: tenant.address?.pincode || '',
      email: tenant.contactDetails?.email || '',
      phone: tenant.contactDetails?.phone || '',
      gstNumber: tenant.legalInfo?.gstNumber || '',
      panNumber: tenant.legalInfo?.panNumber || '',
      bankName: tenant.bankDetails?.name || '',
      accNo: tenant.bankDetails?.accNo || '',
      ifsc: tenant.bankDetails?.ifsc || '',
      vehicleTypes: configuredTypes.length > 0 ? configuredTypes : DEFAULT_VEHICLE_TYPES,
      defaultShiftHours: tenant.config?.attendance?.defaultShiftHours || 12,
      defaultMonthlyDays: tenant.config?.attendance?.defaultMonthlyDays || 30,
      defaultBillingBasis: tenant.config?.attendance?.defaultBillingBasis || 'full',
      defaultExtraHourBasis: tenant.config?.attendance?.defaultExtraHourBasis || 'daily',
      invoiceTaxType: tenant.config?.invoice?.defaultTaxType || 'FCM_18',
      invoiceDueInDays: tenant.config?.invoice?.defaultDueInDays || 10,
      sacCode: tenant.config?.invoice?.sacCode || '996511',
      transporterTaxType: tenant.config?.transporterPayment?.defaultTaxType || 'EXEMPT_0',
      defaultTdsPercentage: tenant.config?.transporterPayment?.defaultTdsPercentage ?? 1,
    });
  }, [tenant]);

  const setField = (key) => (e) =>
    setForm((prev) => ({ ...prev, [key]: e.target.value }));

  const handleVehicleTypesChange = (_, newValue) => {
    const normalized = normalizeVehicleTypes(
      newValue.map((item) => (item?.inputValue ? item.inputValue : item))
    );
    setForm((prev) => ({ ...prev, vehicleTypes: normalized }));
  };

  const handleSave = async () => {
    if (form.vehicleTypes.length === 0) {
      toast.error('At least one vehicle type is required');
      return;
    }
    try {
      await updateTenant.mutateAsync({
        name: form.name,
        tagline: form.tagline,
        address: {
          line1: form.addressLine1,
          city: form.city,
          state: form.state,
          pincode: form.pincode,
        },
        contactDetails: { email: form.email, phone: form.phone },
        legalInfo: { gstNumber: form.gstNumber, panNumber: form.panNumber, registeredState: form.state },
        bankDetails: { name: form.bankName, accNo: form.accNo, ifsc: form.ifsc },
        config: {
          vehicle: {
            types: form.vehicleTypes,
          },
          attendance: {
            defaultShiftHours: Number(form.defaultShiftHours),
            defaultMonthlyDays: Number(form.defaultMonthlyDays),
            defaultBillingBasis: form.defaultBillingBasis,
            defaultExtraHourBasis: form.defaultExtraHourBasis,
          },
          invoice: {
            defaultTaxType: form.invoiceTaxType,
            defaultDueInDays: Number(form.invoiceDueInDays),
            sacCode: form.sacCode,
          },
          transporterPayment: {
            defaultTaxType: form.transporterTaxType,
            defaultTdsPercentage: Number(form.defaultTdsPercentage),
          },
        },
      });
      toast.success('Settings saved');
    } catch (err) {
      toast.error(err?.message || 'Failed to save settings');
    }
  };

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading="Settings"
        links={[{ name: 'Dashboard', href: '/dashboard' }, { name: 'Settings' }]}
        sx={{ mb: 3 }}
      />

      <Stack spacing={3}>
        <Card>
          <CardHeader title="Company Details" sx={{ mb: 2 }} />
          <Divider />
          <Grid container spacing={2.5} sx={{ p: 3 }}>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Company Name" value={form.name} onChange={setField('name')} />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="Tagline" value={form.tagline} onChange={setField('tagline')} />
            </Grid>
            <Grid item xs={12}>
              <TextField fullWidth label="Address Line 1" value={form.addressLine1} onChange={setField('addressLine1')} />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField fullWidth label="City" value={form.city} onChange={setField('city')} />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField
                select
                fullWidth
                label="State"
                value={form.state}
                onChange={setField('state')}
                SelectProps={{ MenuProps: { PaperProps: { sx: { maxHeight: 280 } } } }}
              >
                <MenuItem value="">None</MenuItem>
                <Divider sx={{ borderStyle: 'dashed' }} />
                {STATES.map((state) => (
                  <MenuItem key={state.value} value={state.value}>
                    {state.label}
                  </MenuItem>
                ))}
                {form.state && !STATES.some((s) => s.value === form.state) && (
                  <MenuItem value={form.state}>{form.state}</MenuItem>
                )}
              </TextField>
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField fullWidth label="Pincode" value={form.pincode} onChange={setField('pincode')} />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="GST Number" value={form.gstNumber} onChange={setField('gstNumber')} />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth label="PAN Number" value={form.panNumber} onChange={setField('panNumber')} />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField fullWidth label="Bank Name" value={form.bankName} onChange={setField('bankName')} />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField fullWidth label="Account No" value={form.accNo} onChange={setField('accNo')} />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField fullWidth label="IFSC" value={form.ifsc} onChange={setField('ifsc')} />
            </Grid>
          </Grid>
        </Card>

        <Card>
          <CardHeader
            title="Vehicle Configuration"
            subheader="Manage vehicle types available across vehicles, contracts, client requests, and deployments."
            sx={{ mb: 2 }}
          />
          <Divider />
          <Stack sx={{ p: 3 }}>
            <Autocomplete
              multiple
              freeSolo
              filterSelectedOptions
              selectOnFocus
              clearOnBlur={false}
              handleHomeEndKeys
              options={vehicleTypeOptions}
              value={form.vehicleTypes}
              onChange={handleVehicleTypesChange}
              filterOptions={(optionsList, params) => {
                const filtered = filterVehicleTypes(optionsList, params);
                const inputValue = params.inputValue.trim();
                const isExisting = [...optionsList, ...form.vehicleTypes].some(
                  (opt) =>
                    opt.label.toLowerCase() === inputValue.toLowerCase() ||
                    opt.value.toLowerCase() === inputValue.toLowerCase()
                );
                if (inputValue !== '' && !isExisting) {
                  filtered.push({
                    inputValue,
                    label: `Add "${inputValue}"`,
                    value: inputValue,
                  });
                }
                return filtered;
              }}
              getOptionLabel={(option) => {
                if (typeof option === 'string') return option;
                if (option?.inputValue) return option.inputValue;
                return option?.label || '';
              }}
              isOptionEqualToValue={(option, value) =>
                String(option?.value || '').toLowerCase() ===
                String(value?.value || '').toLowerCase()
              }
              renderOption={(props, option) => <li {...props}>{option.label}</li>}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="Vehicle Types"
                  placeholder="Type a vehicle type and press Enter"
                  helperText="Press Enter to add custom vehicle types. Removing a tag hides it from new selections without deleting existing records."
                />
              )}
            />
          </Stack>
        </Card>

        <Card>
          <CardHeader title="Attendance & Billing Defaults" sx={{ mb: 2 }} />
          <Divider />
          <Grid container spacing={2.5} sx={{ p: 3 }}>
            <Grid item xs={12} md={3}>
              <TextField select fullWidth label="Default Shift" value={form.defaultShiftHours} onChange={setField('defaultShiftHours')}>
                {SHIFT_OPTIONS.map((hrs) => (
                  <MenuItem key={hrs} value={hrs}>{hrs} hrs</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={3}>
              <TextField fullWidth type="number" label="Monthly Days" value={form.defaultMonthlyDays} onChange={setField('defaultMonthlyDays')} />
            </Grid>
            <Grid item xs={12} md={3}>
              <TextField select fullWidth label="Billing Basis" value={form.defaultBillingBasis} onChange={setField('defaultBillingBasis')}>
                {BILLING_BASIS_OPTIONS.map((o) => (
                  <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={3}>
              <TextField select fullWidth label="Extra Hour Basis" value={form.defaultExtraHourBasis} onChange={setField('defaultExtraHourBasis')}>
                {EXTRA_HOUR_BASIS_OPTIONS.map((o) => (
                  <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField select fullWidth label="Default Customer Tax" value={form.invoiceTaxType} onChange={setField('invoiceTaxType')}>
                {CUSTOMER_TAX_OPTIONS.map((o) => (
                  <MenuItem key={o.value} value={o.value}>
                    <Label variant="soft" color={o.color}>
                      {o.label}
                    </Label>
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField fullWidth type="number" label="Invoice Due Days" value={form.invoiceDueInDays} onChange={setField('invoiceDueInDays')} />
            </Grid>
            <Grid item xs={12} md={4}>
              <TextField fullWidth label="SAC Code" value={form.sacCode} onChange={setField('sacCode')} />
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField select fullWidth label="Default Transporter Tax" value={form.transporterTaxType} onChange={setField('transporterTaxType')}>
                {TRANSPORTER_TAX_OPTIONS.map((o) => (
                  <MenuItem key={o.value} value={o.value}>
                    <Label variant="soft" color={o.color}>
                      {o.label}
                    </Label>
                  </MenuItem>
                ))}
              </TextField>
            </Grid>
            <Grid item xs={12} md={6}>
              <TextField fullWidth type="number" label="Default TDS %" value={form.defaultTdsPercentage} onChange={setField('defaultTdsPercentage')} />
            </Grid>
          </Grid>
        </Card>

        <Stack direction="row" justifyContent="flex-end">
          <LoadingButton variant="contained" size="large" loading={updateTenant.isPending} onClick={handleSave}>
            Save Settings
          </LoadingButton>
        </Stack>
      </Stack>
    </DashboardContent>
  );
}
