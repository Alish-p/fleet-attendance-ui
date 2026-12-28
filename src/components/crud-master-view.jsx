import { useRef, useState, useEffect } from 'react';
import { toast } from 'sonner';

import Box from '@mui/material/Box';
import Card from '@mui/material/Card';
import Stack from '@mui/material/Stack';
import Table from '@mui/material/Table';
import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import Switch from '@mui/material/Switch';
import MenuItem from '@mui/material/MenuItem';
import TableRow from '@mui/material/TableRow';
import TableBody from '@mui/material/TableBody';
import TableCell from '@mui/material/TableCell';
import TableHead from '@mui/material/TableHead';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import DialogTitle from '@mui/material/DialogTitle';
import LoadingButton from '@mui/lab/LoadingButton';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import FormControlLabel from '@mui/material/FormControlLabel';
import TableContainer from '@mui/material/TableContainer';
import InputAdornment from '@mui/material/InputAdornment';
import CircularProgress from '@mui/material/CircularProgress';

import { DashboardContent } from 'src/layouts/dashboard';

import { Iconify } from 'src/components/iconify';
import { EmptyContent } from 'src/components/empty-content';
import { RowActionsMenu } from 'src/components/table/row-actions-menu';
import { CustomBreadcrumbs } from 'src/components/custom-breadcrumbs';
import { useTable, TablePaginationCustom } from 'src/components/table';

import { useResourceList, useResourceMutations } from 'src/query/use-resource';

/**
 * Reusable CRUD table + modal dialog for simple master resources.
 */
export function CrudMasterView({
  title,
  queryKey,
  endpoint,
  breadcrumbLabel,
  columns,
  fields,
  initialValues,
  searchPlaceholder = 'Search...',
  extraParams,
  renderTabs,
  renderToolbarExtra,
  toPayload,
  fromRecord,
}) {
  const table = useTable({ defaultRowsPerPage: 10, syncToUrl: true });
  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [values, setValues] = useState(initialValues);

  const extraParamsKey = JSON.stringify(extraParams || {});
  const prevExtraParamsKeyRef = useRef(extraParamsKey);
  useEffect(() => {
    if (prevExtraParamsKeyRef.current !== extraParamsKey) {
      prevExtraParamsKeyRef.current = extraParamsKey;
      table.onResetPage();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [extraParamsKey]);

  const { data, isLoading, isError } = useResourceList(queryKey, endpoint, {
    search: search || undefined,
    page: table.page + 1,
    rowsPerPage: table.rowsPerPage,
    ...extraParams,
  });
  const { createMutation, updateMutation, removeMutation } = useResourceMutations(
    queryKey,
    endpoint
  );

  const rows = data?.results || [];
  const totalCount = data?.total || 0;

  useEffect(() => {
    if (!dialogOpen) {
      setEditingId(null);
      setValues(initialValues);
    }
  }, [dialogOpen, initialValues]);

  const handleOpenCreate = () => {
    setEditingId(null);
    setValues(initialValues);
    setDialogOpen(true);
  };

  const handleOpenEdit = (record) => {
    setEditingId(record._id);
    setValues(fromRecord ? fromRecord(record) : { ...initialValues, ...record });
    setDialogOpen(true);
  };

  const handleDelete = async (record) => {
    try {
      await removeMutation.mutateAsync(record._id);
      toast.success(`${title.replace(/s$/, '')} deleted`);
    } catch (err) {
      toast.error(err?.message || 'Delete failed');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = toPayload ? toPayload(values) : values;
    try {
      if (editingId) {
        await updateMutation.mutateAsync({ id: editingId, payload });
        toast.success('Updated successfully');
      } else {
        await createMutation.mutateAsync(payload);
        toast.success('Created successfully');
      }
      setDialogOpen(false);
    } catch (err) {
      toast.error(err?.message || 'Save failed');
    }
  };

  return (
    <DashboardContent>
      <CustomBreadcrumbs
        heading={title}
        links={[{ name: 'Dashboard', href: '/dashboard' }, { name: breadcrumbLabel || title }]}
        action={
          <Button
            variant="contained"
            startIcon={<Iconify icon="mingcute:add-line" />}
            onClick={handleOpenCreate}
          >
            Add {title.replace(/s$/, '')}
          </Button>
        }
        sx={{ mb: 3 }}
      />

      <Card>
        {renderTabs?.({ data, isLoading, onResetPage: table.onResetPage })}

        <Stack
          sx={{ p: 2 }}
          direction={{ xs: 'column', sm: 'row' }}
          alignItems={{ sm: 'center' }}
          spacing={2}
        >
          <TextField
            size="small"
            fullWidth
            placeholder={searchPlaceholder}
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
          {renderToolbarExtra?.({ onResetPage: table.onResetPage })}
        </Stack>

        <TableContainer>
          <Table size="small" sx={{ minWidth: 680 }}>
            <TableHead>
              <TableRow>
                {columns.map((col) => (
                  <TableCell key={col.id} align={col.align || 'left'}>
                    {col.label}
                  </TableCell>
                ))}
                <TableCell align="right" sx={{ width: 56 }} />
              </TableRow>
            </TableHead>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={columns.length + 1} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={28} />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && isError && (
                <TableRow>
                  <TableCell colSpan={columns.length + 1} align="center" sx={{ py: 4 }}>
                    <Typography color="error">Failed to load {title.toLowerCase()}.</Typography>
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && !isError && rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={columns.length + 1}>
                    <EmptyContent title={`No ${title.toLowerCase()} found`} sx={{ py: 4 }} />
                  </TableCell>
                </TableRow>
              )}
              {!isLoading &&
                !isError &&
                rows.map((row) => (
                  <TableRow key={row._id} hover>
                    {columns.map((col) => (
                      <TableCell key={col.id} align={col.align || 'left'}>
                        {col.render ? col.render(row) : row[col.id] || '-'}
                      </TableCell>
                    ))}
                    <TableCell align="right" sx={{ px: 1 }}>
                      <RowActionsMenu
                        row={row}
                        ariaLabel={`Actions for ${title}`}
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
                              title: `Delete ${title.replace(/s$/, '')}`,
                              content: 'Are you sure you want to delete this record?',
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

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="sm" fullWidth>
        <Box component="form" onSubmit={handleSubmit}>
          <DialogTitle>
            {editingId ? `Edit ${title.replace(/s$/, '')}` : `Add ${title.replace(/s$/, '')}`}
          </DialogTitle>
          <DialogContent dividers>
            <Stack spacing={2.5} sx={{ pt: 1 }}>
              {fields.map((field) => {
                if (typeof field.showWhen === 'function' && !field.showWhen(values)) {
                  return null;
                }
                if (field.type === 'switch') {
                  return (
                    <FormControlLabel
                      key={field.name}
                      control={
                        <Switch
                          checked={Boolean(values[field.name])}
                          onChange={(e) =>
                            setValues((prev) => ({ ...prev, [field.name]: e.target.checked }))
                          }
                        />
                      }
                      label={field.label}
                    />
                  );
                }
                return (
                  <TextField
                    key={field.name}
                    select={field.type === 'select'}
                    required={field.required}
                    type={field.type === 'number' ? 'number' : 'text'}
                    multiline={field.multiline}
                    rows={field.multiline ? 2 : undefined}
                    label={field.label}
                    value={values[field.name] ?? ''}
                    onChange={(e) =>
                      setValues((prev) => ({
                        ...prev,
                        [field.name]:
                          field.type === 'number'
                            ? e.target.value === ''
                              ? ''
                              : Number(e.target.value)
                            : e.target.value,
                      }))
                    }
                    inputProps={field.type === 'number' ? { step: 'any' } : undefined}
                  >
                    {field.type === 'select' &&
                      (field.options || []).map((opt) => (
                        <MenuItem key={opt.value ?? opt} value={opt.value ?? opt}>
                          {opt.label ?? opt}
                        </MenuItem>
                      ))}
                  </TextField>
                );
              })}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setDialogOpen(false)} color="inherit">
              Cancel
            </Button>
            <LoadingButton
              type="submit"
              variant="contained"
              loading={createMutation.isPending || updateMutation.isPending}
            >
              {editingId ? 'Save Changes' : 'Create'}
            </LoadingButton>
          </DialogActions>
        </Box>
      </Dialog>
    </DashboardContent>
  );
}
