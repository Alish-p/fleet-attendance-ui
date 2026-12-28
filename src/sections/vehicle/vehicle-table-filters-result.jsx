import Chip from '@mui/material/Chip';

import { useVehicleTypes } from 'src/hooks/use-vehicle-types';

import { chipProps, FiltersBlock, FiltersResult } from 'src/components/filters-result';

// ----------------------------------------------------------------------

export function VehicleTableFiltersResult({
  filters,
  onFilters,
  onResetFilters,
  totalResults,
  selectedTransporterName,
  onClearTransporter,
  sx,
}) {
  const { getVehicleTypeLabel } = useVehicleTypes();

  return (
    <FiltersResult totalResults={totalResults} onReset={onResetFilters} sx={sx}>
      <FiltersBlock label="Search:" isShow={Boolean(filters.search)}>
        <Chip {...chipProps} label={filters.search} onDelete={() => onFilters('search', '')} />
      </FiltersBlock>

      <FiltersBlock label="Vehicle Type:" isShow={filters.vehicleType !== 'all'}>
        <Chip
          {...chipProps}
          label={getVehicleTypeLabel(filters.vehicleType)}
          onDelete={() => onFilters('vehicleType', 'all')}
        />
      </FiltersBlock>

      <FiltersBlock label="Transporter:" isShow={Boolean(filters.transporter)}>
        <Chip
          {...chipProps}
          label={selectedTransporterName || filters.transporter}
          onDelete={onClearTransporter}
        />
      </FiltersBlock>

      <FiltersBlock label="Ownership:" isShow={filters.ownership !== 'all'}>
        <Chip
          {...chipProps}
          label={filters.ownership === 'own' ? 'Own Fleet' : 'Market'}
          onDelete={() => onFilters('ownership', 'all')}
        />
      </FiltersBlock>

      <FiltersBlock label="Status:" isShow={filters.status !== 'all'}>
        <Chip
          {...chipProps}
          label={filters.status === 'active' ? 'Active' : 'Inactive'}
          onDelete={() => onFilters('status', 'all')}
        />
      </FiltersBlock>
    </FiltersResult>
  );
}
