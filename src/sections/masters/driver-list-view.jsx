import { useMemo } from 'react';

import { endpoints } from 'src/utils/axios';

import { Label } from 'src/components/label';
import { CrudMasterView } from 'src/components/crud-master-view';

const INITIAL_VALUES = {
  driverName: '',
  driverCellNo: '',
  driverLicenceNo: '',
  type: 'Market',
  driverPresentAddress: '',
  isActive: true,
};

export function DriverListView() {
  const columns = useMemo(
    () => [
      { id: 'driverName', label: 'Driver' },
      { id: 'driverCellNo', label: 'Mobile' },
      { id: 'driverLicenceNo', label: 'License No' },
      { id: 'type', label: 'Type', render: (row) => <Label variant="soft">{row.type}</Label> },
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
      { name: 'driverName', label: 'Driver Name', required: true },
      { name: 'driverCellNo', label: 'Mobile Number', required: true },
      { name: 'driverLicenceNo', label: 'Driving License No' },
      { name: 'type', label: 'Driver Type', type: 'select', options: ['Market', 'Own'] },
      { name: 'driverPresentAddress', label: 'Address', multiline: true },
      { name: 'isActive', label: 'Active', type: 'switch' },
    ],
    []
  );

  return (
    <CrudMasterView
      title="Drivers"
      queryKey="drivers"
      endpoint={endpoints.drivers}
      columns={columns}
      fields={fields}
      initialValues={INITIAL_VALUES}
      searchPlaceholder="Search driver name, mobile, or license..."
    />
  );
}
