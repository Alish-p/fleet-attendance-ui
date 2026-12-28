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

const VALID_TABS = ['overview', 'deployments', 'contracts', 'requests', 'invoices'];

const REQUEST_STATUS_COLORS = {
  open: 'warning',
  partially_fulfilled: 'info',
  fulfilled: 'success',
  closed: 'default',
  cancelled: 'error',
};

export function CustomerDetailView() {
  const navigate = useNavigate();
  const { id } = useParams();
  const tabs = useUrlTabs('overview', VALID_TABS);

  const { data: customer, isLoading, isError } = useResourceItem('customers', endpoints.customers, id);

  const { data: deploymentsData, isLoading: isLoadingDeployments } = useResourceList(
    'deployments',
    endpoints.deployments,
    { customerId: id, limit: 100 },
    { enabled: Boolean(id) }
  );
  const { data: contractsData, isLoading: isLoadingContracts } = useResourceList(
    'contracts',
    endpoints.contracts,
    { partyType: 'customer', customerId: id, limit: 100 },
    { enabled: Boolean(id) }
  );
  const { data: requestsData, isLoading: isLoadingRequests } = useResourceList(
    'requests',
    endpoints.requests,
    { customerId: id, limit: 100 },
    { enabled: Boolean(id) }
  );
  const { data: invoicesData, isLoading: isLoadingInvoices } = useResourceList(
    'invoices',
    endpoints.invoices,
    { customerId: id, limit: 100 },
    { enabled: Boolean(id) }
  );

  const deployments = useMemo(() => deploymentsData?.results || [], [deploymentsData]);
  const contracts = contractsData?.results || [];
  const requests = requestsData?.results || [];
  const invoices = invoicesData?.results || [];

  const activeDeploymentsCount = useMemo(
    () => deployments.filter((d) => d.status === 'active').length,
    [deployments]
  );

  if (isLoading || isError || !customer) {
    return (
      <DetailStateFallback
        isLoading={isLoading}
        isError={isError}
        title="Customer"
        backHref={paths.dashboard.customer.root}
        backLabel="Back to Customers"
      />
    );
  }

  const bank = customer.bankDetails || {};
  const hasBankDetails = Boolean(bank.name || bank.accNo || bank.ifsc || bank.branch);

  return (
    <DashboardContent>
      <HeroHeader
        offsetTop={70}
        title={customer.customerName}
        status={customer.isActive ? 'Active' : 'Inactive'}
        icon="solar:buildings-2-bold"
        meta={[
          ...(customer.city || customer.state
            ? [
                {
                  icon: 'solar:map-point-bold',
                  label: [customer.city, customer.state].filter(Boolean).join(', '),
                },
              ]
            : []),
          ...(customer.cellNo ? [{ icon: 'solar:phone-bold', label: customer.cellNo }] : []),
          ...(customer.taxType ? [{ icon: 'solar:bill-list-bold', label: customer.taxType }] : []),
        ]}
        actions={[
          {
            label: 'Back',
            icon: 'eva:arrow-ios-back-fill',
            onClick: () => navigate(paths.dashboard.customer.root),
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
          value="requests"
          label={`Requests (${requests.length})`}
          icon={<Iconify icon="solar:clipboard-list-bold" width={20} />}
        />
        <Tab
          value="invoices"
          label={`Invoices (${invoices.length})`}
          icon={<Iconify icon="solar:bill-list-bold" width={20} />}
        />
      </Tabs>

      {tabs.value === 'overview' && (
        <Grid container spacing={3}>
          <Grid item xs={12} md={7}>
            <Grid container spacing={3}>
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
                  icon="solar:clipboard-list-bold"
                  label="Client Requests"
                  value={requests.length}
                  color="warning"
                />
              </Grid>
              <Grid item xs={12} sm={6}>
                <DetailSummaryTile
                  icon="solar:bill-list-bold"
                  label="Invoices"
                  value={invoices.length}
                  color="primary"
                />
              </Grid>
            </Grid>
          </Grid>

          <Grid item xs={12} md={5}>
            <Card>
              <CardHeader
                title="Customer Details"
                avatar={<Iconify icon="solar:buildings-2-bold" color="primary.main" width={24} />}
                action={
                  <Label variant="soft" color={customer.isActive ? 'success' : 'error'}>
                    {customer.isActive ? 'Active' : 'Inactive'}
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
                <DetailInfoRow icon="mdi:domain" label="Customer Name" value={customer.customerName} />
                <DetailInfoRow icon="solar:phone-bold" label="Phone" value={customer.cellNo} />
                <DetailInfoRow icon="solar:letter-bold" label="Email" value={customer.email} />
                <DetailInfoRow icon="solar:map-point-bold" label="Address" value={customer.address} />
                <DetailInfoRow icon="mdi:city" label="City" value={customer.city} />
                <DetailInfoRow icon="mdi:map" label="State" value={customer.state} />
                <DetailInfoRow icon="mdi:mailbox" label="Pincode" value={customer.pinCode} />
              </Stack>

              <Divider sx={{ borderStyle: 'dashed' }} />
              <DetailSectionHeader icon="solar:bill-list-bold" title="Billing & Tax" />
              <Stack spacing={1} sx={{ px: 2.5, pb: 2 }}>
                <DetailInfoRow
                  icon="solar:shield-check-bold"
                  label="Tax Type"
                  value={
                    <Label variant="soft" color={getTaxTypeColor(customer.taxType)}>
                      {formatTaxTypeLabel(customer.taxType)}
                    </Label>
                  }
                />
                <DetailInfoRow icon="mdi:card-account-details" label="GST No" value={customer.GSTNo} />
                <DetailInfoRow icon="mdi:card-bulleted" label="PAN No" value={customer.PANNo} />
                <DetailInfoRow icon="mdi:format-text" label="Invoice Prefix" value={customer.invoicePrefix} />
                <DetailInfoRow icon="mdi:format-text" label="Invoice Suffix" value={customer.invoiceSuffix} />
                <DetailInfoRow
                  icon="mdi:counter"
                  label="Next Serial No"
                  value={customer.currentInvoiceSerialNumber}
                />
                <DetailInfoRow
                  icon="mdi:calendar-clock"
                  label="Due In Days"
                  value={customer.invoiceDueInDays != null ? `${customer.invoiceDueInDays} days` : null}
                />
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

      {tabs.value === 'deployments' && (
        <Card>
          <TableContainer>
            <Table size="small" sx={{ minWidth: 760 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Slot</TableCell>
                  <TableCell>Vehicle</TableCell>
                  <TableCell>Transporter</TableCell>
                  <TableCell>Billed As</TableCell>
                  <TableCell>City / Hub</TableCell>
                  <TableCell>Shift</TableCell>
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
                      <EmptyContent title="No deployments for this customer" sx={{ py: 4 }} />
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
                      <TableCell>{dep.billedVehicleType}</TableCell>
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
                      <EmptyContent title="No contracts for this customer" sx={{ py: 4 }} />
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

      {tabs.value === 'requests' && (
        <Card>
          <TableContainer>
            <Table size="small" sx={{ minWidth: 680 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Request</TableCell>
                  <TableCell>City / Hub</TableCell>
                  <TableCell>Vehicle / Shift</TableCell>
                  <TableCell>Fulfilled</TableCell>
                  <TableCell>Start Date</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoadingRequests && (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 5 }}>
                      <CircularProgress size={26} />
                    </TableCell>
                  </TableRow>
                )}
                {!isLoadingRequests && requests.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6}>
                      <EmptyContent title="No client requests for this customer" sx={{ py: 4 }} />
                    </TableCell>
                  </TableRow>
                )}
                {!isLoadingRequests &&
                  requests.map((req) => (
                    <TableRow key={req._id} hover>
                      <TableCell>
                        <Typography variant="subtitle2">{req.requestNo}</Typography>
                      </TableCell>
                      <TableCell>{[req.city, req.hub].filter(Boolean).join(' / ') || '-'}</TableCell>
                      <TableCell>
                        {req.vehicleType} • {req.shiftHours}h
                      </TableCell>
                      <TableCell>
                        {req.fulfilledCount || 0} / {req.quantity}
                      </TableCell>
                      <TableCell>{dayjs(req.startDate).format('DD MMM YYYY')}</TableCell>
                      <TableCell>
                        <Label color={REQUEST_STATUS_COLORS[req.status] || 'default'} variant="soft">
                          {req.status.replace('_', ' ')}
                        </Label>
                      </TableCell>
                    </TableRow>
                  ))}
              </TableBody>
            </Table>
          </TableContainer>
        </Card>
      )}

      {tabs.value === 'invoices' && (
        <Card>
          <TableContainer>
            <Table size="small" sx={{ minWidth: 680 }}>
              <TableHead>
                <TableRow>
                  <TableCell>Invoice No</TableCell>
                  <TableCell>Billing Period</TableCell>
                  <TableCell>Contract</TableCell>
                  <TableCell align="right">Net Total</TableCell>
                  <TableCell>Status</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {isLoadingInvoices && (
                  <TableRow>
                    <TableCell colSpan={5} align="center" sx={{ py: 5 }}>
                      <CircularProgress size={26} />
                    </TableCell>
                  </TableRow>
                )}
                {!isLoadingInvoices && invoices.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={5}>
                      <EmptyContent title="No invoices for this customer" sx={{ py: 4 }} />
                    </TableCell>
                  </TableRow>
                )}
                {!isLoadingInvoices &&
                  invoices.map((inv) => (
                    <TableRow key={inv._id} hover>
                      <TableCell>
                        <Link
                          component={RouterLink}
                          href={paths.dashboard.invoice.details(inv._id)}
                          variant="subtitle2"
                          color="warning.main"
                          underline="hover"
                        >
                          {inv.invoiceNo}
                        </Link>
                      </TableCell>
                      <TableCell>
                        {dayjs(inv.billingPeriod?.startDate).format('DD MMM')} –{' '}
                        {dayjs(inv.billingPeriod?.endDate).format('DD MMM YYYY')}
                      </TableCell>
                      <TableCell>{inv.contractId?.contractNo || '-'}</TableCell>
                      <TableCell align="right">{formatINR(inv.netTotal)}</TableCell>
                      <TableCell>
                        <Label
                          color={
                            inv.invoiceStatus === 'Cancelled'
                              ? 'error'
                              : inv.invoiceStatus === 'Received'
                                ? 'success'
                                : 'warning'
                          }
                          variant="soft"
                        >
                          {inv.invoiceStatus}
                        </Label>
                      </TableCell>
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
