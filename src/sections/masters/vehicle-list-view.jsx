import { useMemo, useState } from 'react';

import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Tooltip from '@mui/material/Tooltip';
import { alpha } from '@mui/material/styles';
import IconButton from '@mui/material/IconButton';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { useBoolean } from 'src/hooks/use-boolean';

import { endpoints } from 'src/utils/axios';

import { VEHICLE_TYPE_OPTIONS } from 'src/constants/billing';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { CrudMasterView } from 'src/components/crud-master-view';
import { TransporterSelectDialog } from 'src/components/entity-dialogs';
import { DialogSelectButton } from 'src/components/dialog-select-button';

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
  const filterTransporterDialog = useBoolean();
  const [selectedVehicleType, setSelectedVehicleType] = useState('all');
  const [filterTransporter, setFilterTransporter] = useState(null);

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

  const extraParams = useMemo(
    () => ({
      vehicleType: selectedVehicleType === 'all' ? undefined : selectedVehicleType,
      transporter: filterTransporter?._id || undefined,
    }),
    [selectedVehicleType, filterTransporter]
  );

  const columns = useMemo(
    () => [
      {
        id: 'vehicleNo',
        label: 'Vehicle No',
        render: (row) => (
          <Link
            component={RouterLink}
            href={paths.dashboard.vehicle.details(row._id)}
            variant="subtitle2"
            color="primary"
            underline="hover"
          >
            {row.vehicleNo}
          </Link>
        ),
      },
      { id: 'vehicleType', label: 'Type' },
      {
        id: 'ownership',
        label: 'Transporter',
        render: (row) => {
          if (row.isOwn) return 'Own Fleet';
          if (row.transporter?._id) {
            return (
              <Link
                component={RouterLink}
                href={paths.dashboard.transporter.details(row.transporter._id)}
                color="inherit"
                underline="hover"
              >
                {row.transporter.transportName}
              </Link>
            );
          }
          return row.transporter?.transportName || '-';
        },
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
      {
        name: 'vehicleType',
        label: 'Vehicle Type',
        type: 'select',
        options: VEHICLE_TYPE_OPTIONS,
        required: true,
      },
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
    <>
      <CrudMasterView
        title="Vehicles"
        queryKey="vehicles"
        endpoint={endpoints.vehicles}
        columns={columns}
        fields={fields}
        initialValues={INITIAL_VALUES}
        extraParams={extraParams}
        fromRecord={(rec) => ({
          ...INITIAL_VALUES,
          ...rec,
          transporter: rec.transporter?._id || rec.transporter || '',
        })}
        searchPlaceholder="Search vehicle number or type..."
        renderTabs={({ data, onResetPage }) => {
          const typeCounts = data?.vehicleTypeCounts || [];
          const allCount = data?.allCount ?? data?.total ?? 0;
          const tabItems = [
            { value: 'all', label: 'All', count: allCount },
            ...typeCounts.map((item) => ({
              value: item.value,
              label: item.value,
              count: item.count,
            })),
          ];

          if (
            selectedVehicleType !== 'all' &&
            !tabItems.some((item) => item.value === selectedVehicleType)
          ) {
            tabItems.push({ value: selectedVehicleType, label: selectedVehicleType, count: 0 });
          }

          return (
            <Tabs
              value={selectedVehicleType}
              onChange={(_, newValue) => {
                setSelectedVehicleType(newValue);
                onResetPage();
              }}
              variant="scrollable"
              scrollButtons="auto"
              sx={(theme) => ({
                px: 2.5,
                boxShadow: `inset 0 -2px 0 0 ${alpha(theme.palette.grey[500], 0.08)}`,
              })}
            >
              {tabItems.map((tab) => (
                <Tab
                  key={tab.value}
                  value={tab.value}
                  label={tab.label}
                  iconPosition="end"
                  icon={
                    <Label
                      variant={selectedVehicleType === tab.value ? 'filled' : 'soft'}
                      color={tab.value === 'all' ? 'default' : 'info'}
                    >
                      {tab.count}
                    </Label>
                  }
                />
              ))}
            </Tabs>
          );
        }}
        renderToolbarExtra={({ onResetPage }) => (
          <Stack
            direction="row"
            spacing={0.5}
            alignItems="center"
            sx={{ width: { xs: '100%', sm: 'auto' }, flexShrink: 0 }}
          >
            <DialogSelectButton
              onClick={filterTransporterDialog.onTrue}
              placeholder="Filter Transporter"
              selected={filterTransporter?.transportName}
              iconName="mdi:truck"
              iconNameSelected="mdi:truck-outline"
              sx={{ height: 40, minWidth: { sm: 220 } }}
            />
            {filterTransporter && (
              <Tooltip title="Clear transporter filter">
                <IconButton
                  size="small"
                  aria-label="Clear transporter filter"
                  onClick={() => {
                    setFilterTransporter(null);
                    onResetPage();
                  }}
                >
                  <Iconify icon="mingcute:close-line" />
                </IconButton>
              </Tooltip>
            )}
          </Stack>
        )}
      />

      <TransporterSelectDialog
        open={filterTransporterDialog.value}
        onClose={filterTransporterDialog.onFalse}
        selectedTransporter={filterTransporter}
        onTransporterChange={(transporter) => {
          setFilterTransporter(transporter);
        }}
      />
    </>
  );
}
