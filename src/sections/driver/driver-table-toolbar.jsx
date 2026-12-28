import Stack from '@mui/material/Stack';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import InputLabel from '@mui/material/InputLabel';
import FormControl from '@mui/material/FormControl';
import OutlinedInput from '@mui/material/OutlinedInput';
import InputAdornment from '@mui/material/InputAdornment';

import { Iconify } from 'src/components/iconify';

// ----------------------------------------------------------------------

export function DriverTableToolbar({ filters, onFilters }) {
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
        placeholder="Search driver name, mobile, or license..."
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
            </InputAdornment>
          ),
        }}
      />

      <FormControl size="small" sx={{ flexShrink: 0, width: { xs: 1, md: 160 } }}>
        <InputLabel id="driver-type-filter-label">Type</InputLabel>
        <Select
          labelId="driver-type-filter-label"
          value={filters.type}
          onChange={(e) => onFilters('type', e.target.value)}
          input={<OutlinedInput label="Type" />}
        >
          <MenuItem value="">All</MenuItem>
          <MenuItem value="Own">Own</MenuItem>
          <MenuItem value="Market">Market</MenuItem>
        </Select>
      </FormControl>
    </Stack>
  );
}
