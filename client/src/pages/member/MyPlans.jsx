import { useEffect, useState } from 'react';
import { ClipboardList, Dumbbell, Utensils } from 'lucide-react';
import { getMyPlans } from '../../apis/planApi';
import theme from '../../theme/theme';
import { formatISTDate } from '../../utils/formatDate';

export default function MyPlans() {
  const [plans, setPlans] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getMyPlans()
      .then((res) => setPlans(res.plans || []))
      .catch((err) => setError(err.response?.data?.message || 'Failed to load plans'))
      .finally(() => setLoading(false));
  }, []);

  const filteredPlans = filter === 'all' ? plans : plans.filter((p) => p.type === filter);

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
            <ClipboardList className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">My Workout & Diet Plans</h1>
            <p className="text-sm text-slate-500">
              View personalized workout routines and meal plans assigned by your trainer.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {['all', 'workout', 'diet'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`rounded-lg px-3 py-1.5 text-sm font-medium capitalize transition ${
                filter === tab
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className={`${theme.components.card} p-8 text-center text-sm text-slate-500`}>
          Loading your plans...
        </div>
      ) : filteredPlans.length === 0 ? (
        <div className={`${theme.components.card} p-8 text-center text-sm text-slate-500`}>
          No {filter === 'all' ? '' : `${filter} `}plans assigned yet.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredPlans.map((plan) => (
            <div key={plan._id} className={`${theme.components.card} space-y-3 p-5`}>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {plan.type === 'workout' ? (
                    <Dumbbell className="h-5 w-5 text-sky-600" />
                  ) : (
                    <Utensils className="h-5 w-5 text-emerald-600" />
                  )}
                  <h2 className="text-lg font-semibold text-slate-900">{plan.title}</h2>
                </div>
                <span
                  className={`${theme.components.badge} capitalize ${
                    plan.type === 'workout' ? theme.colors.status.info : theme.colors.status.success
                  }`}
                >
                  {plan.type}
                </span>
              </div>

              <p className="text-xs text-slate-500">
                Assigned by {plan.trainerId?.name || 'Trainer'} on{' '}
                {formatISTDate(plan.createdAt)}
              </p>

              <div className="rounded-lg bg-slate-50 p-3.5 text-sm whitespace-pre-line text-slate-700">
                {plan.details}
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}
