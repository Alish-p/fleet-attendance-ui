import dayjs from 'dayjs';
import { useMemo } from 'react';

import Link from '@mui/material/Link';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { endpoints } from 'src/utils/axios';

import { formatINR, ADVANCE_TYPES } from 'src/constants/billing';

import { Label } from 'src/components/label';
import { CrudMasterView } from 'src/components/crud-master-view';

import { useResourceList } from 'src/query/use-resource';

const INITIAL_VALUES = {
  transporterId: '',
  deploymentId: '',
  vehicleId: '',
  advanceType: 'Diesel',
  amount: '',
  paidThrough: 'BankTransfer',
  date: dayjs().format('YYYY-MM-DD'),
  remarks: '',
};

export function AdvanceListView() {
  const { data: transportersData } = useResourceList('transporters', endpoints.transporters, {
    limit: 200,
  });
  const { data: deploymentsData } = useResourceList('deployments', endpoints.deployments, {
    limit: 200,
  });
  const { data: vehiclesData } = useResourceList('vehicles', endpoints.vehicles, { limit: 300 });

  const transporterOptions = useMemo(
    () => (transportersData?.results || []).map((t) => ({ value: t._id, label: t.transportName })),
    [transportersData]
  );
  const deploymentOptions = useMemo(
    () =>
      (deploymentsData?.results || []).map((d) => ({
        value: d._id,
        label: `${d.deploymentCode} — ${d.primaryVehicleId?.vehicleNo || ''}`,
      })),
    [deploymentsData]
  );
  const vehicleOptions = useMemo(
    () =>
      (vehiclesData?.results || []).map((v) => ({
        value: v._id,
        label: `${v.vehicleNo} (${v.vehicleType})`,
      })),
    [vehiclesData]
  );

  const columns = useMemo(
    () => [
      { id: 'date', label: 'Date', render: (r) => dayjs(r.date).format('DD MMM YYYY') },
      {
        id: 'transporter',
        label: 'Transporter',
        render: (r) =>
          r.transporterId?._id ? (
            <Link
              component={RouterLink}
              href={paths.dashboard.transporter.details(r.transporterId._id)}
              color="inherit"
              underline="hover"
            >
              {r.transporterId.transportName}
            </Link>
          ) : (
            '-'
          ),
      },
      {
        id: 'vehicle',
        label: 'Vehicle',
        render: (r) =>
          r.vehicleId?._id ? (
            <Link
              component={RouterLink}
              href={paths.dashboard.vehicle.details(r.vehicleId._id)}
              color="primary"
              underline="hover"
            >
              {r.vehicleId.vehicleNo}
            </Link>
          ) : (
            r.deploymentId?.deploymentCode || '-'
          ),
      },
      { id: 'advanceType', label: 'Type' },
      { id: 'amount', label: 'Amount', align: 'right', render: (r) => formatINR(r.amount) },
      {
        id: 'status',
        label: 'Status',
        render: (r) => (
          <Label color={r.status === 'Recovered' ? 'success' : 'warning'} variant="soft">
            {r.status}
          </Label>
        ),
      },
      {
        id: 'payment',
        label: 'Receipt',
        render: (r) => r.transporterPaymentId?.paymentNo || '-',
      },
    ],
    []
  );

  const fields = useMemo(
    () => [
      { name: 'transporterId', label: 'Transporter', type: 'select', options: transporterOptions, required: true },
      { name: 'deploymentId', label: 'Deployment (Optional)', type: 'select', options: deploymentOptions },
      { name: 'vehicleId', label: 'Vehicle (Optional)', type: 'select', options: vehicleOptions },
      { name: 'advanceType', label: 'Advance Type', type: 'select', options: ADVANCE_TYPES, required: true },
      { name: 'amount', label: 'Amount (₹)', type: 'number', required: true },
      { name: 'paidThrough', label: 'Paid Through', type: 'select', options: ['BankTransfer', 'UPI', 'Cash', 'Cheque'] },
      { name: 'date', label: 'Date', required: true },
      { name: 'remarks', label: 'Remarks', multiline: true },
    ],
    [transporterOptions, deploymentOptions, vehicleOptions]
  );

  return (
    <CrudMasterView
      title="Transporter Advances"
      breadcrumbLabel="Advances"
      queryKey="advances"
      endpoint={endpoints.advances}
      columns={columns}
      fields={fields}
      initialValues={INITIAL_VALUES}
      toPayload={(vals) => ({
        ...vals,
        deploymentId: vals.deploymentId || null,
        vehicleId: vals.vehicleId || null,
        amount: Number(vals.amount) || 0,
      })}
      fromRecord={(rec) => ({
        ...INITIAL_VALUES,
        ...rec,
        transporterId: rec.transporterId?._id || rec.transporterId || '',
        deploymentId: rec.deploymentId?._id || rec.deploymentId || '',
        vehicleId: rec.vehicleId?._id || rec.vehicleId || '',
        date: rec.date ? dayjs(rec.date).format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
      })}
    />
  );
}
