import { useState } from 'react';
import { toast } from 'sonner';

import Box from '@mui/material/Box';
import Link from '@mui/material/Link';
import Alert from '@mui/material/Alert';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import LoadingButton from '@mui/lab/LoadingButton';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';
import { RouterLink } from 'src/routes/components';

import axios, { endpoints } from 'src/utils/axios';

import { STATES } from 'src/constants/states';
import { useAuthContext } from 'src/auth/hooks';
import { setSession } from 'src/auth/context/jwt/utils';

export function SignUpView() {
  const router = useRouter();
  const { checkUserSession } = useAuthContext();

  const [form, setForm] = useState({
    companyName: '',
    line1: '',
    city: '',
    state: '',
    pincode: '',
    gstNumber: '',
    name: '',
    email: '',
    mobile: '',
    password: '',
  });
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (field) => (e) =>
    setForm((prev) => ({ ...prev, [field]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSubmitting(true);
    try {
      const { data } = await axios.post(endpoints.auth.signUp, {
        companyName: form.companyName,
        address: {
          line1: form.line1,
          city: form.city,
          state: form.state,
          pincode: form.pincode,
        },
        contactDetails: { email: form.email, phone: form.mobile },
        legalInfo: { gstNumber: form.gstNumber },
        name: form.name,
        email: form.email,
        mobile: form.mobile,
        password: form.password,
      });
      setSession(data.accessToken);
      await checkUserSession();
      toast.success('Workspace created');
      router.replace(paths.dashboard.root);
    } catch (err) {
      setErrorMsg(err?.message || 'Could not create workspace');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit}>
      <Stack spacing={1.5} sx={{ mb: 3 }}>
        <Typography variant="h4">Create your workspace</Typography>
        <Stack direction="row" spacing={0.5}>
          <Typography variant="body2" color="text.secondary">
            Already have an account?
          </Typography>
          <Link component={RouterLink} href={paths.auth.jwt.signIn} variant="subtitle2">
            Sign in
          </Link>
        </Stack>
      </Stack>

      {errorMsg && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {errorMsg}
        </Alert>
      )}

      <Stack spacing={2}>
        <TextField required label="Company Name" value={form.companyName} onChange={handleChange('companyName')} />
        <TextField required label="Address Line 1" value={form.line1} onChange={handleChange('line1')} />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField fullWidth required label="City" value={form.city} onChange={handleChange('city')} />
          <TextField
            select
            fullWidth
            required
            label="State"
            value={form.state}
            onChange={handleChange('state')}
            SelectProps={{ MenuProps: { PaperProps: { sx: { maxHeight: 280 } } } }}
          >
            <MenuItem value="">None</MenuItem>
            <Divider sx={{ borderStyle: 'dashed' }} />
            {STATES.map((state) => (
              <MenuItem key={state.value} value={state.value}>
                {state.label}
              </MenuItem>
            ))}
          </TextField>
          <TextField fullWidth required label="Pincode" value={form.pincode} onChange={handleChange('pincode')} />
        </Stack>
        <TextField label="GST Number (Optional)" value={form.gstNumber} onChange={handleChange('gstNumber')} />
        <Divider />
        <TextField required label="Owner Name" value={form.name} onChange={handleChange('name')} />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField fullWidth required type="email" label="Email" value={form.email} onChange={handleChange('email')} />
          <TextField fullWidth required label="Mobile" value={form.mobile} onChange={handleChange('mobile')} />
        </Stack>
        <TextField required type="password" label="Password (min 6 chars)" value={form.password} onChange={handleChange('password')} />
        <LoadingButton fullWidth size="large" variant="contained" type="submit" loading={isSubmitting}>
          Create Workspace
        </LoadingButton>
      </Stack>
    </Box>
  );
}
