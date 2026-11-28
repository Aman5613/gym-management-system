import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Package as PackageIcon,
  QrCode,
  Tag,
  Upload,
  Wallet,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { getMemberAnalytics } from '../../apis/analyticsApi';
import { formatISTDate } from '../../utils/formatDate';
import {
  initiateCheckout,
  previewCheckout,
  submitPaymentProof,
} from '../../apis/checkoutApi';
import { getPackages } from '../../apis/packageApi';
import Modal from '../../components/Modal';
import { useAuth } from '../../context/AuthContext';
import theme from '../../theme/theme';

const formatCurrency = (val) => `₹${Number(val || 0).toFixed(2)}`;

export default function PackagesCheckout() {
  const { wallet, refreshUser } = useAuth();
  const availableBalance = Number(wallet?.balance || 0);

  const [packages, setPackages] = useState([]);
  const [activeSubscription, setActiveSubscription] = useState(null);
  const [daysLeft, setDaysLeft] = useState(0);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Checkout Modal State
  const [selectedPkg, setSelectedPkg] = useState(null);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [useWallet, setUseWallet] = useState(false);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState('');

  // Initiated Payment / UPI Proof State
  const [initiatedPayment, setInitiatedPayment] = useState(null);
  const [upiLink, setUpiLink] = useState('');
  const [utrNumber, setUtrNumber] = useState('');
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const loadPackages = useCallback(async () => {
    try {
      const [pkgRes, analyticsRes] = await Promise.all([
        getPackages(true),
        getMemberAnalytics().catch(() => null),
      ]);
      setPackages(pkgRes.packages || []);
      setActiveSubscription(analyticsRes?.activeSubscription || null);
      setDaysLeft(analyticsRes?.daysLeft ?? 0);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load packages.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPackages();
  }, [loadPackages]);

  const fetchPreview = useCallback(async (pkgId, code, walletFlag) => {
    if (!pkgId) return;
    setPreviewLoading(true);
    setCheckoutError('');
    try {
      const data = await previewCheckout({
        packageId: pkgId,
        couponCode: code.trim() || undefined,
        useWallet: walletFlag,
      });
      setPreview(data.breakdown || data);
      setAppliedCoupon(code.trim());
    } catch (err) {
      setCheckoutError(err.response?.data?.message || 'Failed to calculate checkout breakdown.');
    } finally {
      setPreviewLoading(false);
    }
  }, []);

  const openCheckoutModal = (pkg) => {
    setSelectedPkg(pkg);
    setCouponCode('');
    setAppliedCoupon('');
    setUseWallet(false);
    setPreview({
      baseAmount: pkg.price,
      couponDiscount: 0,
      walletUsed: 0,
      finalPaid: pkg.price,
    });
    setInitiatedPayment(null);
    setUpiLink('');
    setUtrNumber('');
    setScreenshotFile(null);
    setCheckoutError('');
    fetchPreview(pkg._id, '', false);
  };

  const closeCheckoutModal = () => {
    if (submitting) return;
    setSelectedPkg(null);
    setInitiatedPayment(null);
    setUpiLink('');
    setCheckoutError('');
  };

  const handleApplyCoupon = () => {
    if (!selectedPkg) return;
    fetchPreview(selectedPkg._id, couponCode, useWallet);
  };

  const handleToggleWallet = (checked) => {
    setUseWallet(checked);
    if (selectedPkg) {
      fetchPreview(selectedPkg._id, appliedCoupon || couponCode, checked);
    }
  };

  const handleProceedToPay = async () => {
    if (!selectedPkg) return;
    setSubmitting(true);
    setCheckoutError('');

    try {
      const data = await initiateCheckout({
        packageId: selectedPkg._id,
        couponCode: (appliedCoupon || couponCode).trim() || undefined,
        useWallet,
      });

      const payment = data.payment || data;
      const finalAmount = Number(
        payment?.finalPaid ?? data.finalPaid ?? preview?.finalPaid ?? 0
      );

      if (finalAmount === 0 || payment?.status === 'success' || data.activated) {
        await refreshUser();
        setFeedback({
          type: 'success',
          message: data.message || `${selectedPkg.name} activated using wallet/coupon!`,
        });
        setSelectedPkg(null);
      } else {
        setInitiatedPayment(payment);
        setUpiLink(data.upiLink || payment?.upiLink || '');
      }
    } catch (err) {
      setCheckoutError(err.response?.data?.message || 'Failed to initiate checkout.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitProof = async (e) => {
    e.preventDefault();
    setCheckoutError('');

    const cleanUtr = utrNumber.trim();
    if (!/^\d{12}$/.test(cleanUtr)) {
      setCheckoutError('Please enter a valid 12-digit numeric UTR number.');
      return;
    }
    if (!screenshotFile) {
      setCheckoutError('Please upload a payment screenshot.');
      return;
    }

    const paymentId = initiatedPayment?._id || initiatedPayment?.id;
    if (!paymentId) {
      setCheckoutError('Missing payment reference. Please restart checkout.');
      return;
    }

    const formData = new FormData();
    formData.append('utrNumber', cleanUtr);
    formData.append('screenshot', screenshotFile);

    setSubmitting(true);
    try {
      const data = await submitPaymentProof(paymentId, formData);
      await refreshUser();
      setFeedback({
        type: 'success',
        message:
          data.message ||
          'Payment proof submitted! Your membership will activate once verified by admin.',
      });
      setSelectedPkg(null);
      setInitiatedPayment(null);
    } catch (err) {
      setCheckoutError(err.response?.data?.message || 'Failed to submit payment proof.');
    } finally {
      setSubmitting(false);
    }
  };

  const baseAmount = preview?.baseAmount ?? preview?.basePrice ?? selectedPkg?.price ?? 0;
  const couponDiscount = preview?.couponDiscount ?? preview?.discountAmount ?? 0;
  const walletUsed = preview?.walletUsed ?? 0;
  const finalPayable = preview?.finalPaid ?? preview?.finalAmount ?? Math.max(0, baseAmount - couponDiscount - walletUsed);

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Membership Packages</h1>
          <p className="mt-1 text-sm text-slate-500">
            Choose a plan, apply coupons or wallet balance, and pay seamlessly via UPI.
          </p>
        </div>

        <div className={`${theme.components.card} flex items-center gap-3 px-4 py-2.5`}>
          <Wallet className="h-5 w-5 text-indigo-600" />
          <div>
            <p className="text-xs font-medium text-slate-500">Available Wallet</p>
            <p className="text-sm font-bold text-slate-900">{formatCurrency(availableBalance)}</p>
          </div>
        </div>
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

      {activeSubscription && (
        <div className={`${theme.components.card} border-l-4 border-l-teal-600 p-5`}>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-semibold text-slate-800">
                    Current Active Plan: {activeSubscription.packageId?.name || 'Membership'}
                  </h2>
                  <span className={`${theme.components.badge} ${theme.colors.status.success}`}>
                    Active
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Valid from{' '}
                  {formatISTDate(activeSubscription.startDate)} to{' '}
                  {formatISTDate(activeSubscription.endDate)}
                </p>
              </div>
            </div>
            <div className="rounded-lg bg-teal-50 px-3 py-1.5 text-center">
              <p className="text-xs font-medium text-teal-700">{daysLeft} days left</p>
            </div>
          </div>
        </div>
      )}

      {loading ? (
        <div className={`${theme.components.card} p-8 text-center text-sm text-slate-500`}>
          Loading active packages...
        </div>
      ) : packages.length === 0 ? (
        <div className={`${theme.components.card} p-8 text-center text-sm text-slate-500`}>
          No active membership packages are currently available.
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg) => {
            const isCurrentActive =
              activeSubscription &&
              (activeSubscription.packageId?._id === pkg._id ||
                activeSubscription.packageId === pkg._id);

            return (
            <div
              key={pkg._id}
              className={`${theme.components.card} flex flex-col justify-between p-6 ${
                isCurrentActive ? 'ring-2 ring-teal-500/40' : ''
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="rounded-lg bg-teal-50 p-2 text-teal-700">
                      <PackageIcon className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h2 className="text-lg font-semibold text-slate-900">{pkg.name}</h2>
                        {isCurrentActive && (
                          <span className={`${theme.components.badge} ${theme.colors.status.success}`}>
                            Active Plan
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-medium text-slate-500">{pkg.durationDays} days</p>
                    </div>
                  </div>
                  <span className="text-xl font-bold text-teal-700">
                    {formatCurrency(pkg.price)}
                  </span>
                </div>

                {pkg.description && (
                  <p className="text-sm text-slate-600">{pkg.description}</p>
                )}

                {Array.isArray(pkg.features) && pkg.features.length > 0 && (
                  <ul className="space-y-1.5 border-t border-slate-100 pt-3 text-sm text-slate-600">
                    {pkg.features.map((feat, idx) => (
                      <li key={idx} className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <button
                type="button"
                onClick={() => openCheckoutModal(pkg)}
                className={`${theme.components.buttonPrimary} mt-6 w-full`}
              >
                {isCurrentActive ? 'Extend / Renew Plan' : 'Select & Checkout'}
              </button>
            </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedPkg)}
        onClose={closeCheckoutModal}
        title={initiatedPayment ? 'Complete UPI Payment' : `Checkout — ${selectedPkg?.name || ''}`}
        maxWidth="max-w-lg"
      >
        {checkoutError && (
          <div className={`mb-4 rounded-lg px-3 py-2.5 text-sm ${theme.colors.status.danger}`}>
            {checkoutError}
          </div>
        )}

        {!initiatedPayment ? (
          <div className="space-y-4">
            {/* Coupon Input */}
            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-slate-500">
                Coupon Code (Optional)
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value)}
                    placeholder="Enter coupon code"
                    className={`${theme.components.input} pl-9`}
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={previewLoading}
                  className={theme.components.buttonSecondary}
                >
                  Apply
                </button>
              </div>
            </div>

            {/* Wallet Checkbox */}
            <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  checked={useWallet}
                  disabled={availableBalance <= 0 || previewLoading}
                  onChange={(e) => handleToggleWallet(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-sm font-medium text-slate-800">Use Wallet Balance</span>
              </div>
              <span className="text-xs font-semibold text-indigo-600">
                Available: {formatCurrency(availableBalance)}
              </span>
            </label>

            {/* Live Price Breakdown */}
            <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-4 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Base Price</span>
                <span>{formatCurrency(baseAmount)}</span>
              </div>
              <div className="flex justify-between text-emerald-600">
                <span>Coupon Discount</span>
                <span>-{formatCurrency(couponDiscount)}</span>
              </div>
              <div className="flex justify-between text-indigo-600">
                <span>Wallet Used</span>
                <span>-{formatCurrency(walletUsed)}</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                <span>Final Payable</span>
                <span>{previewLoading ? 'Calculating...' : formatCurrency(finalPayable)}</span>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeCheckoutModal}
                disabled={submitting}
                className={theme.components.buttonSecondary}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleProceedToPay}
                disabled={submitting || previewLoading}
                className={theme.components.buttonPrimary}
              >
                {submitting ? 'Processing...' : 'Proceed to Pay'}
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmitProof} className="space-y-4">
            <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <QrCode className="h-4 w-4 text-indigo-600" />
                Scan to Pay {formatCurrency(initiatedPayment.finalPaid ?? finalPayable)}
              </div>

              {upiLink ? (
                <div className="rounded-lg bg-white p-3 shadow-xs">
                  <QRCodeSVG value={upiLink} size={180} />
                </div>
              ) : (
                <p className="py-6 text-sm text-rose-600">UPI link unavailable.</p>
              )}

              {upiLink && (
                <a
                  href={upiLink}
                  className={`${theme.components.buttonPrimary} mt-3`}
                >
                  <ExternalLink className="h-4 w-4" />
                  Pay via UPI App
                </a>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-slate-500">
                12-Digit UTR / Reference Number
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={12}
                value={utrNumber}
                onChange={(e) => setUtrNumber(e.target.value.replace(/\D/g, ''))}
                placeholder="e.g. 412345678901"
                required
                className={theme.components.input}
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-slate-500">
                Payment Screenshot
              </label>
              <label className="flex cursor-pointer items-center justify-between rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3.5 py-3 text-sm text-slate-600 hover:border-indigo-400 hover:bg-indigo-50/40">
                <span className="flex items-center gap-2 truncate">
                  <Upload className="h-4 w-4 shrink-0 text-indigo-600" />
                  {screenshotFile ? screenshotFile.name : 'Choose screenshot image (PNG/JPG)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setScreenshotFile(e.target.files?.[0] || null)}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={closeCheckoutModal}
                disabled={submitting}
                className={theme.components.buttonSecondary}
              >
                Close
              </button>
              <button
                type="submit"
                disabled={submitting}
                className={theme.components.buttonPrimary}
              >
                {submitting ? 'Submitting...' : 'Submit Proof'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </main>
  );
}
