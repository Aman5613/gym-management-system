import { useCallback, useEffect, useRef, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CameraOff, ChevronDown, ChevronUp, KeyRound, MapPin, QrCode } from 'lucide-react';
import { getMyAttendance, scanAttendance } from '../../apis/attendanceApi';
import DataTable from '../../components/DataTable';
import Modal from '../../components/Modal';
import theme from '../../theme/theme';
import { formatISTDateForInput, formatISTDateTime } from '../../utils/formatDate';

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
  const [selectedDate, setSelectedDate] = useState('');
  const [historyLoading, setHistoryLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [scanModalOpen, setScanModalOpen] = useState(false);
  const [modalError, setModalError] = useState('');

  // Collapsible manual QR fallback
  const [manualOpen, setManualOpen] = useState(false);
  const [manualToken, setManualToken] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState('');

  const processingRef = useRef(false);
  const scannerRef = useRef(null);
  const submitRef = useRef(null);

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

  const stopCamera = useCallback(async () => {
    const instance = scannerRef.current;
    if (!instance) return;
    try {
      if (instance.isScanning) {
        await instance.stop();
      }
      await instance.clear();
    } catch {
      // Ignore cleanup errors
    } finally {
      scannerRef.current = null;
      setCameraActive(false);
    }
  }, []);

  const submitQrCheckIn = useCallback(
    async (rawToken) => {
      const qrToken = String(rawToken || '').trim();
      if (!qrToken) {
        setModalError('QR code token is required.');
        return;
      }
      if (processingRef.current) return;

      processingRef.current = true;
      setSubmitting(true);
      setModalError('');
      setFeedback({ type: '', message: '' });

      try {
        const { lat, lng } = await getCurrentPosition();
        const res = await scanAttendance({ qrToken, lat, lng });
        await stopCamera();
        setScanModalOpen(false);
        setFeedback({
          type: 'success',
          message: res.message || 'Attendance marked successfully!',
        });
        setManualToken('');
        await loadHistory();
      } catch (err) {
        setModalError(
          err.response?.data?.message || err.message || 'Failed to mark attendance.'
        );
      } finally {
        setSubmitting(false);
        setTimeout(() => {
          processingRef.current = false;
        }, 1500);
      }
    },
    [loadHistory, stopCamera]
  );

  useEffect(() => {
    submitRef.current = submitQrCheckIn;
  }, [submitQrCheckIn]);

  const startCamera = useCallback(async () => {
    if (cameraStarting || cameraActive) return;
    setCameraError('');

    if (!window.isSecureContext) {
      setCameraError('Camera requires HTTPS or localhost. Please open the site over HTTPS.');
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera API is not supported in this browser.');
      return;
    }

    setCameraStarting(true);
    try {
      await stopCamera();

      // Explicitly request camera permission from the browser first
      let tempStream = null;
      try {
        tempStream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
      } catch {
        tempStream = await navigator.mediaDevices.getUserMedia({ video: true });
      }
      tempStream.getTracks().forEach((track) => track.stop());

      const html5Qr = new Html5Qrcode('door-qr-reader');
      scannerRef.current = html5Qr;

      const config = { fps: 10, qrbox: { width: 240, height: 240 } };
      const onScanSuccess = (decodedText) => {
        submitRef.current?.(decodedText);
      };

      try {
        await html5Qr.start({ facingMode: 'environment' }, config, onScanSuccess, () => {});
      } catch {
        const cameras = await Html5Qrcode.getCameras();
        if (!cameras || cameras.length === 0) {
          throw new Error('No camera found on this device.');
        }
        await html5Qr.start(cameras[0].id, config, onScanSuccess, () => {});
      }

      setCameraActive(true);
    } catch (err) {
      setCameraError(
        err?.message || 'Unable to open camera. Please allow camera permission in your browser.'
      );
      await stopCamera();
    } finally {
      setCameraStarting(false);
    }
  }, [cameraActive, cameraStarting, stopCamera]);

  useEffect(() => {
    if (!scanModalOpen) {
      stopCamera();
      return;
    }

    const timer = setTimeout(() => {
      startCamera();
    }, 100);

    return () => {
      clearTimeout(timer);
      stopCamera();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanModalOpen]);

  const handleOpenScanModal = () => {
    setModalError('');
    setCameraError('');
    setManualOpen(false);
    setScanModalOpen(true);
  };

  const handleCloseScanModal = async () => {
    await stopCamera();
    setScanModalOpen(false);
  };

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
        return dt ? formatISTDateTime(dt) : '';
      },
      render: (row) => {
        const dt = row.checkInTime || row.createdAt;
        return formatISTDateTime(dt);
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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Gym Check-In</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-500">
            <MapPin className="h-4 w-4 text-teal-600" />
            Scan the entrance QR code. Your browser GPS is verified automatically.
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpenScanModal}
          className={theme.components.buttonPrimary}
        >
          <QrCode className="h-4 w-4" />
          Mark Attendance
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

      <Modal
        isOpen={scanModalOpen}
        onClose={handleCloseScanModal}
        title="Scan Door QR Code"
        maxWidth="max-w-lg"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-500">
              {submitting
                ? 'Verifying location & marking attendance...'
                : cameraActive
                ? 'Point your camera at the gym door QR code.'
                : 'Starting camera...'}
            </span>
            {cameraActive ? (
              <button
                type="button"
                onClick={stopCamera}
                className={theme.components.buttonSecondary}
              >
                <CameraOff className="h-4 w-4" />
                Stop Camera
              </button>
            ) : (
              <button
                type="button"
                onClick={startCamera}
                disabled={cameraStarting}
                className={theme.components.buttonPrimary}
              >
                <Camera className="h-4 w-4" />
                {cameraStarting ? 'Opening...' : 'Retry Camera'}
              </button>
            )}
          </div>

          {modalError && (
            <div className={`rounded-lg px-4 py-3 text-sm ${theme.colors.status.danger}`}>
              {modalError}
            </div>
          )}

          {cameraError && (
            <div className={`rounded-lg px-4 py-3 text-sm ${theme.colors.status.danger}`}>
              {cameraError}
            </div>
          )}

          <div
            id="door-qr-reader"
            className="mx-auto min-h-[260px] w-full overflow-hidden rounded-xl border border-stone-200 bg-stone-50 p-2"
          />

          <div className="border-t border-stone-200 pt-3">
            <button
              type="button"
              onClick={() => setManualOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 text-sm font-medium text-teal-700 hover:text-teal-800"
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
      </Modal>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">My Attendance History</h2>
        {historyLoading ? (
          <div className={`${theme.components.card} p-8 text-center text-sm text-slate-500`}>
            Loading attendance history...
          </div>
        ) : (
          (() => {
            const filteredHistory = selectedDate
              ? history.filter((r) => r.dateKey === selectedDate)
              : history;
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
                    Showing {filteredHistory.length} of {history.length} record{history.length === 1 ? '' : 's'}
                  </span>
                </div>

                <DataTable
                  data={filteredHistory}
                  columns={columns}
                  pageSize={10}
                  searchPlaceholder="Search by date or method..."
                  exportFileName="my-attendance"
                  emptyMessage="No attendance records yet."
                />
              </div>
            );
          })()
        )}
      </section>
    </main>
  );
}
