import Stack from '@mui/material/Stack';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import InputLabel from '@mui/material/InputLabel';
import FormControl from '@mui/material/FormControl';
import OutlinedInput from '@mui/material/OutlinedInput';
import InputAdornment from '@mui/material/InputAdornment';

import { TRANSPORTER_TAX_OPTIONS } from 'src/constants/billing';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

export function TransporterTableToolbar({ filters, onFilters }) {
  return (
    <Stack
      spacing={2}
      alignItems={{ xs: 'stretch', md: 'center' }}
      direction={{ xs: 'column', md: 'row' }}
      sx={{ p: 2 }}
    >
      <TextField
        fullWidth
        size="small"
        value={filters.search}
        onChange={(e) => onFilters('search', e.target.value)}
        placeholder="Search transporter name, owner, or phone..."
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
            </InputAdornment>
          ),
        }}
      />

      <TextField
        size="small"
        value={filters.state}
        onChange={(e) => onFilters('state', e.target.value)}
        placeholder="State..."
        sx={{ width: { xs: 1, md: 180 }, flexShrink: 0 }}
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Iconify icon="solar:map-point-bold" sx={{ color: 'text.disabled' }} />
            </InputAdornment>
          ),
        }}
      />

      <FormControl size="small" sx={{ flexShrink: 0, width: { xs: 1, md: 180 } }}>
        <InputLabel id="transporter-tax-filter-label">Tax Type</InputLabel>
        <Select
          labelId="transporter-tax-filter-label"
          value={filters.taxType}
          onChange={(e) => onFilters('taxType', e.target.value)}
          input={<OutlinedInput label="Tax Type" />}
        >
          <MenuItem value="">All</MenuItem>
          {TRANSPORTER_TAX_OPTIONS.map((option) => (
            <MenuItem key={option.value} value={option.value}>
              <Label variant="soft">{option.label}</Label>
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Stack>
  );
}
