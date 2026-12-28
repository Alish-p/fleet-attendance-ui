import dayjs from 'dayjs';
import { toast } from 'sonner';
import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import LoadingButton from '@mui/lab/LoadingButton';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

import { useBoolean } from 'src/hooks/use-boolean';

import { endpoints } from 'src/utils/axios';
import { formatStr } from 'src/utils/format-time';

import { ADVANCE_TYPES } from 'src/constants/billing';
import { useResourceList, useResourceMutations } from 'src/query/use-resource';

import { DialogSelectButton } from 'src/components/dialog-select-button';
import { VehicleSelectDialog, TransporterSelectDialog } from 'src/components/entity-dialogs';

// ----------------------------------------------------------------------

const INITIAL_VALUES = {
  transporterId: '',
  deploymentId: '',
  vehicleId: '',
  advanceType: 'Diesel',
  amount: '',
  paidThrough: 'BankTransfer',
  date: dayjs().format('YYYY-MM-DD'),
  remarks: '',
};

export function AdvanceFormDialog({ open, onClose, record = null }) {
  const transporterDialog = useBoolean();
  const vehicleDialog = useBoolean();
  const [values, setValues] = useState(INITIAL_VALUES);
  const [selectedTransporter, setSelectedTransporter] = useState(null);
  const [selectedVehicle, setSelectedVehicle] = useState(null);

  const { data: deploymentsData } = useResourceList(
    'deployments',
    endpoints.deployments,
    { limit: 200 },
    { enabled: open }
  );
  const { createMutation, updateMutation } = useResourceMutations('advances', endpoints.advances);
  const isEdit = Boolean(record?._id);
  const deployments = deploymentsData?.results || [];

  useEffect(() => {
    if (!open) return;
    if (record) {
      const tp =
        record.transporterId && typeof record.transporterId === 'object'
          ? record.transporterId
          : null;
      const veh =
        record.vehicleId && typeof record.vehicleId === 'object' ? record.vehicleId : null;
      setSelectedTransporter(tp);
      setSelectedVehicle(veh);
      setValues({
        ...INITIAL_VALUES,
        ...record,
        transporterId: tp?._id || record.transporterId || '',
        deploymentId: record.deploymentId?._id || record.deploymentId || '',
        vehicleId: veh?._id || record.vehicleId || '',
        date: record.date ? dayjs(record.date).format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
      });
    } else {
      setSelectedTransporter(null);
      setSelectedVehicle(null);
      setValues(INITIAL_VALUES);
    }
  }, [open, record]);

  const setField = (name, value) => setValues((prev) => ({ ...prev, [name]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!values.transporterId) {
      toast.error('Please select a transporter');
      return;
    }
    try {
      const payload = {
        ...values,
        deploymentId: values.deploymentId || null,
        vehicleId: values.vehicleId || null,
        amount: Number(values.amount) || 0,
      };
      if (isEdit) {
        await updateMutation.mutateAsync({ id: record._id, payload });
        toast.success('Advance updated');
      } else {
        await createMutation.mutateAsync(payload);
        toast.success('Advance created');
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
          <DialogTitle>{isEdit ? 'Edit Advance' : 'Add Advance'}</DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2} sx={{ pt: 1 }}>
              <DialogSelectButton
                onClick={transporterDialog.onTrue}
                placeholder="Select Transporter *"
                selected={selectedTransporter?.transportName}
                iconName="mdi:truck"
                iconNameSelected="mdi:truck-outline"
              />
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <DialogSelectButton
                  onClick={vehicleDialog.onTrue}
                  placeholder="Vehicle (Optional)"
                  selected={
                    selectedVehicle
                      ? `${selectedVehicle.vehicleNo} (${selectedVehicle.vehicleType})`
                      : ''
                  }
                  iconName="mdi:car"
                  iconNameSelected="mdi:truck-check"
                />
                <TextField
                  select
                  fullWidth
                  label="Deployment (Optional)"
                  value={values.deploymentId}
                  onChange={(e) => setField('deploymentId', e.target.value)}
                >
                  <MenuItem value="">None</MenuItem>
                  {deployments.map((d) => (
                    <MenuItem key={d._id} value={d._id}>
                      {d.deploymentCode} — {d.primaryVehicleId?.vehicleNo || ''}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  select
                  fullWidth
                  required
                  label="Advance Type"
                  value={values.advanceType}
                  onChange={(e) => setField('advanceType', e.target.value)}
                >
                  {ADVANCE_TYPES.map((type) => (
                    <MenuItem key={type} value={type}>
                      {type}
                    </MenuItem>
                  ))}
                </TextField>
                <TextField
                  fullWidth
                  required
                  type="number"
                  label="Amount (₹)"
                  inputProps={{ step: 'any' }}
                  value={values.amount}
                  onChange={(e) => setField('amount', e.target.value)}
                />
              </Stack>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                <TextField
                  select
                  fullWidth
                  label="Paid Through"
                  value={values.paidThrough}
                  onChange={(e) => setField('paidThrough', e.target.value)}
                >
                  {['BankTransfer', 'UPI', 'Cash', 'Cheque'].map((m) => (
                    <MenuItem key={m} value={m}>
                      {m}
                    </MenuItem>
                  ))}
                </TextField>
                <DatePicker
                  label="Date"
                  format={formatStr.split.date}
                  value={values.date ? dayjs(values.date) : null}
                  onChange={(newValue) =>
                    setField(
                      'date',
                      newValue && newValue.isValid() ? newValue.format('YYYY-MM-DD') : ''
                    )
                  }
                  slotProps={{ textField: { fullWidth: true, required: true } }}
                />
              </Stack>
              <TextField
                multiline
                rows={2}
                label="Remarks"
                value={values.remarks}
                onChange={(e) => setField('remarks', e.target.value)}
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
          setField('transporterId', tp?._id || '');
        }}
      />

      <VehicleSelectDialog
        open={vehicleDialog.value}
        onClose={vehicleDialog.onFalse}
        selectedVehicle={selectedVehicle}
        onVehicleChange={(veh) => {
          setSelectedVehicle(veh);
          setField('vehicleId', veh?._id || '');
        }}
      />
    </>
  );
}
