import { useCallback, useEffect, useState } from 'react';
import { Calendar, Plus, Trash2 } from 'lucide-react';
import { createClass, deleteClass, getClasses } from '../../apis/classApi';
import { getTrainers } from '../../apis/userApi';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import { useAuth } from '../../context/AuthContext';
import theme from '../../theme/theme';
import { formatISTDateTime } from '../../utils/formatDate';

const EMPTY_FORM = {
  title: '',
  description: '',
  trainerId: '',
  scheduleTime: '',
  durationMins: 60,
  capacity: 20,
};

export default function ManageClasses() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const canSelectTrainer = user?.role === 'admin' || user?.role === 'staff';

  const [classes, setClasses] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const classRes = await getClasses();
      setClasses(classRes.classes || []);

      if (canSelectTrainer) {
        const trainerRes = await getTrainers();
        setTrainers(trainerRes.trainers || []);
      }
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load classes',
      });
    } finally {
      setLoading(false);
    }
  }, [canSelectTrainer]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setForm({
      ...EMPTY_FORM,
      trainerId: canSelectTrainer ? trainers[0]?._id || '' : user?._id || '',
    });
    setFormError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (submitting) return;
    setIsModalOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      trainerId: canSelectTrainer ? form.trainerId : user?._id,
      scheduleTime: form.scheduleTime,
      durationMins: Number(form.durationMins),
      capacity: Number(form.capacity),
    };

    if (!payload.title) {
      setFormError('Class title is required.');
      return;
    }
    if (!payload.trainerId) {
      setFormError('Please select a trainer.');
      return;
    }
    if (!payload.scheduleTime) {
      setFormError('Schedule date & time is required.');
      return;
    }
    if (!Number.isFinite(payload.durationMins) || payload.durationMins < 1) {
      setFormError('Duration must be at least 1 minute.');
      return;
    }
    if (!Number.isFinite(payload.capacity) || payload.capacity < 1) {
      setFormError('Capacity must be at least 1.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createClass(payload);
      setFeedback({ type: 'success', message: res.message || 'Class created.' });
      setIsModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to create class.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (gymClass) => {
    if (!window.confirm(`Delete class "${gymClass.title}"?`)) return;
    try {
      const res = await deleteClass(gymClass._id);
      setFeedback({ type: 'success', message: res.message || 'Class deleted.' });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to delete class',
      });
    }
  };

  const columns = [
    {
      header: 'Class',
      accessor: 'title',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.title}</p>
          {row.description && (
            <p className="max-w-xs truncate text-xs text-slate-500">{row.description}</p>
          )}
        </div>
      ),
    },
    {
      header: 'Trainer',
      accessor: 'trainerId.name',
      render: (row) => row.trainerId?.name || '—',
    },
    {
      header: 'Schedule',
      accessor: 'scheduleTime',
      exportValue: (row) => (row.scheduleTime ? formatISTDateTime(row.scheduleTime) : ''),
      render: (row) => formatISTDateTime(row.scheduleTime),
    },
    {
      header: 'Duration',
      accessor: 'durationMins',
      exportValue: (row) => `${row.durationMins} mins`,
      render: (row) => `${row.durationMins} mins`,
    },
    {
      header: 'Bookings',
      accessor: 'bookedCount',
      exportValue: (row) => `${row.bookedCount ?? 0} / ${row.capacity}`,
      render: (row) => (
        <div className="flex items-center gap-2">
          <span className="font-medium text-slate-800">
            {row.bookedCount ?? 0} / {row.capacity}
          </span>
          {(row.waitlistCount ?? 0) > 0 && (
            <span className={`${theme.components.badge} ${theme.colors.status.warning}`}>
              +{row.waitlistCount} waitlist
            </span>
          )}
        </div>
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
    ...(isAdmin
      ? [
          {
            header: 'Actions',
            searchable: false,
            exportable: false,
            render: (row) => (
              <button
                type="button"
                onClick={() => handleDelete(row)}
                className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete
              </button>
            ),
          },
        ]
      : []),
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <Calendar className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Manage Classes</h1>
            <p className="text-sm text-slate-500">
              Schedule gym classes and monitor member bookings and waitlists.
            </p>
          </div>
        </div>

        <button type="button" onClick={openCreateModal} className={theme.components.buttonPrimary}>
          <Plus className="h-4 w-4" />
          Create Class
        </button>
      </div>

      {feedback.message && (
        <div
          className={`rounded-lg border px-4 py-3 text-sm ${
            feedback.type === 'error'
              ? 'border-rose-200 bg-rose-50 text-rose-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {feedback.message}
        </div>
      )}

      {loading ? (
        <div className={`${theme.components.card} p-8 text-center text-sm text-slate-500`}>
          Loading classes...
        </div>
      ) : (
        <DataTable
          data={classes}
          columns={columns}
          searchPlaceholder="Search classes or trainers..."
          exportFileName="gym-classes"
          emptyMessage="No classes scheduled yet."
        />
      )}

      <Modal isOpen={isModalOpen} onClose={closeModal} title="Create Gym Class">
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="e.g. Morning HIIT"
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
              placeholder="Optional class overview..."
              className={theme.components.input}
            />
          </div>

          {canSelectTrainer && (
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Trainer</label>
              <select
                value={form.trainerId}
                onChange={(e) => setForm((prev) => ({ ...prev, trainerId: e.target.value }))}
                className={theme.components.input}
                required
              >
                <option value="">Select a trainer</option>
                {trainers.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Schedule Time</label>
            <input
              type="datetime-local"
              value={form.scheduleTime}
              onChange={(e) => setForm((prev) => ({ ...prev, scheduleTime: e.target.value }))}
              className={theme.components.input}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Duration (mins)
              </label>
              <input
                type="number"
                min={1}
                value={form.durationMins}
                onChange={(e) => setForm((prev) => ({ ...prev, durationMins: e.target.value }))}
                className={theme.components.input}
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Capacity</label>
              <input
                type="number"
                min={1}
                value={form.capacity}
                onChange={(e) => setForm((prev) => ({ ...prev, capacity: e.target.value }))}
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
              {submitting ? 'Creating...' : 'Create Class'}
            </button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
