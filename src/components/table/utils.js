// ----------------------------------------------------------------------

export function rowInPage(data, page, rowsPerPage) {
  return data.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);
}

// ----------------------------------------------------------------------

export function emptyRows(page, rowsPerPage, arrayLength) {
  return page ? Math.max(0, (1 + page) * rowsPerPage - arrayLength) : 0;
}

// ----------------------------------------------------------------------

function descendingComparator(a, b, orderBy) {
  if (a[orderBy] === null) {
    return 1;
  }
  if (b[orderBy] === null) {
    return -1;
  }
  if (b[orderBy] < a[orderBy]) {
    return -1;
  }
  if (b[orderBy] > a[orderBy]) {
    return 1;
  }
  return 0;
}

// ----------------------------------------------------------------------

export function getComparator(order, orderBy) {
  return order === 'desc'
    ? (a, b) => descendingComparator(a, b, orderBy)
    : (a, b) => -descendingComparator(a, b, orderBy);
}

// ----------------------------------------------------------------------

export const NUMERIC_CELL_SX = {
  fontVariantNumeric: 'tabular-nums',
  whiteSpace: 'nowrap',
};

export const NUMERIC_LABEL_SX = {
  ...NUMERIC_CELL_SX,
  justifyContent: 'flex-end',
};

// Matches Label's horizontal padding (theme.spacing(0, 0.75)) so bare numbers align with pill digits
export const NUMERIC_TEXT_IN_PILL_COL_SX = {
  ...NUMERIC_CELL_SX,
  pr: 0.75,
};

const RIGHT_ALIGNED_TYPES = new Set(['number', 'currency']);
const CENTER_ALIGNED_TYPES = new Set(['status', 'badge', 'boolean']);

export function getColumnAlign(column) {
  if (column?.align) return column.align;
  if (RIGHT_ALIGNED_TYPES.has(column?.type)) return 'right';
  if (CENTER_ALIGNED_TYPES.has(column?.type)) return 'center';
  return 'left';
}

// ----------------------------------------------------------------------

export const getTableBodyLoadingSx = (isLoading) => ({
  transition: (theme) =>
    theme.transitions.create('opacity', {
      duration: theme.transitions.duration.shorter,
    }),
  ...(isLoading && {
    opacity: 0.6,
  }),
});
