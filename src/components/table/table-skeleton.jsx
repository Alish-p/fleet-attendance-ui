import { useRef } from 'react';

import Stack from '@mui/material/Stack';
import Skeleton from '@mui/material/Skeleton';
import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';

import { useTableColumns } from './use-table-columns';

// ----------------------------------------------------------------------

const DEFAULT_COL_SPAN = 12;
const DEFAULT_ROW_SX = { height: 56 };

function getSkeletonJustify(align) {
  if (align === 'right') return 'flex-end';
  if (align === 'center') return 'center';
  return 'flex-start';
}

export function TableSkeleton({ colSpan, sx, ...other }) {
  const rowRef = useRef(null);
  const { columns } = useTableColumns(rowRef, colSpan == null);
  const rowSx = [DEFAULT_ROW_SX, ...(Array.isArray(sx) ? sx : [sx])];

  if (colSpan != null || !columns.length) {
    return (
      <TableRow ref={rowRef} sx={rowSx} {...other}>
        <TableCell colSpan={colSpan ?? DEFAULT_COL_SPAN}>
          <Stack spacing={3} direction="row" alignItems="center">
            <Skeleton
              sx={{
                borderRadius: 1.5,
                width: 48,
                height: 48,
                flexShrink: 0,
              }}
            />
            <Skeleton sx={{ width: 1, height: 12 }} />
            <Skeleton sx={{ width: 180, height: 12 }} />
            <Skeleton sx={{ width: 160, height: 12 }} />
            <Skeleton sx={{ width: 140, height: 12 }} />
            <Skeleton sx={{ width: 120, height: 12 }} />
          </Stack>
        </TableCell>
      </TableRow>
    );
  }

  return (
    <TableRow ref={rowRef} sx={rowSx} {...other}>
      {columns.map((column, index) => {
        if (column.isCheckbox) {
          return (
            <TableCell key={index} padding="checkbox" colSpan={column.colSpan}>
              <Skeleton
                variant="rounded"
                sx={{ width: 20, height: 20, mx: 'auto', borderRadius: 0.75 }}
              />
            </TableCell>
          );
        }

        return (
          <TableCell key={index} align={column.align} colSpan={column.colSpan}>
            <Stack
              direction="row"
              alignItems="center"
              justifyContent={getSkeletonJustify(column.align)}
            >
              {column.isActions ? (
                <Skeleton variant="rounded" sx={{ width: 20, height: 20, borderRadius: 0.75 }} />
              ) : (
                <Skeleton
                  variant="rounded"
                  sx={{ width: '75%', minWidth: 48, maxWidth: 160, height: 16, borderRadius: 0.75 }}
                />
              )}
            </Stack>
          </TableCell>
        );
      })}
    </TableRow>
  );
}
