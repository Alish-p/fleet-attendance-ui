import { useMemo } from 'react';

import { DEFAULT_VEHICLE_TYPES } from 'src/constants/billing';

import { useTenantContext } from 'src/auth/tenant';

// ----------------------------------------------------------------------

export function normalizeVehicleTypes(rawTypes) {
  if (!Array.isArray(rawTypes)) return [];

  const seen = new Set();
  const normalized = [];

  rawTypes.forEach((item) => {
    const rawValue = typeof item === 'string' ? item : (item?.value ?? item?.label);
    const value = String(rawValue ?? '').trim();
    const label = typeof item === 'string' ? value : String(item?.label ?? value).trim();

    if (!value) return;

    const dedupeKey = value.toLowerCase();
    if (seen.has(dedupeKey)) return;
    seen.add(dedupeKey);

    normalized.push({ label, value });
  });

  return normalized;
}

export function useVehicleTypes() {
  const tenant = useTenantContext();

  const vehicleTypes = useMemo(() => {
    const configured = normalizeVehicleTypes(tenant?.config?.vehicle?.types);
    return configured.length > 0 ? configured : DEFAULT_VEHICLE_TYPES;
  }, [tenant?.config?.vehicle?.types]);

  const defaultVehicleType = vehicleTypes[0]?.value || '';

  const getVehicleTypeLabel = useMemo(() => {
    const labelMap = new Map(vehicleTypes.map((opt) => [opt.value, opt.label]));
    return (value) => {
      if (!value) return '';
      return labelMap.get(value) || value;
    };
  }, [vehicleTypes]);

  return { vehicleTypes, defaultVehicleType, getVehicleTypeLabel };
}
