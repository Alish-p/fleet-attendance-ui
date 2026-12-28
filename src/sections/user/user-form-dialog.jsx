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

import { endpoints } from 'src/utils/axios';

import { useResourceMutations } from 'src/query/use-resource';

// ----------------------------------------------------------------------

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Admin' },
  { value: 'manager', label: 'Manager' },
  { value: 'dispatcher', label: 'Dispatcher' },
  { value: 'accountant', label: 'Accountant' },
  { value: 'viewer', label: 'Viewer' },
];

const INITIAL_VALUES = {
  name: '',
  email: '',
  mobile: '',
  password: '',
  role: 'dispatcher',
  designation: '',
};

export function UserFormDialog({ open, onClose, record = null }) {
  const [values, setValues] = useState(INITIAL_VALUES);
  const { createMutation, updateMutation } = useResourceMutations('users', endpoints.users);
  const isEdit = Boolean(record?._id);

  useEffect(() => {
    if (!open) return;
    setValues(record ? { ...INITIAL_VALUES, ...record, password: '' } : INITIAL_VALUES);
  }, [open, record]);

  const setField = (name, value) => setValues((prev) => ({ ...prev, [name]: value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (isEdit) {
        await updateMutation.mutateAsync({ id: record._id, payload: values });
        toast.success('User updated');
      } else {
        await createMutation.mutateAsync(values);
        toast.success('User created');
      }
      onClose();
    } catch (err) {
      toast.error(err?.message || 'Save failed');
    }
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="sm" fullWidth>
      <Box component="form" onSubmit={handleSubmit} autoComplete="off">
        <DialogTitle>{isEdit ? 'Edit User' : 'Add User'}</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ pt: 1 }}>
            <TextField
              required
              label="Full Name"
              value={values.name}
              onChange={(e) => setField('name', e.target.value)}
              inputProps={{ autoComplete: 'off' }}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                fullWidth
                required
                label="Email"
                value={values.email}
                onChange={(e) => setField('email', e.target.value)}
                inputProps={{ autoComplete: 'off' }}
              />
              <TextField
                fullWidth
                required
                label="Mobile"
                value={values.mobile}
                onChange={(e) => setField('mobile', e.target.value)}
                inputProps={{ autoComplete: 'off' }}
              />
            </Stack>
            {!isEdit && (
              <TextField
                required
                type="password"
                label="Password"
                value={values.password}
                onChange={(e) => setField('password', e.target.value)}
                inputProps={{ autoComplete: 'new-password' }}
              />
            )}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                select
                fullWidth
                required
                label="Role"
                value={values.role}
                onChange={(e) => setField('role', e.target.value)}
              >
                {ROLE_OPTIONS.map((opt) => (
                  <MenuItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </MenuItem>
                ))}
              </TextField>
              <TextField
                fullWidth
                label="Designation"
                value={values.designation}
                onChange={(e) => setField('designation', e.target.value)}
                inputProps={{ autoComplete: 'off' }}
              />
            </Stack>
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
