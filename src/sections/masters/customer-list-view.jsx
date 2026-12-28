import { useMemo } from 'react';

import Link from '@mui/material/Link';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { endpoints } from 'src/utils/axios';

import { CUSTOMER_TAX_OPTIONS } from 'src/constants/billing';

import { Label } from 'src/components/label';
import { CrudMasterView } from 'src/components/crud-master-view';

const INITIAL_VALUES = {
  customerName: '',
  address: '',
  city: '',
  state: '',
  pinCode: '',
  cellNo: '',
  GSTNo: '',
  PANNo: '',
  taxType: 'FCM_18',
  invoicePrefix: '',
  invoiceSuffix: '',
  invoiceDueInDays: 10,
  isActive: true,
};

export function CustomerListView() {
  const columns = useMemo(
    () => [
      {
        id: 'customerName',
        label: 'Customer',
        render: (row) => (
          <Link
            component={RouterLink}
            href={paths.dashboard.customer.details(row._id)}
            variant="subtitle2"
            color="primary"
            underline="hover"
          >
            {row.customerName}
          </Link>
        ),
      },
      { id: 'city', label: 'City' },
      { id: 'state', label: 'State' },
      { id: 'GSTNo', label: 'GST No' },
      { id: 'invoicePrefix', label: 'Invoice Prefix' },
      {
        id: 'taxType',
        label: 'Tax',
        render: (row) => <Label variant="soft">{row.taxType}</Label>,
      },
      {
        id: 'isActive',
        label: 'Status',
        render: (row) => (
          <Label color={row.isActive ? 'success' : 'default'}>
            {row.isActive ? 'Active' : 'Inactive'}
          </Label>
        ),
      },
    ],
    []
  );

  const fields = useMemo(
    () => [
      { name: 'customerName', label: 'Customer Name', required: true },
      { name: 'address', label: 'Address', required: true, multiline: true },
      { name: 'city', label: 'City' },
      { name: 'state', label: 'State', required: true },
      { name: 'pinCode', label: 'Pincode' },
      { name: 'cellNo', label: 'Phone' },
      { name: 'GSTNo', label: 'GST Number' },
      { name: 'PANNo', label: 'PAN Number' },
      { name: 'taxType', label: 'Default Tax Type', type: 'select', options: CUSTOMER_TAX_OPTIONS },
      { name: 'invoicePrefix', label: 'Invoice Prefix (e.g. SWI)', required: true },
      { name: 'invoiceSuffix', label: 'Invoice Suffix (Optional)' },
      { name: 'invoiceDueInDays', label: 'Due In Days', type: 'number' },
      { name: 'isActive', label: 'Active', type: 'switch' },
    ],
    []
  );

  return (
    <CrudMasterView
      title="Customers"
      queryKey="customers"
      endpoint={endpoints.customers}
      columns={columns}
      fields={fields}
      initialValues={INITIAL_VALUES}
      searchPlaceholder="Search customer name, city, or GST..."
    />
  );
}
