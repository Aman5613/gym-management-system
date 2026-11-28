import { useEffect, useState } from 'react';
import { Dumbbell } from 'lucide-react';
import { getMyMembers } from '../../apis/userApi';
import DataTable from '../../components/DataTable';
import theme from '../../theme/theme';

const SUB_BADGE_MAP = {
  active: theme.colors.status.success,
  expired: theme.colors.status.danger,
  frozen: theme.colors.status.warning,
  none: 'bg-slate-100 text-slate-600 border border-slate-200',
};

export default function MyMembers() {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getMyMembers()
      .then((res) => setMembers(res.members || []))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load assigned members'))
      .finally(() => setLoading(false));
  }, []);

  const columns = [
    { header: 'Name', accessor: 'name' },
    { header: 'Email', accessor: 'email' },
    { header: 'Phone', accessor: 'phone', render: (row) => row.phone || '—' },
    {
      header: 'Account Status',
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
          <span
            className={`${theme.components.badge} capitalize ${
              SUB_BADGE_MAP[subStatus] || SUB_BADGE_MAP.none
            }`}
          >
            {subStatus}
          </span>
        );
      },
    },
    {
      header: 'Subscription Ends',
      accessor: 'subscriptionEndDate',
      exportValue: (row) =>
        row.subscriptionEndDate ? new Date(row.subscriptionEndDate).toLocaleDateString() : '—',
      render: (row) =>
        row.subscriptionEndDate ? new Date(row.subscriptionEndDate).toLocaleDateString() : '—',
    },
    {
      header: 'Joined',
      accessor: 'createdAt',
      exportValue: (row) => new Date(row.createdAt).toLocaleDateString(),
      render: (row) => new Date(row.createdAt).toLocaleDateString(),
    },
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <Dumbbell className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">My Assigned Members</h1>
          <p className="text-sm text-slate-500">
            Track members assigned to you and their membership status.
          </p>
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className={`${theme.components.card} p-8 text-center text-sm text-slate-500`}>
          Loading your members...
        </div>
      ) : (
        <DataTable
          data={members}
          columns={columns}
          pageSize={10}
          searchPlaceholder="Search assigned members..."
          exportFileName="my-members"
          emptyMessage="No members are currently assigned to you."
        />
      )}
    </main>
  );
}
