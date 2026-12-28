import dayjs from 'dayjs';
import { useState } from 'react';
import { toast } from 'sonner';

import Tab from '@mui/material/Tab';
import Tabs from '@mui/material/Tabs';
import Card from '@mui/material/Card';
import Link from '@mui/material/Link';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Checkbox from '@mui/material/Checkbox';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import TableContainer from '@mui/material/TableContainer';
import InputAdornment from '@mui/material/InputAdornment';
import CircularProgress from '@mui/material/CircularProgress';

import { paths } from 'src/routes/paths';
import { useRouter } from 'src/routes/hooks';
import { RouterLink } from 'src/routes/components';

import { useVehicleTypes } from 'src/hooks/use-vehicle-types';

import axios, { endpoints } from 'src/utils/axios';

import { DashboardContent } from 'src/layouts/dashboard';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { RowActionsMenu } from 'src/components/table/row-actions-menu';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { useTable, TablePaginationCustom } from 'src/components/table';

import { useResourceList, useResourceMutations } from 'src/query/use-resource';

export function ContractListView() {
  const router = useRouter();
  const table = useTable({ defaultRowsPerPage: 10, syncToUrl: true });
  const { getVehicleTypeLabel } = useVehicleTypes();
  const [tab, setTab] = useState('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState([]);

  const { data, isLoading, refetch } = useResourceList('contracts', endpoints.contracts, {
    partyType: tab === 'all' ? undefined : tab,
    search: search || undefined,
    page: table.page + 1,
    rowsPerPage: table.rowsPerPage,
  });
  const { removeMutation } = useResourceMutations('contracts', endpoints.contracts);

  const rows = data?.results || [];
  const totalCount = data?.total || 0;

  const handleToggleAll = (checked) => {
    setSelected(checked ? rows.map((r) => r._id) : []);
  };

  const handleToggleOne = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleDelete = async (id) => {
    try {
      await removeMutation.mutateAsync(id);
      setSelected((prev) => prev.filter((item) => item !== id));
      toast.success('Contract deleted');
    } catch (err) {
      toast.error(err?.message || 'Delete failed');
    }
  };

  const handleBulkDelete = async () => {
    try {
      await axios.post(`${endpoints.contracts}/bulk-delete`, { ids: selected });
      setSelected([]);
      await refetch();
      toast.success('Selected contracts deleted');
    } catch (err) {
      toast.error(err?.message || 'Bulk delete failed');
    }
  };

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading="Contracts"
        links={[{ name: 'Dashboard', href: paths.dashboard.root }, { name: 'Contracts' }]}
        action={
          <Button
            component={RouterLink}
            href={paths.dashboard.contract.new}
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
          >
            New Contract
          </Button>
        }
        sx={{ mb: 3 }}
      />

      <Card>
        <Tabs
          value={tab}
          onChange={(_, v) => {
            setTab(v);
            table.onResetPage();
          }}
          sx={{ px: 2.5 }}
        >
          <Tab value="all" label="All" />
          <Tab value="customer" label="Customer" />
          <Tab value="transporter" label="Transporter" />
        </Tabs>

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          alignItems="center"
          spacing={2}
          sx={{ p: 2 }}
        >
          <TextField
            size="small"
            fullWidth
            placeholder="Search contract no, title, city, or vehicle type..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              table.onResetPage();
            }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Iconify icon="eva:search-fill" sx={{ color: 'text.disabled' }} />
                </InputAdornment>
              ),
            }}
          />
          {selected.length > 0 && (
            <Button
              color="error"
              variant="soft"
              startIcon={<Iconify icon="solar:trash-bin-trash-bold" />}
              onClick={handleBulkDelete}
              sx={{ flexShrink: 0 }}
            >
              Delete ({selected.length})
            </Button>
          )}
        </Stack>

        <TableContainer>
          <Table size="small" sx={{ minWidth: 820 }}>
            <TableHead>
              <TableRow>
                <TableCell padding="checkbox">
                  <Checkbox
                    indeterminate={selected.length > 0 && selected.length < rows.length}
                    checked={rows.length > 0 && selected.length === rows.length}
                    onChange={(e) => handleToggleAll(e.target.checked)}
                    inputProps={{ 'aria-label': 'Select all contracts' }}
                  />
                </TableCell>
                <TableCell>Contract</TableCell>
                <TableCell>Party</TableCell>
                <TableCell>City / Hub</TableCell>
                <TableCell>Type</TableCell>
                <TableCell>Slabs</TableCell>
                <TableCell>Effective Period</TableCell>
                <TableCell>Status</TableCell>
                <TableCell align="right" sx={{ width: 56 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={9} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={28} />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={9}>
                    <EmptyContent title="No contracts found" sx={{ py: 4 }} />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading &&
                rows.map((row) => {
                  const partyName =
                    row.partyType === 'customer'
                      ? row.customerId?.customerName
                      : row.transporterId?.transportName;
                  const vehicleTypes = [
                    ...new Set(
                      (row.slabs || [])
                        .map((s) => getVehicleTypeLabel(s.vehicleType))
                        .filter(Boolean)
                    ),
                  ];

                  return (
                    <TableRow key={row._id} hover selected={selected.includes(row._id)}>
                      <TableCell padding="checkbox">
                        <Checkbox
                          checked={selected.includes(row._id)}
                          onChange={() => handleToggleOne(row._id)}
                          inputProps={{ 'aria-label': `Select ${row.contractNo}` }}
                        />
                      </TableCell>
                      <TableCell>
                        <Typography variant="subtitle2" color="warning.main">
                          {row.contractNo}
                        </Typography>
                        {row.title && (
                          <Typography variant="caption" color="text.secondary">
                            {row.title}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell>
                        {row.partyType === 'customer' && row.customerId?._id ? (
                          <Link
                            component={RouterLink}
                            href={paths.dashboard.customer.details(row.customerId._id)}
                            color="inherit"
                            underline="hover"
                          >
                            {partyName}
                          </Link>
                        ) : row.partyType === 'transporter' && row.transporterId?._id ? (
                          <Link
                            component={RouterLink}
                            href={paths.dashboard.transporter.details(row.transporterId._id)}
                            color="inherit"
                            underline="hover"
                          >
                            {partyName}
                          </Link>
                        ) : (
                          partyName || '-'
                        )}
                      </TableCell>
                      <TableCell>{[row.city, row.hub].filter(Boolean).join(' / ') || '-'}</TableCell>
                      <TableCell>
                        <Label color={row.partyType === 'customer' ? 'info' : 'warning'} variant="soft">
                          {row.partyType === 'customer' ? 'Customer' : 'Transporter'}
                        </Label>
                      </TableCell>
                      <TableCell>
                        <Typography variant="body2">{row.slabs?.length || 0} slabs</Typography>
                        <Typography variant="caption" color="text.secondary">
                          {vehicleTypes.join(', ')}
                        </Typography>
                      </TableCell>
                      <TableCell>
                        {dayjs(row.effectiveFrom).format('DD MMM YYYY')} –{' '}
                        {dayjs(row.effectiveTo).format('DD MMM YYYY')}
                      </TableCell>
                      <TableCell>
                        <Label color={row.status === 'active' ? 'success' : 'default'}>
                          {row.status === 'active' ? 'Active' : 'Inactive'}
                        </Label>
                      </TableCell>
                      <TableCell align="right" sx={{ px: 1 }}>
                        <RowActionsMenu
                          row={row}
                          ariaLabel={`Actions for ${row.contractNo}`}
                          actions={[
                            {
                              label: 'Edit',
                              icon: 'solar:pen-bold',
                              onClick: (item) => router.push(paths.dashboard.contract.edit(item._id)),
                            },
                            {
                              label: 'Delete',
                              icon: 'solar:trash-bin-trash-bold',
                              color: 'error.main',
                              divider: true,
                              onClick: (item) => handleDelete(item._id),
                              confirm: {
                                title: 'Delete Contract',
                                content: `Are you sure you want to delete ${row.contractNo}?`,
                                actionText: 'Delete',
                                color: 'error',
                              },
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
    </DashboardContent>
  );
}
