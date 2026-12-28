import { useRef } from 'react';

import TableRow from '@mui/material/TableRow';
import TableCell from '@mui/material/TableCell';

import { EmptyContent } from '../empty-content';
import { useTableColumns } from './use-table-columns';

// ----------------------------------------------------------------------

const DEFAULT_COL_SPAN = 12;

export function TableNoData({ notFound, sx, colSpan, ...other }) {
  const rowRef = useRef(null);
  const { colSpan: detectedColSpan } = useTableColumns(rowRef, colSpan == null);
  const resolvedColSpan = colSpan ?? detectedColSpan ?? DEFAULT_COL_SPAN;

  return (
    <TableRow ref={rowRef}>
      {notFound ? (
        <TableCell colSpan={resolvedColSpan}>
          <EmptyContent filled sx={{ py: 10, ...sx }} {...other} />
        </TableCell>
      ) : (
        <TableCell colSpan={resolvedColSpan} sx={{ p: 0 }} />
      )}
    </TableRow>
  );
}
