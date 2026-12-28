import { toast } from 'sonner';
import { useState, useCallback } from 'react';

import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Card from '@mui/material/Card';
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

import { useFilters } from 'src/hooks/use-filters';

import { endpoints } from 'src/utils/axios';

import { DashboardContent } from 'src/layouts/dashboard';
import { useResourceList, useResourceMutations } from 'src/query/use-resource';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { RowActionsMenu } from 'src/components/table/row-actions-menu';
import { useTable, TablePaginationCustom } from 'src/components/table';

import { DriverFormDialog } from '../driver-form-dialog';
import { DriverTableToolbar } from '../driver-table-toolbar';
import { DriverTableFiltersResult } from '../driver-table-filters-result';

// ----------------------------------------------------------------------

const DEFAULT_FILTERS = {
  search: '',
  type: '',
  status: 'all',
};

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

export function DriverListView() {
  const table = useTable({ defaultRowsPerPage: 10, syncToUrl: true });
  const { filters, handleFilters, handleResetFilters, canReset } = useFilters(DEFAULT_FILTERS, {
    onResetPage: table.onResetPage,
  });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);

  const { data, isLoading, isError } = useResourceList('drivers', endpoints.drivers, {
    search: filters.search || undefined,
    type: filters.type || undefined,
    isActive:
      filters.status === 'all' ? undefined : filters.status === 'active' ? 'true' : 'false',
    page: table.page + 1,
    rowsPerPage: table.rowsPerPage,
  });

  const { removeMutation } = useResourceMutations('drivers', endpoints.drivers);
  const rows = data?.results || [];
  const totalCount = data?.total || 0;

  const handleDelete = useCallback(
    async (record) => {
      try {
        await removeMutation.mutateAsync(record._id);
        toast.success('Driver deleted');
      } catch (err) {
        toast.error(err?.message || 'Delete failed');
      }
    },
    [removeMutation]
  );

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading="Drivers"
        links={[{ name: 'Dashboard', href: paths.dashboard.root }, { name: 'Drivers' }]}
        action={
          <Button
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={() => {
              setEditingRecord(null);
              setDialogOpen(true);
            }}
          >
            Add Driver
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

        <DriverTableToolbar filters={filters} onFilters={handleFilters} />

        {canReset && (
          <DriverTableFiltersResult
            filters={filters}
            onFilters={handleFilters}
            onResetFilters={handleResetFilters}
            totalResults={totalCount}
            sx={{ px: 2, pb: 2 }}
          />
        )}

        <TableContainer>
          <Table size="small" sx={{ minWidth: 640 }}>
            <TableHead>
              <TableRow>
                <TableCell>Driver</TableCell>
                <TableCell>Mobile</TableCell>
                <TableCell>License No</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right" sx={{ width: 56 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={28} />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && isError && (
                <TableRow>
                  <TableCell colSpan={6} align="center" sx={{ py: 4 }}>
                    <Typography color="error">Failed to load drivers.</Typography>
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && !isError && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6}>
                    <EmptyContent title="No drivers found" sx={{ py: 4 }} />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading &&
                !isError &&
                rows.map((row) => (
                  <TableRow key={row._id} hover>
                    <TableCell>{row.driverName}</TableCell>
                    <TableCell>{row.driverCellNo || '-'}</TableCell>
                    <TableCell>{row.driverLicenceNo || '-'}</TableCell>
                    <TableCell>
                      <Label variant="soft" color={row.type === 'Own' ? 'success' : 'warning'}>
                        {row.type}
                      </Label>
                    </TableCell>
                    <TableCell>
                      <Label color={row.isActive ? 'success' : 'default'}>
                        {row.isActive ? 'Active' : 'Inactive'}
                      </Label>
                    </TableCell>
                    <TableCell align="right" sx={{ px: 1 }}>
                      <RowActionsMenu
                        row={row}
                        ariaLabel={`Actions for ${row.driverName}`}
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
                              title: 'Delete Driver',
                              content: `Are you sure you want to delete ${row.driverName}?`,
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

      <DriverFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        record={editingRecord}
      />
    </DashboardContent>
  );
}
