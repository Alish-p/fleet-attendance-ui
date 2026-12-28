import { useMemo } from 'react';

import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { endpoints } from 'src/utils/axios';

import { Label } from 'src/components/label';

import { ResourceSelectDialog } from './resource-select-dialog';

// ----------------------------------------------------------------------

export function TransporterSelectDialog({
  open,
  onClose,
  selectedTransporter = null,
  onTransporterChange,
  onlyActive = false,
}) {
  const queryParams = useMemo(
    () => (onlyActive ? { isActive: true } : {}),
    [onlyActive]
  );

  return (
    <ResourceSelectDialog
      open={open}
      onClose={onClose}
      title="Transporters"
      queryKey="transporters"
      endpoint={endpoints.transporters}
      searchPlaceholder="Search transporter name, owner, or phone..."
      queryParams={queryParams}
      selectedId={selectedTransporter?._id || null}
      onSelect={onTransporterChange}
      renderItemContent={(transporter) => (
        <>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.25 }}>
            <Typography variant="subtitle2" noWrap>
              {transporter.transportName}
            </Typography>
            <Label variant="soft" color={transporter.isActive ? 'success' : 'error'}>
              {transporter.isActive ? 'Active' : 'Inactive'}
            </Label>
          </Stack>
          <Typography variant="caption" noWrap sx={{ color: 'text.secondary', display: 'block' }}>
            {[transporter.city || transporter.state, transporter.cellNo]
              .filter(Boolean)
              .join(' • ') || '-'}
          </Typography>
        </>
      )}
    />
  );
}
