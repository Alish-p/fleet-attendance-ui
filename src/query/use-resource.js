import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

import axios from 'src/utils/axios';

export const useResourceList = (key, endpoint, params = {}, options = {}) =>
  useQuery({
    queryKey: [key, params],
    queryFn: async () => {
      const { data } = await axios.get(endpoint, { params });
      return data;
    },
    ...options,
  });

export const useResourceItem = (key, endpoint, id, options = {}) =>
  useQuery({
    queryKey: [key, id],
    queryFn: async () => {
      const { data } = await axios.get(`${endpoint}/${id}`);
      return data;
    },
    enabled: Boolean(id),
    ...options,
  });

export const useResourceMutations = (key, endpoint) => {
  const qc = useQueryClient();
  const invalidate = () => qc.invalidateQueries({ queryKey: [key] });

  const createMutation = useMutation({
    mutationFn: async (payload) => {
      const { data } = await axios.post(endpoint, payload);
      return data;
    },
    onSuccess: invalidate,
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, payload }) => {
      const { data } = await axios.put(`${endpoint}/${id}`, payload);
      return data;
    },
    onSuccess: invalidate,
  });

  const removeMutation = useMutation({
    mutationFn: async (id) => {
      const { data } = await axios.delete(`${endpoint}/${id}`);
      return data;
    },
    onSuccess: invalidate,
  });

  return { createMutation, updateMutation, removeMutation, invalidate };
};
