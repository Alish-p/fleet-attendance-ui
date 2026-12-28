import { toast } from 'sonner';
import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Switch from '@mui/material/Switch';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import LoadingButton from '@mui/lab/LoadingButton';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import FormControlLabel from '@mui/material/FormControlLabel';

import { useBoolean } from 'src/hooks/use-boolean';

import { endpoints } from 'src/utils/axios';

import { VEHICLE_TYPE_OPTIONS } from 'src/constants/billing';
import { useResourceMutations } from 'src/query/use-resource';

import { TransporterSelectDialog } from 'src/components/entity-dialogs';
import { DialogSelectButton } from 'src/components/dialog-select-button';

// ----------------------------------------------------------------------

const INITIAL_VALUES = {
  vehicleNo: '',
  vehicleType: 'BOLERO',
  vehicleCompany: '',
  isOwn: false,
  transporter: '',
  currentOdometer: 0,
  isActive: true,
};

export function VehicleFormDialog({ open, onClose, record = null }) {
  const transporterDialog = useBoolean();
  const [values, setValues] = useState(INITIAL_VALUES);
  const [selectedTransporter, setSelectedTransporter] = useState(null);

  const { createMutation, updateMutation } = useResourceMutations('vehicles', endpoints.vehicles);
  const isEdit = Boolean(record?._id);

  useEffect(() => {
    if (!open) return;
    if (record) {
      const tp = record.transporter && typeof record.transporter === 'object' ? record.transporter : null;
      setSelectedTransporter(tp);
      setValues({
        ...INITIAL_VALUES,
        ...record,
        transporter: tp?._id || record.transporter || '',
      });
    } else {
      setSelectedTransporter(null);
      setValues(INITIAL_VALUES);
    }
  }, [open, record]);

  const setField = (name, value) => setValues((prev) => ({ ...prev, [name]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...values,
        transporter: values.isOwn ? null : values.transporter || null,
      };
      if (isEdit) {
        await updateMutation.mutateAsync({ id: record._id, payload });
        toast.success('Vehicle updated');
      } else {
        await createMutation.mutateAsync(payload);
        toast.success('Vehicle created');
      }
      onClose();
    } catch (err) {
      toast.error(err?.message || 'Save failed');
    }
  };

  return (
    <>
      <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleSubmit}>
          <DialogTitle>{isEdit ? 'Edit Vehicle' : 'Add Vehicle'}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <TextField
                required
                label="Vehicle Number"
                value={values.vehicleNo}
                onChange={(e) => setField('vehicleNo', e.target.value.toUpperCase())}
              />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  select
                  fullWidth
                  required
                  label="Vehicle Type"
                  value={values.vehicleType}
                  onChange={(e) => setField('vehicleType', e.target.value)}
                >
                  {VEHICLE_TYPE_OPTIONS.map((opt) => (
                    <MenuItem key={opt} value={opt}>
                      {opt}
                    </MenuItem>
                  ))}
                  {values.vehicleType && !VEHICLE_TYPE_OPTIONS.includes(values.vehicleType) && (
                    <MenuItem value={values.vehicleType}>{values.vehicleType}</MenuItem>
                  )}
                </TextField>
                <TextField
                  fullWidth
                  label="Company / Make"
                  value={values.vehicleCompany}
                  onChange={(e) => setField('vehicleCompany', e.target.value)}
                />
              </Stack>
              <FormControlLabel
                control={
                  <Switch
                    checked={Boolean(values.isOwn)}
                    onChange={(e) => setField('isOwn', e.target.checked)}
                  />
                }
                label="Own Vehicle"
              />
              {!values.isOwn && (
                <DialogSelectButton
                  onClick={transporterDialog.onTrue}
                  placeholder="Select Transporter"
                  selected={selectedTransporter?.transportName}
                  iconName="mdi:truck"
                  iconNameSelected="mdi:truck-outline"
                />
              )}
              <TextField
                type="number"
                label="Current Odometer (km)"
                value={values.currentOdometer}
                onChange={(e) =>
                  setField('currentOdometer', e.target.value === '' ? '' : Number(e.target.value))
                }
              />
              <FormControlLabel
                control={
                  <Switch
                    checked={Boolean(values.isActive)}
                    onChange={(e) => setField('isActive', e.target.checked)}
                  />
                }
                label="Active"
              />
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={onClose} color="inherit">
              Cancel
            </Button>
            <LoadingButton
              type="submit"
              variant="contained"
              loading={createMutation.isPending || updateMutation.isPending}
            >
              {isEdit ? 'Save Changes' : 'Create'}
            </LoadingButton>
          </DialogActions>
        </Box>
      </Dialog>

      <TransporterSelectDialog
        open={transporterDialog.value}
        onClose={transporterDialog.onFalse}
        selectedTransporter={selectedTransporter}
        onTransporterChange={(tp) => {
          setSelectedTransporter(tp);
          setField('transporter', tp?._id || '');
        }}
      />
    </>
  );
}
