import Card from '@mui/material/Card';
import Grid from '@mui/material/Grid';
import Stack from '@mui/material/Stack';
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

import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';

import { useResourceList } from 'src/query/use-resource';

function StatCard({ title, value, subtitle, icon, color = 'primary' }) {
  return (
    <Card sx={{ p: 3, height: '100%' }}>
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
        <Stack spacing={0.5}>
          <Typography variant="subtitle2" color="text.secondary">
            {title}
          </Typography>
          <Typography variant="h4">{value}</Typography>
          {subtitle && (
            <Typography variant="caption" color="text.secondary">
              {subtitle}
            </Typography>
          )}
        </Stack>
        <Iconify icon={icon} width={36} sx={{ color: `${color}.main`, opacity: 0.85 }} />
      </Stack>
    </Card>
  );
}

export function DashboardView() {
  const { data, isLoading } = useResourceList('dashboard', endpoints.dashboard);

  if (isLoading) {
    return (
      <DashboardContent>
        <Stack alignItems="center" sx={{ py: 10 }}>
          <CircularProgress />
        </Stack>
      </DashboardContent>
    );
  }

  const margins = data?.deploymentMargins || [];

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading="Dedicated Fleet Overview"
        links={[{ name: 'Dashboard' }]}
        action={
          <Stack direction="row" spacing={1.5}>
            <Button
              component={RouterLink}
              href={paths.dashboard.attendance.root}
              variant="contained"
              startIcon={<Iconify icon="solar:calendar-mark-bold-duotone" />}
            >
              Mark Attendance
            </Button>
          </Stack>
        }
        sx={{ mb: 3 }}
      />

      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Active Deployments"
            value={data?.activeDeployments ?? 0}
            subtitle={`${data?.openRequests ?? 0} open client request(s)`}
            icon="solar:delivery-bold-duotone"
            color="warning"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Today's Attendance"
            value={`${data?.todaySummary?.present ?? 0} Present`}
            subtitle={`${data?.todayMarked ?? 0} logged • ${data?.todaySummary?.absent ?? 0} absent • ${data?.todaySummary?.totalKm ?? 0} km`}
            icon="solar:calendar-mark-bold-duotone"
            color="success"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Unbilled Days"
            value={data?.unbilledCustomerDays ?? 0}
            subtitle={`Vendor unbilled: ${data?.unbilledVendorDays ?? 0} day(s)`}
            icon="solar:document-text-bold-duotone"
            color="info"
          />
        </Grid>
        <Grid item xs={12} sm={6} md={3}>
          <StatCard
            title="Month Gross Margin"
            value={formatINR(data?.monthMargin ?? 0)}
            subtitle={`Rev ${formatINR(data?.monthRevenue ?? 0)} • Vendor ${formatINR(data?.monthVendorCost ?? 0)}`}
            icon="solar:wallet-money-bold-duotone"
            color={(data?.monthMargin ?? 0) >= 0 ? 'success' : 'error'}
          />
        </Grid>
      </Grid>

      <Card sx={{ p: 2 }}>
        <Typography variant="h6" sx={{ p: 1, pb: 2 }}>
          Month-to-Date Margin by Deployment
        </Typography>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Slot</TableCell>
                <TableCell>Vehicle</TableCell>
                <TableCell align="right">Client Revenue</TableCell>
                <TableCell align="right">Vendor Payable</TableCell>
                <TableCell align="right">Gross Margin</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {margins.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5}>
                    <EmptyContent
                      title="No billed deployments this month yet"
                      description="Generate customer invoices and transporter payments to compare margins."
                      sx={{ py: 4 }}
                    />
                  </TableCell>
                </TableRow>
              )}
              {margins.map((row, idx) => (
                <TableRow key={idx} hover>
                  <TableCell>{row.deploymentCode || '-'}</TableCell>
                  <TableCell>{row.vehicleNo}</TableCell>
                  <TableCell align="right">{formatINR(row.revenue)}</TableCell>
                  <TableCell align="right">{formatINR(row.cost)}</TableCell>
                  <TableCell align="right">
                    <Typography
                      variant="subtitle2"
                      color={row.margin >= 0 ? 'success.main' : 'error.main'}
                    >
                      {formatINR(row.margin)}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
      </Card>
    </DashboardContent>
  );
}
