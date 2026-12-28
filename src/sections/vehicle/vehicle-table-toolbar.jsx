import Stack from '@mui/material/Stack';
import Select from '@mui/material/Select';
import Tooltip from '@mui/material/Tooltip';
import MenuItem from '@mui/material/MenuItem';
import TextField from '@mui/material/TextField';
import InputLabel from '@mui/material/InputLabel';
import IconButton from '@mui/material/IconButton';
import FormControl from '@mui/material/FormControl';
import OutlinedInput from '@mui/material/OutlinedInput';
import InputAdornment from '@mui/material/InputAdornment';

import { Iconify } from 'src/components/iconify';
import { DialogSelectButton } from 'src/components/dialog-select-button';

// ----------------------------------------------------------------------

export function VehicleTableToolbar({
  filters,
  onFilters,
  selectedTransporter,
  onOpenTransporterDialog,
  onClearTransporter,
}) {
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
        placeholder="Search vehicle number or type..."
        InputProps={{
          startAdornment: (
            <InputAdornment position="start">
              <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
            </InputAdornment>
          ),
        }}
      />

      <Stack
        direction="row"
        spacing={0.5}
        alignItems="center"
        sx={{ width: { xs: 1, md: 'auto' }, flexShrink: 0 }}
      >
        <DialogSelectButton
          onClick={onOpenTransporterDialog}
          placeholder="Filter Transporter"
          selected={selectedTransporter?.transportName}
          iconName="mdi:truck"
          iconNameSelected="mdi:truck-outline"
          sx={{ height: 40, minWidth: { md: 220 } }}
        />
        {selectedTransporter && (
          <Tooltip title="Clear transporter filter">
            <IconButton
              size="small"
              aria-label="Clear transporter filter"
              onClick={onClearTransporter}
            >
              <Iconify icon="mingcute:close-line" />
            </IconButton>
          </Tooltip>
        )}
      </Stack>

      <FormControl size="small" sx={{ flexShrink: 0, width: { xs: 1, md: 140 } }}>
        <InputLabel id="vehicle-ownership-filter-label">Ownership</InputLabel>
        <Select
          labelId="vehicle-ownership-filter-label"
          value={filters.ownership}
          onChange={(e) => onFilters('ownership', e.target.value)}
          input={<OutlinedInput label="Ownership" />}
        >
          <MenuItem value="all">All</MenuItem>
          <MenuItem value="own">Own Fleet</MenuItem>
          <MenuItem value="market">Market</MenuItem>
        </Select>
      </FormControl>

      <FormControl size="small" sx={{ flexShrink: 0, width: { xs: 1, md: 140 } }}>
        <InputLabel id="vehicle-status-filter-label">Status</InputLabel>
        <Select
          labelId="vehicle-status-filter-label"
          value={filters.status}
          onChange={(e) => onFilters('status', e.target.value)}
          input={<OutlinedInput label="Status" />}
        >
          <MenuItem value="all">All</MenuItem>
          <MenuItem value="active">Active</MenuItem>
          <MenuItem value="inactive">Inactive</MenuItem>
        </Select>
      </FormControl>
    </Stack>
  );
}
