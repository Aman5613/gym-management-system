import { useEffect, useState } from 'react';
import { Check, Copy, Users, Wallet } from 'lucide-react';
import { getMyReferrals } from '../../apis/authApi';
import DataTable from '../../components/DataTable';
import theme from '../../theme/theme';
import { formatISTDate } from '../../utils/formatDate';

export default function Referrals() {
  const [referralCode, setReferralCode] = useState('');
  const [wallet, setWallet] = useState({ balance: 0, lockedBalance: 0 });
  const [referrals, setReferrals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    getMyReferrals()
      .then((data) => {
        setReferralCode(data.referralCode || '');
        setWallet(data.wallet || { balance: 0, lockedBalance: 0 });
        setReferrals(data.referrals || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleCopy = async () => {
    if (!referralCode) return;
    try {
      await navigator.clipboard.writeText(referralCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard permission denied
    }
  };

  const columns = [
    { header: 'Name', accessor: 'name' },
    { header: 'Email', accessor: 'email' },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => (
        <span
          className={`${theme.components.badge} capitalize ${
            row.status === 'credited' ? theme.colors.status.success : theme.colors.status.warning
          }`}
        >
          {row.status}
        </span>
      ),
    },
    {
      header: 'Reward',
      accessor: 'rewardAmount',
      render: (row) => `₹${Number(row.rewardAmount || 0).toFixed(2)}`,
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
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Referrals & Wallet</h1>
        <p className="mt-1 text-sm text-slate-500">
          Share your referral code with friends and track your rewards.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className={`${theme.components.card} p-5`}>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Your Referral Code</p>
          <div className="mt-2 flex items-center justify-between gap-2">
            <span className="text-xl font-bold tracking-wider text-indigo-600">
              {referralCode || '---'}
            </span>
            <button type="button" onClick={handleCopy} className={theme.components.buttonSecondary}>
              {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>

        <div className={`${theme.components.card} p-5`}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Wallet Balance</p>
            <Wallet className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            ₹{Number(wallet.balance || 0).toFixed(2)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Locked: ₹{Number(wallet.lockedBalance || 0).toFixed(2)}
          </p>
        </div>

        <div className={`${theme.components.card} p-5`}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Referred Members</p>
            <Users className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">{referrals.length}</p>
          <p className="mt-1 text-xs text-slate-500">Total signups using your code</p>
        </div>
      </div>

      {loading ? (
        <div className={`${theme.components.card} p-8 text-center text-sm text-slate-500`}>
          Loading referrals...
        </div>
      ) : (
        <DataTable
          data={referrals}
          columns={columns}
          pageSize={10}
          searchPlaceholder="Search referred members..."
          exportFileName="my-referrals"
          emptyMessage="You have not referred any members yet."
        />
      )}
    </main>
  );
}
