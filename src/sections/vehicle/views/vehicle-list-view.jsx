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
import { useVehicleTypes } from 'src/hooks/use-vehicle-types';

import { endpoints } from 'src/utils/axios';

import { DashboardContent } from 'src/layouts/dashboard';
import { useResourceList, useResourceMutations } from 'src/query/use-resource';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { RowActionsMenu } from 'src/components/table/row-actions-menu';
import { useTable, TablePaginationCustom } from 'src/components/table';
import { TransporterSelectDialog } from 'src/components/entity-dialogs';

import { VehicleFormDialog } from '../vehicle-form-dialog';
import { VehicleTableToolbar } from '../vehicle-table-toolbar';
import { VehicleTableFiltersResult } from '../vehicle-table-filters-result';

// ----------------------------------------------------------------------

const DEFAULT_FILTERS = {
  search: '',
  vehicleType: 'all',
  transporter: '',
  ownership: 'all',
  status: 'all',
};

export function VehicleListView() {
  const table = useTable({ defaultRowsPerPage: 10, syncToUrl: true });
  const filterTransporterDialog = useBoolean();
  const { getVehicleTypeLabel } = useVehicleTypes();
  const { filters, handleFilters, handleResetFilters, canReset } = useFilters(DEFAULT_FILTERS, {
    onResetPage: table.onResetPage,
  });

  const [selectedTransporter, setSelectedTransporter] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);

  const { data, isLoading, isError } = useResourceList('vehicles', endpoints.vehicles, {
    search: filters.search || undefined,
    vehicleType: filters.vehicleType === 'all' ? undefined : filters.vehicleType,
    transporter: filters.transporter || undefined,
    isOwn:
      filters.ownership === 'all' ? undefined : filters.ownership === 'own' ? 'true' : 'false',
    isActive:
      filters.status === 'all' ? undefined : filters.status === 'active' ? 'true' : 'false',
    page: table.page + 1,
    rowsPerPage: table.rowsPerPage,
  });

  const { removeMutation } = useResourceMutations('vehicles', endpoints.vehicles);
  const rows = data?.results || [];
  const totalCount = data?.total || 0;
  const typeCounts = data?.vehicleTypeCounts || [];
  const allCount = data?.allCount ?? totalCount;

  const tabItems = [
    { value: 'all', label: 'All', count: allCount },
    ...typeCounts.map((item) => ({
      value: item.value,
      label: getVehicleTypeLabel(item.value),
      count: item.count,
    })),
  ];
  if (
    filters.vehicleType !== 'all' &&
    !tabItems.some((item) => item.value === filters.vehicleType)
  ) {
    tabItems.push({
      value: filters.vehicleType,
      label: getVehicleTypeLabel(filters.vehicleType),
      count: 0,
    });
  }

  const handleClearTransporter = useCallback(() => {
    setSelectedTransporter(null);
    handleFilters('transporter', '');
  }, [handleFilters]);

  const handleResetAll = useCallback(() => {
    setSelectedTransporter(null);
    handleResetFilters();
  }, [handleResetFilters]);

  const handleDelete = useCallback(
    async (record) => {
      try {
        await removeMutation.mutateAsync(record._id);
        toast.success('Vehicle deleted');
      } catch (err) {
        toast.error(err?.message || 'Delete failed');
      }
    },
    [removeMutation]
  );

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading="Vehicles"
        links={[{ name: 'Dashboard', href: paths.dashboard.root }, { name: 'Vehicles' }]}
        action={
          <Button
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={() => {
              setEditingRecord(null);
              setDialogOpen(true);
            }}
          >
            Add Vehicle
          </Button>
        }
        sx={{ mb: 3 }}
      />

      <Card>
        <Tabs
          value={filters.vehicleType}
          onChange={(_, v) => handleFilters('vehicleType', v)}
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
                  variant={filters.vehicleType === tab.value ? 'filled' : 'soft'}
                  color={tab.value === 'all' ? 'default' : 'info'}
                >
                  {tab.count}
                </Label>
              }
            />
          ))}
        </Tabs>

        <VehicleTableToolbar
          filters={filters}
          onFilters={handleFilters}
          selectedTransporter={selectedTransporter}
          onOpenTransporterDialog={filterTransporterDialog.onTrue}
          onClearTransporter={handleClearTransporter}
        />

        {canReset && (
          <VehicleTableFiltersResult
            filters={filters}
            onFilters={handleFilters}
            onResetFilters={handleResetAll}
            totalResults={totalCount}
            selectedTransporterName={selectedTransporter?.transportName}
            onClearTransporter={handleClearTransporter}
            sx={{ px: 2, pb: 2 }}
          />
        )}

        <TableContainer>
          <Table size="small" sx={{ minWidth: 680 }}>
            <TableHead>
              <TableRow>
                <TableCell>Vehicle No</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Transporter</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right" sx={{ width: 56 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={28} />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && isError && (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 4 }}>
                    <Typography color="error">Failed to load vehicles.</Typography>
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && !isError && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5}>
                    <EmptyContent title="No vehicles found" sx={{ py: 4 }} />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading &&
                !isError &&
                rows.map((row) => (
                  <TableRow key={row._id} hover>
                    <TableCell>
                      <Link
                        component={RouterLink}
                        href={paths.dashboard.vehicle.details(row._id)}
                        variant="subtitle2"
                        color="primary"
                        underline="hover"
                      >
                        {row.vehicleNo}
                      </Link>
                    </TableCell>
                    <TableCell>{getVehicleTypeLabel(row.vehicleType) || '-'}</TableCell>
                    <TableCell>
                      {row.isOwn ? (
                        'Own Fleet'
                      ) : row.transporter?._id ? (
                        <Link
                          component={RouterLink}
                          href={paths.dashboard.transporter.details(row.transporter._id)}
                          color="inherit"
                          underline="hover"
                        >
                          {row.transporter.transportName}
                        </Link>
                      ) : (
                        '-'
                      )}
                    </TableCell>
                    <TableCell>
                      <Label color={row.isActive ? 'success' : 'default'}>
                        {row.isActive ? 'Active' : 'Inactive'}
                      </Label>
                    </TableCell>
                    <TableCell align="right" sx={{ px: 1 }}>
                      <RowActionsMenu
                        row={row}
                        ariaLabel={`Actions for ${row.vehicleNo}`}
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
                              title: 'Delete Vehicle',
                              content: `Are you sure you want to delete ${row.vehicleNo}?`,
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

      <VehicleFormDialog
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
          handleFilters('transporter', tp?._id || '');
        }}
      />
    </DashboardContent>
  );
}
