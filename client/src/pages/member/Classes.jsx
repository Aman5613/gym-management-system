import { useCallback, useEffect, useState } from 'react';
import { Calendar, Clock, Users } from 'lucide-react';
import { bookClass, cancelBooking, getClasses } from '../../apis/classApi';
import theme from '../../theme/theme';
import { formatISTDateTime } from '../../utils/formatDate';

export default function Classes() {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const loadClasses = useCallback(async () => {
    try {
      const res = await getClasses();
      const activeClasses = (res.classes || []).filter((c) => c.isActive !== false);
      setClasses(activeClasses);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load classes',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadClasses();
  }, [loadClasses]);

  const handleBook = async (classId) => {
    setBusyId(classId);
    setFeedback({ type: '', message: '' });
    try {
      const res = await bookClass(classId);
      setFeedback({ type: 'success', message: res.message || 'Booking updated.' });
      await loadClasses();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to book class',
      });
    } finally {
      setBusyId('');
    }
  };

  const handleCancel = async (classId) => {
    setBusyId(classId);
    setFeedback({ type: '', message: '' });
    try {
      const res = await cancelBooking(classId);
      setFeedback({ type: 'success', message: res.message || 'Booking cancelled.' });
      await loadClasses();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to cancel booking',
      });
    } finally {
      setBusyId('');
    }
  };

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
          <Calendar className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gym Classes</h1>
          <p className="text-sm text-slate-500">
            Browse upcoming group sessions, book your spot, or join a waitlist.
          </p>
        </div>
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
      ) : classes.length === 0 ? (
        <div className={`${theme.components.card} p-8 text-center text-sm text-slate-500`}>
          No classes available right now.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {classes.map((cls) => {
            const bookedCount = cls.bookedCount ?? 0;
            const isFull = bookedCount >= cls.capacity;
            const isBusy = busyId === cls._id;
            const status = cls.myBookingStatus;

            return (
              <div key={cls._id} className={`${theme.components.card} flex flex-col justify-between p-5`}>
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-semibold text-slate-900">{cls.title}</h2>
                    {status === 'booked' && (
                      <span className={`${theme.components.badge} ${theme.colors.status.success}`}>
                        Booked
                      </span>
                    )}
                    {status === 'waitlist' && (
                      <span className={`${theme.components.badge} ${theme.colors.status.warning}`}>
                        Waitlisted
                      </span>
                    )}
                  </div>

                  {cls.description && (
                    <p className="text-sm text-slate-600">{cls.description}</p>
                  )}

                  <div className="space-y-1.5 text-sm text-slate-600">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-slate-400" />
                      <span>{formatISTDateTime(cls.scheduleTime)}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-slate-400" />
                      <span>
                        {cls.durationMins} mins • Trainer: {cls.trainerId?.name || 'TBA'}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-slate-400" />
                      <span>
                        {bookedCount} / {cls.capacity} spots filled
                        {(cls.waitlistCount ?? 0) > 0 && ` (${cls.waitlistCount} on waitlist)`}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-5 pt-4 border-t border-slate-100">
                  {status ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleCancel(cls._id)}
                      className={`${theme.components.buttonDanger} w-full`}
                    >
                      {isBusy ? 'Processing...' : 'Cancel Booking'}
                    </button>
                  ) : isFull ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleBook(cls._id)}
                      className={`${theme.components.buttonSecondary} w-full`}
                    >
                      {isBusy ? 'Processing...' : 'Join Waitlist'}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleBook(cls._id)}
                      className={`${theme.components.buttonPrimary} w-full`}
                    >
                      {isBusy ? 'Processing...' : 'Book Class'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </main>
  );
}
