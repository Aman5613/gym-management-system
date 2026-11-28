import { useEffect, useState } from 'react';
import { Info, Lock, Receipt, Wallet as WalletIcon } from 'lucide-react';
import { getMyPayments, getMyWalletTransactions } from '../../apis/checkoutApi';
import DataTable from '../../components/DataTable';
import { useAuth } from '../../context/AuthContext';
import theme from '../../theme/theme';

const formatCurrency = (val) => `₹${Number(val || 0).toFixed(2)}`;

const getPaymentStatusClass = (status) => {
  switch (status) {
    case 'success':
      return theme.colors.status.success;
    case 'pending_verification':
      return theme.colors.status.warning;
    case 'rejected':
      return theme.colors.status.danger;
    default:
      return theme.colors.status.info;
  }
};

export default function Wallet() {
  const { wallet } = useAuth();
  const [activeTab, setActiveTab] = useState('transactions');
  const [transactions, setTransactions] = useState([]);
  const [payments, setPayments] = useState([]);
  const [walletSummary, setWalletSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    Promise.all([getMyWalletTransactions(), getMyPayments()])
      .then(([txRes, payRes]) => {
        if (!mounted) return;
        setTransactions(txRes.transactions || txRes.data || []);
        if (txRes.wallet) setWalletSummary(txRes.wallet);
        setPayments(payRes.payments || payRes.data || []);
      })
      .catch((err) => {
        if (!mounted) return;
        setError(err.response?.data?.message || 'Failed to load wallet and payment history.');
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, []);

  const displayWallet = walletSummary || wallet || { balance: 0, lockedBalance: 0 };

  const transactionColumns = [
    {
      header: 'Date',
      accessor: 'createdAt',
      exportValue: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleString() : ''),
      render: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleString() : '—'),
    },
    {
      header: 'Type',
      accessor: 'type',
      render: (row) => {
        const isCredit = String(row.type || '').toUpperCase() === 'CREDIT';
        return (
          <span
            className={`${theme.components.badge} ${
              isCredit ? theme.colors.status.success : theme.colors.status.danger
            }`}
          >
            {String(row.type || '').toUpperCase()}
          </span>
        );
      },
    },
    {
      header: 'Amount',
      accessor: 'amount',
      render: (row) => {
        const isCredit = String(row.type || '').toUpperCase() === 'CREDIT';
        return (
          <span className={`font-semibold ${isCredit ? 'text-emerald-600' : 'text-rose-600'}`}>
            {isCredit ? '+' : '-'}
            {formatCurrency(row.amount)}
          </span>
        );
      },
    },
    {
      header: 'Description',
      accessor: 'description',
      render: (row) => row.description || row.reason || '—',
    },
  ];

  const paymentColumns = [
    {
      header: 'Date',
      accessor: 'createdAt',
      exportValue: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleString() : ''),
      render: (row) => (row.createdAt ? new Date(row.createdAt).toLocaleString() : '—'),
    },
    {
      header: 'Package',
      accessor: 'packageId.name',
      exportValue: (row) => row.packageId?.name || row.packageName || '—',
      render: (row) => row.packageId?.name || row.packageName || '—',
    },
    {
      header: 'UTR Number',
      accessor: 'utrNumber',
      render: (row) => row.utrNumber || '—',
    },
    {
      header: 'Final Paid',
      accessor: 'finalPaid',
      render: (row) => formatCurrency(row.finalPaid),
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => (
        <span className={`${theme.components.badge} ${getPaymentStatusClass(row.status)}`}>
          {String(row.status || '').replace(/_/g, ' ')}
        </span>
      ),
    },
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Wallet & Payments</h1>
        <p className="mt-1 text-sm text-slate-500">
          View your wallet ledger, locked balance in pending orders, and package payment history.
        </p>
      </div>

      {error && (
        <div className={`rounded-lg px-4 py-3 text-sm ${theme.colors.status.danger}`}>{error}</div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className={`${theme.components.card} p-5`}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Available Balance
            </p>
            <WalletIcon className="h-4 w-4 text-indigo-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(displayWallet.balance)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Ready to use on package checkouts</p>
        </div>

        <div className={`${theme.components.card} p-5`}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              Locked Balance
            </p>
            <Lock className="h-4 w-4 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-slate-900">
            {formatCurrency(displayWallet.lockedBalance)}
          </p>
          <p className="mt-1 text-xs text-slate-500">Reserved in pending verification orders</p>
        </div>

        <div className={`${theme.components.card} flex items-start gap-3 bg-indigo-50/40 p-5`}>
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-indigo-600" />
          <div>
            <p className="text-sm font-semibold text-slate-900">Wallet Policy</p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Wallet balance is strictly for gym package purchases and cannot be withdrawn or transferred.
            </p>
          </div>
        </div>
      </div>

      <div className="flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('transactions')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            activeTab === 'transactions'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <WalletIcon className="h-4 w-4" />
          Wallet Transactions
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          className={`inline-flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-medium transition ${
            activeTab === 'payments'
              ? 'border-indigo-600 text-indigo-600'
              : 'border-transparent text-slate-500 hover:text-slate-700'
          }`}
        >
          <Receipt className="h-4 w-4" />
          My Payments
        </button>
      </div>

      {loading ? (
        <div className={`${theme.components.card} p-8 text-center text-sm text-slate-500`}>
          Loading records...
        </div>
      ) : activeTab === 'transactions' ? (
        <DataTable
          data={transactions}
          columns={transactionColumns}
          pageSize={10}
          searchPlaceholder="Search transactions..."
          exportFileName="wallet-transactions"
          emptyMessage="No wallet transactions found."
        />
      ) : (
        <DataTable
          data={payments}
          columns={paymentColumns}
          pageSize={10}
          searchPlaceholder="Search payments by UTR or package..."
          exportFileName="my-payments"
          emptyMessage="No payments found."
        />
      )}
    </main>
  );
}
