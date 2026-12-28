import dayjs from 'dayjs';
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';

import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Link from '@mui/material/Link';
import Grid from '@mui/material/Grid';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Divider from '@mui/material/Divider';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import CardHeader from '@mui/material/CardHeader';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';

import { paths } from 'src/routes/paths';
import { useParams } from 'src/routes/hooks';
import { RouterLink } from 'src/routes/components';

import { useUrlTabs } from 'src/hooks/use-tabs';

import { endpoints } from 'src/utils/axios';

import { formatINR } from 'src/constants/billing';
import { DashboardContent } from 'src/layouts/dashboard';
import { useResourceItem, useResourceList } from 'src/query/use-resource';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { HeroHeader } from 'src/components/hero-header-card';

import {
  DetailInfoRow,
  DetailSummaryTile,
  DetailSectionHeader,
  DetailStateFallback,
} from './components/detail-section';

// ----------------------------------------------------------------------

export function VehicleDetailView() {
  const navigate = useNavigate();
  const { id } = useParams();

  const { data: vehicle, isLoading, isError } = useResourceItem('vehicles', endpoints.vehicles, id);
  const { data: deploymentsData, isLoading: isLoadingDeployments } = useResourceList(
    'deployments',
    endpoints.deployments,
    { vehicleId: id, limit: 100 },
    { enabled: Boolean(id) }
  );
  const { data: advancesData, isLoading: isLoadingAdvances } = useResourceList(
    'advances',
    endpoints.advances,
    { vehicleId: id, limit: 100 },
    { enabled: Boolean(id) }
  );

  const validTabs = useMemo(
    () => (vehicle?.isOwn ? ['overview', 'deployments'] : ['overview', 'deployments', 'advances']),
    [vehicle?.isOwn]
  );
  const tabs = useUrlTabs('overview', validTabs);

  if (isLoading || isError || !vehicle) {
    return (
      <DetailStateFallback
        isLoading={isLoading}
        isError={isError}
        title="Vehicle"
        backHref={paths.dashboard.vehicle.root}
        backLabel="Back to Vehicles"
      />
    );
  }

  const deployments = deploymentsData?.results || [];
  const advances = advancesData?.results || [];
  const activeDeploymentsCount = deployments.filter((d) => d.status === 'active').length;
  const totalAdvances = advances.reduce((sum, a) => sum + (Number(a.amount) || 0), 0);

  const transporter =
    vehicle.transporter && typeof vehicle.transporter === 'object' ? vehicle.transporter : null;

  return (
    <DashboardContent>
      <HeroHeader
        offsetTop={70}
        title={vehicle.vehicleNo}
        status={vehicle.isOwn ? 'Own' : 'Market'}
        icon="mdi:truck-outline"
        meta={[
          { icon: 'mdi:car', label: vehicle.vehicleType || '-' },
          ...(!vehicle.isOwn && transporter?._id
            ? [
                {
                  icon: 'mdi:account',
                  label: transporter.transportName,
                  href: paths.dashboard.transporter.details(transporter._id),
                },
              ]
            : []),
          {
            icon: 'solar:check-circle-bold',
            label: vehicle.isActive ? 'Active' : 'Inactive',
          },
        ]}
        actions={[
          {
            label: 'Back',
            icon: 'eva:arrow-ios-back-fill',
            onClick: () => navigate(paths.dashboard.vehicle.root),
          },
        ]}
      />

      <Tabs value={tabs.value} onChange={tabs.onChange} sx={{ my: { xs: 2.5, md: 2 } }}>
        <Tab value="overview" label="Overview" icon={<Iconify icon="mdi:eye" width={20} />} />
        <Tab
          value="deployments"
          label={`Deployments (${deployments.length})`}
          icon={<Iconify icon="solar:route-bold" width={20} />}
        />
        {!vehicle.isOwn && (
          <Tab
            value="advances"
            label={`Advances (${advances.length})`}
            icon={<Iconify icon="mdi:cash-fast" width={20} />}
          />
        )}
      </Tabs>

      {tabs.value === 'overview' && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={7}>
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6}>
                <DetailSummaryTile
                  icon="solar:speedometer-bold"
                  label="Current Odometer"
                  value={`${(vehicle.currentOdometer || 0).toLocaleString('en-IN')} km`}
                  color="info"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <DetailSummaryTile
                  icon="solar:route-bold"
                  label="Active Deployments"
                  value={activeDeploymentsCount}
                  color="success"
                />
              </Grid>
              {!vehicle.isOwn && (
                <Grid item xs={12} sm={6}>
                  <DetailSummaryTile
                    icon="mdi:cash-fast"
                    label="Total Advances"
                    value={formatINR(totalAdvances)}
                    color="warning"
                  />
                </Grid>
              )}
              <Grid item xs={12} sm={6}>
                <DetailSummaryTile
                  icon="solar:bus-bold"
                  label="Total Slots Used"
                  value={deployments.length}
                  color="primary"
                />
              </Grid>
            </Grid>
          </Grid>

          <Grid item xs={12} md={5}>
            <Card>
              <CardHeader
                title="Vehicle Details"
                avatar={<Iconify icon="solar:bus-bold" color="primary.main" width={24} />}
                action={
                  <Label variant="soft" color={vehicle.isActive ? 'success' : 'error'}>
                    {vehicle.isActive ? 'Active' : 'Inactive'}
                  </Label>
                }
                sx={{
                  p: 2.5,
                  pb: 1.5,
                  '& .MuiCardHeader-avatar': { mr: 1 },
                  '& .MuiCardHeader-title': { fontWeight: 'fontWeightBold' },
                }}
              />

              <DetailSectionHeader icon="solar:info-circle-bold" title="General Info" />
              <Stack spacing={1} sx={{ px: 2.5, pb: 2 }}>
                <DetailInfoRow icon="mdi:road-variant" label="Vehicle Number" value={vehicle.vehicleNo} />
                <DetailInfoRow icon="mdi:car" label="Type" value={vehicle.vehicleType} />
                <DetailInfoRow icon="mdi:domain" label="Make" value={vehicle.vehicleCompany} />
                <DetailInfoRow icon="mdi:car-estate" label="Model" value={vehicle.modelType} />
                <DetailInfoRow icon="mdi:calendar-range" label="Year" value={vehicle.manufacturingYear} />
                <DetailInfoRow
                  icon="mdi:weight-lifter"
                  label="Capacity"
                  value={vehicle.loadingCapacity ? `${vehicle.loadingCapacity} Ton` : null}
                />
                <DetailInfoRow
                  icon="solar:speedometer-bold"
                  label="Odometer"
                  value={vehicle.currentOdometer ? `${vehicle.currentOdometer} km` : '0 km'}
                />
                <DetailInfoRow
                  icon="solar:clock-circle-bold"
                  label="Odometer Updated"
                  value={
                    vehicle.currentOdometerUpdatedAt
                      ? dayjs(vehicle.currentOdometerUpdatedAt).format('DD MMM YYYY')
                      : null
                  }
                />
              </Stack>

              <Divider sx={{ borderStyle: 'dashed' }} />
              <DetailSectionHeader icon="solar:map-point-bold" title="Assignment" />
              <Stack spacing={1} sx={{ px: 2.5, pb: 2.5 }}>
                <DetailInfoRow
                  icon="mdi:truck-outline"
                  label="Ownership"
                  value={vehicle.isOwn ? 'Own Fleet' : 'Market'}
                />
                {transporter && (
                  <DetailInfoRow
                    icon="mdi:account"
                    label="Transporter"
                    value={
                      <Link
                        component={RouterLink}
                        href={paths.dashboard.transporter.details(transporter._id)}
                        color="primary"
                        underline="hover"
                        sx={{ fontWeight: 600, fontSize: '0.8125rem' }}
                      >
                        {transporter.transportName}
                      </Link>
                    }
                  />
                )}
                <DetailInfoRow icon="solar:phone-bold" label="Phone" value={transporter?.cellNo} />
                <DetailInfoRow icon="solar:document-text-bold" label="Notes" value={vehicle.notes} />
              </Stack>
            </Card>
          </Grid>
        </Grid>
      )}

      {tabs.value === 'deployments' && (
        <Card>
          <TableContainer>
            <Table size="small" sx={{ minWidth: 760 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Slot</TableCell>
                  <TableCell>Customer</TableCell>
                  <TableCell>Transporter</TableCell>
                  <TableCell>City / Hub</TableCell>
                  <TableCell>Shift</TableCell>
                  <TableCell>Start Date</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoadingDeployments && (
                  <TableRow>
                    <TableCell colSpan={7} align="center" sx={{ py: 5 }}>
                      <CircularProgress size={26} />
                    </TableCell>
                  </TableRow>
                )}
                {!isLoadingDeployments && deployments.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={7}>
                      <EmptyContent title="No deployments for this vehicle" sx={{ py: 4 }} />
                    </TableCell>
                  </TableRow>
                )}
                {!isLoadingDeployments &&
                  deployments.map((dep) => (
                    <TableRow key={dep._id} hover>
                      <TableCell>
                        <Typography variant="subtitle2" color="warning.main">
                          {dep.deploymentCode}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {dep.customerId?._id ? (
                          <Link
                            component={RouterLink}
                            href={paths.dashboard.customer.details(dep.customerId._id)}
                            color="inherit"
                            underline="hover"
                          >
                            {dep.customerId.customerName}
                          </Link>
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell>
                        {dep.transporterId?._id ? (
                          <Link
                            component={RouterLink}
                            href={paths.dashboard.transporter.details(dep.transporterId._id)}
                            color="inherit"
                            underline="hover"
                          >
                            {dep.transporterId.transportName}
                          </Link>
                        ) : (
                          'Own Fleet'
                        )}
                      </TableCell>
                      <TableCell>{[dep.city, dep.hub].filter(Boolean).join(' / ') || '-'}</TableCell>
                      <TableCell>{dep.shiftHours}h</TableCell>
                      <TableCell>{dayjs(dep.startDate).format('DD MMM YYYY')}</TableCell>
                      <TableCell>
                        <Label
                          color={
                            dep.status === 'active'
                              ? 'success'
                              : dep.status === 'paused'
                                ? 'warning'
                                : 'default'
                          }
                          variant="soft"
                        >
                          {dep.status}
                        </Label>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {tabs.value === 'advances' && !vehicle.isOwn && (
        <Card>
          <TableContainer>
            <Table size="small" sx={{ minWidth: 680 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Transporter</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell align="right">Amount</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell>Receipt</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoadingAdvances && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                      <CircularProgress size={26} />
                    </TableCell>
                  </TableRow>
                )}
                {!isLoadingAdvances && advances.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6}>
                      <EmptyContent title="No advances recorded for this vehicle" sx={{ py: 4 }} />
                    </TableCell>
                  </TableRow>
                )}
                {!isLoadingAdvances &&
                  advances.map((adv) => (
                    <TableRow key={adv._id} hover>
                      <TableCell>{dayjs(adv.date).format('DD MMM YYYY')}</TableCell>
                      <TableCell>
                        {adv.transporterId?._id ? (
                          <Link
                            component={RouterLink}
                            href={paths.dashboard.transporter.details(adv.transporterId._id)}
                            color="inherit"
                            underline="hover"
                          >
                            {adv.transporterId.transportName}
                          </Link>
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell>{adv.advanceType}</TableCell>
                      <TableCell align="right">{formatINR(adv.amount)}</TableCell>
                      <TableCell>
                        <Label color={adv.status === 'Recovered' ? 'success' : 'warning'} variant="soft">
                          {adv.status}
                        </Label>
                      </TableCell>
                      <TableCell>{adv.transporterPaymentId?.paymentNo || '-'}</TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}
    </DashboardContent>
  );
}
