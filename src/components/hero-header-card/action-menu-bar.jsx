import React from 'react';

import Stack from '@mui/material/Stack';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import Tooltip from '@mui/material/Tooltip';
import MenuList from '@mui/material/MenuList';
import MenuItem from '@mui/material/MenuItem';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';

import { Iconify } from 'src/components/iconify';
import { usePopover, CustomPopover } from 'src/components/custom-popover';

// actions: [{ label, icon, onClick, disabled }]
// menus: [{ label, icon, items: [{ label, icon, onClick, disabled, tooltip, render }] }]
export function ActionMenuBar({ actions = [], menus = [], collapseAt = 'md' }) {
  const theme = useTheme();
  const upBreakpoint = useMediaQuery(theme.breakpoints.up(collapseAt));

  const popover = usePopover();
  const [activeMenuIndex, setActiveMenuIndex] = React.useState(null);

  const onOpenMenu = (index, event) => {
    setActiveMenuIndex(index);
    popover.onOpen(event);
  };

  const closePopover = () => {
    setActiveMenuIndex(null);
    popover.onClose();
  };

  const visibleMenus = menus.filter((menu) => !menu.items || menu.items.length > 0);
  const activeMenu = activeMenuIndex != null ? visibleMenus[activeMenuIndex] : null;

  const mobileButtonSx = !upBreakpoint
    ? {
        color: 'common.white',
        bgcolor: 'rgba(255, 255, 255, 0.16)',
        borderColor: 'rgba(255, 255, 255, 0.32)',
        '&:hover': {
          bgcolor: 'rgba(255, 255, 255, 0.26)',
          borderColor: 'rgba(255, 255, 255, 0.5)',
        },
        '&.Mui-disabled': {
          color: 'rgba(255, 255, 255, 0.45)',
          borderColor: 'rgba(255, 255, 255, 0.2)',
        },
      }
    : undefined;

  return (
    <>
      <Stack
        direction="row"
        spacing={upBreakpoint ? 1.5 : 1}
        alignItems="center"
        flexWrap="wrap"
        useFlexGap
      >
        {visibleMenus.map((menu, idx) => (
          <Button
            key={menu.label}
            size={upBreakpoint ? 'medium' : 'small'}
            color={upBreakpoint ? 'primary' : 'inherit'}
            variant="outlined"
            startIcon={menu.icon ? <Iconify icon={menu.icon} /> : null}
            endIcon={<Iconify icon="eva:arrow-ios-downward-fill" />}
            onClick={(e) => onOpenMenu(idx, e)}
            sx={{ textTransform: 'capitalize', ...mobileButtonSx }}
          >
            {menu.label}
          </Button>
        ))}

        {actions.map((action) => (
          <Button
            key={action.label}
            size={upBreakpoint ? 'medium' : 'small'}
            color={upBreakpoint ? action.color || 'primary' : 'inherit'}
            variant={action.variant || 'outlined'}
            startIcon={action.icon ? <Iconify icon={action.icon} /> : null}
            onClick={action.onClick}
            disabled={action.disabled}
            sx={{ textTransform: 'capitalize', ...mobileButtonSx }}
          >
            {action.label}
          </Button>
        ))}
      </Stack>

      <CustomPopover
        open={popover.open}
        onClose={closePopover}
        anchorEl={popover.anchorEl}
        slotProps={{ arrow: { placement: upBreakpoint ? 'top-right' : 'top-left' } }}
      >
        {activeMenu && (
          <MenuList sx={{ minWidth: 200 }}>
            {activeMenu.items.map((item, i) => {
              if (item.divider || item.type === 'divider') {
                return <Divider key={item.key || `divider-${i}`} sx={{ my: 0.5, ...item.sx }} />;
              }

              const content = item.render ? null : (
                <>
                  {item.icon && <Iconify icon={item.icon} />}
                  {item.label}
                </>
              );

              const handleClick = () => {
                if (item.onClick) item.onClick();
                closePopover();
              };

              const node = (
                <MenuItem
                  key={item.label || i}
                  disabled={item.disabled}
                  onClick={item.render ? undefined : handleClick}
                  sx={{
                    gap: 1.5,
                    ...(item.color === 'error' && { color: 'error.main' }),
                    ...item.sx,
                  }}
                >
                  {item.render ? item.render({ close: closePopover }) : content}
                </MenuItem>
              );

              return item.tooltip ? (
                <Tooltip
                  key={item.label || i}
                  title={item.tooltip}
                  disableHoverListener={!item.disabled}
                  disableFocusListener={!item.disabled}
                  disableTouchListener={!item.disabled}
                >
                  <span>{node}</span>
                </Tooltip>
              ) : (
                node
              );
            })}
          </MenuList>
        )}
      </CustomPopover>
    </>
  );
}
