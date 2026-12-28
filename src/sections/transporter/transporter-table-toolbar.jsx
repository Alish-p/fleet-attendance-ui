import Stack from '@mui/material/Stack';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import InputLabel from '@mui/material/InputLabel';
import FormControl from '@mui/material/FormControl';
import OutlinedInput from '@mui/material/OutlinedInput';
import InputAdornment from '@mui/material/InputAdornment';

import { STATES } from 'src/constants/states';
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

      <FormControl size="small" sx={{ flexShrink: 0, width: { xs: 1, md: 180 } }}>
        <InputLabel id="transporter-state-filter-label">State</InputLabel>
        <Select
          labelId="transporter-state-filter-label"
          value={filters.state}
          onChange={(e) => onFilters('state', e.target.value)}
          input={<OutlinedInput label="State" />}
          MenuProps={{ PaperProps: { sx: { maxHeight: 280 } } }}
        >
          <MenuItem value="">All</MenuItem>
          {STATES.map((state) => (
            <MenuItem key={state.value} value={state.value}>
              {state.label}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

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
              <Label variant="soft" color={option.color}>
                {option.label}
              </Label>
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Stack>
  );
}
