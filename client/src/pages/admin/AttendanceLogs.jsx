import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, UserCheck } from 'lucide-react';
import { getAllAttendance, markManualAttendance } from '../../apis/attendanceApi';
import { getMyMembers, getUsers } from '../../apis/userApi';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import { useAuth } from '../../context/AuthContext';
import theme from '../../theme/theme';
import { formatISTDateForInput, formatISTDateTime } from '../../utils/formatDate';

const METHOD_LABELS = {
  qr_static: 'Static QR',
  qr_rotating: 'Rotating QR',
  manual: 'Manual',
};

const getMethodBadgeClass = (method) => {
  if (method === 'manual') return theme.colors.status.info;
  return theme.colors.status.success;
};

export default function AttendanceLogs() {
  const { user } = useAuth();
  const [logs, setLogs] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '', warning: '' });

  // Manual Check-In Modal state
  const [manualOpen, setManualOpen] = useState(false);
  const [selectableUsers, setSelectableUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  const loadLogs = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getAllAttendance();
      setLogs(data.attendance || data.data || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load attendance logs.',
        warning: '',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const openManualModal = async () => {
    setManualOpen(true);
    setSelectedUserId('');
    setModalError('');
    setUsersLoading(true);

    try {
      if (user?.role === 'trainer') {
        const res = await getMyMembers();
        setSelectableUsers(res.members || []);
      } else {
        const res = await getUsers();
        setSelectableUsers(res.users || []);
      }
    } catch (err) {
      setModalError(err.response?.data?.message || 'Failed to load users list.');
    } finally {
      setUsersLoading(false);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    if (!selectedUserId) {
      setModalError('Please select a user.');
      return;
    }

    setSubmitting(true);
    setModalError('');
    setFeedback({ type: '', message: '', warning: '' });

    try {
      const res = await markManualAttendance(selectedUserId);
      setFeedback({
        type: 'success',
        message: res.message || 'Attendance marked manually.',
        warning: res.warning || '',
      });
      setManualOpen(false);
      await loadLogs();
    } catch (err) {
      setModalError(err.response?.data?.message || 'Failed to mark manual attendance.');
    } finally {
      setSubmitting(false);
    }
  };

  const columns = [
    {
      header: 'Member Name',
      accessor: 'userId.name',
      exportValue: (row) => row.userId?.name || row.userId?.email || '—',
      render: (row) => (
        <div>
          <p className="font-medium text-slate-900">{row.userId?.name || '—'}</p>
          {row.userId?.email && <p className="text-xs text-slate-500">{row.userId.email}</p>}
        </div>
      ),
    },
    {
      header: 'Role',
      accessor: 'userId.role',
      exportValue: (row) => row.userId?.role || '—',
      render: (row) => (
        <span className="capitalize text-slate-700">{row.userId?.role || '—'}</span>
      ),
    },
    {
      header: 'Method',
      accessor: 'method',
      exportValue: (row) => METHOD_LABELS[row.method] || row.method || '—',
      render: (row) => (
        <span className={`${theme.components.badge} ${getMethodBadgeClass(row.method)}`}>
          {METHOD_LABELS[row.method] || row.method || '—'}
        </span>
      ),
    },
    {
      header: 'Distance',
      accessor: 'distanceMeters',
      exportValue: (row) =>
        row.distanceMeters !== null && row.distanceMeters !== undefined
          ? `${row.distanceMeters} m`
          : '—',
      render: (row) =>
        row.distanceMeters !== null && row.distanceMeters !== undefined
          ? `${row.distanceMeters} m`
          : '—',
    },
    {
      header: 'Override',
      accessor: 'isExpiredOverride',
      exportValue: (row) => (row.isExpiredOverride ? 'Expired Override' : 'No'),
      render: (row) =>
        row.isExpiredOverride ? (
          <span className={`${theme.components.badge} ${theme.colors.status.warning}`}>
            Expired Override
          </span>
        ) : (
          <span className="text-slate-400">—</span>
        ),
    },
    {
      header: 'Marked By',
      accessor: 'markedBy.name',
      exportValue: (row) => row.markedBy?.name || 'Self (QR)',
      render: (row) => row.markedBy?.name || 'Self (QR)',
    },
    {
      header: 'Check-in Time',
      accessor: 'checkInTime',
      exportValue: (row) => {
        const dt = row.checkInTime || row.createdAt;
        return dt ? formatISTDateTime(dt) : '';
      },
      render: (row) => {
        const dt = row.checkInTime || row.createdAt;
        return formatISTDateTime(dt);
      },
    },
  ];

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Attendance Logs</h1>
          <p className="mt-1 text-sm text-slate-500">
            Track member and staff check-ins, geofence distances, and manual overrides.
          </p>
        </div>

        <button
          type="button"
          onClick={openManualModal}
          className={theme.components.buttonPrimary}
        >
          <UserCheck className="h-4 w-4" />
          Manual Check-In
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

      {feedback.warning && (
        <div
          className={`flex items-start gap-2.5 rounded-lg px-4 py-3 text-sm ${theme.colors.status.warning}`}
        >
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p className="font-semibold">Expired Subscription Override</p>
            <p>{feedback.warning}</p>
          </div>
        </div>
      )}

      {loading ? (
        <div className={`${theme.components.card} p-8 text-center text-sm text-slate-500`}>
          Loading attendance logs...
        </div>
      ) : (
        (() => {
          const filteredLogs = selectedDate ? logs.filter((r) => r.dateKey === selectedDate) : logs;
          return (
            <div className="space-y-3">
              <div className={`${theme.components.card} flex flex-wrap items-center justify-between gap-3 p-4`}>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Day-Wise Filter
                  </label>
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setSelectedDate(formatISTDateForInput(new Date()))}
                    className={theme.components.buttonSecondary}
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedDate('')}
                    className={theme.components.buttonSecondary}
                  >
                    All Days
                  </button>
                </div>
                <span className="text-xs text-slate-500">
                  Showing {filteredLogs.length} of {logs.length} record{logs.length === 1 ? '' : 's'}
                </span>
              </div>

              <DataTable
                data={filteredLogs}
                columns={columns}
                pageSize={10}
                searchPlaceholder="Search by member, role, method, or marked by..."
                exportFileName="attendance-logs"
                emptyMessage="No attendance records found."
              />
            </div>
          );
        })()
      )}

      <Modal
        isOpen={manualOpen}
        onClose={() => !submitting && setManualOpen(false)}
        title="Manual Check-In"
        maxWidth="max-w-md"
      >
        {modalError && (
          <div className={`mb-4 rounded-lg px-3 py-2.5 text-sm ${theme.colors.status.danger}`}>
            {modalError}
          </div>
        )}

        <form onSubmit={handleManualSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium uppercase tracking-wider text-slate-500">
              Select User
            </label>
            <select
              required
              disabled={usersLoading || submitting}
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className={theme.components.input}
            >
              <option value="">
                {usersLoading ? 'Loading users...' : '-- Choose User --'}
              </option>
              {selectableUsers.map((u) => (
                <option key={u._id} value={u._id}>
                  {u.name} ({u.role || 'member'}) — {u.email}
                </option>
              ))}
            </select>
          </div>

          <p className="text-xs text-slate-500">
            Note: Marking a member with an expired or inactive subscription will record an{' '}
            <span className="font-semibold text-amber-700">Expired Override</span> badge.
          </p>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setManualOpen(false)}
              disabled={submitting}
              className={theme.components.buttonSecondary}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || usersLoading}
              className={theme.components.buttonPrimary}
            >
              {submitting ? 'Marking...' : 'Mark Attendance'}
            </button>
          </div>
        </form>
      </Modal>
    </main>
  );
}
