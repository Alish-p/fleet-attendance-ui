import { useMemo } from 'react';

import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { endpoints } from 'src/utils/axios';

import { Label } from 'src/components/label';

import { ResourceSelectDialog } from './resource-select-dialog';

// ----------------------------------------------------------------------

export function DriverSelectDialog({
  open,
  onClose,
  selectedDriver = null,
  onDriverChange,
  onlyActive = false,
}) {
  const queryParams = useMemo(() => (onlyActive ? { isActive: true } : {}), [onlyActive]);

  return (
    <ResourceSelectDialog
      open={open}
      onClose={onClose}
      title="Drivers"
      queryKey="drivers"
      endpoint={endpoints.drivers}
      searchPlaceholder="Search driver name, mobile, or license..."
      queryParams={queryParams}
      selectedId={selectedDriver?._id || null}
      onSelect={onDriverChange}
      renderItemContent={(driver) => (
        <>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.25 }}>
            <Typography variant="subtitle2" noWrap>
              {driver.driverName}
            </Typography>
            <Label variant="soft" color={driver.type === 'Own' ? 'success' : 'warning'}>
              {driver.type || 'Market'}
            </Label>
            {driver.isActive === false && (
              <Label variant="soft" color="error">
                Inactive
              </Label>
            )}
          </Stack>
          <Typography variant="caption" noWrap sx={{ color: 'text.secondary', display: 'block' }}>
            {[driver.driverCellNo, driver.driverLicenceNo].filter(Boolean).join(' • ') || '-'}
          </Typography>
        </>
      )}
    />
  );
}
