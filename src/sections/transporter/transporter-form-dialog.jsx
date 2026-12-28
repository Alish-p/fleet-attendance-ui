import { toast } from 'sonner';
import { useState, useEffect } from 'react';

import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Switch from '@mui/material/Switch';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import LoadingButton from '@mui/lab/LoadingButton';
import DialogTitle from '@mui/material/DialogTitle';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import FormControlLabel from '@mui/material/FormControlLabel';

import { endpoints } from 'src/utils/axios';

import { STATES } from 'src/constants/states';
import { useResourceMutations } from 'src/query/use-resource';
import { TRANSPORTER_TAX_OPTIONS } from 'src/constants/billing';

import { Label } from 'src/components/label';

// ----------------------------------------------------------------------

const INITIAL_VALUES = {
  transportName: '',
  ownerName: '',
  cellNo: '',
  address: '',
  city: '',
  state: '',
  gstNo: '',
  panNo: '',
  taxType: 'EXEMPT_0',
  tdsPercentage: 1,
  isActive: true,
};

export function TransporterFormDialog({ open, onClose, record = null }) {
  const [values, setValues] = useState(INITIAL_VALUES);
  const { createMutation, updateMutation } = useResourceMutations(
    'transporters',
    endpoints.transporters
  );
  const isEdit = Boolean(record?._id);

  useEffect(() => {
    if (!open) return;
    setValues(record ? { ...INITIAL_VALUES, ...record } : INITIAL_VALUES);
  }, [open, record]);

  const setField = (name, value) => setValues((prev) => ({ ...prev, [name]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isEdit) {
        await updateMutation.mutateAsync({ id: record._id, payload: values });
        toast.success('Transporter updated');
      } else {
        await createMutation.mutateAsync(values);
        toast.success('Transporter created');
      }
      onClose();
    } catch (err) {
      toast.error(err?.message || 'Save failed');
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle>{isEdit ? 'Edit Transporter' : 'Add Transporter'}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              required
              label="Transport Name"
              value={values.transportName}
              onChange={(e) => setField('transportName', e.target.value)}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                fullWidth
                required
                label="Owner Name"
                value={values.ownerName}
                onChange={(e) => setField('ownerName', e.target.value)}
              />
              <TextField
                fullWidth
                required
                label="Mobile Number"
                value={values.cellNo}
                onChange={(e) => setField('cellNo', e.target.value)}
              />
            </Stack>
            <TextField
              required
              multiline
              rows={2}
              label="Address"
              value={values.address}
              onChange={(e) => setField('address', e.target.value)}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                fullWidth
                label="City"
                value={values.city}
                onChange={(e) => setField('city', e.target.value)}
              />
              <TextField
                select
                fullWidth
                required
                label="State"
                value={values.state}
                onChange={(e) => setField('state', e.target.value)}
                SelectProps={{ MenuProps: { PaperProps: { sx: { maxHeight: 280 } } } }}
              >
                <MenuItem value="">None</MenuItem>
                <Divider sx={{ borderStyle: 'dashed' }} />
                {STATES.map((state) => (
                  <MenuItem key={state.value} value={state.value}>
                    {state.label}
                  </MenuItem>
                ))}
                {values.state && !STATES.some((s) => s.value === values.state) && (
                  <MenuItem value={values.state}>{values.state}</MenuItem>
                )}
              </TextField>
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                fullWidth
                label="GST Number"
                value={values.gstNo}
                onChange={(e) => setField('gstNo', e.target.value)}
              />
              <TextField
                fullWidth
                label="PAN Number"
                value={values.panNo}
                onChange={(e) => setField('panNo', e.target.value)}
              />
            </Stack>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                select
                fullWidth
                label="Default Tax Type"
                value={values.taxType}
                onChange={(e) => setField('taxType', e.target.value)}
              >
                {TRANSPORTER_TAX_OPTIONS.map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>
                    <Label variant="soft" color={opt.color}>
                      {opt.label}
                    </Label>
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                fullWidth
                type="number"
                label="TDS %"
                inputProps={{ step: 'any' }}
                value={values.tdsPercentage}
                onChange={(e) =>
                  setField('tdsPercentage', e.target.value === '' ? '' : Number(e.target.value))
                }
              />
            </Stack>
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
  );
}
