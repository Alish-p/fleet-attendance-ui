import axios from 'axios';

import { CONFIG } from 'src/config-global';

const axiosInstance = axios.create({ baseURL: CONFIG.site.serverUrl });

axiosInstance.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject((error.response && error.response.data) || 'Something went wrong!')
);

export default axiosInstance;

export const endpoints = {
  auth: {
    me: '/api/account/my-account',
    signIn: '/api/account/login',
    signUp: '/api/account/register',
    changePassword: '/api/account/change-password',
    switchTenant: '/api/account/switch-tenant',
  },
  tenant: {
    current: '/api/tenants/current',
  },
  dashboard: '/api/dashboard/overview',
  customers: '/api/customers',
  transporters: '/api/transporters',
  vehicles: '/api/vehicles',
  fastag: '/api/fastag',
  drivers: '/api/drivers',
  contracts: '/api/contracts',
  requests: '/api/vehicle-requests',
  deployments: '/api/deployments',
  attendance: '/api/attendance',
  advances: '/api/transporter-advances',
  invoices: '/api/invoices',
  transporterPayments: '/api/transporter-payments',
  users: '/api/users',
};
