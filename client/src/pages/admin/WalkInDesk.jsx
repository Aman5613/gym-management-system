import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, QrCode, RefreshCw, UserCheck, UserPlus } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { confirmAdminWalkin, createAdminWalkin } from '../../apis/checkoutApi';
import { validateCoupon } from '../../apis/couponApi';
import { getPackages } from '../../apis/packageApi';
import { createUser, getUsers } from '../../apis/userApi';
import theme from '../../theme/theme';

const formatCurrency = (val) =>
  `₹${Number(val || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const INITIAL_NEW_MEMBER = {
  name: '',
  email: '',
  phone: '',
  password: '',
};

export default function WalkInDesk() {
  const [mode, setMode] = useState('new'); // 'new' | 'existing'
  const [members, setMembers] = useState([]);
  const [packages, setPackages] = useState([]);
  const [loadingData, setLoadingData] = useState(true);

  const [newMember, setNewMember] = useState(INITIAL_NEW_MEMBER);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [packageId, setPackageId] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponInfo, setCouponInfo] = useState(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [useWallet, setUseWallet] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [walkinSession, setWalkinSession] = useState(null);

  const loadInitialData = useCallback(async () => {
    setLoadingData(true);
    setError('');
    try {
      const [usersRes, pkgsRes] = await Promise.all([
        getUsers({ role: 'member' }),
        getPackages(true),
      ]);
      setMembers(usersRes.users || []);
      setPackages(pkgsRes.packages || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load members or packages.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setError('');
    setSuccessMsg('');
    setWalkinSession(null);
  };

  const resetForm = () => {
    setNewMember(INITIAL_NEW_MEMBER);
    setSelectedUserId('');
    setPackageId('');
    setCouponCode('');
    setCouponInfo(null);
    setUseWallet(false);
    setWalkinSession(null);
  };

  const handleApplyCoupon = async () => {
    setError('');
    setCouponInfo(null);
    if (!packageId) {
      setError('Please select a package before applying a coupon.');
      return;
    }
    if (!couponCode.trim()) {
      setError('Please enter a coupon code.');
      return;
    }
    setCheckingCoupon(true);
    try {
      const res = await validateCoupon({ code: couponCode.trim(), packageId });
      setCouponInfo(res);
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid coupon code.');
    } finally {
      setCheckingCoupon(false);
    }
  };

  const handleGenerateWalkin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (!packageId) {
      setError('Please select a membership package.');
      return;
    }

    if (mode === 'existing' && !selectedUserId) {
      setError('Please select an existing member.');
      return;
    }

    if (mode === 'new' && (!newMember.name.trim() || !newMember.email.trim())) {
      setError('Name and email are required for a new member.');
      return;
    }

    setSubmitting(true);
    try {
      let targetUserId = selectedUserId;
      let targetMemberName =
        members.find((m) => m._id === selectedUserId)?.name || 'Member';

      if (mode === 'new') {
        const created = await createUser({
          name: newMember.name.trim(),
          email: newMember.email.trim(),
          phone: newMember.phone.trim() || undefined,
          password: newMember.password.trim() || 'Welcome@123',
          role: 'member',
        });
        const createdUser = created.user || created;
        targetUserId = createdUser?._id || createdUser?.id;
        targetMemberName = createdUser?.name || newMember.name.trim();

        if (!targetUserId) {
          throw new Error('Member was created, but user ID was missing from response.');
        }

        // Refresh member list in background
        getUsers({ role: 'member' })
          .then((res) => setMembers(res.users || []))
          .catch(() => {});
      }

      const data = await createAdminWalkin({
        userId: targetUserId,
        packageId,
        couponCode: couponCode.trim() || undefined,
        useWallet: mode === 'existing' ? useWallet : false,
      });

      const payment = data.payment || data;
      const selectedPkg = packages.find((p) => p._id === packageId);

      if (payment?.status === 'success' || data.activated) {
        setSuccessMsg(data.message || 'Walk-in membership activated immediately!');
        resetForm();
      } else {
        setWalkinSession({
          paymentId: payment?._id || payment?.id,
          upiLink: data.upiLink || payment?.upiLink || '',
          baseAmount: payment?.baseAmount ?? selectedPkg?.price ?? 0,
          couponDiscount: payment?.couponDiscount ?? 0,
          walletUsed: payment?.walletUsed ?? 0,
          finalPaid: payment?.finalPaid ?? data.finalPaid ?? 0,
          memberName: targetMemberName,
          packageName: selectedPkg?.name || 'Membership Package',
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to initiate walk-in checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmWalkin = async () => {
    if (!walkinSession?.paymentId) return;
    setConfirming(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await confirmAdminWalkin(walkinSession.paymentId);
      setSuccessMsg(
        res.message ||
          `Payment confirmed and ${walkinSession.packageName} activated for ${walkinSession.memberName}!`
      );
      resetForm();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to confirm walk-in payment.');
    } finally {
      setConfirming(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <UserPlus className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Walk-In Desk</h1>
            <p className="text-sm text-slate-500">
              Register new walk-in members or renew existing ones and collect UPI payment on the spot.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={loadInitialData}
          disabled={loadingData}
          className={theme.components.buttonSecondary}
        >
          <RefreshCw className={`h-4 w-4 ${loadingData ? 'animate-spin' : ''}`} />
          Refresh Data
        </button>
      </div>

      {/* Mode Toggle */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => handleModeChange('new')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
            mode === 'new'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <UserPlus className="h-4 w-4" />
          New Member (Register &amp; Buy)
        </button>
        <button
          type="button"
          onClick={() => handleModeChange('existing')}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
            mode === 'existing'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
          }`}
        >
          <UserCheck className="h-4 w-4" />
          Existing Member
        </button>
      </div>

      {error && (
        <div className={`rounded-lg px-4 py-3 text-sm ${theme.colors.status.danger}`}>
          {error}
        </div>
      )}

      {successMsg && (
        <div className={`flex items-center gap-2 rounded-lg px-4 py-3 text-sm ${theme.colors.status.success}`}>
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Form Card */}
        <form
          onSubmit={handleGenerateWalkin}
          className={`${theme.components.card} space-y-5 p-6 lg:col-span-7`}
        >
          {mode === 'new' ? (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-slate-900">New Member Details</h2>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Full Name</label>
                <input
                  type="text"
                  required
                  value={newMember.name}
                  onChange={(e) => setNewMember({ ...newMember, name: e.target.value })}
                  className={theme.components.input}
                  placeholder="John Doe"
                  disabled={submitting || Boolean(walkinSession)}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
                  <input
                    type="email"
                    required
                    value={newMember.email}
                    onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                    className={theme.components.input}
                    placeholder="john@example.com"
                    disabled={submitting || Boolean(walkinSession)}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-slate-700">Phone</label>
                  <input
                    type="text"
                    value={newMember.phone}
                    onChange={(e) => setNewMember({ ...newMember, phone: e.target.value })}
                    className={theme.components.input}
                    placeholder="+91 98765 43210"
                    disabled={submitting || Boolean(walkinSession)}
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">
                  Password <span className="text-xs font-normal text-slate-400">(Optional, defaults to Welcome@123)</span>
                </label>
                <input
                  type="password"
                  minLength={6}
                  value={newMember.password}
                  onChange={(e) => setNewMember({ ...newMember, password: e.target.value })}
                  className={theme.components.input}
                  placeholder="Leave blank for Welcome@123"
                  disabled={submitting || Boolean(walkinSession)}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="text-base font-semibold text-slate-900">Select Member</h2>
              <div>
                <label className="mb-1 block text-sm font-medium text-slate-700">Member</label>
                <select
                  required
                  value={selectedUserId}
                  onChange={(e) => setSelectedUserId(e.target.value)}
                  className={theme.components.input}
                  disabled={loadingData || submitting || Boolean(walkinSession)}
                >
                  <option value="">
                    {loadingData ? 'Loading members...' : '-- Choose Member --'}
                  </option>
                  {members.map((m) => (
                    <option key={m._id} value={m._id}>
                      {m.name} ({m.email})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="space-y-4 border-t border-slate-100 pt-4">
            <h2 className="text-base font-semibold text-slate-900">Package &amp; Checkout</h2>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Package</label>
              <select
                required
                value={packageId}
                onChange={(e) => setPackageId(e.target.value)}
                className={theme.components.input}
                disabled={loadingData || submitting || Boolean(walkinSession)}
              >
                <option value="">
                  {loadingData ? 'Loading packages...' : '-- Choose Package --'}
                </option>
                {packages.map((pkg) => (
                  <option key={pkg._id} value={pkg._id}>
                    {pkg.name} — {formatCurrency(pkg.price)} ({pkg.durationDays} days)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Coupon Code <span className="text-xs font-normal text-slate-400">(Optional)</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => {
                    setCouponCode(e.target.value.toUpperCase());
                    setCouponInfo(null);
                  }}
                  className={theme.components.input}
                  placeholder="e.g. WELCOME10"
                  disabled={submitting || Boolean(walkinSession)}
                />
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={checkingCoupon || submitting || Boolean(walkinSession) || !couponCode.trim()}
                  className={`${theme.components.buttonSecondary} shrink-0`}
                >
                  {checkingCoupon ? 'Checking...' : 'Apply'}
                </button>
              </div>
              {couponInfo && (
                <p className="mt-1.5 text-xs font-medium text-emerald-700">
                  Coupon {couponInfo.code} applied: -{formatCurrency(couponInfo.discountAmount)} off!
                </p>
              )}
            </div>

            {mode === 'existing' && (
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={useWallet}
                  onChange={(e) => setUseWallet(e.target.checked)}
                  disabled={submitting || Boolean(walkinSession)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                Apply member&apos;s wallet balance (if available)
              </label>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            {walkinSession ? (
              <button
                type="button"
                onClick={resetForm}
                disabled={confirming}
                className={theme.components.buttonSecondary}
              >
                Start New Walk-In
              </button>
            ) : (
              <button
                type="submit"
                disabled={submitting || loadingData}
                className={theme.components.buttonPrimary}
              >
                <QrCode className="h-4 w-4" />
                {submitting
                  ? mode === 'new'
                    ? 'Registering & Generating QR...'
                    : 'Generating QR...'
                  : mode === 'new'
                  ? 'Register & Generate Payment QR'
                  : 'Generate Payment QR'}
              </button>
            )}
          </div>
        </form>

        {/* QR Payment Panel */}
        <div className={`${theme.components.card} flex flex-col items-center justify-center p-6 text-center lg:col-span-5`}>
          {walkinSession ? (
            <div className="w-full space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                  Scan to Pay via UPI
                </p>
                <h3 className="mt-1 text-lg font-bold text-slate-900">
                  {walkinSession.memberName}
                </h3>
                <p className="text-sm text-slate-500">{walkinSession.packageName}</p>
              </div>

              {walkinSession.finalPaid > 0 && walkinSession.upiLink ? (
                <div className="mx-auto inline-flex rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                  <QRCodeSVG value={walkinSession.upiLink} size={220} />
                </div>
              ) : null}

              <div className="space-y-1 rounded-lg bg-stone-50 p-3 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Base Price</span>
                  <span>{formatCurrency(walkinSession.baseAmount)}</span>
                </div>
                {walkinSession.couponDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Coupon Discount</span>
                    <span>-{formatCurrency(walkinSession.couponDiscount)}</span>
                  </div>
                )}
                {walkinSession.walletUsed > 0 && (
                  <div className="flex justify-between text-teal-700">
                    <span>Wallet Used</span>
                    <span>-{formatCurrency(walkinSession.walletUsed)}</span>
                  </div>
                )}
              </div>

              <div>
                <p className="text-xs uppercase tracking-wider text-slate-500">Exact Payable Amount</p>
                <p className="mt-0.5 text-3xl font-extrabold text-slate-900">
                  {formatCurrency(walkinSession.finalPaid)}
                </p>
              </div>

              <button
                type="button"
                onClick={handleConfirmWalkin}
                disabled={confirming}
                className={`${theme.components.buttonPrimary} w-full justify-center`}
              >
                <CheckCircle2 className="h-4 w-4" />
                {confirming ? 'Activating...' : 'Confirm Payment & Activate'}
              </button>
            </div>
          ) : (
            <div className="space-y-3 py-8">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-slate-100 text-slate-400">
                <QrCode className="h-7 w-7" />
              </div>
              <h3 className="text-base font-semibold text-slate-700">Payment QR Preview</h3>
              <p className="mx-auto max-w-xs text-xs text-slate-500">
                Fill in the member and package details on the left, then generate a UPI QR code to collect payment and activate the membership immediately.
              </p>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
