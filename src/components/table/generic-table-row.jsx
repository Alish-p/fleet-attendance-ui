import React, { useState } from 'react';

import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import Checkbox from '@mui/material/Checkbox';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';
import IconButton from '@mui/material/IconButton';
import LoadingButton from '@mui/lab/LoadingButton';
import ListItemText from '@mui/material/ListItemText';

import { useBoolean } from 'src/hooks/use-boolean';

import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';
import { usePopover, CustomPopover } from 'src/components/custom-popover';

import { getColumnAlign, NUMERIC_CELL_SX } from './utils';

// ----------------------------------------------------------------------

export function GenericTableRow({
  row,
  columns,
  selected,
  onSelectRow,
  actions = [],
  visibleColumns = {},
  disabledColumns = {},
  columnOrder = [],
  hideSelection = false,
  rowProps = {},
}) {
  const confirm = useBoolean();
  const popover = usePopover();
  const [confirmAction, setConfirmAction] = useState(null);
  const [isConfirming, setIsConfirming] = useState(false);

  const visibleActions = actions.filter((action) => !action.hidden);
  const hasActions = visibleActions.length > 0;

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    try {
      setIsConfirming(true);
      await confirmAction.onClick(row);
      confirm.onFalse();
      setConfirmAction(null);
    } catch (err) {
      // Handled by query mutation onError or caller
    } finally {
      setIsConfirming(false);
    }
  };

  const handleActionClick = (action) => {
    if (action.disabled) return;

    if (action.confirm) {
      setConfirmAction(action);
      confirm.onTrue();
      popover.onClose();
    } else {
      action.onClick(row);
      popover.onClose();
    }
  };

  const orderedColumns =
    columnOrder.length > 0
      ? columnOrder.map((id) => columns.find((column) => column.id === id)).filter(Boolean)
      : columns;

  const renderCellContent = (column) => {
    const value = column.getter(row);
    const align = getColumnAlign(column);
    const isNumeric = align === 'right' || column.type === 'number' || column.type === 'currency';
    return (
      <TableCell align={align} sx={isNumeric ? NUMERIC_CELL_SX : undefined}>
        {column.render ? (
          column.render(row)
        ) : (
          <ListItemText
            primary={value || '-'}
            primaryTypographyProps={{ typography: 'body2', noWrap: true }}
          />
        )}
      </TableCell>
    );
  };

  const renderActionMenuItem = (action, index) => {
    const menuItem = (
      <MenuItem
        disabled={action.disabled}
        onClick={() => handleActionClick(action)}
        sx={{ color: action.disabled ? 'text.disabled' : action.color || 'inherit' }}
      >
        {action.icon && <Iconify icon={action.icon} />}
        {action.label}
      </MenuItem>
    );

    // Wrap in tooltip when disabled with a reason
    if (action.disabled && action.disabledReason) {
      return (
        <React.Fragment key={action.label || index}>
          {action.divider && <Divider sx={{ borderStyle: 'dashed' }} />}
          <Tooltip title={action.disabledReason} placement="left">
            <span>{menuItem}</span>
          </Tooltip>
        </React.Fragment>
      );
    }

    return (
      <React.Fragment key={action.label || index}>
        {action.divider && <Divider sx={{ borderStyle: 'dashed' }} />}
        {menuItem}
      </React.Fragment>
    );
  };

  return (
    <>
      <TableRow hover selected={selected} {...rowProps}>
        {!!onSelectRow && (
          <TableCell padding="checkbox">
            {!hideSelection && <Checkbox checked={selected} onClick={onSelectRow} />}
          </TableCell>
        )}

        {orderedColumns.map(
          (column) =>
            (visibleColumns[column.id] || disabledColumns[column.id]) && (
              <React.Fragment key={column.id}>{renderCellContent(column)}</React.Fragment>
            )
        )}

        {hasActions && (
          <TableCell align="right" sx={{ px: 1 }}>
            <IconButton color={popover.open ? 'inherit' : 'default'} onClick={popover.onOpen}>
              <Iconify icon="eva:more-vertical-fill" />
            </IconButton>
          </TableCell>
        )}
      </TableRow>

      {hasActions && (
        <CustomPopover
          open={popover.open}
          onClose={popover.onClose}
          anchorEl={popover.anchorEl}
          slotProps={{ arrow: { placement: 'right-top' } }}
        >
          <MenuList>{visibleActions.map(renderActionMenuItem)}</MenuList>
        </CustomPopover>
      )}

      {confirmAction?.confirm && (
        <ConfirmDialog
          open={confirm.value}
          onClose={isConfirming ? undefined : confirm.onFalse}
          title={confirmAction.confirm.title || 'Delete'}
          content={confirmAction.confirm.content || 'Are you sure you want to delete?'}
          cancelText={confirmAction.confirm.cancelText || 'Cancel'}
          cancelDisabled={isConfirming}
          action={
            <LoadingButton
              variant="contained"
              color={confirmAction.confirm.color || 'error'}
              loading={isConfirming}
              onClick={handleConfirmAction}
            >
              {confirmAction.confirm.actionText || 'Delete'}
            </LoadingButton>
          }
        />
      )}
    </>
  );
}
