import { useMemo } from 'react';

import Link from '@mui/material/Link';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { endpoints } from 'src/utils/axios';

import { TRANSPORTER_TAX_OPTIONS } from 'src/constants/billing';

import { Label } from 'src/components/label';
import { CrudMasterView } from 'src/components/crud-master-view';

const INITIAL_VALUES = {
  transportName: '',
  ownerName: '',
  cellNo: '',
  address: '',
  city: '',
  state: '',
  gstNo: '',
  panNo: '',
  taxType: 'EXEMPT_0',
  tdsPercentage: 1,
  isActive: true,
};

export function TransporterListView() {
  const columns = useMemo(
    () => [
      {
        id: 'transportName',
        label: 'Transporter',
        render: (row) => (
          <Link
            component={RouterLink}
            href={paths.dashboard.transporter.details(row._id)}
            variant="subtitle2"
            color="primary"
            underline="hover"
          >
            {row.transportName}
          </Link>
        ),
      },
      { id: 'ownerName', label: 'Owner' },
      { id: 'cellNo', label: 'Phone' },
      { id: 'state', label: 'State' },
      { id: 'tdsPercentage', label: 'TDS %', render: (row) => `${row.tdsPercentage ?? 0}%` },
      { id: 'taxType', label: 'Tax', render: (row) => <Label variant="soft">{row.taxType}</Label> },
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
      { name: 'transportName', label: 'Transport Name', required: true },
      { name: 'ownerName', label: 'Owner Name', required: true },
      { name: 'cellNo', label: 'Mobile Number', required: true },
      { name: 'address', label: 'Address', required: true, multiline: true },
      { name: 'city', label: 'City' },
      { name: 'state', label: 'State', required: true },
      { name: 'gstNo', label: 'GST Number' },
      { name: 'panNo', label: 'PAN Number' },
      { name: 'taxType', label: 'Default Tax Type', type: 'select', options: TRANSPORTER_TAX_OPTIONS },
      { name: 'tdsPercentage', label: 'TDS %', type: 'number' },
      { name: 'isActive', label: 'Active', type: 'switch' },
    ],
    []
  );

  return (
    <CrudMasterView
      title="Transporters"
      queryKey="transporters"
      endpoint={endpoints.transporters}
      columns={columns}
      fields={fields}
      initialValues={INITIAL_VALUES}
      searchPlaceholder="Search transporter name, owner, or phone..."
    />
  );
}
