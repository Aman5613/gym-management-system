import { useCallback, useEffect, useState } from 'react';
import { Edit2, Package as PackageIcon, Plus, Power, Trash2 } from 'lucide-react';
import {
  createPackage,
  deletePackage,
  getPackages,
  togglePackage,
  updatePackage,
} from '../../apis/packageApi';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import theme from '../../theme/theme';

const EMPTY_FORM = {
  name: '',
  description: '',
  durationDays: 30,
  price: '',
  features: '',
};

export default function Packages() {
  const [packages, setPackages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPkg, setEditingPkg] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const loadPackages = useCallback(async () => {
    try {
      const data = await getPackages();
      setPackages(data.packages || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load packages',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPackages();
  }, [loadPackages]);

  const openCreateModal = () => {
    setEditingPkg(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (pkg) => {
    setEditingPkg(pkg);
    setForm({
      name: pkg.name || '',
      description: pkg.description || '',
      durationDays: pkg.durationDays ?? 30,
      price: pkg.price ?? '',
      features: Array.isArray(pkg.features) ? pkg.features.join(', ') : '',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;
    setIsModalOpen(false);
    setEditingPkg(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      durationDays: Number(form.durationDays),
      price: Number(form.price),
      features: form.features
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    };

    if (!payload.name) {
      setFormError('Package name is required.');
      return;
    }
    if (!Number.isFinite(payload.durationDays) || payload.durationDays < 1) {
      setFormError('Duration must be at least 1 day.');
      return;
    }
    if (!Number.isFinite(payload.price) || payload.price < 0) {
      setFormError('Price must be 0 or greater.');
      return;
    }

    setSubmitting(true);
    try {
      if (editingPkg) {
        const res = await updatePackage(editingPkg._id, payload);
        setFeedback({ type: 'success', message: res.message || 'Package updated.' });
      } else {
        const res = await createPackage(payload);
        setFeedback({ type: 'success', message: res.message || 'Package created.' });
      }
      setIsModalOpen(false);
      setEditingPkg(null);
      await loadPackages();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save package.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggle = async (pkg) => {
    try {
      const res = await togglePackage(pkg._id);
      setFeedback({ type: 'success', message: res.message || 'Package status updated.' });
      await loadPackages();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update package status.',
      });
    }
  };

  const handleDelete = async (pkg) => {
    if (!window.confirm(`Delete package "${pkg.name}"?`)) return;
    try {
      const res = await deletePackage(pkg._id);
      setFeedback({ type: 'success', message: res.message || 'Package deleted.' });
      await loadPackages();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to delete package.',
      });
    }
  };

  const columns = [
    {
      header: 'Package',
      accessor: 'name',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.name}</p>
          {row.description ? (
            <p className="max-w-xs truncate text-xs text-slate-500">{row.description}</p>
          ) : null}
        </div>
      ),
    },
    {
      header: 'Duration',
      accessor: 'durationDays',
      render: (row) => `${row.durationDays} days`,
      exportValue: (row) => `${row.durationDays} days`,
    },
    {
      header: 'Price',
      accessor: 'price',
      render: (row) => `₹${Number(row.price || 0).toFixed(2)}`,
      exportValue: (row) => Number(row.price || 0).toFixed(2),
    },
    {
      header: 'Features',
      accessor: 'features',
      exportValue: (row) => (Array.isArray(row.features) ? row.features.join(', ') : ''),
      render: (row) =>
        Array.isArray(row.features) && row.features.length > 0 ? (
          <div className="flex max-w-xs flex-wrap gap-1">
            {row.features.map((feat, idx) => (
              <span
                key={`${feat}-${idx}`}
                className={`${theme.components.badge} ${theme.colors.status.info}`}
              >
                {feat}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-xs text-slate-400">None</span>
        ),
    },
    {
      header: 'Status',
      accessor: 'isActive',
      exportValue: (row) => (row.isActive ? 'Active' : 'Inactive'),
      render: (row) => (
        <span
          className={`${theme.components.badge} ${
            row.isActive ? theme.colors.status.success : theme.colors.status.danger
          }`}
        >
          {row.isActive ? 'Active' : 'Inactive'}
        </span>
      ),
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
            title="Edit package"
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
            title="Delete package"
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
            <PackageIcon className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Membership Packages</h1>
            <p className="text-sm text-slate-500">Create and manage gym membership plans.</p>
          </div>
        </div>

        <button type="button" onClick={openCreateModal} className={theme.components.buttonPrimary}>
          <Plus className="h-4 w-4" />
          New Package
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
          Loading packages...
        </div>
      ) : (
        <DataTable
          data={packages}
          columns={columns}
          searchPlaceholder="Search packages..."
          exportFileName="gym-packages"
          emptyMessage="No membership packages created yet."
        />
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingPkg ? 'Edit Package' : 'Create Package'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <div className={`rounded-lg px-3 py-2 text-sm ${theme.colors.status.danger}`}>
              {formError}
            </div>
          ) : null}

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Package Name</label>
            <input
              type="text"
              value={form.name}
              onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Monthly Pro"
              className={theme.components.input}
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Short summary of what this plan includes"
              className={theme.components.input}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Duration (Days)
              </label>
              <input
                type="number"
                min={1}
                value={form.durationDays}
                onChange={(e) => setForm((prev) => ({ ...prev, durationDays: e.target.value }))}
                className={theme.components.input}
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Price (₹)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={form.price}
                onChange={(e) => setForm((prev) => ({ ...prev, price: e.target.value }))}
                placeholder="1500"
                className={theme.components.input}
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">
              Features (comma-separated)
            </label>
            <input
              type="text"
              value={form.features}
              onChange={(e) => setForm((prev) => ({ ...prev, features: e.target.value }))}
              placeholder="Cardio, Weight Training, Locker Access"
              className={theme.components.input}
            />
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
              {submitting ? 'Saving...' : editingPkg ? 'Update Package' : 'Create Package'}
            </button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
