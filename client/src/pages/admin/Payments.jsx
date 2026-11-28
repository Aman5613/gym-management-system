import { useCallback, useEffect, useState } from 'react';
import { Check, Eye, QrCode, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import {
  approvePayment,
  confirmAdminWalkin,
  createAdminWalkin,
  getAdminPayments,
  rejectPayment,
} from '../../apis/checkoutApi';
import { getPackages } from '../../apis/packageApi';
import { getUsers } from '../../apis/userApi';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import theme from '../../theme/theme';
import { formatISTDateTime } from '../../utils/formatDate';

const STATUS_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'pending_verification', label: 'Pending Verification' },
  { value: 'success', label: 'Success' },
  { value: 'rejected', label: 'Rejected' },
];

const formatCurrency = (val) => `₹${Number(val || 0).toFixed(2)}`;

const getStatusBadgeClass = (status) => {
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

export default function Payments() {
  const [statusFilter, setStatusFilter] = useState('all');
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [actionLoadingId, setActionLoadingId] = useState(null);

  // Screenshot Preview Modal
  const [proofModalPayment, setProofModalPayment] = useState(null);

  // Reject Reason Modal
  const [rejectModalPayment, setRejectModalPayment] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  // Walk-in Desktop QR Modal
  const [walkinOpen, setWalkinOpen] = useState(false);
  const [members, setMembers] = useState([]);
  const [packages, setPackages] = useState([]);
  const [walkinForm, setWalkinForm] = useState({
    userId: '',
    packageId: '',
    couponCode: '',
    useWallet: false,
  });
  const [walkinSession, setWalkinSession] = useState(null);
  const [walkinLoading, setWalkinLoading] = useState(false);
  const [walkinError, setWalkinError] = useState('');

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAdminPayments(statusFilter);
      setPayments(data.payments || data.data || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load payments.',
      });
    } finally {
      setLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const handleApprove = async (payment) => {
    setActionLoadingId(payment._id);
    setFeedback({ type: '', message: '' });
    try {
      const res = await approvePayment(payment._id);
      setFeedback({ type: 'success', message: res.message || 'Payment approved and package activated.' });
      await loadPayments();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to approve payment.',
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectModalPayment) return;

    setActionLoadingId(rejectModalPayment._id);
    setFeedback({ type: '', message: '' });
    try {
      const res = await rejectPayment(rejectModalPayment._id, rejectReason.trim());
      setFeedback({ type: 'success', message: res.message || 'Payment rejected.' });
      setRejectModalPayment(null);
      setRejectReason('');
      await loadPayments();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to reject payment.',
      });
    } finally {
      setActionLoadingId(null);
    }
  };

  const openWalkinModal = async () => {
    setWalkinOpen(true);
    setWalkinSession(null);
    setWalkinError('');
    setWalkinForm({ userId: '', packageId: '', couponCode: '', useWallet: false });

    try {
      const [usersRes, pkgsRes] = await Promise.all([
        getUsers({ role: 'member' }),
        getPackages(true),
      ]);
      setMembers(usersRes.users || []);
      setPackages(pkgsRes.packages || []);
    } catch (err) {
      setWalkinError(err.response?.data?.message || 'Failed to load members or packages.');
    }
  };

  const handleCreateWalkinQR = async (e) => {
    e.preventDefault();
    setWalkinError('');

    if (!walkinForm.userId || !walkinForm.packageId) {
      setWalkinError('Please select both a member and a package.');
      return;
    }

    setWalkinLoading(true);
    try {
      const data = await createAdminWalkin({
        userId: walkinForm.userId,
        packageId: walkinForm.packageId,
        couponCode: walkinForm.couponCode.trim() || undefined,
        useWallet: walkinForm.useWallet,
      });
      const payment = data.payment || data;
      if (payment?.status === 'success' || data.activated) {
        setFeedback({
          type: 'success',
          message: data.message || 'Walk-in package activated immediately!',
        });
        setWalkinOpen(false);
        await loadPayments();
      } else {
        setWalkinSession({
          paymentId: payment?._id || payment?.id,
          upiLink: data.upiLink || payment?.upiLink || '',
          finalPaid: payment?.finalPaid ?? data.finalPaid ?? 0,
        });
      }
    } catch (err) {
      setWalkinError(err.response?.data?.message || 'Failed to generate walk-in QR.');
    } finally {
      setWalkinLoading(false);
    }
  };

  const handleConfirmWalkin = async () => {
    if (!walkinSession?.paymentId) return;
    setWalkinLoading(true);
    setWalkinError('');
    try {
      const res = await confirmAdminWalkin(walkinSession.paymentId);
      setFeedback({
        type: 'success',
        message: res.message || 'Walk-in payment confirmed and membership activated!',
      });
      setWalkinOpen(false);
      setWalkinSession(null);
      await loadPayments();
    } catch (err) {
      setWalkinError(err.response?.data?.message || 'Failed to confirm walk-in payment.');
    } finally {
      setWalkinLoading(false);
    }
  };

  const columns = [
    {
      header: 'Date',
      accessor: 'createdAt',
      exportValue: (row) => (row.createdAt ? formatISTDateTime(row.createdAt) : ''),
      render: (row) => formatISTDateTime(row.createdAt),
    },
    {
      header: 'Member',
      accessor: 'userId.name',
      exportValue: (row) => row.userId?.name || row.userId?.email || '—',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.userId?.name || '—'}</p>
          <p className="text-xs text-slate-500">{row.userId?.email || ''}</p>
        </div>
      ),
    },
    {
      header: 'Package',
      accessor: 'packageId.name',
      exportValue: (row) => row.packageId?.name || '—',
      render: (row) => row.packageId?.name || '—',
    },
    {
      header: 'Amount',
      accessor: 'finalPaid',
      render: (row) => (
        <div>
          <p className="font-semibold text-slate-900">{formatCurrency(row.finalPaid)}</p>
          {Number(row.walletUsed || 0) > 0 && (
            <p className="text-xs text-indigo-600">Wallet: {formatCurrency(row.walletUsed)}</p>
          )}
        </div>
      ),
    },
    {
      header: 'UTR',
      accessor: 'utrNumber',
      render: (row) => <span className="font-mono text-xs">{row.utrNumber || '—'}</span>,
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (row) => (
        <span className={`${theme.components.badge} ${getStatusBadgeClass(row.status)}`}>
          {String(row.status || '').replace(/_/g, ' ')}
        </span>
      ),
    },
    {
      header: 'Actions',
      exportable: false,
      searchable: false,
      render: (row) => {
        const screenshot = row.screenshotUrl || row.screenshot;
        const isPending = row.status === 'pending_verification';
        const isBusy = actionLoadingId === row._id;

        return (
          <div className="flex items-center gap-2">
            {screenshot && (
              <button
                type="button"
                onClick={() => setProofModalPayment(row)}
                className={theme.components.buttonSecondary}
                title="View Screenshot"
              >
                <Eye className="h-4 w-4" />
                Proof
              </button>
            )}
            {isPending && (
              <>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => handleApprove(row)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Check className="h-3.5 w-3.5" />
                  Approve
                </button>
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={() => {
                    setRejectModalPayment(row);
                    setRejectReason('');
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-rose-700 disabled:opacity-50"
                >
                  <X className="h-3.5 w-3.5" />
                  Reject
                </button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Payments & Walk-in QR</h1>
          <p className="mt-1 text-sm text-slate-500">
            Verify member UPI proofs or generate instant walk-in QR codes at the desk.
          </p>
        </div>

        <button
          type="button"
          onClick={openWalkinModal}
          className={theme.components.buttonPrimary}
        >
          <QrCode className="h-4 w-4" />
          Walk-in Desktop QR
        </button>
      </div>

      {feedback.message && (
        <div
          className={`rounded-lg px-4 py-3 text-sm ${
            feedback.type === 'error' ? theme.colors.status.danger : theme.colors.status.success
          }`}
        >
          {feedback.message}
        </div>
      )}

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((filter) => (
          <button
            key={filter.value}
            type="button"
            onClick={() => setStatusFilter(filter.value)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium transition ${
              statusFilter === filter.value
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className={`${theme.components.card} p-8 text-center text-sm text-slate-500`}>
          Loading payments...
        </div>
      ) : (
        <DataTable
          data={payments}
          columns={columns}
          pageSize={10}
          searchPlaceholder="Search by member, package, or UTR..."
          exportFileName="admin-payments"
          emptyMessage="No payments found for this filter."
        />
      )}

      {/* Screenshot Proof Modal */}
      <Modal
        isOpen={Boolean(proofModalPayment)}
        onClose={() => setProofModalPayment(null)}
        title="Payment Proof"
        maxWidth="max-w-lg"
      >
        {proofModalPayment && (
          <div className="space-y-4">
            <div className="rounded-lg bg-slate-50 p-3 text-sm">
              <p>
                <span className="font-medium text-slate-500">Member:</span>{' '}
                <span className="font-semibold text-slate-900">
                  {proofModalPayment.userId?.name || '—'}
                </span>
              </p>
              <p>
                <span className="font-medium text-slate-500">UTR Number:</span>{' '}
                <span className="font-mono font-semibold text-slate-900">
                  {proofModalPayment.utrNumber || '—'}
                </span>
              </p>
              <p>
                <span className="font-medium text-slate-500">Amount Paid:</span>{' '}
                <span className="font-semibold text-slate-900">
                  {formatCurrency(proofModalPayment.finalPaid)}
                </span>
              </p>
            </div>

            <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-100">
              <img
                src={proofModalPayment.screenshotUrl || proofModalPayment.screenshot}
                alt="Payment screenshot"
                className="max-h-96 w-full object-contain"
              />
            </div>
          </div>
        )}
      </Modal>

      {/* Reject Reason Modal */}
      <Modal
        isOpen={Boolean(rejectModalPayment)}
        onClose={() => setRejectModalPayment(null)}
        title="Reject Payment"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-slate-500">
              Rejection Reason
            </label>
            <textarea
              rows={3}
              required
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. UTR not found in bank statement"
              className={theme.components.input}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectModalPayment(null)}
              className={theme.components.buttonSecondary}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={Boolean(actionLoadingId)}
              className={theme.components.buttonDanger}
            >
              Confirm Reject
            </button>
          </div>
        </form>
      </Modal>

      {/* Walk-in Desktop QR Modal */}
      <Modal
        isOpen={walkinOpen}
        onClose={() => !walkinLoading && setWalkinOpen(false)}
        title="Walk-in Desktop QR"
        maxWidth="max-w-lg"
      >
        {walkinError && (
          <div className={`mb-4 rounded-lg px-3 py-2.5 text-sm ${theme.colors.status.danger}`}>
            {walkinError}
          </div>
        )}

        {!walkinSession ? (
          <form onSubmit={handleCreateWalkinQR} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-slate-500">
                Select Member
              </label>
              <select
                required
                value={walkinForm.userId}
                onChange={(e) => setWalkinForm((f) => ({ ...f, userId: e.target.value }))}
                className={theme.components.input}
              >
                <option value="">-- Choose Member --</option>
                {members.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.name} ({m.email})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-slate-500">
                Select Package
              </label>
              <select
                required
                value={walkinForm.packageId}
                onChange={(e) => setWalkinForm((f) => ({ ...f, packageId: e.target.value }))}
                className={theme.components.input}
              >
                <option value="">-- Choose Package --</option>
                {packages.map((pkg) => (
                  <option key={pkg._id} value={pkg._id}>
                    {pkg.name} — {formatCurrency(pkg.price)} ({pkg.durationDays} days)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-slate-500">
                Coupon Code (Optional)
              </label>
              <input
                type="text"
                value={walkinForm.couponCode}
                onChange={(e) => setWalkinForm((f) => ({ ...f, couponCode: e.target.value }))}
                placeholder="Enter coupon code"
                className={theme.components.input}
              />
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <input
                type="checkbox"
                checked={walkinForm.useWallet}
                onChange={(e) => setWalkinForm((f) => ({ ...f, useWallet: e.target.checked }))}
                className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm font-medium text-slate-800">
                Apply Member&apos;s Available Wallet Balance
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setWalkinOpen(false)}
                disabled={walkinLoading}
                className={theme.components.buttonSecondary}
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={walkinLoading}
                className={theme.components.buttonPrimary}
              >
                {walkinLoading ? 'Generating...' : 'Generate UPI QR'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4 text-center">
            <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-5">
              <p className="mb-3 text-sm font-semibold text-slate-800">
                Ask Member to Scan & Pay {formatCurrency(walkinSession.finalPaid)}
              </p>
              {walkinSession.upiLink ? (
                <div className="rounded-lg bg-white p-3 shadow-xs">
                  <QRCodeSVG value={walkinSession.upiLink} size={200} />
                </div>
              ) : (
                <p className="py-6 text-sm text-rose-600">UPI link unavailable.</p>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setWalkinSession(null)}
                disabled={walkinLoading}
                className={theme.components.buttonSecondary}
              >
                Back
              </button>
              <button
                type="button"
                onClick={handleConfirmWalkin}
                disabled={walkinLoading}
                className={theme.components.buttonPrimary}
              >
                {walkinLoading ? 'Confirming...' : 'Confirm Payment & Activate'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </main>
  );
}
