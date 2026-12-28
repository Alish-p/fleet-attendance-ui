import dayjs from 'dayjs';
import { useState, useCallback } from 'react';

import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import { alpha } from '@mui/material/styles';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';
import { RouterLink } from 'src/routes/components';

import { useBoolean } from 'src/hooks/use-boolean';
import { useFilters } from 'src/hooks/use-filters';

import { endpoints } from 'src/utils/axios';

import { formatINR } from 'src/constants/billing';
import { DashboardContent } from 'src/layouts/dashboard';
import { useResourceList, useResourceItem } from 'src/query/use-resource';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { RowActionsMenu } from 'src/components/table/row-actions-menu';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { useTable, TablePaginationCustom } from 'src/components/table';
import { CustomerSelectDialog, TransporterSelectDialog } from 'src/components/entity-dialogs';

import { BillingTableToolbar } from './billing-table-toolbar';
import { BillingTableFiltersResult } from './billing-table-filters-result';

// ----------------------------------------------------------------------

const DEFAULT_FILTERS = {
  search: '',
  partyId: '',
  month: '',
  status: 'all',
};

const INVOICE_STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Partial Received', label: 'Partial Received' },
  { value: 'Received', label: 'Received' },
  { value: 'Cancelled', label: 'Cancelled' },
];

const PAYMENT_STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'generated', label: 'Generated' },
  { value: 'paid', label: 'Paid' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function BillingListView({ mode = 'customer' }) {
  const router = useRouter();
  const table = useTable({ defaultRowsPerPage: 10, syncToUrl: true });
  const isVendor = mode === 'transporter';
  const partyDialog = useBoolean();
  const { filters, handleFilters, handleResetFilters, canReset } = useFilters(DEFAULT_FILTERS, {
    onResetPage: table.onResetPage,
  });

  const [selectedParty, setSelectedParty] = useState(null);

  const matchedSelectedParty =
    selectedParty && selectedParty._id === filters.partyId ? selectedParty : null;
  const { data: fetchedParty } = useResourceItem(
    isVendor ? 'transporters' : 'customers',
    isVendor ? endpoints.transporters : endpoints.customers,
    !matchedSelectedParty && filters.partyId ? filters.partyId : null
  );
  const activeParty = matchedSelectedParty || fetchedParty || null;
  const selectedPartyName = isVendor ? activeParty?.transportName : activeParty?.customerName;

  const statusTabs = isVendor ? PAYMENT_STATUS_TABS : INVOICE_STATUS_TABS;
  const statusLabel = statusTabs.find((tab) => tab.value === filters.status)?.label;

  const { data, isLoading, isError } = useResourceList(
    isVendor ? 'transporterPayments' : 'invoices',
    isVendor ? endpoints.transporterPayments : endpoints.invoices,
    {
      search: filters.search || undefined,
      [isVendor ? 'transporterId' : 'customerId']: filters.partyId || undefined,
      month: filters.month || undefined,
      [isVendor ? 'status' : 'invoiceStatus']:
        filters.status === 'all' ? undefined : filters.status,
      page: table.page + 1,
      rowsPerPage: table.rowsPerPage,
    }
  );

  const rows = data?.results || [];
  const totalCount = data?.total || 0;

  const handleClearParty = useCallback(() => {
    setSelectedParty(null);
    handleFilters('partyId', '');
  }, [handleFilters]);

  const handleResetAll = useCallback(() => {
    setSelectedParty(null);
    handleResetFilters();
  }, [handleResetFilters]);

  const handlePartyChange = useCallback(
    (party) => {
      setSelectedParty(party);
      handleFilters('partyId', party?._id || '');
    },
    [handleFilters]
  );

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={isVendor ? 'Transporter Payments' : 'Customer Invoices'}
        links={[
          { name: 'Dashboard', href: paths.dashboard.root },
          { name: isVendor ? 'Transporter Payments' : 'Customer Invoices' },
        ]}
        action={
          <Button
            component={RouterLink}
            href={
              isVendor ? paths.dashboard.transporterPayment.new : paths.dashboard.invoice.new
            }
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
          >
            {isVendor ? 'New Payment' : 'New Invoice'}
          </Button>
        }
        sx={{ mb: 3 }}
      />

      <Card>
        <Tabs
          value={filters.status}
          onChange={(_, value) => handleFilters('status', value)}
          sx={(theme) => ({
            px: 2.5,
            boxShadow: `inset 0 -2px 0 0 ${alpha(theme.palette.grey[500], 0.08)}`,
          })}
        >
          {statusTabs.map((tab) => (
            <Tab key={tab.value} value={tab.value} label={tab.label} />
          ))}
        </Tabs>

        <BillingTableToolbar
          isVendor={isVendor}
          filters={filters}
          onFilters={handleFilters}
          selectedPartyName={selectedPartyName}
          onOpenPartyDialog={partyDialog.onTrue}
          onClearParty={handleClearParty}
        />

        {canReset && (
          <BillingTableFiltersResult
            isVendor={isVendor}
            filters={filters}
            onFilters={handleFilters}
            onResetFilters={handleResetAll}
            totalResults={totalCount}
            statusLabel={statusLabel}
            selectedPartyName={selectedPartyName}
            onClearParty={handleClearParty}
            sx={{ px: 2, pb: 2 }}
          />
        )}

        <TableContainer>
          <Table size="small" sx={{ minWidth: 820 }}>
            <TableHead>
              <TableRow>
                <TableCell>{isVendor ? 'Payment No' : 'Invoice No'}</TableCell>
                <TableCell>{isVendor ? 'Transporter' : 'Customer'}</TableCell>
                <TableCell>Billing Period</TableCell>
                <TableCell>Contract</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right" sx={{ width: 56 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={28} />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && isError && (
                <TableRow>
                  <TableCell colSpan={7} align="center" sx={{ py: 4 }}>
                    <Typography color="error">
                      {`Failed to load ${isVendor ? 'transporter payments' : 'invoices'}.`}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && !isError && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7}>
                    <EmptyContent
                      title={
                        canReset
                          ? `No matching ${isVendor ? 'transporter payments' : 'invoices'}`
                          : `No ${isVendor ? 'transporter payments' : 'invoices'} yet`
                      }
                      sx={{ py: 4 }}
                    />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading &&
                !isError &&
                rows.map((row) => {
                  const status = isVendor ? row.status : row.invoiceStatus;
                  const statusColor =
                    status === 'Cancelled' || status === 'cancelled'
                      ? 'error'
                      : status === 'Received' || status === 'paid'
                        ? 'success'
                        : 'warning';
                  const detailHref = isVendor
                    ? paths.dashboard.transporterPayment.details(row._id)
                    : paths.dashboard.invoice.details(row._id);
                  return (
                    <TableRow key={row._id} hover>
                      <TableCell>
                        <Link
                          component={RouterLink}
                          href={detailHref}
                          variant="subtitle2"
                          color="warning.main"
                          underline="hover"
                        >
                          {isVendor ? row.paymentNo : row.invoiceNo}
                        </Link>
                      </TableCell>
                      <TableCell>
                        {isVendor && row.transporterId?._id ? (
                          <Link
                            component={RouterLink}
                            href={paths.dashboard.transporter.details(row.transporterId._id)}
                            color="inherit"
                            underline="hover"
                          >
                            {row.transporterId.transportName}
                          </Link>
                        ) : !isVendor && row.customerId?._id ? (
                          <Link
                            component={RouterLink}
                            href={paths.dashboard.customer.details(row.customerId._id)}
                            color="inherit"
                            underline="hover"
                          >
                            {row.customerId.customerName}
                          </Link>
                        ) : (
                          '-'
                        )}
                      </TableCell>
                      <TableCell>
                        {dayjs(row.billingPeriod?.startDate).format('DD MMM')} –{' '}
                        {dayjs(row.billingPeriod?.endDate).format('DD MMM YYYY')}
                      </TableCell>
                      <TableCell>{row.contractId?.contractNo || '-'}</TableCell>
                      <TableCell align="right">
                        {formatINR(isVendor ? row.netPayable : row.netTotal)}
                      </TableCell>
                      <TableCell>
                        <Label color={statusColor} variant="soft">
                          {status}
                        </Label>
                      </TableCell>
                      <TableCell align="right" sx={{ px: 1 }}>
                        <RowActionsMenu
                          row={row}
                          ariaLabel={`Actions for ${isVendor ? row.paymentNo : row.invoiceNo}`}
                          actions={[
                            {
                              label: 'Open',
                              icon: 'solar:eye-bold',
                              onClick: () => router.push(detailHref),
                            },
                          ]}
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        </TableContainer>

        <TablePaginationCustom
          count={totalCount}
          page={table.page}
          rowsPerPage={table.rowsPerPage}
          onPageChange={table.onChangePage}
          onRowsPerPageChange={table.onChangeRowsPerPage}
        />
      </Card>

      {isVendor ? (
        <TransporterSelectDialog
          open={partyDialog.value}
          onClose={partyDialog.onFalse}
          selectedTransporter={activeParty}
          onTransporterChange={handlePartyChange}
        />
      ) : (
        <CustomerSelectDialog
          open={partyDialog.value}
          onClose={partyDialog.onFalse}
          selectedCustomer={activeParty}
          onCustomerChange={handlePartyChange}
        />
      )}
    </DashboardContent>
  );
}
