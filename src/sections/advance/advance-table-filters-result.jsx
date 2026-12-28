import Chip from '@mui/material/Chip';

import { chipProps, FiltersBlock, FiltersResult } from 'src/components/filters-result';

// ----------------------------------------------------------------------

export function AdvanceTableFiltersResult({
  filters,
  onFilters,
  onResetFilters,
  totalResults,
  selectedTransporterName,
  onClearTransporter,
  selectedVehicleNo,
  onClearVehicle,
  sx,
}) {
  return (
    <FiltersResult totalResults={totalResults} onReset={onResetFilters} sx={sx}>
      <FiltersBlock label="Status:" isShow={filters.status !== 'all'}>
        <Chip {...chipProps} label={filters.status} onDelete={() => onFilters('status', 'all')} />
      </FiltersBlock>

      <FiltersBlock label="Transporter:" isShow={Boolean(filters.transporterId)}>
        <Chip
          {...chipProps}
          label={selectedTransporterName || filters.transporterId}
          onDelete={onClearTransporter}
        />
      </FiltersBlock>

      <FiltersBlock label="Vehicle:" isShow={Boolean(filters.vehicleId)}>
        <Chip
          {...chipProps}
          label={selectedVehicleNo || filters.vehicleId}
          onDelete={onClearVehicle}
        />
      </FiltersBlock>

      <FiltersBlock label="Type:" isShow={Boolean(filters.advanceType)}>
        <Chip
          {...chipProps}
          label={filters.advanceType}
          onDelete={() => onFilters('advanceType', '')}
        />
      </FiltersBlock>
    </FiltersResult>
  );
}
