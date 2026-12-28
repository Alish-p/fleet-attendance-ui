import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import axios, { endpoints } from 'src/utils/axios';

export const useTenant = (options = {}) =>
  useQuery({
    queryKey: ['tenant'],
    queryFn: async () => {
      const { data } = await axios.get(endpoints.tenant.current);
      return data;
    },
    ...options,
  });

export const useUpdateTenant = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (payload) => {
      const { data } = await axios.put(endpoints.tenant.current, payload);
      return data;
    },
    onSuccess: (data) => {
      qc.setQueryData(['tenant'], data);
    },
  });
};
