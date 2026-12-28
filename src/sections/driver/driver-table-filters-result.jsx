import Chip from '@mui/material/Chip';

import { chipProps, FiltersBlock, FiltersResult } from 'src/components/filters-result';

// ----------------------------------------------------------------------

export function DriverTableFiltersResult({ filters, onFilters, onResetFilters, totalResults, sx }) {
  return (
    <FiltersResult totalResults={totalResults} onReset={onResetFilters} sx={sx}>
      <FiltersBlock label="Search:" isShow={Boolean(filters.search)}>
        <Chip {...chipProps} label={filters.search} onDelete={() => onFilters('search', '')} />
      </FiltersBlock>

      <FiltersBlock label="Status:" isShow={filters.status !== 'all'}>
        <Chip
          {...chipProps}
          label={filters.status === 'active' ? 'Active' : 'Inactive'}
          onDelete={() => onFilters('status', 'all')}
        />
      </FiltersBlock>

      <FiltersBlock label="Type:" isShow={Boolean(filters.type)}>
        <Chip {...chipProps} label={filters.type} onDelete={() => onFilters('type', '')} />
      </FiltersBlock>
    </FiltersResult>
  );
}
