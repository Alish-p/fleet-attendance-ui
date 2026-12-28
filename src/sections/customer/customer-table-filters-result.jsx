import Chip from '@mui/material/Chip';

import { getTaxTypeColor, formatTaxTypeLabel } from 'src/constants/billing';

import { chipProps, FiltersBlock, FiltersResult } from 'src/components/filters-result';

// ----------------------------------------------------------------------

export function CustomerTableFiltersResult({ filters, onFilters, onResetFilters, totalResults, sx }) {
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

      <FiltersBlock label="City:" isShow={Boolean(filters.city)}>
        <Chip {...chipProps} label={filters.city} onDelete={() => onFilters('city', '')} />
      </FiltersBlock>

      <FiltersBlock label="Tax Type:" isShow={Boolean(filters.taxType)}>
        <Chip
          {...chipProps}
          color={getTaxTypeColor(filters.taxType)}
          label={formatTaxTypeLabel(filters.taxType)}
          onDelete={() => onFilters('taxType', '')}
        />
      </FiltersBlock>
    </FiltersResult>
  );
}
