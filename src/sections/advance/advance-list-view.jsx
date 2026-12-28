import dayjs from 'dayjs';
import { toast } from 'sonner';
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
import { RouterLink } from 'src/routes/components';

import { useBoolean } from 'src/hooks/use-boolean';
import { useFilters } from 'src/hooks/use-filters';

import { endpoints } from 'src/utils/axios';

import { formatINR } from 'src/constants/billing';
import { DashboardContent } from 'src/layouts/dashboard';
import { useResourceList, useResourceMutations } from 'src/query/use-resource';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { RowActionsMenu } from 'src/components/table/row-actions-menu';
import { useTable, TablePaginationCustom } from 'src/components/table';
import { VehicleSelectDialog, TransporterSelectDialog } from 'src/components/entity-dialogs';

import { AdvanceFormDialog } from './advance-form-dialog';
import { AdvanceTableToolbar } from './advance-table-toolbar';
import { AdvanceTableFiltersResult } from './advance-table-filters-result';

// ----------------------------------------------------------------------

const DEFAULT_FILTERS = {
  transporterId: '',
  vehicleId: '',
  advanceType: '',
  status: 'all',
};

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Recovered', label: 'Recovered' },
  { value: 'Cancelled', label: 'Cancelled' },
];

export function AdvanceListView() {
  const table = useTable({ defaultRowsPerPage: 10, syncToUrl: true });
  const filterTransporterDialog = useBoolean();
  const filterVehicleDialog = useBoolean();
  const { filters, handleFilters, handleResetFilters, canReset } = useFilters(DEFAULT_FILTERS, {
    onResetPage: table.onResetPage,
  });

  const [selectedTransporter, setSelectedTransporter] = useState(null);
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);

  const { data, isLoading, isError } = useResourceList('advances', endpoints.advances, {
    transporterId: filters.transporterId || undefined,
    vehicleId: filters.vehicleId || undefined,
    advanceType: filters.advanceType || undefined,
    status: filters.status === 'all' ? undefined : filters.status,
    page: table.page + 1,
    rowsPerPage: table.rowsPerPage,
  });

  const { removeMutation } = useResourceMutations('advances', endpoints.advances);
  const rows = data?.results || [];
  const totalCount = data?.total || 0;

  const handleClearTransporter = useCallback(() => {
    setSelectedTransporter(null);
    handleFilters('transporterId', '');
  }, [handleFilters]);

  const handleClearVehicle = useCallback(() => {
    setSelectedVehicle(null);
    handleFilters('vehicleId', '');
  }, [handleFilters]);

  const handleResetAll = useCallback(() => {
    setSelectedTransporter(null);
    setSelectedVehicle(null);
    handleResetFilters();
  }, [handleResetFilters]);

  const handleDelete = useCallback(
    async (record) => {
      try {
        await removeMutation.mutateAsync(record._id);
        toast.success('Advance deleted');
      } catch (err) {
        toast.error(err?.message || 'Delete failed');
      }
    },
    [removeMutation]
  );

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading="Transporter Advances"
        links={[{ name: 'Dashboard', href: paths.dashboard.root }, { name: 'Advances' }]}
        action={
          <Button
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={() => {
              setEditingRecord(null);
              setDialogOpen(true);
            }}
          >
            Add Advance
          </Button>
        }
        sx={{ mb: 3 }}
      />

      <Card>
        <Tabs
          value={filters.status}
          onChange={(_, v) => handleFilters('status', v)}
          sx={(theme) => ({
            px: 2.5,
            boxShadow: `inset 0 -2px 0 0 ${alpha(theme.palette.grey[500], 0.08)}`,
          })}
        >
          {STATUS_TABS.map((tab) => (
            <Tab key={tab.value} value={tab.value} label={tab.label} />
          ))}
        </Tabs>

        <AdvanceTableToolbar
          filters={filters}
          onFilters={handleFilters}
          selectedTransporter={selectedTransporter}
          onOpenTransporterDialog={filterTransporterDialog.onTrue}
          onClearTransporter={handleClearTransporter}
          selectedVehicle={selectedVehicle}
          onOpenVehicleDialog={filterVehicleDialog.onTrue}
          onClearVehicle={handleClearVehicle}
        />

        {canReset && (
          <AdvanceTableFiltersResult
            filters={filters}
            onFilters={handleFilters}
            onResetFilters={handleResetAll}
            totalResults={totalCount}
            selectedTransporterName={selectedTransporter?.transportName}
            onClearTransporter={handleClearTransporter}
            selectedVehicleNo={selectedVehicle?.vehicleNo}
            onClearVehicle={handleClearVehicle}
            sx={{ px: 2, pb: 2 }}
          />
        )}

        <TableContainer>
          <Table size="small" sx={{ minWidth: 720 }}>
            <TableHead>
              <TableRow>
                <TableCell>Date</TableCell>
                <TableCell>Transporter</TableCell>
                <TableCell>Vehicle</TableCell>
                <TableCell>Type</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Receipt</TableCell>
                <TableCell align="right" sx={{ width: 56 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={28} />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && isError && (
                <TableRow>
                  <TableCell colSpan={8} align="center" sx={{ py: 4 }}>
                    <Typography color="error">Failed to load advances.</Typography>
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && !isError && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8}>
                    <EmptyContent title="No advances found" sx={{ py: 4 }} />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading &&
                !isError &&
                rows.map((row) => (
                  <TableRow key={row._id} hover>
                    <TableCell>{dayjs(row.date).format('DD MMM YYYY')}</TableCell>
                    <TableCell>
                      {row.transporterId?._id ? (
                        <Link
                          component={RouterLink}
                          href={paths.dashboard.transporter.details(row.transporterId._id)}
                          color="inherit"
                          underline="hover"
                        >
                          {row.transporterId.transportName}
                        </Link>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell>
                      {row.vehicleId?._id ? (
                        <Link
                          component={RouterLink}
                          href={paths.dashboard.vehicle.details(row.vehicleId._id)}
                          color="primary"
                          underline="hover"
                        >
                          {row.vehicleId.vehicleNo}
                        </Link>
                      ) : (
                        row.deploymentId?.deploymentCode || '-'
                      )}
                    </TableCell>
                    <TableCell>{row.advanceType}</TableCell>
                    <TableCell align="right">{formatINR(row.amount)}</TableCell>
                    <TableCell>
                      <Label
                        color={
                          row.status === 'Recovered'
                            ? 'success'
                            : row.status === 'Cancelled'
                              ? 'error'
                              : 'warning'
                        }
                        variant="soft"
                      >
                        {row.status}
                      </Label>
                    </TableCell>
                    <TableCell>{row.transporterPaymentId?.paymentNo || '-'}</TableCell>
                    <TableCell align="right" sx={{ px: 1 }}>
                      <RowActionsMenu
                        row={row}
                        ariaLabel="Advance actions"
                        actions={[
                          {
                            label: 'Edit',
                            icon: 'solar:pen-bold',
                            onClick: (item) => {
                              setEditingRecord(item);
                              setDialogOpen(true);
                            },
                          },
                          {
                            label: 'Delete',
                            icon: 'solar:trash-bin-trash-bold',
                            color: 'error.main',
                            divider: true,
                            onClick: (item) => handleDelete(item),
                            confirm: {
                              title: 'Delete Advance',
                              content: 'Are you sure you want to delete this advance?',
                              actionText: 'Delete',
                              color: 'error',
                            },
                          },
                        ]}
                      />
                    </TableCell>
                  </TableRow>
                ))}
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

      <AdvanceFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        record={editingRecord}
      />

      <TransporterSelectDialog
        open={filterTransporterDialog.value}
        onClose={filterTransporterDialog.onFalse}
        selectedTransporter={selectedTransporter}
        onTransporterChange={(tp) => {
          setSelectedTransporter(tp);
          handleFilters('transporterId', tp?._id || '');
        }}
      />

      <VehicleSelectDialog
        open={filterVehicleDialog.value}
        onClose={filterVehicleDialog.onFalse}
        selectedVehicle={selectedVehicle}
        onVehicleChange={(veh) => {
          setSelectedVehicle(veh);
          handleFilters('vehicleId', veh?._id || '');
        }}
      />
    </DashboardContent>
  );
}
