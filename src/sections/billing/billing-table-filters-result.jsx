import dayjs from 'dayjs';

import Chip from '@mui/material/Chip';

import { chipProps, FiltersBlock, FiltersResult } from 'src/components/filters-result';

// ----------------------------------------------------------------------

export function BillingTableFiltersResult({
  isVendor,
  filters,
  onFilters,
  onResetFilters,
  totalResults,
  statusLabel,
  selectedPartyName,
  onClearParty,
  sx,
}) {
  const parsedMonth = filters.month ? dayjs(filters.month, 'YYYY-MM') : null;

  return (
    <FiltersResult totalResults={totalResults} onReset={onResetFilters} sx={sx}>
      <FiltersBlock label="Search:" isShow={Boolean(filters.search)}>
        <Chip {...chipProps} label={filters.search} onDelete={() => onFilters('search', '')} />
      </FiltersBlock>

      <FiltersBlock label="Status:" isShow={filters.status !== 'all'}>
        <Chip
          {...chipProps}
          label={statusLabel || filters.status}
          onDelete={() => onFilters('status', 'all')}
        />
      </FiltersBlock>

      <FiltersBlock
        label={isVendor ? 'Transporter:' : 'Customer:'}
        isShow={Boolean(filters.partyId)}
      >
        <Chip
          {...chipProps}
          label={selectedPartyName || filters.partyId}
          onDelete={onClearParty}
        />
      </FiltersBlock>

      <FiltersBlock label="Month:" isShow={Boolean(filters.month)}>
        <Chip
          {...chipProps}
          label={parsedMonth?.isValid() ? parsedMonth.format('MMM YYYY') : filters.month}
          onDelete={() => onFilters('month', '')}
        />
      </FiltersBlock>
    </FiltersResult>
  );
}
