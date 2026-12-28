import { useState, useLayoutEffect } from 'react';

import { tableCellClasses } from '@mui/material/TableCell';

// ----------------------------------------------------------------------

function getCellAlign(cell) {
  if (cell.classList.contains(tableCellClasses.alignRight) || cell.style.textAlign === 'right') {
    return 'right';
  }
  if (cell.classList.contains(tableCellClasses.alignCenter) || cell.style.textAlign === 'center') {
    return 'center';
  }
  return 'left';
}

function readHeaderColumns(rowElement) {
  const thead = rowElement?.closest('table')?.querySelector('thead');
  if (!thead) {
    return { columns: [], colSpan: null, thead: null };
  }

  const headerRows = Array.from(thead.querySelectorAll('tr'));
  let selectedRow = null;
  let maxColSpan = 0;

  // Prefer the row covering the most column slots (handles multi-row/grouped headers)
  headerRows.forEach((row) => {
    const total = Array.from(row.cells).reduce((sum, cell) => sum + (cell.colSpan || 1), 0);
    if (total >= maxColSpan) {
      maxColSpan = total;
      selectedRow = row;
    }
  });

  if (!selectedRow || maxColSpan === 0) {
    return { columns: [], colSpan: null, thead };
  }

  const columns = Array.from(selectedRow.cells).map((cell) => {
    const isCheckbox = cell.classList.contains(tableCellClasses.paddingCheckbox);
    return {
      isCheckbox,
      isActions: !isCheckbox && cell.textContent.trim() === '',
      align: getCellAlign(cell),
      colSpan: cell.colSpan || 1,
    };
  });

  return { columns, colSpan: maxColSpan, thead };
}

function getColumnsSignature(columns) {
  return columns
    .map((col) => `${col.isCheckbox ? 1 : 0}:${col.isActions ? 1 : 0}:${col.align}:${col.colSpan}`)
    .join('|');
}

export function useTableColumns(rowRef, isEnabled = true) {
  const [state, setState] = useState({ columns: [], colSpan: null, signature: '' });

  useLayoutEffect(() => {
    if (!isEnabled) {
      return undefined;
    }

    const rowElement = rowRef.current;
    if (!rowElement) {
      return undefined;
    }

    const syncColumns = () => {
      const next = readHeaderColumns(rowElement);
      const signature = getColumnsSignature(next.columns);
      setState((prev) =>
        prev.signature === signature
          ? prev
          : { columns: next.columns, colSpan: next.colSpan, signature }
      );
      return next.thead;
    };

    const thead = syncColumns();
    if (!thead || typeof MutationObserver === 'undefined') {
      return undefined;
    }

    const observer = new MutationObserver(syncColumns);
    observer.observe(thead, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['colspan', 'class'],
    });

    return () => {
      observer.disconnect();
    };
  }, [rowRef, isEnabled]);

  return state;
}
