import { useQuery } from '@tanstack/react-query';

import axios, { endpoints } from 'src/utils/axios';

const QUERY_KEY = 'fastag';

const getVehicleFastag = async (vehicleNo) => {
  const { data } = await axios.get(`${endpoints.fastag}/${encodeURIComponent(vehicleNo)}`);
  return data;
};

export function useVehicleFastag(vehicleNo, options = {}) {
  return useQuery({
    queryKey: [QUERY_KEY, vehicleNo],
    queryFn: () => getVehicleFastag(vehicleNo),
    enabled: Boolean(vehicleNo) && (options.enabled ?? true),
    staleTime: 2 * 60 * 1000,
    retry: false,
    ...options,
  });
}
