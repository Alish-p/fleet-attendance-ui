import { useMemo } from 'react';

import { endpoints } from 'src/utils/axios';

import { VEHICLE_TYPE_OPTIONS } from 'src/constants/billing';

import { Label } from 'src/components/label';
import { CrudMasterView } from 'src/components/crud-master-view';

import { useResourceList } from 'src/query/use-resource';

const INITIAL_VALUES = {
  vehicleNo: '',
  vehicleType: 'BOLERO',
  vehicleCompany: '',
  isOwn: false,
  transporter: '',
  currentOdometer: 0,
  isActive: true,
};

export function VehicleListView() {
  const { data: transporterData } = useResourceList('transporters', endpoints.transporters, {
    limit: 200,
  });

  const transporterOptions = useMemo(
    () =>
      (transporterData?.results || []).map((t) => ({
        value: t._id,
        label: t.transportName,
      })),
    [transporterData]
  );

  const columns = useMemo(
    () => [
      { id: 'vehicleNo', label: 'Vehicle No' },
      { id: 'vehicleType', label: 'Type' },
      {
        id: 'ownership',
        label: 'Transporter',
        render: (row) => (row.isOwn ? 'Own Fleet' : row.transporter?.transportName || '-'),
      },
      { id: 'currentOdometer', label: 'Odometer (km)' },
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
      { name: 'vehicleNo', label: 'Vehicle Number', required: true },
      { name: 'vehicleType', label: 'Vehicle Type', type: 'select', options: VEHICLE_TYPE_OPTIONS, required: true },
      { name: 'vehicleCompany', label: 'Company / Make' },
      { name: 'isOwn', label: 'Own Vehicle', type: 'switch' },
      {
        name: 'transporter',
        label: 'Transporter',
        type: 'select',
        options: transporterOptions,
        showWhen: (vals) => !vals.isOwn,
      },
      { name: 'currentOdometer', label: 'Current Odometer (km)', type: 'number' },
      { name: 'isActive', label: 'Active', type: 'switch' },
    ],
    [transporterOptions]
  );

  return (
    <CrudMasterView
      title="Vehicles"
      queryKey="vehicles"
      endpoint={endpoints.vehicles}
      columns={columns}
      fields={fields}
      initialValues={INITIAL_VALUES}
      fromRecord={(rec) => ({
        ...INITIAL_VALUES,
        ...rec,
        transporter: rec.transporter?._id || rec.transporter || '',
      })}
      searchPlaceholder="Search vehicle number or type..."
    />
  );
}
