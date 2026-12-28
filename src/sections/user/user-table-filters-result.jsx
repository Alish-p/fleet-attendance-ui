import Chip from '@mui/material/Chip';

import { chipProps, FiltersBlock, FiltersResult } from 'src/components/filters-result';

// ----------------------------------------------------------------------

export function UserTableFiltersResult({ filters, onFilters, onResetFilters, totalResults, sx }) {
  return (
    <FiltersResult totalResults={totalResults} onReset={onResetFilters} sx={sx}>
      <FiltersBlock label="Search:" isShow={Boolean(filters.search)}>
        <Chip {...chipProps} label={filters.search} onDelete={() => onFilters('search', '')} />
      </FiltersBlock>

      <FiltersBlock label="Status:" isShow={filters.status !== 'all'}>
        <Chip {...chipProps} label={filters.status} onDelete={() => onFilters('status', 'all')} />
      </FiltersBlock>

      <FiltersBlock label="Role:" isShow={Boolean(filters.role)}>
        <Chip {...chipProps} label={filters.role} onDelete={() => onFilters('role', '')} />
      </FiltersBlock>
    </FiltersResult>
  );
}
