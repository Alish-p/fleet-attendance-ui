import Stack from '@mui/material/Stack';
import Select from '@mui/material/Select';
import Tooltip from '@mui/material/Tooltip';
import MenuItem from '@mui/material/MenuItem';
import InputLabel from '@mui/material/InputLabel';
import IconButton from '@mui/material/IconButton';
import FormControl from '@mui/material/FormControl';
import OutlinedInput from '@mui/material/OutlinedInput';

import { ADVANCE_TYPES } from 'src/constants/billing';

import { Iconify } from 'src/components/iconify';
import { DialogSelectButton } from 'src/components/dialog-select-button';

// ----------------------------------------------------------------------

export function AdvanceTableToolbar({
  filters,
  onFilters,
  selectedTransporter,
  onOpenTransporterDialog,
  onClearTransporter,
  selectedVehicle,
  onOpenVehicleDialog,
  onClearVehicle,
}) {
  return (
    <Stack
      spacing={2}
      alignItems={{ xs: 'stretch', md: 'center' }}
      direction={{ xs: 'column', md: 'row' }}
      sx={{ p: 2 }}
    >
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

      <Stack
        direction="row"
        spacing={0.5}
        alignItems="center"
        sx={{ width: { xs: 1, md: 'auto' }, flexShrink: 0 }}
      >
        <DialogSelectButton
          onClick={onOpenVehicleDialog}
          placeholder="Filter Vehicle"
          selected={selectedVehicle?.vehicleNo}
          iconName="mdi:car"
          iconNameSelected="mdi:truck-check"
          sx={{ height: 40, minWidth: { md: 200 } }}
        />
        {selectedVehicle && (
          <Tooltip title="Clear vehicle filter">
            <IconButton
              size="small"
              aria-label="Clear vehicle filter"
              onClick={onClearVehicle}
            >
              <Iconify icon="mingcute:close-line" />
            </IconButton>
          </Tooltip>
        )}
      </Stack>

      <FormControl size="small" sx={{ flexShrink: 0, width: { xs: 1, md: 190 } }}>
        <InputLabel id="advance-type-filter-label">Advance Type</InputLabel>
        <Select
          labelId="advance-type-filter-label"
          value={filters.advanceType}
          onChange={(e) => onFilters('advanceType', e.target.value)}
          input={<OutlinedInput label="Advance Type" />}
        >
          <MenuItem value="">All</MenuItem>
          {ADVANCE_TYPES.map((type) => (
            <MenuItem key={type} value={type}>
              {type}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    </Stack>
  );
}
