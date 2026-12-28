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

import { formatINR, getTaxTypeColor, formatTaxTypeLabel } from 'src/constants/billing';
import { DashboardContent } from 'src/layouts/dashboard';
import { useResourceItem, useResourceList } from 'src/query/use-resource';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { HeroHeader } from 'src/components/hero-header-card';
import { RowActionsMenu } from 'src/components/table/row-actions-menu';

import {
  DetailInfoRow,
  DetailSummaryTile,
  DetailSectionHeader,
  DetailStateFallback,
} from './components/detail-section';

// ----------------------------------------------------------------------

const VALID_TABS = ['overview', 'vehicles', 'deployments', 'contracts', 'payments', 'advances'];

export function TransporterDetailView() {
  const navigate = useNavigate();
  const { id } = useParams();
  const tabs = useUrlTabs('overview', VALID_TABS);

  const {
    data: transporter,
    isLoading,
    isError,
  } = useResourceItem('transporters', endpoints.transporters, id);

  const { data: vehiclesData, isLoading: isLoadingVehicles } = useResourceList(
    'vehicles',
    endpoints.vehicles,
    { transporter: id, limit: 100 },
    { enabled: Boolean(id) }
  );
  const { data: deploymentsData, isLoading: isLoadingDeployments } = useResourceList(
    'deployments',
    endpoints.deployments,
    { transporterId: id, limit: 100 },
    { enabled: Boolean(id) }
  );
  const { data: contractsData, isLoading: isLoadingContracts } = useResourceList(
    'contracts',
    endpoints.contracts,
    { partyType: 'transporter', transporterId: id, limit: 100 },
    { enabled: Boolean(id) }
  );
  const { data: paymentsData, isLoading: isLoadingPayments } = useResourceList(
    'transporterPayments',
    endpoints.transporterPayments,
    { transporterId: id, limit: 100 },
    { enabled: Boolean(id) }
  );
  const { data: advancesData, isLoading: isLoadingAdvances } = useResourceList(
    'advances',
    endpoints.advances,
    { transporterId: id, limit: 100 },
    { enabled: Boolean(id) }
  );

  const vehicles = vehiclesData?.results || [];
  const deployments = useMemo(() => deploymentsData?.results || [], [deploymentsData]);
  const contracts = contractsData?.results || [];
  const payments = paymentsData?.results || [];
  const advances = advancesData?.results || [];

  const activeDeploymentsCount = useMemo(
    () => deployments.filter((d) => d.status === 'active').length,
    [deployments]
  );

  if (isLoading || isError || !transporter) {
    return (
      <DetailStateFallback
        isLoading={isLoading}
        isError={isError}
        title="Transporter"
        backHref={paths.dashboard.transporter.root}
        backLabel="Back to Transporters"
      />
    );
  }

  const bank = transporter.bankDetails || {};
  const hasBankDetails = Boolean(bank.name || bank.accNo || bank.ifsc || bank.branch);

  return (
    <DashboardContent>
      <HeroHeader
        offsetTop={70}
        title={transporter.transportName}
        status={transporter.isActive ? 'Active' : 'Inactive'}
        icon="mdi:truck-delivery-outline"
        meta={[
          { icon: 'mdi:account', label: transporter.ownerName || '-' },
          ...(transporter.cellNo ? [{ icon: 'solar:phone-bold', label: transporter.cellNo }] : []),
          ...(transporter.state ? [{ icon: 'solar:map-point-bold', label: transporter.state }] : []),
        ]}
        actions={[
          {
            label: 'Back',
            icon: 'eva:arrow-ios-back-fill',
            onClick: () => navigate(paths.dashboard.transporter.root),
          },
        ]}
      />

      <Tabs
        value={tabs.value}
        onChange={tabs.onChange}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ my: { xs: 2.5, md: 2 } }}
      >
        <Tab value="overview" label="Overview" icon={<Iconify icon="mdi:eye" width={20} />} />
        <Tab
          value="vehicles"
          label={`Vehicles (${vehicles.length})`}
          icon={<Iconify icon="mdi:truck-outline" width={20} />}
        />
        <Tab
          value="deployments"
          label={`Deployments (${deployments.length})`}
          icon={<Iconify icon="solar:route-bold" width={20} />}
        />
        <Tab
          value="contracts"
          label={`Contracts (${contracts.length})`}
          icon={<Iconify icon="solar:document-text-bold" width={20} />}
        />
        <Tab
          value="payments"
          label={`Payments (${payments.length})`}
          icon={<Iconify icon="mdi:cash-check" width={20} />}
        />
        <Tab
          value="advances"
          label={`Advances (${advances.length})`}
          icon={<Iconify icon="mdi:cash-fast" width={20} />}
        />
      </Tabs>

      {tabs.value === 'overview' && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={7}>
            <Grid container spacing={3}>
              <Grid item xs={12} sm={6}>
                <DetailSummaryTile
                  icon="mdi:truck-outline"
                  label="Fleet Vehicles"
                  value={vehicles.length}
                  color="primary"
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
              <Grid item xs={12} sm={6}>
                <DetailSummaryTile
                  icon="solar:document-text-bold"
                  label="Contracts"
                  value={contracts.length}
                  color="info"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <DetailSummaryTile
                  icon="mdi:cash-check"
                  label="Payments Issued"
                  value={payments.length}
                  color="warning"
                />
              </Grid>
            </Grid>
          </Grid>

          <Grid item xs={12} md={5}>
            <Card>
              <CardHeader
                title="Transporter Details"
                avatar={<Iconify icon="mdi:truck-delivery" color="primary.main" width={24} />}
                action={
                  <Label variant="soft" color={transporter.isActive ? 'success' : 'error'}>
                    {transporter.isActive ? 'Active' : 'Inactive'}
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
                <DetailInfoRow icon="mdi:domain" label="Transport Name" value={transporter.transportName} />
                <DetailInfoRow icon="mdi:account" label="Owner" value={transporter.ownerName} />
                <DetailInfoRow icon="solar:phone-bold" label="Phone" value={transporter.cellNo} />
                <DetailInfoRow icon="solar:letter-bold" label="Email" value={transporter.emailId} />
                <DetailInfoRow icon="solar:map-point-bold" label="Address" value={transporter.address} />
                <DetailInfoRow icon="mdi:city" label="City" value={transporter.city} />
                <DetailInfoRow icon="mdi:map" label="State" value={transporter.state} />
                <DetailInfoRow icon="mdi:mailbox" label="Pincode" value={transporter.pinNo} />
              </Stack>

              <Divider sx={{ borderStyle: 'dashed' }} />
              <DetailSectionHeader icon="solar:bill-list-bold" title="Tax & Payment" />
              <Stack spacing={1} sx={{ px: 2.5, pb: 2 }}>
                <DetailInfoRow
                  icon="solar:shield-check-bold"
                  label="Tax Type"
                  value={
                    <Label variant="soft" color={getTaxTypeColor(transporter.taxType)}>
                      {formatTaxTypeLabel(transporter.taxType)}
                    </Label>
                  }
                />
                <DetailInfoRow icon="mdi:percent" label="TDS %" value={`${transporter.tdsPercentage ?? 0}%`} />
                <DetailInfoRow icon="mdi:cash" label="POD Charges" value={formatINR(transporter.podCharges)} />
                <DetailInfoRow icon="mdi:credit-card-outline" label="Payment Mode" value={transporter.paymentMode} />
                <DetailInfoRow icon="mdi:card-account-details" label="GST No" value={transporter.gstNo} />
                <DetailInfoRow icon="mdi:card-bulleted" label="PAN No" value={transporter.panNo} />
              </Stack>

              {hasBankDetails && (
                <>
                  <Divider sx={{ borderStyle: 'dashed' }} />
                  <DetailSectionHeader icon="mdi:bank" title="Bank Details" />
                  <Stack spacing={1} sx={{ px: 2.5, pb: 2.5 }}>
                    <DetailInfoRow icon="mdi:bank-outline" label="Bank" value={bank.name} />
                    <DetailInfoRow icon="mdi:source-branch" label="Branch" value={bank.branch} />
                    <DetailInfoRow icon="mdi:numeric" label="Account No" value={bank.accNo} />
                    <DetailInfoRow icon="mdi:barcode" label="IFSC" value={bank.ifsc} />
                  </Stack>
                </>
              )}
            </Card>
          </Grid>
        </Grid>
      )}

      {tabs.value === 'vehicles' && (
        <Card>
          <TableContainer>
            <Table size="small" sx={{ minWidth: 640 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Vehicle No</TableCell>
                  <TableCell>Type</TableCell>
                  <TableCell>Company</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoadingVehicles && (
                  <TableRow>
                    <TableCell colSpan={4} align="center" sx={{ py: 5 }}>
                      <CircularProgress size={26} />
                    </TableCell>
                  </TableRow>
                )}
                {!isLoadingVehicles && vehicles.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={4}>
                      <EmptyContent title="No vehicles linked to this transporter" sx={{ py: 4 }} />
                    </TableCell>
                  </TableRow>
                )}
                {!isLoadingVehicles &&
                  vehicles.map((veh) => (
                    <TableRow key={veh._id} hover>
                      <TableCell>
                        <Link
                          component={RouterLink}
                          href={paths.dashboard.vehicle.details(veh._id)}
                          variant="subtitle2"
                          color="primary"
                          underline="hover"
                        >
                          {veh.vehicleNo}
                        </Link>
                      </TableCell>
                      <TableCell>{veh.vehicleType}</TableCell>
                      <TableCell>{veh.vehicleCompany || '-'}</TableCell>
                      <TableCell>
                        <Label color={veh.isActive ? 'success' : 'default'} variant="soft">
                          {veh.isActive ? 'Active' : 'Inactive'}
                        </Label>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {tabs.value === 'deployments' && (
        <Card>
          <TableContainer>
            <Table size="small" sx={{ minWidth: 720 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Slot</TableCell>
                  <TableCell>Customer</TableCell>
                  <TableCell>Vehicle</TableCell>
                  <TableCell>City / Hub</TableCell>
                  <TableCell>Shift</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoadingDeployments && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                      <CircularProgress size={26} />
                    </TableCell>
                  </TableRow>
                )}
                {!isLoadingDeployments && deployments.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6}>
                      <EmptyContent title="No deployments for this transporter" sx={{ py: 4 }} />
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
                        {dep.primaryVehicleId?._id ? (
                          <Link
                            component={RouterLink}
                            href={paths.dashboard.vehicle.details(dep.primaryVehicleId._id)}
                            color="primary"
                            underline="hover"
                          >
                            {dep.primaryVehicleId.vehicleNo}
                          </Link>
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell>{[dep.city, dep.hub].filter(Boolean).join(' / ') || '-'}</TableCell>
                      <TableCell>{dep.shiftHours}h</TableCell>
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

      {tabs.value === 'contracts' && (
        <Card>
          <TableContainer>
            <Table size="small" sx={{ minWidth: 720 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Contract</TableCell>
                  <TableCell>City / Hub</TableCell>
                  <TableCell>Slabs</TableCell>
                  <TableCell>Effective Period</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right" sx={{ width: 56 }} />
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoadingContracts && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                      <CircularProgress size={26} />
                    </TableCell>
                  </TableRow>
                )}
                {!isLoadingContracts && contracts.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6}>
                      <EmptyContent title="No contracts for this transporter" sx={{ py: 4 }} />
                    </TableCell>
                  </TableRow>
                )}
                {!isLoadingContracts &&
                  contracts.map((ct) => (
                    <TableRow key={ct._id} hover>
                      <TableCell>
                        <Typography variant="subtitle2" color="warning.main">
                          {ct.contractNo}
                        </Typography>
                        {ct.title && (
                          <Typography variant="caption" color="text.secondary">
                            {ct.title}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>{[ct.city, ct.hub].filter(Boolean).join(' / ') || '-'}</TableCell>
                      <TableCell>{ct.slabs?.length || 0} slabs</TableCell>
                      <TableCell>
                        {dayjs(ct.effectiveFrom).format('DD MMM YYYY')} –{' '}
                        {dayjs(ct.effectiveTo).format('DD MMM YYYY')}
                      </TableCell>
                      <TableCell>
                        <Label color={ct.status === 'active' ? 'success' : 'default'} variant="soft">
                          {ct.status === 'active' ? 'Active' : 'Inactive'}
                        </Label>
                      </TableCell>
                      <TableCell align="right" sx={{ px: 1 }}>
                        <RowActionsMenu
                          row={ct}
                          ariaLabel={`Actions for ${ct.contractNo}`}
                          actions={[
                            {
                              label: 'Edit',
                              icon: 'solar:pen-bold',
                              onClick: (item) => navigate(paths.dashboard.contract.edit(item._id)),
                            },
                          ]}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {tabs.value === 'payments' && (
        <Card>
          <TableContainer>
            <Table size="small" sx={{ minWidth: 680 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Payment No</TableCell>
                  <TableCell>Billing Period</TableCell>
                  <TableCell>Contract</TableCell>
                  <TableCell align="right">Net Payable</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoadingPayments && (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 5 }}>
                      <CircularProgress size={26} />
                    </TableCell>
                  </TableRow>
                )}
                {!isLoadingPayments && payments.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5}>
                      <EmptyContent title="No payments for this transporter" sx={{ py: 4 }} />
                    </TableCell>
                  </TableRow>
                )}
                {!isLoadingPayments &&
                  payments.map((pay) => (
                    <TableRow key={pay._id} hover>
                      <TableCell>
                        <Link
                          component={RouterLink}
                          href={paths.dashboard.transporterPayment.details(pay._id)}
                          variant="subtitle2"
                          color="warning.main"
                          underline="hover"
                        >
                          {pay.paymentNo}
                        </Link>
                      </TableCell>
                      <TableCell>
                        {dayjs(pay.billingPeriod?.startDate).format('DD MMM')} –{' '}
                        {dayjs(pay.billingPeriod?.endDate).format('DD MMM YYYY')}
                      </TableCell>
                      <TableCell>{pay.contractId?.contractNo || '-'}</TableCell>
                      <TableCell align="right">{formatINR(pay.netPayable)}</TableCell>
                      <TableCell>
                        <Label
                          color={
                            pay.status === 'cancelled'
                              ? 'error'
                              : pay.status === 'paid'
                                ? 'success'
                                : 'warning'
                          }
                          variant="soft"
                        >
                          {pay.status}
                        </Label>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {tabs.value === 'advances' && (
        <Card>
          <TableContainer>
            <Table size="small" sx={{ minWidth: 680 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Vehicle</TableCell>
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
                      <EmptyContent title="No advances for this transporter" sx={{ py: 4 }} />
                    </TableCell>
                  </TableRow>
                )}
                {!isLoadingAdvances &&
                  advances.map((adv) => (
                    <TableRow key={adv._id} hover>
                      <TableCell>{dayjs(adv.date).format('DD MMM YYYY')}</TableCell>
                      <TableCell>
                        {adv.vehicleId?._id ? (
                          <Link
                            component={RouterLink}
                            href={paths.dashboard.vehicle.details(adv.vehicleId._id)}
                            color="primary"
                            underline="hover"
                          >
                            {adv.vehicleId.vehicleNo}
                          </Link>
                        ) : (
                          adv.deploymentId?.deploymentCode || '-'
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
