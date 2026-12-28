import { paths } from 'src/routes/paths';

import { Iconify } from 'src/components/iconify';

const icon = (name) => <Iconify icon={name} width={22} />;

export const navData = [
  {
    subheader: 'Overview',
    items: [
      {
        title: 'Dashboard',
        path: paths.dashboard.root,
        icon: icon('solar:chart-square-bold-duotone'),
      },
    ],
  },
  {
    subheader: 'Operations',
    items: [
      {
        title: 'Client Requests',
        path: paths.dashboard.request.root,
        icon: icon('solar:clipboard-list-bold-duotone'),
        resource: 'vehicleRequest',
      },
      {
        title: 'Deployments',
        path: paths.dashboard.deployment.root,
        icon: icon('solar:delivery-bold-duotone'),
        resource: 'deployment',
      },
      {
        title: 'Attendance',
        path: paths.dashboard.attendance.root,
        icon: icon('solar:calendar-mark-bold-duotone'),
        resource: 'attendance',
        children: [
          { title: 'Daily Sheet', path: paths.dashboard.attendance.root },
          { title: 'Monthly Matrix', path: paths.dashboard.attendance.matrix },
        ],
      },
    ],
  },
  {
    subheader: 'Billing',
    items: [
      {
        title: 'Customer Invoices',
        path: paths.dashboard.invoice.root,
        icon: icon('solar:document-text-bold-duotone'),
        resource: 'invoice',
      },
      {
        title: 'Transporter Payments',
        path: paths.dashboard.transporterPayment.root,
        icon: icon('solar:wallet-money-bold-duotone'),
        resource: 'transporterPayment',
      },
      {
        title: 'Advances',
        path: paths.dashboard.advance.root,
        icon: icon('solar:hand-money-bold-duotone'),
        resource: 'transporterAdvance',
      },
      {
        title: 'Contracts',
        path: paths.dashboard.contract.root,
        icon: icon('solar:document-add-bold-duotone'),
        resource: 'contract',
      },
    ],
  },
  {
    subheader: 'Masters',
    items: [
      {
        title: 'Customers',
        path: paths.dashboard.customer.root,
        icon: icon('solar:buildings-2-bold-duotone'),
        resource: 'customer',
      },
      {
        title: 'Transporters',
        path: paths.dashboard.transporter.root,
        icon: icon('solar:users-group-two-rounded-bold-duotone'),
        resource: 'transporter',
      },
      {
        title: 'Vehicles',
        path: paths.dashboard.vehicle.root,
        icon: icon('solar:bus-bold-duotone'),
        resource: 'vehicle',
      },
      {
        title: 'Drivers',
        path: paths.dashboard.driver.root,
        icon: icon('solar:user-id-bold-duotone'),
        resource: 'driver',
      },
    ],
  },
  {
    subheader: 'Admin',
    items: [
      {
        title: 'Users',
        path: paths.dashboard.user.root,
        icon: icon('solar:shield-user-bold-duotone'),
        resource: 'user',
      },
      {
        title: 'Settings',
        path: paths.dashboard.settings.root,
        icon: icon('solar:settings-bold-duotone'),
        resource: 'tenant',
      },
    ],
  },
];
