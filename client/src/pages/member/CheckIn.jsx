import { useCallback, useEffect, useRef, useState } from 'react';
import { Html5QrcodeScanner } from 'html5-qrcode';
import { ChevronDown, ChevronUp, KeyRound, MapPin, QrCode } from 'lucide-react';
import { getMyAttendance, scanAttendance } from '../../apis/attendanceApi';
import DataTable from '../../components/DataTable';
import theme from '../../theme/theme';

const METHOD_LABELS = {
  qr_static: 'Static QR',
  qr_rotating: 'Rotating QR',
  manual: 'Manual',
};

const getCurrentPosition = () =>
  new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Geolocation is not supported by your browser.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location permission denied. Please enable GPS to check in.'));
        } else if (err.code === err.TIMEOUT) {
          reject(new Error('Location request timed out. Please try again.'));
        } else {
          reject(new Error('Unable to capture your GPS location.'));
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  });

export default function CheckIn() {
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  // Collapsible manual QR fallback
  const [manualOpen, setManualOpen] = useState(false);
  const [manualToken, setManualToken] = useState('');

  const processingRef = useRef(false);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const data = await getMyAttendance();
      setHistory(data.attendance || data.data || []);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load attendance history.',
      });
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const submitQrCheckIn = useCallback(
    async (rawToken) => {
      const qrToken = String(rawToken || '').trim();
      if (!qrToken) {
        setFeedback({ type: 'error', message: 'QR code token is required.' });
        return;
      }
      if (processingRef.current) return;

      processingRef.current = true;
      setSubmitting(true);
      setFeedback({ type: '', message: '' });

      try {
        const { lat, lng } = await getCurrentPosition();
        const res = await scanAttendance({ qrToken, lat, lng });
        setFeedback({
          type: 'success',
          message: res.message || 'Attendance marked successfully!',
        });
        setManualToken('');
        await loadHistory();
      } catch (err) {
        setFeedback({
          type: 'error',
          message:
            err.response?.data?.message || err.message || 'Failed to mark attendance.',
        });
      } finally {
        setSubmitting(false);
        setTimeout(() => {
          processingRef.current = false;
        }, 1500);
      }
    },
    [loadHistory]
  );

  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      'door-qr-reader',
      { fps: 10, qrbox: { width: 240, height: 240 } },
      false
    );

    scanner.render(
      (decodedText) => {
        submitQrCheckIn(decodedText);
      },
      () => {
        // Ignore per-frame scan misses
      }
    );

    return () => {
      scanner.clear().catch(() => {});
    };
  }, [submitQrCheckIn]);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    submitQrCheckIn(manualToken);
  };

  const columns = [
    {
      header: 'Date',
      accessor: 'dateKey',
      render: (row) => row.dateKey || '—',
    },
    {
      header: 'Check-in Time',
      accessor: 'checkInTime',
      exportValue: (row) => {
        const dt = row.checkInTime || row.createdAt;
        return dt ? new Date(dt).toLocaleString() : '';
      },
      render: (row) => {
        const dt = row.checkInTime || row.createdAt;
        return dt ? new Date(dt).toLocaleString() : '—';
      },
    },
    {
      header: 'Method',
      accessor: 'method',
      exportValue: (row) => METHOD_LABELS[row.method] || row.method || '—',
      render: (row) => (
        <span
          className={`${theme.components.badge} ${
            row.method === 'manual' ? theme.colors.status.info : theme.colors.status.success
          }`}
        >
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
      header: 'Status',
      accessor: 'isExpiredOverride',
      exportValue: (row) => (row.isExpiredOverride ? 'Expired Override' : 'Verified'),
      render: (row) =>
        row.isExpiredOverride ? (
          <span className={`${theme.components.badge} ${theme.colors.status.warning}`}>
            Expired Override
          </span>
        ) : (
          <span className={`${theme.components.badge} ${theme.colors.status.success}`}>
            Verified
          </span>
        ),
    },
  ];

  return (
    <main className="mx-auto max-w-5xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Gym Check-In</h1>
        <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
          <MapPin className="h-4 w-4 text-indigo-600" />
          Scan the entrance QR code. Your browser GPS is verified automatically.
        </p>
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

      <div className={`${theme.components.card} p-6`}>
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <QrCode className="h-5 w-5 text-indigo-600" />
            <h2 className="text-base font-semibold text-slate-900">Scan Door QR Code</h2>
          </div>
          {submitting && (
            <span className="text-xs font-medium text-indigo-600">
              Verifying location & marking attendance...
            </span>
          )}
        </div>

        <div
          id="door-qr-reader"
          className="mx-auto max-w-md overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2"
        />

        <div className="mt-5 border-t border-slate-200 pt-4">
          <button
            type="button"
            onClick={() => setManualOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
          >
            <KeyRound className="h-4 w-4" />
            Enter QR Code Manually
            {manualOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {manualOpen && (
            <form onSubmit={handleManualSubmit} className="mt-3 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                placeholder="Paste door QR token here..."
                disabled={submitting}
                className={theme.components.input}
              />
              <button
                type="submit"
                disabled={submitting || !manualToken.trim()}
                className={`${theme.components.buttonPrimary} shrink-0`}
              >
                {submitting ? 'Checking In...' : 'Submit Check-In'}
              </button>
            </form>
          )}
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">My Attendance History</h2>
        {historyLoading ? (
          <div className={`${theme.components.card} p-8 text-center text-sm text-slate-500`}>
            Loading attendance history...
          </div>
        ) : (
          <DataTable
            data={history}
            columns={columns}
            pageSize={10}
            searchPlaceholder="Search by date or method..."
            exportFileName="my-attendance"
            emptyMessage="No attendance records yet."
          />
        )}
      </section>
    </main>
  );
}
