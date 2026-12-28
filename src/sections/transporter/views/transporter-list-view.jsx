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

import { useFilters } from 'src/hooks/use-filters';

import { endpoints } from 'src/utils/axios';

import { DashboardContent } from 'src/layouts/dashboard';
import { useResourceList, useResourceMutations } from 'src/query/use-resource';
import { getTaxTypeColor, formatTaxTypeLabel } from 'src/constants/billing';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { RowActionsMenu } from 'src/components/table/row-actions-menu';
import { useTable, TablePaginationCustom } from 'src/components/table';

import { TransporterFormDialog } from '../transporter-form-dialog';
import { TransporterTableToolbar } from '../transporter-table-toolbar';
import { TransporterTableFiltersResult } from '../transporter-table-filters-result';

// ----------------------------------------------------------------------

const DEFAULT_FILTERS = {
  search: '',
  state: '',
  taxType: '',
  status: 'all',
};

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
];

export function TransporterListView() {
  const table = useTable({ defaultRowsPerPage: 10, syncToUrl: true });
  const { filters, handleFilters, handleResetFilters, canReset } = useFilters(DEFAULT_FILTERS, {
    onResetPage: table.onResetPage,
  });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);

  const { data, isLoading, isError } = useResourceList('transporters', endpoints.transporters, {
    search: filters.search || undefined,
    state: filters.state || undefined,
    taxType: filters.taxType || undefined,
    isActive:
      filters.status === 'all' ? undefined : filters.status === 'active' ? 'true' : 'false',
    page: table.page + 1,
    rowsPerPage: table.rowsPerPage,
  });

  const { removeMutation } = useResourceMutations('transporters', endpoints.transporters);
  const rows = data?.results || [];
  const totalCount = data?.total || 0;

  const handleOpenCreate = () => {
    setEditingRecord(null);
    setDialogOpen(true);
  };

  const handleOpenEdit = (record) => {
    setEditingRecord(record);
    setDialogOpen(true);
  };

  const handleDelete = useCallback(
    async (record) => {
      try {
        await removeMutation.mutateAsync(record._id);
        toast.success('Transporter deleted');
      } catch (err) {
        toast.error(err?.message || 'Delete failed');
      }
    },
    [removeMutation]
  );

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading="Transporters"
        links={[{ name: 'Dashboard', href: paths.dashboard.root }, { name: 'Transporters' }]}
        action={
          <Button
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={handleOpenCreate}
          >
            Add Transporter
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

        <TransporterTableToolbar filters={filters} onFilters={handleFilters} />

        {canReset && (
          <TransporterTableFiltersResult
            filters={filters}
            onFilters={handleFilters}
            onResetFilters={handleResetFilters}
            totalResults={totalCount}
            sx={{ px: 2, pb: 2 }}
          />
        )}

        <TableContainer>
          <Table size="small" sx={{ minWidth: 720 }}>
            <TableHead>
              <TableRow>
                <TableCell>Transporter</TableCell>
                <TableCell>Owner</TableCell>
                <TableCell>Phone</TableCell>
                <TableCell>State</TableCell>
                <TableCell>TDS %</TableCell>
                <TableCell>Tax</TableCell>
                <TableCell>Status</TableCell>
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
                    <Typography color="error">Failed to load transporters.</Typography>
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && !isError && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={8}>
                    <EmptyContent title="No transporters found" sx={{ py: 4 }} />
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
                        href={paths.dashboard.transporter.details(row._id)}
                        variant="subtitle2"
                        color="primary"
                        underline="hover"
                      >
                        {row.transportName}
                      </Link>
                    </TableCell>
                    <TableCell>{row.ownerName || '-'}</TableCell>
                    <TableCell>{row.cellNo || '-'}</TableCell>
                    <TableCell>{row.state || '-'}</TableCell>
                    <TableCell>{`${row.tdsPercentage ?? 0}%`}</TableCell>
                    <TableCell>
                      <Label variant="soft" color={getTaxTypeColor(row.taxType)}>
                        {formatTaxTypeLabel(row.taxType)}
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
                        ariaLabel={`Actions for ${row.transportName}`}
                        actions={[
                          {
                            label: 'Edit',
                            icon: 'solar:pen-bold',
                            onClick: (item) => handleOpenEdit(item),
                          },
                          {
                            label: 'Delete',
                            icon: 'solar:trash-bin-trash-bold',
                            color: 'error.main',
                            divider: true,
                            onClick: (item) => handleDelete(item),
                            confirm: {
                              title: 'Delete Transporter',
                              content: `Are you sure you want to delete ${row.transportName}?`,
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

      <TransporterFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        record={editingRecord}
      />
    </DashboardContent>
  );
}
