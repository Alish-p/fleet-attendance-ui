import { paths } from 'src/routes/paths';

import packageJson from '../package.json';

export const CONFIG = {
  site: {
    name: 'FleetAttend',
    serverUrl: import.meta.env.VITE_SERVER_URL ?? 'http://localhost:5002',
    assetURL: import.meta.env.VITE_ASSET_URL ?? '',
    basePath: import.meta.env.VITE_BASE_PATH ?? '',
    version: packageJson.version,
  },
  auth: {
    method: 'jwt',
    skip: false,
    redirectPath: paths.dashboard.root,
  },
};
