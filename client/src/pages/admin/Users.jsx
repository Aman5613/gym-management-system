import { useCallback, useEffect, useState } from 'react';
import { UserPlus, Users as UsersIcon } from 'lucide-react';
import {
  assignTrainer,
  createUser,
  getTrainers,
  getUsers,
  toggleUserStatus,
} from '../../apis/userApi';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import theme from '../../theme/theme';
import { formatISTDate } from '../../utils/formatDate';

const ROLE_TABS = [
  { label: 'All', value: '' },
  { label: 'Members', value: 'member' },
  { label: 'Trainers', value: 'trainer' },
  { label: 'Staff', value: 'staff' },
];

const SUB_BADGE_MAP = {
  active: theme.colors.status.success,
  expired: theme.colors.status.danger,
  frozen: theme.colors.status.warning,
  none: 'bg-slate-100 text-slate-600 border border-slate-200',
};

const INITIAL_FORM = {
  name: '',
  email: '',
  phone: '',
  password: '',
  role: 'member',
  assignedTrainer: '',
};

export default function Users() {
  const [roleFilter, setRoleFilter] = useState('');
  const [users, setUsers] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = roleFilter ? { role: roleFilter } : {};
      const [usersRes, trainersRes] = await Promise.all([getUsers(params), getTrainers()]);
      setUsers(usersRes.users || []);
      setTrainers(trainersRes.trainers || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, [roleFilter]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleToggleStatus = async (userId) => {
    setBusyId(userId);
    setError('');
    try {
      const res = await toggleUserStatus(userId);
      setUsers((prev) =>
        prev.map((u) => (u._id === userId ? { ...u, status: res.user.status } : u))
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status');
    } finally {
      setBusyId('');
    }
  };

  const handleAssignTrainer = async (memberId, trainerId) => {
    setBusyId(memberId);
    setError('');
    try {
      const res = await assignTrainer(memberId, trainerId || null);
      setUsers((prev) =>
        prev.map((u) =>
          u._id === memberId ? { ...u, assignedTrainer: res.user.assignedTrainer } : u
        )
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to assign trainer');
    } finally {
      setBusyId('');
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        assignedTrainer: form.role === 'member' && form.assignedTrainer ? form.assignedTrainer : undefined,
      };
      await createUser(payload);
      setIsAddOpen(false);
      setForm(INITIAL_FORM);
      await fetchData();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create user');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { header: 'Name', accessor: 'name' },
    { header: 'Email', accessor: 'email' },
    { header: 'Phone', accessor: 'phone', render: (row) => row.phone || '—' },
    {
      header: 'Role',
      accessor: 'role',
      render: (row) => (
        <span className={`${theme.components.badge} capitalize ${theme.colors.status.info}`}>
          {row.role}
        </span>
      ),
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => (
        <span
          className={`${theme.components.badge} capitalize ${
            row.status === 'active' ? theme.colors.status.success : theme.colors.status.danger
          }`}
        >
          {row.status}
        </span>
      ),
    },
    {
      header: 'Subscription',
      accessor: 'subscriptionStatus',
      exportValue: (row) => {
        if (row.role !== 'member') return 'N/A';
        const status = row.subscriptionStatus || 'none';
        return row.activePackageName ? `${row.activePackageName} (${status})` : status;
      },
      render: (row) => {
        if (row.role !== 'member') return <span className="text-slate-400">N/A</span>;
        const subStatus = row.subscriptionStatus || 'none';
        return (
          <div className="flex flex-col">
            {row.activePackageName && (
              <span className="mb-0.5 text-xs font-semibold text-slate-800">
                {row.activePackageName}
              </span>
            )}
            <span
              className={`${theme.components.badge} w-fit capitalize ${
                SUB_BADGE_MAP[subStatus] || SUB_BADGE_MAP.none
              }`}
            >
              {subStatus}
            </span>
            {row.subscriptionEndDate && (
              <span className="mt-0.5 text-xs text-slate-500">
                Ends {formatISTDate(row.subscriptionEndDate)}
              </span>
            )}
          </div>
        );
      },
    },
    {
      header: 'Assigned Trainer',
      accessor: 'assignedTrainer.name',
      exportValue: (row) =>
        row.role === 'member' ? row.assignedTrainer?.name || 'Unassigned' : 'N/A',
      render: (row) => {
        if (row.role !== 'member') return <span className="text-slate-400">N/A</span>;
        return (
          <select
            value={row.assignedTrainer?._id || ''}
            disabled={busyId === row._id}
            onChange={(e) => handleAssignTrainer(row._id, e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="">Unassigned</option>
            {trainers.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name}
              </option>
            ))}
          </select>
        );
      },
    },
    {
      header: 'Joined',
      accessor: 'createdAt',
      exportValue: (row) => (row.createdAt ? formatISTDate(row.createdAt) : ''),
      render: (row) => formatISTDate(row.createdAt),
    },
    {
      header: 'Actions',
      searchable: false,
      exportable: false,
      render: (row) => (
        <button
          type="button"
          disabled={busyId === row._id}
          onClick={() => handleToggleStatus(row._id)}
          className={
            row.status === 'active'
              ? 'rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-700 transition hover:bg-rose-100 disabled:opacity-50'
              : 'rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100 disabled:opacity-50'
          }
        >
          {row.status === 'active' ? 'Deactivate' : 'Activate'}
        </button>
      ),
    },
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <UsersIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">User Management</h1>
            <p className="text-sm text-slate-500">
              Manage members, trainers, and staff accounts.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError('');
            setForm(INITIAL_FORM);
            setIsAddOpen(true);
          }}
          className={theme.components.buttonPrimary}
        >
          <UserPlus className="h-4 w-4" />
          Add User
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {ROLE_TABS.map((tab) => {
          const active = roleFilter === tab.value;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => setRoleFilter(tab.value)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className={`${theme.components.card} p-8 text-center text-sm text-slate-500`}>
          Loading users...
        </div>
      ) : (
        <DataTable
          data={users}
          columns={columns}
          pageSize={10}
          searchPlaceholder="Search by name, email, or phone..."
          exportFileName={`users-${roleFilter || 'all'}`}
          emptyMessage="No users found."
        />
      )}

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Onboard New User">
        <form onSubmit={handleCreateUser} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Full Name</label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={theme.components.input}
              placeholder="Jane Doe"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className={theme.components.input}
                placeholder="jane@example.com"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Phone</label>
              <input
                type="text"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={theme.components.input}
                placeholder="+91 98765 43210"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className={theme.components.input}
              >
                <option value="member">Member</option>
                <option value="trainer">Trainer</option>
                <option value="staff">Staff</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className={theme.components.input}
                placeholder="Min 6 characters"
              />
            </div>
          </div>

          {form.role === 'member' && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Assign Trainer (Optional)
              </label>
              <select
                value={form.assignedTrainer}
                onChange={(e) => setForm({ ...form, assignedTrainer: e.target.value })}
                className={theme.components.input}
              >
                <option value="">Unassigned</option>
                {trainers.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name} ({t.email})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              className={theme.components.buttonSecondary}
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={theme.components.buttonPrimary}>
              {submitting ? 'Creating...' : 'Create User'}
            </button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
