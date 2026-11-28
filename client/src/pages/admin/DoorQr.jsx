import { useCallback, useEffect, useState } from 'react';
import { Printer, QrCode, RefreshCw } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { getDoorQr } from '../../apis/attendanceApi';
import theme from '../../theme/theme';

const DEFAULT_REFRESH_SECONDS = 45;

export default function DoorQr() {
  const [qrToken, setQrToken] = useState('');
  const [qrMode, setQrMode] = useState('static');
  const [refreshSeconds, setRefreshSeconds] = useState(DEFAULT_REFRESH_SECONDS);
  const [countdown, setCountdown] = useState(DEFAULT_REFRESH_SECONDS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDoorQr = useCallback(async () => {
    setError('');
    try {
      const data = await getDoorQr();
      const mode = data.qrMode === 'rotating' ? 'rotating' : 'static';
      const intervalSec = Number(data.refreshSeconds) || DEFAULT_REFRESH_SECONDS;
      setQrToken(data.qrToken || '');
      setQrMode(mode);
      setRefreshSeconds(intervalSec);
      setCountdown(intervalSec);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load door QR code.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDoorQr();
  }, [fetchDoorQr]);

  useEffect(() => {
    if (qrMode !== 'rotating') return undefined;

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          fetchDoorQr();
          return refreshSeconds;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [qrMode, refreshSeconds, fetchDoorQr]);

  return (
    <main className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Door Check-In QR</h1>
          <p className="mt-1 text-sm text-slate-500">
            Display this QR code at the gym entrance for geo-fenced member check-ins.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={fetchDoorQr}
            disabled={loading}
            className={theme.components.buttonSecondary}
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          {qrMode === 'static' && qrToken && (
            <button
              type="button"
              onClick={() => window.print()}
              className={theme.components.buttonPrimary}
            >
              <Printer className="h-4 w-4" />
              Print Door QR
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className={`rounded-lg px-4 py-3 text-sm ${theme.colors.status.danger} print:hidden`}>
          {error}
        </div>
      )}

      <div className={`${theme.components.card} flex flex-col items-center p-8 text-center`}>
        <div className="mb-4 flex items-center gap-2">
          <QrCode className="h-5 w-5 text-indigo-600" />
          <span
            className={`${theme.components.badge} ${
              qrMode === 'rotating' ? theme.colors.status.info : theme.colors.status.success
            }`}
          >
            {qrMode === 'rotating' ? 'Rotating Security QR' : 'Static Door QR'}
          </span>
        </div>

        {loading && !qrToken ? (
          <div className="flex h-[292px] items-center justify-center text-sm text-slate-500">
            Loading QR code...
          </div>
        ) : qrToken ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
            <QRCodeSVG value={qrToken} size={260} />
          </div>
        ) : (
          <div className="flex h-[292px] items-center justify-center text-sm text-slate-500">
            QR code unavailable.
          </div>
        )}

        <p className="mt-5 text-base font-semibold text-slate-900">
          Scan at Gym Entrance to Check In
        </p>

        {qrMode === 'rotating' ? (
          <p className="mt-2 text-sm text-slate-600">
            Auto-refreshing in{' '}
            <span className="font-mono font-semibold text-indigo-600">{countdown}s</span>
          </p>
        ) : (
          <p className="mt-2 text-sm text-slate-500">
            Static door code — you can print and mount this at the reception desk.
          </p>
        )}
      </div>
    </main>
  );
}
