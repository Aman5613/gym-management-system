import { useCallback, useEffect, useState } from 'react';
import { UserPlus, Users } from 'lucide-react';
import { assignTrainer, createUser, getTrainers, getUsers } from '../../apis/userApi';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import theme from '../../theme/theme';
import { formatISTDate } from '../../utils/formatDate';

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
  assignedTrainer: '',
};

export default function Members() {
  const [members, setMembers] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [busyId, setBusyId] = useState('');

  const fetchMembers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [usersRes, trainersRes] = await Promise.all([
        getUsers({ role: 'member' }),
        getTrainers(),
      ]);
      setMembers(usersRes.users || []);
      setTrainers(trainersRes.trainers || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load members');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMembers();
  }, [fetchMembers]);

  const handleAssignTrainer = async (memberId, trainerId) => {
    setBusyId(memberId);
    setError('');
    try {
      const res = await assignTrainer(memberId, trainerId || null);
      setMembers((prev) =>
        prev.map((m) =>
          m._id === memberId ? { ...m, assignedTrainer: res.user.assignedTrainer } : m
        )
      );
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to assign trainer');
    } finally {
      setBusyId('');
    }
  };

  const handleOnboard = async (e) => {
    e.preventDefault();
    setFormError('');
    setSubmitting(true);
    try {
      await createUser({
        ...form,
        role: 'member',
        assignedTrainer: form.assignedTrainer || undefined,
      });
      setIsAddOpen(false);
      setForm(INITIAL_FORM);
      await fetchMembers();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to onboard member');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    { header: 'Name', accessor: 'name' },
    { header: 'Email', accessor: 'email' },
    { header: 'Phone', accessor: 'phone', render: (row) => row.phone || '—' },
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
      exportValue: (row) => row.subscriptionStatus || 'none',
      render: (row) => {
        const subStatus = row.subscriptionStatus || 'none';
        return (
          <div className="flex flex-col">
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
      exportValue: (row) => row.assignedTrainer?.name || 'Unassigned',
      render: (row) => (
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
      ),
    },
    {
      header: 'Joined',
      accessor: 'createdAt',
      exportValue: (row) => (row.createdAt ? formatISTDate(row.createdAt) : ''),
      render: (row) => formatISTDate(row.createdAt),
    },
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Members</h1>
            <p className="text-sm text-slate-500">
              Onboard new gym members and assign personal trainers.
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
          Onboard Member
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className={`${theme.components.card} p-8 text-center text-sm text-slate-500`}>
          Loading members...
        </div>
      ) : (
        <DataTable
          data={members}
          columns={columns}
          pageSize={10}
          searchPlaceholder="Search members..."
          exportFileName="members"
          emptyMessage="No members found."
        />
      )}

      <Modal isOpen={isAddOpen} onClose={() => setIsAddOpen(false)} title="Onboard New Member">
        <form onSubmit={handleOnboard} className="space-y-4">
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
              placeholder="John Doe"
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
                placeholder="john@example.com"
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

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              className={theme.components.buttonSecondary}
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={theme.components.buttonPrimary}>
              {submitting ? 'Onboarding...' : 'Onboard Member'}
            </button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
