import dayjs from 'dayjs';
import { toast } from 'sonner';
import { pdf } from '@react-pdf/renderer';
import { useState, useCallback } from 'react';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import Collapse from '@mui/material/Collapse';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';
import CircularProgress from '@mui/material/CircularProgress';

import { paths } from 'src/routes/paths';
import { useParams } from 'src/routes/hooks';
import { RouterLink } from 'src/routes/components';

import axios, { endpoints } from 'src/utils/axios';

import { DashboardContent } from 'src/layouts/dashboard';
import { useResourceItem } from 'src/query/use-resource';
import { BillingStatementPDF } from 'src/pdfs/billing-statement-pdf';
import { buildSafePdfFilename } from 'src/pdfs/billing-statement-pdf.utils';
import {
  formatINR,
  getTaxTypeColor,
  formatTaxTypeLabel,
  ATTENDANCE_STATUS_MAP,
} from 'src/constants/billing';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { useTenantContext } from 'src/auth/tenant';

export function BillingDetailsView({ mode = 'customer' }) {
  const isVendor = mode === 'transporter';
  const { id } = useParams();
  const tenant = useTenantContext();
  const [showLogs, setShowLogs] = useState(true);
  const [isDownloadingPdf, setIsDownloadingPdf] = useState(false);

  const endpoint = isVendor ? endpoints.transporterPayments : endpoints.invoices;
  const { data: doc, isLoading, refetch } = useResourceItem(
    isVendor ? 'transporterPayments' : 'invoices',
    endpoint,
    id
  );

  const handleDownloadPdf = useCallback(async () => {
    if (!doc || isDownloadingPdf) return;
    try {
      setIsDownloadingPdf(true);
      const docNo = isVendor ? doc.paymentNo : doc.invoiceNo;
      const logs = (isVendor ? doc.paidAttendanceIds : doc.invoicedAttendanceIds) || [];
      const blob = await pdf(
        <BillingStatementPDF doc={doc} tenant={tenant} mode={mode} logs={logs} />
      ).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = buildSafePdfFilename(docNo, isVendor ? 'payment-advice' : 'invoice');
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      toast.error(err?.message || 'Failed to generate PDF');
    } finally {
      setIsDownloadingPdf(false);
    }
  }, [doc, isDownloadingPdf, isVendor, mode, tenant]);

  if (isLoading) {
    return (
      <DashboardContent>
        <Stack alignItems="center" sx={{ py: 10 }}>
          <CircularProgress />
        </Stack>
      </DashboardContent>
    );
  }

  if (!doc) {
    return (
      <DashboardContent>
        <Typography color="error">Record not found.</Typography>
      </DashboardContent>
    );
  }

  const docNo = isVendor ? doc.paymentNo : doc.invoiceNo;
  const party = isVendor ? doc.transporterId : doc.customerId;
  const status = isVendor ? doc.status : doc.invoiceStatus;
  const logs = (isVendor ? doc.paidAttendanceIds : doc.invoicedAttendanceIds) || [];
  const advances = doc.recoveredAdvances || [];
  const advanceTooltip = advances
    .map(
      (a) =>
        `${a.vehicleNo || 'Fleet'} • ${a.advanceType}: ${formatINR(a.amount)} (${dayjs(a.date).format('DD MMM')})${a.remarks ? ` — ${a.remarks}` : ''}`
    )
    .join('\n');

  const handleCancel = async () => {
    try {
      await axios.post(`${endpoint}/${id}/cancel`, { remarks: 'Cancelled from UI' });
      toast.success('Cancelled and attendance links released');
      await refetch();
    } catch (err) {
      toast.error(err?.message || 'Cancel failed');
    }
  };

  const handleMarkPaid = async () => {
    try {
      await axios.post(`${endpoint}/${id}/mark-paid`, {});
      toast.success('Marked as paid');
      await refetch();
    } catch (err) {
      toast.error(err?.message || 'Action failed');
    }
  };

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={docNo}
        links={[
          { name: 'Dashboard', href: paths.dashboard.root },
          {
            name: isVendor ? 'Transporter Payments' : 'Customer Invoices',
            href: isVendor ? paths.dashboard.transporterPayment.root : paths.dashboard.invoice.root,
          },
          { name: docNo },
        ]}
        action={
          <Stack direction="row" spacing={1.5}>
            <Button
              variant="soft"
              startIcon={
                isDownloadingPdf ? (
                  <CircularProgress size={16} color="inherit" />
                ) : (
                  <Iconify icon="solar:download-bold" />
                )
              }
              disabled={isDownloadingPdf}
              onClick={handleDownloadPdf}
            >
              {isDownloadingPdf ? 'Preparing...' : 'Download PDF'}
            </Button>
            {isVendor && status === 'generated' && (
              <Button variant="contained" color="success" onClick={handleMarkPaid}>
                Mark Paid
              </Button>
            )}
            {status !== 'Cancelled' && status !== 'cancelled' && (
              <Button variant="outlined" color="error" onClick={handleCancel}>
                Cancel
              </Button>
            )}
          </Stack>
        }
        sx={{ mb: 3 }}
      />

      <Card sx={{ p: 3 }}>
        <Stack direction="row" justifyContent="space-between" flexWrap="wrap" sx={{ mb: 3 }}>
          <Box>
            <Typography variant="h6">{tenant?.name}</Typography>
            <Typography variant="body2" color="text.secondary">
              {tenant?.address?.line1}, {tenant?.address?.city}, {tenant?.address?.state}
            </Typography>
          </Box>
          <Stack alignItems="flex-end" spacing={0.5}>
            <Stack direction="row" spacing={1}>
              <Label color="info" variant="soft">
                Monthly Slab
              </Label>
              <Label variant="soft" color={getTaxTypeColor(doc.taxType)}>
                {formatTaxTypeLabel(doc.taxType)}
              </Label>
              <Label color={status === 'Cancelled' || status === 'cancelled' ? 'error' : 'success'}>
                {status}
              </Label>
            </Stack>
            <Typography variant="h5">{docNo}</Typography>
          </Stack>
        </Stack>

        <Grid container spacing={2} sx={{ mb: 3 }}>
          <Grid item xs={12} sm={6}>
            <Typography variant="caption" color="text.secondary">
              {isVendor ? 'Pay To (Transporter)' : 'Invoice To (Customer)'}
            </Typography>
            <Typography variant="subtitle1">
              {isVendor ? party?.transportName : party?.customerName}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {party?.address}, {party?.state}
            </Typography>
          </Grid>
          <Grid item xs={12} sm={3}>
            <Typography variant="caption" color="text.secondary">
              Billing Period
            </Typography>
            <Typography variant="body2">
              {dayjs(doc.billingPeriod?.startDate).format('DD MMM YYYY')} –{' '}
              {dayjs(doc.billingPeriod?.endDate).format('DD MMM YYYY')}
            </Typography>
          </Grid>
          <Grid item xs={12} sm={3}>
            <Typography variant="caption" color="text.secondary">
              Contract
            </Typography>
            <Typography variant="body2">
              {doc.contractId
                ? `${doc.contractId.contractNo}${doc.contractId.title ? ` — ${doc.contractId.title}` : ''}`
                : '-'}
            </Typography>
          </Grid>
        </Grid>

        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>#</TableCell>
                <TableCell>Vehicle / Slot</TableCell>
                <TableCell>Slab</TableCell>
                <TableCell align="right">Days</TableCell>
                <TableCell align="right">Actual KM</TableCell>
                <TableCell align="right">Base Rate</TableCell>
                <TableCell align="right">Extra KM</TableCell>
                <TableCell align="right">Extra Hrs</TableCell>
                <TableCell align="right">Penalty</TableCell>
                <TableCell align="right">Amount</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {(doc.lines || []).map((line, idx) => (
                <TableRow key={idx}>
                  <TableCell>{idx + 1}</TableCell>
                  <TableCell>
                    <Link
                      component={RouterLink}
                      href={paths.dashboard.vehicle.root}
                      underline="hover"
                      variant="subtitle2"
                      color="warning.main"
                    >
                      {line.vehicleNo || line.deploymentCode}
                    </Link>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                      {line.deploymentCode} • {line.vehicleType}
                    </Typography>
                  </TableCell>
                  <TableCell>
                    {line.monthlyKm} km • {line.contractHours} hrs
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                      {line.monthlyDays} days
                    </Typography>
                  </TableCell>
                  <TableCell align="right">{line.billableDays}</TableCell>
                  <TableCell align="right">{line.actualKm} km</TableCell>
                  <TableCell align="right">{formatINR(line.effectiveBaseRate ?? line.baseRate)}</TableCell>
                  <TableCell align="right">
                    {line.extraKmAmount > 0 ? formatINR(line.extraKmAmount) : '-'}
                  </TableCell>
                  <TableCell align="right">
                    {line.extraHourAmount > 0 ? formatINR(line.extraHourAmount) : '-'}
                  </TableCell>
                  <TableCell align="right">
                    {line.penaltyAmount > 0 ? `-${formatINR(line.penaltyAmount)}` : '-'}
                  </TableCell>
                  <TableCell align="right">
                    <Typography variant="subtitle2">{formatINR(line.lineTotal)}</Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>

        <Stack spacing={1} sx={{ maxWidth: 340, ml: 'auto', mt: 3 }}>
          <Stack direction="row" justifyContent="space-between">
            <Typography color="text.secondary">Subtotal</Typography>
            <Typography fontWeight={600}>{formatINR(doc.subtotal)}</Typography>
          </Stack>
          {doc.taxBreakup?.cgst?.amount > 0 && (
            <Stack direction="row" justifyContent="space-between">
              <Typography color="text.secondary">CGST ({doc.taxBreakup.cgst.rate}%)</Typography>
              <Typography>{formatINR(doc.taxBreakup.cgst.amount)}</Typography>
            </Stack>
          )}
          {doc.taxBreakup?.sgst?.amount > 0 && (
            <Stack direction="row" justifyContent="space-between">
              <Typography color="text.secondary">SGST ({doc.taxBreakup.sgst.rate}%)</Typography>
              <Typography>{formatINR(doc.taxBreakup.sgst.amount)}</Typography>
            </Stack>
          )}
          {doc.taxBreakup?.igst?.amount > 0 && (
            <Stack direction="row" justifyContent="space-between">
              <Typography color="text.secondary">IGST ({doc.taxBreakup.igst.rate}%)</Typography>
              <Typography>{formatINR(doc.taxBreakup.igst.amount)}</Typography>
            </Stack>
          )}
          {doc.additionalChargesTotal !== 0 && (
            <Stack direction="row" justifyContent="space-between">
              <Typography color="text.secondary">Additional Charges</Typography>
              <Typography>{formatINR(doc.additionalChargesTotal)}</Typography>
            </Stack>
          )}
          {isVendor && doc.tdsAmount > 0 && (
            <Stack direction="row" justifyContent="space-between">
              <Typography color="text.secondary">TDS ({doc.tdsPercentage}%)</Typography>
              <Typography color="error.main">-{formatINR(doc.tdsAmount)}</Typography>
            </Stack>
          )}
          {isVendor && doc.totalAdvances > 0 && (
            <Stack direction="row" justifyContent="space-between" alignItems="center">
              <Tooltip
                title={<Box sx={{ whiteSpace: 'pre-line' }}>{advanceTooltip}</Box>}
                arrow
              >
                <Stack direction="row" spacing={0.5} alignItems="center" sx={{ cursor: 'help' }}>
                  <Typography color="text.secondary">Advances</Typography>
                  <Iconify icon="solar:info-circle-bold" width={16} color="text.secondary" />
                </Stack>
              </Tooltip>
              <Typography color="error.main">-{formatINR(doc.totalAdvances)}</Typography>
            </Stack>
          )}
          <Divider />
          <Stack direction="row" justifyContent="space-between">
            <Typography variant="subtitle1">{isVendor ? 'Net Payable' : 'Net Total'}</Typography>
            <Typography variant="h6" color="warning.main">
              {formatINR(isVendor ? doc.netPayable : doc.netTotal)}
            </Typography>
          </Stack>
        </Stack>

        <Divider sx={{ my: 3 }} />

        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
          <Typography variant="subtitle1">Included Attendance Days ({logs.length})</Typography>
          <Button size="small" onClick={() => setShowLogs((prev) => !prev)}>
            {showLogs ? 'Hide' : 'Show'}
          </Button>
        </Stack>
        <Collapse in={showLogs}>
          <TableContainer>
            <Table size="small">
              <TableHead>
                <TableRow>
                  <TableCell>Date</TableCell>
                  <TableCell>Slot</TableCell>
                  <TableCell>Vehicle</TableCell>
                  <TableCell>Status</TableCell>
                  <TableCell align="right">Start KM</TableCell>
                  <TableCell align="right">End KM</TableCell>
                  <TableCell align="right">Run KM</TableCell>
                  <TableCell align="right">Hrs / Extra</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {logs.map((log) => {
                  const meta = ATTENDANCE_STATUS_MAP[log.status];
                  return (
                    <TableRow key={log._id}>
                      <TableCell>{log.dateKey}</TableCell>
                      <TableCell>{log.deploymentId?.deploymentCode || '-'}</TableCell>
                      <TableCell>{log.actualVehicleId?.vehicleNo || '-'}</TableCell>
                      <TableCell>
                        <Label color={meta?.color || 'default'} variant="soft">
                          {meta?.label || log.status}
                        </Label>
                      </TableCell>
                      <TableCell align="right">{log.startKm ?? '-'}</TableCell>
                      <TableCell align="right">{log.endKm ?? '-'}</TableCell>
                      <TableCell align="right">{log.totalKm || 0}</TableCell>
                      <TableCell align="right">
                        {log.dutyHours || 0}h {log.extraHours > 0 ? `(+${log.extraHours}h)` : ''}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </TableContainer>
        </Collapse>
      </Card>
    </DashboardContent>
  );
}
