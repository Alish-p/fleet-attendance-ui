import { useMemo } from 'react';

import Chip from '@mui/material/Chip';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';

import { endpoints } from 'src/utils/axios';

import { Label } from 'src/components/label';
import { Iconify } from 'src/components/iconify';

import { ResourceSelectDialog } from './resource-select-dialog';

// ----------------------------------------------------------------------

const formatVehicleSearch = (val) => val.replace(/\s|-/g, '').toUpperCase();

export function VehicleSelectDialog({
  open,
  onClose,
  selectedVehicle = null,
  onVehicleChange,
  onlyOwn = false,
  onlyMarket = false,
  onlyActive = false,
}) {
  const queryParams = useMemo(() => {
    const params = {};
    if (onlyOwn) params.isOwn = true;
    else if (onlyMarket) params.isOwn = false;
    if (onlyActive) params.isActive = true;
    return params;
  }, [onlyOwn, onlyMarket, onlyActive]);

  const headerChips = (
    <>
      {onlyOwn && (
        <Tooltip title="Showing only own vehicles" arrow>
          <Chip
            icon={<Iconify icon="mdi:truck-check" width={16} />}
            label="Own"
            size="small"
            color="info"
            variant="soft"
          />
        </Tooltip>
      )}
      {onlyMarket && (
        <Tooltip title="Showing only market vehicles" arrow>
          <Chip
            icon={<Iconify icon="mdi:truck-delivery" width={16} />}
            label="Market"
            size="small"
            color="warning"
            variant="soft"
          />
        </Tooltip>
      )}
      {onlyActive && (
        <Tooltip title="Showing only active vehicles" arrow>
          <Chip
            icon={<Iconify icon="mdi:check-circle" width={16} />}
            label="Active"
            size="small"
            color="success"
            variant="soft"
          />
        </Tooltip>
      )}
    </>
  );

  return (
    <ResourceSelectDialog
      open={open}
      onClose={onClose}
      title="Vehicles"
      queryKey="vehicles"
      endpoint={endpoints.vehicles}
      searchPlaceholder="MH05GA2095, 2095..."
      queryParams={queryParams}
      formatSearch={formatVehicleSearch}
      selectedId={selectedVehicle?._id || null}
      headerChips={onlyOwn || onlyMarket || onlyActive ? headerChips : null}
      onSelect={onVehicleChange}
      renderItemContent={(vehicle) => (
        <>
          <Typography variant="subtitle2" noWrap sx={{ mb: 0.25 }}>
            {vehicle.vehicleNo}{' '}
            <Label color={vehicle.isOwn ? 'success' : 'warning'} variant="soft">
              {vehicle.isOwn ? 'Own' : 'Market'}
            </Label>
            {!vehicle.isActive && (
              <Label color="error" variant="soft" sx={{ ml: 0.5 }}>
                Inactive
              </Label>
            )}
          </Typography>
          <Typography variant="caption" noWrap sx={{ color: 'text.secondary', display: 'block' }}>
            {[vehicle.vehicleType, vehicle.modelType, vehicle.vehicleCompany]
              .filter(Boolean)
              .join(' • ') || '-'}
          </Typography>
        </>
      )}
    />
  );
}
