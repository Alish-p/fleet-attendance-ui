import { useMemo } from 'react';

import Typography from '@mui/material/Typography';

import { endpoints } from 'src/utils/axios';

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
          <Typography variant="subtitle2" noWrap sx={{ mb: 0.25 }}>
            {customer.customerName}
          </Typography>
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
