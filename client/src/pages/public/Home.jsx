import { useEffect, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Gift,
  Mail,
  MapPin,
  Phone,
  Sparkles,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { getPublicHome } from '../../apis/publicApi';
import { getRoleHomePath, useAuth } from '../../context/AuthContext';
import { formatISTDate } from '../../utils/formatDate';
import theme from '../../theme/theme';

export default function Home() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getPublicHome()
      .then((res) => setData(res))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  const gym = data?.gym || {};
  const packages = data?.packages || [];
  const classes = data?.classes || [];
  const trainers = data?.trainers || [];

  const facilities = String(gym.gymFacilities || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  const gallery = String(gym.gymGallery || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

  const hasMapCoords = Number(gym.gymLat) !== 0 && Number(gym.gymLng) !== 0;

  return (
    <div className="min-h-screen bg-stone-50 text-slate-800">
      {/* Hero Section */}
      <section className="border-b border-stone-200/80 bg-gradient-to-br from-amber-50/70 via-stone-50 to-teal-50/70">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center text-center">
            <img
              src="/logo.png"
              alt={gym.gymName || 'Gym Logo'}
              className="mb-6 h-20 w-20 rounded-2xl border border-stone-200 bg-white p-2 object-contain shadow-sm"
            />
            <span className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-medium text-teal-800">
              <Sparkles className="h-3.5 w-3.5" />
              Welcome to {gym.gymName || 'GymPro Fitness'}
            </span>
            <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-slate-800 sm:text-5xl">
              {gym.gymTagline || 'Train Smarter. Feel Stronger. Every Day.'}
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              {gym.gymAbout ||
                'A modern fitness club offering strength training, cardio zones, group classes, certified personal trainers, and smart QR check-in.'}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              {user ? (
                <Link to={getRoleHomePath(user.role)} className={theme.components.buttonPrimary}>
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/register" className={theme.components.buttonPrimary}>
                    Join Now
                  </Link>
                  <Link to="/login" className={theme.components.buttonSecondary}>
                    Member Login
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {loading ? (
        <div className="mx-auto max-w-7xl px-4 py-12 text-center text-sm text-slate-500">
          Loading gym details...
        </div>
      ) : (
        <div className="mx-auto max-w-7xl space-y-16 px-4 py-14 sm:px-6 lg:px-8">
          {/* Facilities */}
          {facilities.length > 0 && (
            <section>
              <h2 className="text-center text-2xl font-bold text-slate-800">Our Facilities</h2>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {facilities.map((facility) => (
                  <span
                    key={facility}
                    className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-xs"
                  >
                    <CheckCircle2 className="h-4 w-4 text-teal-600" />
                    {facility}
                  </span>
                ))}
              </div>
            </section>
          )}

          {/* Membership Packages */}
          <section>
            <div className="text-center">
              <h2 className="text-2xl font-bold text-slate-800">Membership Packages</h2>
              <p className="mt-1 text-sm text-slate-500">
                Simple plans with instant UPI QR checkout and referral wallet discounts.
              </p>
            </div>

            {packages.length === 0 ? (
              <p className="mt-6 text-center text-sm text-slate-500">
                Packages will be updated soon.
              </p>
            ) : (
              <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
                {packages.map((pkg) => (
                  <div
                    key={pkg._id}
                    className={`${theme.components.card} flex flex-col justify-between p-6`}
                  >
                    <div>
                      <div className="flex items-baseline justify-between">
                        <h3 className="text-lg font-semibold text-slate-800">{pkg.name}</h3>
                        <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-medium text-teal-700">
                          {pkg.durationDays} days
                        </span>
                      </div>
                      <p className="mt-3 text-3xl font-bold text-slate-800">₹{pkg.price}</p>
                      {pkg.description && (
                        <p className="mt-2 text-sm text-slate-500">{pkg.description}</p>
                      )}
                      {pkg.features?.length > 0 && (
                        <ul className="mt-4 space-y-2 text-sm text-slate-600">
                          {pkg.features.map((feat, i) => (
                            <li key={i} className="flex items-center gap-2">
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-600" />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    <Link
                      to={user?.role === 'member' ? '/member/packages' : '/register'}
                      className={`${theme.components.buttonPrimary} mt-6 w-full`}
                    >
                      {user?.role === 'member' ? 'Buy Package' : 'Get Started'}
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Referral Banner */}
          <section className="rounded-2xl border border-amber-200/80 bg-amber-50/60 p-6 sm:p-8">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                  <Gift className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-800">
                    Refer a Friend & Earn ₹{gym.referralRewardAmount ?? 100}
                  </h3>
                  <p className="mt-1 text-sm text-slate-600">
                    Share your referral code. When your friend buys their first package, your gym
                    wallet is credited automatically for future renewals.
                  </p>
                </div>
              </div>
              <Link
                to={user ? '/referrals' : '/register'}
                className={theme.components.buttonSecondary}
              >
                {user ? 'View My Referrals' : 'Register & Refer'}
              </Link>
            </div>
          </section>

          {/* Classes & Trainers */}
          {(classes.length > 0 || trainers.length > 0) && (
            <section className="grid grid-cols-1 gap-8 lg:grid-cols-2">
              {classes.length > 0 && (
                <div className={`${theme.components.card} p-6`}>
                  <div className="mb-4 flex items-center gap-2">
                    <Calendar className="h-5 w-5 text-teal-600" />
                    <h2 className="text-lg font-bold text-slate-800">Group Classes</h2>
                  </div>
                  <div className="divide-y divide-stone-100">
                    {classes.map((cls) => (
                      <div key={cls._id} className="flex items-center justify-between py-3 text-sm">
                        <div>
                          <p className="font-medium text-slate-800">{cls.title}</p>
                          <p className="text-xs text-slate-500">
                            Trainer: {cls.trainerId?.name || 'TBA'} • {cls.durationMins} mins
                          </p>
                        </div>
                        <span className="text-xs text-slate-500">
                          {formatISTDate(cls.scheduleTime)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {trainers.length > 0 && (
                <div className={`${theme.components.card} p-6`}>
                  <div className="mb-4 flex items-center gap-2">
                    <Users className="h-5 w-5 text-teal-600" />
                    <h2 className="text-lg font-bold text-slate-800">Certified Trainers</h2>
                  </div>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {trainers.map((t) => (
                      <div
                        key={t._id}
                        className="flex items-center gap-3 rounded-lg border border-stone-200/70 bg-stone-50/70 p-3"
                      >
                        <div className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-100 text-sm font-semibold text-teal-700">
                          {t.name?.charAt(0)?.toUpperCase() || 'T'}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-slate-800">{t.name}</p>
                          <p className="text-xs text-slate-500">Fitness Coach</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Gallery */}
          {gallery.length > 0 && (
            <section>
              <h2 className="text-center text-2xl font-bold text-slate-800">Inside the Gym</h2>
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {gallery.map((url, idx) => (
                  <img
                    key={idx}
                    src={url}
                    alt={`Gym gallery ${idx + 1}`}
                    className="h-52 w-full rounded-xl border border-stone-200 object-cover shadow-xs"
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Footer: Location, Timings & Contact */}
      <footer className="border-t border-stone-200/80 bg-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-10 text-sm text-slate-600 sm:grid-cols-3 sm:px-6 lg:px-8">
          <div className="space-y-2">
            <div className="flex items-center gap-2 font-semibold text-slate-800">
              <MapPin className="h-4 w-4 text-teal-600" />
              Location
            </div>
            <p>{gym.gymAddress || 'Address not configured'}</p>
            {hasMapCoords && (
              <a
                href={`https://www.google.com/maps?q=${gym.gymLat},${gym.gymLng}`}
                target="_blank"
                rel="noreferrer"
                className="inline-block text-xs font-medium text-teal-700 hover:underline"
              >
                View on Google Maps →
              </a>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center gap-2 font-semibold text-slate-800">
              <Clock className="h-4 w-4 text-teal-600" />
              Opening Hours
            </div>
            <p>{gym.gymTimings || 'Mon–Sat: 5:30 AM – 10:00 PM'}</p>
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-slate-800">Contact Us</div>
            {gym.gymPhone && (
              <p className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-teal-600" />
                {gym.gymPhone}
              </p>
            )}
            {gym.gymEmail && (
              <p className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-teal-600" />
                {gym.gymEmail}
              </p>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
