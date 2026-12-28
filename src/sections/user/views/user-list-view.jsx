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

import { UserFormDialog } from '../user-form-dialog';
import { UserTableToolbar } from '../user-table-toolbar';
import { UserTableFiltersResult } from '../user-table-filters-result';

// ----------------------------------------------------------------------

const DEFAULT_FILTERS = {
  search: '',
  role: '',
  status: 'all',
};

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'active', label: 'Active' },
  { value: 'suspended', label: 'Suspended' },
  { value: 'inactive', label: 'Inactive' },
];

export function UserListView() {
  const { filters, handleFilters, handleResetFilters, canReset } = useFilters(DEFAULT_FILTERS);

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);

  const { data, isLoading, isError } = useResourceList('users', endpoints.users, {
    search: filters.search || undefined,
    role: filters.role || undefined,
    status: filters.status === 'all' ? undefined : filters.status,
  });

  const { removeMutation } = useResourceMutations('users', endpoints.users);
  const rows = data?.results || [];
  const totalCount = data?.total || rows.length;

  const handleDelete = useCallback(
    async (record) => {
      try {
        await removeMutation.mutateAsync(record._id);
        toast.success('User removed');
      } catch (err) {
        toast.error(err?.message || 'Delete failed');
      }
    },
    [removeMutation]
  );

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading="Users"
        links={[{ name: 'Dashboard', href: paths.dashboard.root }, { name: 'Users' }]}
        action={
          <Button
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={() => {
              setEditingRecord(null);
              setDialogOpen(true);
            }}
          >
            Add User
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

        <UserTableToolbar filters={filters} onFilters={handleFilters} />

        {canReset && (
          <UserTableFiltersResult
            filters={filters}
            onFilters={handleFilters}
            onResetFilters={handleResetFilters}
            totalResults={totalCount}
            sx={{ px: 2, pb: 2 }}
          />
        )}

        <TableContainer>
          <Table size="small" sx={{ minWidth: 680 }}>
            <TableHead>
              <TableRow>
                <TableCell>Name</TableCell>
                <TableCell>Email</TableCell>
                <TableCell>Mobile</TableCell>
                <TableCell>Designation</TableCell>
                <TableCell>Role</TableCell>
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
                    <Typography color="error">Failed to load users.</Typography>
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && !isError && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7}>
                    <EmptyContent title="No users found" sx={{ py: 4 }} />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading &&
                !isError &&
                rows.map((row) => (
                  <TableRow key={row._id} hover>
                    <TableCell>{row.name}</TableCell>
                    <TableCell>{row.email}</TableCell>
                    <TableCell>{row.mobile || '-'}</TableCell>
                    <TableCell>{row.designation || '-'}</TableCell>
                    <TableCell>
                      <Label variant="soft">{row.role}</Label>
                    </TableCell>
                    <TableCell>
                      <Label color={row.status === 'active' ? 'success' : 'default'}>
                        {row.status}
                      </Label>
                    </TableCell>
                    <TableCell align="right" sx={{ px: 1 }}>
                      <RowActionsMenu
                        row={row}
                        ariaLabel={`Actions for ${row.name}`}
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
                            label: 'Remove',
                            icon: 'solar:trash-bin-trash-bold',
                            color: 'error.main',
                            divider: true,
                            onClick: (item) => handleDelete(item),
                            confirm: {
                              title: 'Remove User',
                              content: `Are you sure you want to remove ${row.name}?`,
                              actionText: 'Remove',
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
      </Card>

      <UserFormDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        record={editingRecord}
      />
    </DashboardContent>
  );
}
