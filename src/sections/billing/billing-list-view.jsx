import dayjs from 'dayjs';

import Card from '@mui/material/Card';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';

import { paths } from 'src/routes/paths';
import { RouterLink } from 'src/routes/components';

import { endpoints } from 'src/utils/axios';

import { formatINR } from 'src/constants/billing';

import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { useResourceList } from 'src/query/use-resource';

export function BillingListView({ mode = 'customer' }) {
  const isVendor = mode === 'transporter';
  const { data, isLoading } = useResourceList(
    isVendor ? 'transporterPayments' : 'invoices',
    isVendor ? endpoints.transporterPayments : endpoints.invoices,
    { limit: 100 }
  );

  const rows = data?.results || [];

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
              isVendor
                ? paths.dashboard.transporterPayment.new
                : paths.dashboard.invoice.new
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
        <TableContainer>
          <Table sx={{ minWidth: 820 }}>
            <TableHead>
              <TableRow>
                <TableCell>{isVendor ? 'Payment No' : 'Invoice No'}</TableCell>
                <TableCell>{isVendor ? 'Transporter' : 'Customer'}</TableCell>
                <TableCell>Billing Period</TableCell>
                <TableCell>Contract</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right">View</TableCell>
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
              {!isLoading && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7}>
                    <EmptyContent
                      title={`No ${isVendor ? 'transporter payments' : 'invoices'} yet`}
                      sx={{ py: 4 }}
                    />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading &&
                rows.map((row) => {
                  const status = isVendor ? row.status : row.invoiceStatus;
                  const statusColor =
                    status === 'Cancelled' || status === 'cancelled'
                      ? 'error'
                      : status === 'Received' || status === 'paid'
                        ? 'success'
                        : 'warning';
                  return (
                    <TableRow key={row._id} hover>
                      <TableCell>
                        <Typography variant="subtitle2" color="warning.main">
                          {isVendor ? row.paymentNo : row.invoiceNo}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {isVendor ? row.transporterId?.transportName : row.customerId?.customerName}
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
                      <TableCell align="right">
                        <Button
                          size="small"
                          component={RouterLink}
                          href={
                            isVendor
                              ? paths.dashboard.transporterPayment.details(row._id)
                              : paths.dashboard.invoice.details(row._id)
                          }
                        >
                          Open
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </DashboardContent>
  );
}
