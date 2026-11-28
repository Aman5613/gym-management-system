import { useCallback, useEffect, useState } from 'react';
import { Edit2, Plus, Power, Ticket, Trash2 } from 'lucide-react';
import {
  createCoupon,
  deleteCoupon,
  getCoupons,
  toggleCoupon,
  updateCoupon,
} from '../../apis/couponApi';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import theme from '../../theme/theme';

const toDateInputValue = (dateVal) => {
  if (!dateVal) return '';
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
};

const getDefaultDates = () => {
  const today = new Date();
  const nextMonth = new Date();
  nextMonth.setDate(today.getDate() + 30);
  return {
    validFrom: toDateInputValue(today),
    validUntil: toDateInputValue(nextMonth),
  };
};

const EMPTY_FORM = () => ({
  code: '',
  discountType: 'PERCENTAGE',
  discountValue: '',
  maxDiscount: '',
  minOrderAmount: 0,
  ...getDefaultDates(),
  maxUses: 100,
  perUserLimit: 1,
});

export default function Coupons() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCoupon, setEditingCoupon] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const loadCoupons = useCallback(async () => {
    try {
      const data = await getCoupons();
      setCoupons(data.coupons || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load coupons',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCoupons();
  }, [loadCoupons]);

  const openCreateModal = () => {
    setEditingCoupon(null);
    setForm(EMPTY_FORM());
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (coupon) => {
    setEditingCoupon(coupon);
    setForm({
      code: coupon.code || '',
      discountType: coupon.discountType || 'PERCENTAGE',
      discountValue: coupon.discountValue ?? '',
      maxDiscount: coupon.maxDiscount ?? '',
      minOrderAmount: coupon.minOrderAmount ?? 0,
      validFrom: toDateInputValue(coupon.validFrom),
      validUntil: toDateInputValue(coupon.validUntil),
      maxUses: coupon.maxUses ?? 100,
      perUserLimit: coupon.perUserLimit ?? 1,
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;
    setIsModalOpen(false);
    setEditingCoupon(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const payload = {
      code: form.code.trim().toUpperCase(),
      discountType: form.discountType,
      discountValue: Number(form.discountValue),
      maxDiscount:
        form.discountType === 'PERCENTAGE' && form.maxDiscount !== ''
          ? Number(form.maxDiscount)
          : null,
      minOrderAmount: Number(form.minOrderAmount || 0),
      validFrom: form.validFrom,
      validUntil: form.validUntil,
      maxUses: Number(form.maxUses),
      perUserLimit: Number(form.perUserLimit),
    };

    if (!payload.code) {
      setFormError('Coupon code is required.');
      return;
    }
    if (!Number.isFinite(payload.discountValue) || payload.discountValue < 1) {
      setFormError('Discount value must be at least 1.');
      return;
    }
    if (payload.discountType === 'PERCENTAGE' && payload.discountValue > 100) {
      setFormError('Percentage discount cannot exceed 100%.');
      return;
    }
    if (!payload.validFrom || !payload.validUntil) {
      setFormError('Valid from and valid until dates are required.');
      return;
    }
    if (new Date(payload.validUntil) <= new Date(payload.validFrom)) {
      setFormError('Valid until date must be after valid from date.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingCoupon) {
        const res = await updateCoupon(editingCoupon._id, payload);
        setFeedback({ type: 'success', message: res.message || 'Coupon updated.' });
      } else {
        const res = await createCoupon(payload);
        setFeedback({ type: 'success', message: res.message || 'Coupon created.' });
      }
      setIsModalOpen(false);
      setEditingCoupon(null);
      await loadCoupons();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save coupon.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (coupon) => {
    try {
      const res = await toggleCoupon(coupon._id);
      setFeedback({ type: 'success', message: res.message || 'Coupon status updated.' });
      await loadCoupons();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update coupon status.',
      });
    }
  };

  const handleDelete = async (coupon) => {
    if (!window.confirm(`Delete coupon "${coupon.code}"?`)) return;
    try {
      const res = await deleteCoupon(coupon._id);
      setFeedback({ type: 'success', message: res.message || 'Coupon deleted.' });
      await loadCoupons();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to delete coupon.',
      });
    }
  };

  const formatDiscount = (row) => {
    if (row.discountType === 'PERCENTAGE') {
      return row.maxDiscount
        ? `${row.discountValue}% (Max ₹${row.maxDiscount})`
        : `${row.discountValue}%`;
    }
    return `₹${Number(row.discountValue || 0).toFixed(2)}`;
  };

  const columns = [
    {
      header: 'Code',
      accessor: 'code',
      render: (row) => (
        <span className="font-mono text-sm font-semibold tracking-wide text-slate-900">
          {row.code}
        </span>
      ),
    },
    {
      header: 'Discount',
      accessor: 'discountValue',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{formatDiscount(row)}</p>
          <p className="text-xs text-slate-500">
            Min order: ₹{Number(row.minOrderAmount || 0).toFixed(0)}
          </p>
        </div>
      ),
      exportValue: (row) => formatDiscount(row),
    },
    {
      header: 'Validity',
      accessor: 'validUntil',
      render: (row) => (
        <span className="text-xs text-slate-600">
          {new Date(row.validFrom).toLocaleDateString()} –{' '}
          {new Date(row.validUntil).toLocaleDateString()}
        </span>
      ),
      exportValue: (row) =>
        `${toDateInputValue(row.validFrom)} to ${toDateInputValue(row.validUntil)}`,
    },
    {
      header: 'Usage',
      accessor: 'usedCount',
      render: (row) => (
        <div>
          <p className="text-sm font-medium text-slate-900">
            {row.usedCount ?? 0} / {row.maxUses}
          </p>
          <p className="text-xs text-slate-500">{row.perUserLimit} per user</p>
        </div>
      ),
      exportValue: (row) => `${row.usedCount ?? 0} / ${row.maxUses}`,
    },
    {
      header: 'Status',
      accessor: 'isActive',
      exportValue: (row) => (row.isActive ? 'Active' : 'Inactive'),
      render: (row) => {
        const isExpired = new Date(row.validUntil) < new Date();
        if (isExpired) {
          return (
            <span className={`${theme.components.badge} ${theme.colors.status.warning}`}>
              Expired
            </span>
          );
        }
        return (
          <span
            className={`${theme.components.badge} ${
              row.isActive ? theme.colors.status.success : theme.colors.status.danger
            }`}
          >
            {row.isActive ? 'Active' : 'Inactive'}
          </span>
        );
      },
    },
    {
      header: 'Actions',
      searchable: false,
      exportable: false,
      render: (row) => (
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => openEditModal(row)}
            className={theme.components.buttonSecondary}
            title="Edit coupon"
          >
            <Edit2 className="h-3.5 w-3.5" />
            Edit
          </button>
          <button
            type="button"
            onClick={() => handleToggle(row)}
            className={theme.components.buttonSecondary}
            title={row.isActive ? 'Deactivate' : 'Activate'}
          >
            <Power className="h-3.5 w-3.5" />
            {row.isActive ? 'Disable' : 'Enable'}
          </button>
          <button
            type="button"
            onClick={() => handleDelete(row)}
            className={theme.components.buttonDanger}
            title="Delete coupon"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Delete
          </button>
        </div>
      ),
    },
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Ticket className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Discount Coupons</h1>
            <p className="text-sm text-slate-500">
              Create and manage promotional discount codes.
            </p>
          </div>
        </div>

        <button type="button" onClick={openCreateModal} className={theme.components.buttonPrimary}>
          <Plus className="h-4 w-4" />
          New Coupon
        </button>
      </div>

      {feedback.message ? (
        <div
          className={`rounded-lg px-4 py-3 text-sm ${
            feedback.type === 'error' ? theme.colors.status.danger : theme.colors.status.success
          }`}
        >
          {feedback.message}
        </div>
      ) : null}

      {loading ? (
        <div className={`${theme.components.card} p-8 text-center text-sm text-slate-500`}>
          Loading coupons...
        </div>
      ) : (
        <DataTable
          data={coupons}
          columns={columns}
          searchPlaceholder="Search coupons..."
          exportFileName="gym-coupons"
          emptyMessage="No coupons created yet."
        />
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingCoupon ? 'Edit Coupon' : 'Create Coupon'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <div className={`rounded-lg px-3 py-2 text-sm ${theme.colors.status.danger}`}>
              {formError}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Coupon Code</label>
              <input
                type="text"
                value={form.code}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, code: e.target.value.toUpperCase() }))
                }
                placeholder="e.g. WELCOME20"
                className={theme.components.input}
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Discount Type
              </label>
              <select
                value={form.discountType}
                onChange={(e) => setForm((prev) => ({ ...prev, discountType: e.target.value }))}
                className={theme.components.input}
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FLAT">Flat (₹)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Discount Value {form.discountType === 'PERCENTAGE' ? '(%)' : '(₹)'}
              </label>
              <input
                type="number"
                min={1}
                max={form.discountType === 'PERCENTAGE' ? 100 : undefined}
                value={form.discountValue}
                onChange={(e) => setForm((prev) => ({ ...prev, discountValue: e.target.value }))}
                placeholder={form.discountType === 'PERCENTAGE' ? '20' : '250'}
                className={theme.components.input}
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Max Discount (₹)
              </label>
              <input
                type="number"
                min={0}
                disabled={form.discountType !== 'PERCENTAGE'}
                value={form.discountType === 'PERCENTAGE' ? form.maxDiscount : ''}
                onChange={(e) => setForm((prev) => ({ ...prev, maxDiscount: e.target.value }))}
                placeholder="Optional cap"
                className={theme.components.input}
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Min Order (₹)
              </label>
              <input
                type="number"
                min={0}
                value={form.minOrderAmount}
                onChange={(e) => setForm((prev) => ({ ...prev, minOrderAmount: e.target.value }))}
                className={theme.components.input}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Valid From</label>
              <input
                type="date"
                value={form.validFrom}
                onChange={(e) => setForm((prev) => ({ ...prev, validFrom: e.target.value }))}
                className={theme.components.input}
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Valid Until</label>
              <input
                type="date"
                value={form.validUntil}
                onChange={(e) => setForm((prev) => ({ ...prev, validUntil: e.target.value }))}
                className={theme.components.input}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Max Uses</label>
              <input
                type="number"
                min={1}
                value={form.maxUses}
                onChange={(e) => setForm((prev) => ({ ...prev, maxUses: e.target.value }))}
                className={theme.components.input}
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Per User Limit
              </label>
              <input
                type="number"
                min={1}
                value={form.perUserLimit}
                onChange={(e) => setForm((prev) => ({ ...prev, perUserLimit: e.target.value }))}
                className={theme.components.input}
                required
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={closeModal}
              disabled={submitting}
              className={theme.components.buttonSecondary}
            >
              Cancel
            </button>
            <button type="submit" disabled={submitting} className={theme.components.buttonPrimary}>
              {submitting ? 'Saving...' : editingCoupon ? 'Update Coupon' : 'Create Coupon'}
            </button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
