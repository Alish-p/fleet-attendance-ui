import { useMemo } from 'react';

import { endpoints } from 'src/utils/axios';

import { Label } from 'src/components/label';
import { CrudMasterView } from 'src/components/crud-master-view';

const ROLE_OPTIONS = [
  { value: 'admin', label: 'Admin' },
  { value: 'manager', label: 'Manager' },
  { value: 'dispatcher', label: 'Dispatcher' },
  { value: 'accountant', label: 'Accountant' },
  { value: 'viewer', label: 'Viewer' },
];

const INITIAL_VALUES = {
  name: '',
  email: '',
  mobile: '',
  password: '',
  role: 'dispatcher',
  designation: '',
};

export function UserListView() {
  const columns = useMemo(
    () => [
      { id: 'name', label: 'Name' },
      { id: 'email', label: 'Email' },
      { id: 'mobile', label: 'Mobile' },
      { id: 'designation', label: 'Designation' },
      { id: 'role', label: 'Role', render: (row) => <Label variant="soft">{row.role}</Label> },
      {
        id: 'status',
        label: 'Status',
        render: (row) => (
          <Label color={row.status === 'active' ? 'success' : 'default'}>{row.status}</Label>
        ),
      },
    ],
    []
  );

  const fields = useMemo(
    () => [
      { name: 'name', label: 'Full Name', required: true },
      { name: 'email', label: 'Email', required: true },
      { name: 'mobile', label: 'Mobile', required: true },
      { name: 'password', label: 'Password (new users)', showWhen: (v) => !v._id },
      { name: 'role', label: 'Role', type: 'select', options: ROLE_OPTIONS, required: true },
      { name: 'designation', label: 'Designation' },
    ],
    []
  );

  return (
    <CrudMasterView
      title="Users"
      queryKey="users"
      endpoint={endpoints.users}
      columns={columns}
      fields={fields}
      initialValues={INITIAL_VALUES}
      searchPlaceholder="Search users..."
    />
  );
}
