import dayjs from 'dayjs';

import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import TextField from '@mui/material/TextField';
import IconButton from '@mui/material/IconButton';
import InputAdornment from '@mui/material/InputAdornment';
import { DatePicker } from '@mui/x-date-pickers/DatePicker';

import { Iconify } from 'src/components/iconify';
import { DialogSelectButton } from 'src/components/dialog-select-button';

// ----------------------------------------------------------------------

export function BillingTableToolbar({
  isVendor,
  filters,
  onFilters,
  selectedPartyName,
  onOpenPartyDialog,
  onClearParty,
}) {
  const partyLabel = isVendor ? 'transporter' : 'customer';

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
        placeholder={isVendor ? 'Search payment no...' : 'Search invoice no...'}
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
          onClick={onOpenPartyDialog}
          placeholder={isVendor ? 'Filter Transporter' : 'Filter Customer'}
          selected={selectedPartyName}
          iconName={isVendor ? 'mdi:truck' : 'solar:user'}
          iconNameSelected={isVendor ? 'mdi:truck-outline' : 'solar:user-bold'}
          sx={{ height: 40, minWidth: { md: 220 } }}
        />
        {Boolean(filters.partyId) && (
          <Tooltip title={`Clear ${partyLabel} filter`}>
            <IconButton
              size="small"
              aria-label={`Clear ${partyLabel} filter`}
              onClick={onClearParty}
            >
              <Iconify icon="mingcute:close-line" />
            </IconButton>
          </Tooltip>
        )}
      </Stack>

      <DatePicker
        label="Billing Month"
        views={['year', 'month']}
        openTo="month"
        format="MMM YYYY"
        value={filters.month ? dayjs(filters.month, 'YYYY-MM') : null}
        onChange={(newValue) => {
          if (!newValue) {
            onFilters('month', '');
            return;
          }
          if (newValue.isValid()) {
            onFilters('month', newValue.format('YYYY-MM'));
          }
        }}
        slotProps={{
          textField: {
            size: 'small',
            sx: { width: { xs: 1, md: 190 }, flexShrink: 0 },
          },
          field: {
            clearable: true,
            onClear: () => onFilters('month', ''),
          },
        }}
      />
    </Stack>
  );
}
