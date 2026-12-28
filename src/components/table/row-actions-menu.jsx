import React, { useState } from 'react';

import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import MenuItem from '@mui/material/MenuItem';
import MenuList from '@mui/material/MenuList';
import IconButton from '@mui/material/IconButton';
import LoadingButton from '@mui/lab/LoadingButton';

import { useBoolean } from 'src/hooks/use-boolean';

import { Iconify } from 'src/components/iconify';
import { ConfirmDialog } from 'src/components/custom-dialog';
import { usePopover, CustomPopover } from 'src/components/custom-popover';

// ----------------------------------------------------------------------

export function RowActionsMenu({
  row,
  actions = [],
  ariaLabel = 'Row actions',
  size = 'small',
}) {
  const confirm = useBoolean();
  const popover = usePopover();
  const [confirmAction, setConfirmAction] = useState(null);
  const [isConfirming, setIsConfirming] = useState(false);

  const visibleActions = actions.filter((action) => !action.hidden);
  if (visibleActions.length === 0) return null;

  const handleConfirmAction = async () => {
    if (!confirmAction) return;
    try {
      setIsConfirming(true);
      await confirmAction.onClick(row);
      confirm.onFalse();
      setConfirmAction(null);
    } catch (err) {
      // Handled by caller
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
      <IconButton
        size={size}
        aria-label={ariaLabel}
        color={popover.open ? 'inherit' : 'default'}
        onClick={popover.onOpen}
      >
        <Iconify icon="eva:more-vertical-fill" />
      </IconButton>

      <CustomPopover
        open={popover.open}
        onClose={popover.onClose}
        anchorEl={popover.anchorEl}
        slotProps={{ arrow: { placement: 'right-top' } }}
      >
        <MenuList>{visibleActions.map(renderActionMenuItem)}</MenuList>
      </CustomPopover>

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
