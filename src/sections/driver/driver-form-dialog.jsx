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

import { endpoints } from 'src/utils/axios';

import { useResourceMutations } from 'src/query/use-resource';

// ----------------------------------------------------------------------

const INITIAL_VALUES = {
  driverName: '',
  driverCellNo: '',
  driverLicenceNo: '',
  type: 'Market',
  driverPresentAddress: '',
  isActive: true,
};

export function DriverFormDialog({ open, onClose, record = null }) {
  const [values, setValues] = useState(INITIAL_VALUES);
  const { createMutation, updateMutation } = useResourceMutations('drivers', endpoints.drivers);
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
        toast.success('Driver updated');
      } else {
        await createMutation.mutateAsync(values);
        toast.success('Driver created');
      }
      onClose();
    } catch (err) {
      toast.error(err?.message || 'Save failed');
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <Box component="form" onSubmit={handleSubmit}>
        <DialogTitle>{isEdit ? 'Edit Driver' : 'Add Driver'}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              required
              label="Driver Name"
              value={values.driverName}
              onChange={(e) => setField('driverName', e.target.value)}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                fullWidth
                required
                label="Mobile Number"
                value={values.driverCellNo}
                onChange={(e) => setField('driverCellNo', e.target.value)}
              />
              <TextField
                select
                fullWidth
                label="Driver Type"
                value={values.type}
                onChange={(e) => setField('type', e.target.value)}
              >
                <MenuItem value="Market">Market</MenuItem>
                <MenuItem value="Own">Own</MenuItem>
              </TextField>
            </Stack>
            <TextField
              label="Driving License No"
              value={values.driverLicenceNo}
              onChange={(e) => setField('driverLicenceNo', e.target.value)}
            />
            <TextField
              multiline
              rows={2}
              label="Address"
              value={values.driverPresentAddress}
              onChange={(e) => setField('driverPresentAddress', e.target.value)}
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
  );
}
