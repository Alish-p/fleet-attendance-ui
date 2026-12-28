import { useMemo } from 'react';

import Stack from '@mui/material/Stack';
import Typography from '@mui/material/Typography';

import { endpoints } from 'src/utils/axios';

import { getTaxTypeColor, formatTaxTypeLabel } from 'src/constants/billing';

import { Label } from 'src/components/label';

import { ResourceSelectDialog } from './resource-select-dialog';

// ----------------------------------------------------------------------

export function CustomerSelectDialog({
  open,
  onClose,
  selectedCustomer = null,
  onCustomerChange,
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
      title="Customers"
      queryKey="customers"
      endpoint={endpoints.customers}
      searchPlaceholder="Search customer name, city, or GST..."
      queryParams={queryParams}
      selectedId={selectedCustomer?._id || null}
      onSelect={onCustomerChange}
      renderItemContent={(customer) => (
        <>
          <Stack direction="row" alignItems="center" spacing={1} sx={{ mb: 0.25 }}>
            <Typography variant="subtitle2" noWrap>
              {customer.customerName}
            </Typography>
            {customer.taxType && (
              <Label variant="soft" color={getTaxTypeColor(customer.taxType)}>
                {formatTaxTypeLabel(customer.taxType)}
              </Label>
            )}
          </Stack>
          <Typography variant="caption" noWrap sx={{ color: 'text.secondary', display: 'block' }}>
            {[customer.city || customer.state, customer.cellNo]
              .filter(Boolean)
              .join(' • ') || '-'}
          </Typography>
        </>
      )}
    />
  );
}
