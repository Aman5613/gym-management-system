import { useCallback, useEffect, useState } from 'react';
import { ClipboardList, Plus, Trash2 } from 'lucide-react';
import { createPlan, deletePlan, getTrainerPlans } from '../../apis/planApi';
import { getMyMembers, getUsers } from '../../apis/userApi';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import { useAuth } from '../../context/AuthContext';
import theme from '../../theme/theme';
import { formatISTDate } from '../../utils/formatDate';

const EMPTY_FORM = {
  memberId: '',
  type: 'workout',
  title: '',
  details: '',
};

export default function Plans() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [plans, setPlans] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const [plansRes, membersRes] = await Promise.all([
        getTrainerPlans(),
        isAdmin ? getUsers({ role: 'member' }) : getMyMembers(),
      ]);
      setPlans(plansRes.plans || []);
      setMembers(isAdmin ? membersRes.users || [] : membersRes.members || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load plans',
      });
    } finally {
      setLoading(false);
    }
  }, [isAdmin]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openModal = () => {
    setForm({
      ...EMPTY_FORM,
      memberId: members[0]?._id || '',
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
      memberId: form.memberId,
      type: form.type,
      title: form.title.trim(),
      details: form.details.trim(),
    };

    if (!payload.memberId) {
      setFormError('Please select a member.');
      return;
    }
    if (!payload.title) {
      setFormError('Plan title is required.');
      return;
    }
    if (!payload.details) {
      setFormError('Plan details are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createPlan(payload);
      setFeedback({ type: 'success', message: res.message || 'Plan assigned.' });
      setIsModalOpen(false);
      await loadData();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to assign plan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (plan) => {
    if (!window.confirm(`Delete plan "${plan.title}"?`)) return;
    try {
      const res = await deletePlan(plan._id);
      setFeedback({ type: 'success', message: res.message || 'Plan deleted.' });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to delete plan',
      });
    }
  };

  const columns = [
    {
      header: 'Member',
      accessor: 'memberId.name',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.memberId?.name || '—'}</p>
          <p className="text-xs text-slate-500">{row.memberId?.email || ''}</p>
        </div>
      ),
    },
    {
      header: 'Type',
      accessor: 'type',
      render: (row) => (
        <span
          className={`${theme.components.badge} capitalize ${
            row.type === 'workout' ? theme.colors.status.info : theme.colors.status.success
          }`}
        >
          {row.type}
        </span>
      ),
    },
    {
      header: 'Title',
      accessor: 'title',
    },
    {
      header: 'Details',
      accessor: 'details',
      render: (row) => (
        <p className="max-w-md whitespace-pre-line text-xs text-slate-600 line-clamp-3">
          {row.details}
        </p>
      ),
    },
    {
      header: 'Trainer',
      accessor: 'trainerId.name',
      render: (row) => row.trainerId?.name || '—',
    },
    {
      header: 'Assigned',
      accessor: 'createdAt',
      exportValue: (row) => (row.createdAt ? formatISTDate(row.createdAt) : ''),
      render: (row) => formatISTDate(row.createdAt),
    },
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
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Workout & Diet Plans</h1>
            <p className="text-sm text-slate-500">
              Assign and manage personalized workout and diet plans for members.
            </p>
          </div>
        </div>

        <button type="button" onClick={openModal} className={theme.components.buttonPrimary}>
          <Plus className="h-4 w-4" />
          Assign Plan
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
          Loading plans...
        </div>
      ) : (
        <DataTable
          data={plans}
          columns={columns}
          searchPlaceholder="Search by member, title, or type..."
          exportFileName="assigned-plans"
          emptyMessage="No plans assigned yet."
        />
      )}

      <Modal isOpen={isModalOpen} onClose={closeModal} title="Assign Workout / Diet Plan">
        <form onSubmit={handleSubmit} className="space-y-4">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Member</label>
            <select
              value={form.memberId}
              onChange={(e) => setForm((prev) => ({ ...prev, memberId: e.target.value }))}
              className={theme.components.input}
              required
            >
              <option value="">Select a member</option>
              {members.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name} ({m.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Plan Type</label>
            <select
              value={form.type}
              onChange={(e) => setForm((prev) => ({ ...prev, type: e.target.value }))}
              className={theme.components.input}
              required
            >
              <option value="workout">Workout</option>
              <option value="diet">Diet</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Title</label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="e.g. 4-Week Fat Loss Split"
              className={theme.components.input}
              required
            />
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">Details</label>
            <textarea
              rows={5}
              value={form.details}
              onChange={(e) => setForm((prev) => ({ ...prev, details: e.target.value }))}
              placeholder="Write exercises, sets/reps, or meal breakdown..."
              className={theme.components.input}
              required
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
              {submitting ? 'Assigning...' : 'Assign Plan'}
            </button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
