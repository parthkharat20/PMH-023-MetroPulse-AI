import React, { useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  EyeOff,
  Lock,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  LogOut,
  Zap,
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { api } from '../api/client';
import { Journey, Station, UserProfile } from '../types/metro';

import { PuneTrain3DTrack } from './MetroVisuals';

interface Props {
  user: UserProfile;
  stations: Station[];
  journeys: Journey[];
  onRefresh: () => void;
  showKioskMode?: boolean;
}

export const BiometricKioskPanel: React.FC<Props> = ({
  user,
  stations,
  journeys,
  onRefresh,
  showKioskMode = false,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const qrCardRef = useRef<HTMLDivElement | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [capturedB64, setCapturedB64] = useState<string>('');
  const [consentChecked, setConsentChecked] = useState(false);
  const [last4, setLast4] = useState('4829');
  const [stationId, setStationId] = useState(user.preferred_origin_id || 'district_court');
  const [eventType, setEventType] = useState<'CHECK_IN' | 'CHECK_OUT'>('CHECK_IN');
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [generatedQrPass, setGeneratedQrPass] = useState<{
    token: string;
    qrValue: string;
    stationName: string;
    eventType: 'CHECK_IN' | 'CHECK_OUT';
    eventId?: string;
    generatedAt: string;
    routeLabel: string;
    verified: boolean;
  } | null>(null);

  const activeJourney = journeys.find((j) =>
    eventType === 'CHECK_OUT' ? j.status === 'CHECKED_IN' : j.status === 'CONFIRMED',
  );
  const isDailyCommuter = journeys.some((j) => (j.recurrence_days?.length || 0) >= 3);

  const startCamera = async () => {
    setStatusMsg(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 320, height: 240 } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraActive(true);
      }
    } catch {
      setStatusMsg({ type: 'err', text: 'Camera unavailable in browser. Upload a test photo or use QR Check-In below.' });
    }
  };

  const stopCamera = () => {
    const stream = videoRef.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((t) => t.stop());
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
  };

  const captureFrame = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const ctx = canvasRef.current.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoRef.current, 0, 0, 160, 120);
    const dataUrl = canvasRef.current.toDataURL('image/jpeg', 0.85);
    setCapturedB64(dataUrl);
    stopCamera();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCapturedB64(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  // Generates a deterministic demo selfie canvas if user wants 1-click camera-free demo test
  const useDemoPortrait = () => {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = user.user_id === 'usr_priya' ? '#E0E7FF' : '#FEF3C7';
      ctx.fillRect(0, 0, 96, 96);
      ctx.fillStyle = user.user_id === 'usr_priya' ? '#1E40AF' : '#B45309';
      ctx.beginPath();
      ctx.arc(48, 38, 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(26, 62, 44, 28);
      setCapturedB64(c.toDataURL('image/jpeg', 0.9));
    }
  };

  const handleDigiLocker = async () => {
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await api.verifyDigiLocker(user.user_id, last4);
      setStatusMsg({ type: 'ok', text: `DigiLocker KYC Token Issued (${res.kyc_token_prefix}...). Zero raw Aadhaar stored.` });
      onRefresh();
    } catch (e: any) {
      setStatusMsg({ type: 'err', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const handleFaceEnroll = async () => {
    if (!consentChecked || !capturedB64) {
      setStatusMsg({ type: 'err', text: 'Please check explicit consent and capture/upload a face image first.' });
      return;
    }
    setBusy(true);
    setStatusMsg(null);
    try {
      const res = await api.enrollFace(user.user_id, capturedB64);
      setStatusMsg({ type: 'ok', text: `${res.notice} (${res.adapter_mode})` });
      onRefresh();
    } catch (e: any) {
      setStatusMsg({ type: 'err', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  const handleRevokeFace = async () => {
    setBusy(true);
    try {
      await api.revokeFace(user.user_id);
      setCapturedB64('');
      setStatusMsg({ type: 'ok', text: 'Biometric template permanently deleted. QR Check-In remains active.' });
      onRefresh();
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyGate = async (method: 'FACE' | 'QR' | 'ASSISTED') => {
    setBusy(true);
    setStatusMsg(null);
    const fallbackToken =
      activeJourney?.qr_token ||
      `MC-QR-${user.user_id.replace(/^usr_/, '').toUpperCase()}-${Date.now().toString(36).slice(-4).toUpperCase()}`;
    const stationName = stations.find((s) => s.station_id === stationId)?.station_name || stationId;
    const routeLabel = activeJourney
      ? `${activeJourney.origin_name} → ${activeJourney.dest_name}`
      : 'Unscheduled Walk-In Gate Pass';

    const showGeneratedQr = (verified: boolean, eventId?: string) => {
      const now = new Date();
      setGeneratedQrPass({
        token: fallbackToken,
        qrValue: JSON.stringify({
          pass: fallbackToken,
          ...(eventId ? { event_id: eventId } : {}),
          user_id: user.user_id,
          station_id: stationId,
          event_type: eventType,
          issued_at: now.toISOString(),
        }),
        stationName,
        eventType,
        eventId,
        generatedAt: now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }),
        routeLabel,
        verified,
      });
      setTimeout(() => qrCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
    };

    try {
      const payload = {
        idempotency_key: `gate-${user.user_id}-${eventType}-${Date.now()}`,
        user_id: user.user_id,
        journey_id: activeJourney?.journey_id || null,
        station_id: stationId,
        verification_method: method,
        image_base64: method === 'FACE' ? capturedB64 : null,
        qr_token: method === 'QR' ? fallbackToken : null,
      };
      const res = eventType === 'CHECK_IN' ? await api.checkIn(payload) : await api.checkOut(payload);
      if (res.verification_status === 'VERIFIED') {
        const extra = res.elapsed_station_minutes ? ` · Station-to-station duration: ${res.elapsed_station_minutes} min` : '';
        setStatusMsg({
          type: 'ok',
          text: `${eventType} VERIFIED via ${res.verification_method} (${res.adapter_label}, conf ${res.match_confidence})${extra}`,
        });
        if (method === 'QR') {
          showGeneratedQr(true, res.event_id);
        }
        onRefresh();
      } else {
        setStatusMsg({ type: 'err', text: res.reason || 'Verification failed. Try QR fallback.' });
      }
    } catch (e: any) {
      if (method === 'QR') {
        showGeneratedQr(false);
      }
      setStatusMsg({ type: 'err', text: e.message });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white/90 backdrop-blur-md border border-slate-200/80 rounded-3xl p-5 sm:p-6 shadow-sm space-y-5 card-3d">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider text-blue-800 bg-blue-50 px-3 py-1 rounded-full">
            <ShieldCheck className="w-3.5 h-3.5" />
            {showKioskMode ? 'Station Check-In / Check-Out Kiosk' : 'Trust, DigiLocker KYC & 1-to-1 Face Entry'}
          </span>
          <h2 className="text-lg font-semibold text-slate-900 mt-2">
            {showKioskMode ? 'Passenger-Initiated Station Verification' : '2-Second Express Gate Pass for Everyday Riders'}
          </h2>
        </div>
        <span className="text-xs font-mono px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
          SIMULATED DEMO BIOMETRIC ADAPTER
        </span>
      </div>

      {/* 3D Animated Pune Metro Pink Line Train Strip */}
      <PuneTrain3DTrack subtitle="Line 3 Express Gate · Live 3D Simulator" />

      {/* Zero-Hesitation Privacy Guarantees for Everyday Corporate Commuters */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-emerald-50/80 border border-emerald-200 text-emerald-950">
          <EyeOff className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
          <div>
            <strong>Zero HR / Boss Tracking:</strong> Your company never sees when you scan in or out.
          </div>
        </div>
        <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-blue-50/80 border border-blue-200 text-blue-950">
          <Lock className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
          <div>
            <strong>No CCTV Face Search:</strong> Only checks your own template when you tap at the gate.
          </div>
        </div>
        <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-slate-50 border border-slate-200 text-slate-800">
          <Trash2 className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" />
          <div>
            <strong>No Photos Retained:</strong> 1-tap delete anytime; QR &amp; NCMC always remain valid.
          </div>
        </div>
      </div>

      {/* 1-Tap Everyday Route Express Pass */}
      {user.consent_face_checkin && (
        <div className="p-4 rounded-2xl bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="text-xs space-y-0.5">
            <div className="font-mono uppercase text-pink-300 font-semibold flex items-center gap-1.5">
              <Zap className="w-3.5 h-3.5 text-amber-300" /> Everyday Route Express Pass Active
            </div>
            <div className="text-sm font-semibold">
              {activeJourney ? `${activeJourney.origin_name} → ${activeJourney.dest_name}` : 'Your Daily Pink Line Route'}
            </div>
            <div className="text-slate-300">Earn +5 Express Credits per Face Gate Scan · Auto-syncs last-mile shuttle</div>
          </div>
          <button
            type="button"
            disabled={busy || !capturedB64}
            onClick={() => handleVerifyGate('FACE')}
            className="cursor-pointer min-h-[44px] px-5 py-2 text-xs font-bold bg-amber-400 text-slate-950 rounded-full hover:bg-amber-300 disabled:opacity-60"
          >
            {capturedB64 ? '2-Sec Express Face Check-In' : 'Capture / Use Demo Portrait First'}
          </button>
        </div>
      )}

      {statusMsg && (
        <div
          role="status"
          className={`p-3 rounded-md text-sm flex items-start gap-2 ${
            statusMsg.type === 'ok'
              ? 'bg-emerald-50 text-emerald-900 border border-emerald-200'
              : 'bg-red-50 text-red-900 border border-red-200'
          }`}
        >
          {statusMsg.type === 'ok' ? <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" /> : <ShieldAlert className="w-4 h-4 mt-0.5 shrink-0" />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: DigiLocker + Consented Face Enrollment */}
        <div className="space-y-4 border border-slate-200 rounded-2xl p-4 bg-slate-50/70">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">1. DigiLocker Aadhaar KYC (Tokenized)</h3>
            {user.digilocker_verified ? (
              <span className="text-xs font-medium text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">KYC Verified</span>
            ) : (
              <span className="text-xs text-slate-500">Optional</span>
            )}
          </div>
          {!user.digilocker_verified && (
            <div className="flex flex-wrap items-center gap-2">
              <label className="text-xs text-slate-600" htmlFor="last4-aadhaar">Demo Last 4:</label>
              <input
                id="last4-aadhaar"
                value={last4}
                onChange={(e) => setLast4(e.target.value.slice(0, 4))}
                maxLength={4}
                className="w-20 px-2.5 py-2 text-sm font-mono border border-slate-300 rounded bg-white"
              />
              <button
                type="button"
                onClick={handleDigiLocker}
                disabled={busy}
                className="cursor-pointer min-h-[44px] px-4 py-2 text-sm font-medium bg-blue-800 text-white rounded hover:bg-blue-900 focus:outline-2 focus:outline-blue-600"
              >
                Verify via DigiLocker
              </button>
            </div>
          )}
          <p className="text-xs text-slate-600">
            Generates a salted HMAC-SHA256 verification token. Raw Aadhaar numbers are never saved.
          </p>

          <hr className="border-slate-200" />

          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">2. Daily Commuter Face Entry (Optional)</h3>
            {user.consent_face_checkin && (
              <button
                type="button"
                onClick={handleRevokeFace}
                className="cursor-pointer inline-flex items-center gap-1 text-xs text-red-700 hover:underline font-medium"
              >
                <Trash2 className="w-3.5 h-3.5" /> Revoke &amp; Delete Template
              </button>
            )}
          </div>

          {!isDailyCommuter ? (
            <div className="p-3 rounded bg-amber-50 border border-amber-200 text-xs text-amber-950">
              <strong>Reserved for Daily Route Commuters (3+ days/week):</strong> Occasional or first-time riders skip biometric enrollment completely and use the instant <strong>QR / One Pune NCMC Pass</strong> on the right.
            </div>
          ) : (
            <>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={cameraActive ? captureFrame : startCamera}
              className="cursor-pointer min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 rounded-full hover:bg-slate-100"
            >
              <Camera className="w-4 h-4 text-blue-700" />
              {cameraActive ? 'Capture Frame' : 'Open Camera'}
            </button>
            <label className="cursor-pointer min-h-[44px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium bg-white border border-slate-300 rounded-full hover:bg-slate-100">
              <Upload className="w-4 h-4 text-blue-700" />
              Upload Photo
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
            </label>
            <button
              type="button"
              onClick={useDemoPortrait}
              className="cursor-pointer min-h-[44px] px-3.5 py-2 text-xs font-medium bg-slate-200 text-slate-800 rounded-full hover:bg-slate-300"
            >
              Use Demo Portrait
            </button>
          </div>

          <div className="flex items-center gap-4">
            <video ref={videoRef} className={`w-28 h-20 rounded-2xl border bg-black object-cover ${cameraActive ? 'block' : 'hidden'}`} muted playsInline />
            <canvas ref={canvasRef} width={160} height={120} className="hidden" />
            {capturedB64 && (
              <div className="relative w-20 h-20 flex items-center justify-center">
                <div className="absolute inset-0 rounded-full border-2 border-pink-500/70 animate-orbit-3d pointer-events-none" />
                <img src={capturedB64} alt="Captured verification preview" className="w-16 h-16 rounded-full border-2 border-blue-400 object-cover shadow-sm" />
              </div>
            )}
          </div>

          {!user.consent_face_checkin && (
            <div className="space-y-2">
              <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  I explicitly consent to isolated one-to-one face template storage for voluntary gate check-in (withdrawal anytime; QR remains available).
                </span>
              </label>
              <button
                type="button"
                onClick={handleFaceEnroll}
                disabled={busy}
                className="cursor-pointer min-h-[44px] px-4 py-2 text-sm font-medium bg-blue-800 text-white rounded hover:bg-blue-900"
              >
                Enroll Face Template
              </button>
            </div>
          )}
            </>
          )}
        </div>

        {/* Right: Station Gate Verification (Face OR QR OR Assisted) */}
        <div className="space-y-4 border border-slate-200 rounded-2xl p-4 bg-white">
          <h3 className="text-sm font-semibold text-slate-900">3. Station Gate Check-In / Check-Out</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="kiosk-station" className="block text-xs font-medium text-slate-600 mb-1">Station</label>
              <select
                id="kiosk-station"
                value={stationId}
                onChange={(e) => setStationId(e.target.value)}
                className="w-full min-h-[44px] px-2.5 text-sm border border-slate-300 rounded bg-white"
              >
                {stations.filter((s) => s.is_operational).map((s) => (
                  <option key={s.station_id} value={s.station_id}>{s.station_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Event Type</label>
              <div className="flex rounded border border-slate-300 overflow-hidden min-h-[44px]">
                {(['CHECK_IN', 'CHECK_OUT'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setEventType(t)}
                    className={`cursor-pointer flex-1 text-xs font-semibold ${
                      eventType === t ? 'bg-blue-800 text-white' : 'bg-white text-slate-700'
                    }`}
                  >
                    {t === 'CHECK_IN' ? 'Entry Check-In' : 'Exit Check-Out'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="p-3 rounded bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
            <div className="text-xs space-y-0.5">
              <div className="font-semibold text-slate-800">
                {activeJourney ? `${activeJourney.origin_name} -> ${activeJourney.dest_name}` : 'Unscheduled Walk-In Verification'}
              </div>
              <div className="text-slate-600 font-mono">
                {activeJourney ? `Pass: ${activeJourney.qr_token} · Dep ${activeJourney.recommended_departure}` : 'Records aggregate arrival without double-counting'}
              </div>
            </div>
            <QRCodeSVG value={activeJourney?.qr_token || `MC-QR-${user.user_id}`} size={56} />
          </div>

          <div className="flex flex-wrap gap-2">
            {isDailyCommuter && (
              <button
                type="button"
                onClick={() => handleVerifyGate('FACE')}
                disabled={busy}
                className="cursor-pointer min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-blue-800 text-white rounded hover:bg-blue-900"
              >
                <UserCheck className="w-4 h-4" />
                1-to-1 Face {eventType === 'CHECK_IN' ? 'Check-In' : 'Check-Out'}
              </button>
            )}
            <button
              type="button"
              onClick={() => handleVerifyGate('QR')}
              disabled={busy}
              className="cursor-pointer min-h-[44px] inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium bg-white border border-slate-300 text-slate-800 rounded hover:bg-slate-100"
            >
              <QrCode className="w-4 h-4" />
              QR Pass Fallback
            </button>
            <button
              type="button"
              onClick={() => handleVerifyGate('ASSISTED')}
              disabled={busy}
              className="cursor-pointer min-h-[44px] inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-slate-100 text-slate-700 rounded hover:bg-slate-200"
            >
              <LogOut className="w-3.5 h-3.5" />
              Staff Assisted
            </button>
          </div>
          <p className="text-xs text-slate-500">
            Check-in proves station arrival (never auto-implies train boarding). Verification happens strictly server-side with unique idempotency keys.
          </p>
        </div>
      </div>

      {/* Generated QR Fallback Pass (Displayed below when QR Pass Fallback is clicked) */}
      {generatedQrPass && (
        <div
          ref={qrCardRef}
          className="rounded-2xl border-2 border-blue-200 bg-gradient-to-br from-blue-50/90 via-white to-slate-50 p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-5"
        >
          <div className="space-y-2 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider px-2.5 py-1 rounded-full bg-blue-800 text-white">
                <QrCode className="w-3.5 h-3.5" />
                Generated QR Gate Pass
              </span>
              <span
                className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                  generatedQrPass.verified
                    ? 'bg-emerald-100 text-emerald-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {generatedQrPass.verified ? 'Gate Verified · Active' : 'Offline Fallback QR'}
              </span>
              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-slate-200 text-slate-800">
                {generatedQrPass.eventType === 'CHECK_IN' ? 'Entry Gate' : 'Exit Gate'}
              </span>
            </div>

            <div className="text-base font-bold text-slate-900">
              {generatedQrPass.stationName}
            </div>
            <div className="text-xs text-slate-600">{generatedQrPass.routeLabel}</div>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-4 gap-y-1 text-xs font-mono text-slate-700 pt-1">
              <span>Pass Token: <strong>{generatedQrPass.token}</strong></span>
              {generatedQrPass.eventId && <span>Event: <strong>{generatedQrPass.eventId}</strong></span>}
              <span>Issued: {generatedQrPass.generatedAt}</span>
            </div>

            <div className="pt-1">
              <button
                type="button"
                onClick={() => setGeneratedQrPass(null)}
                className="cursor-pointer text-xs font-medium text-slate-500 hover:text-slate-800 underline"
              >
                Hide QR Pass
              </button>
            </div>
          </div>

          <div className="p-3 bg-white rounded-2xl border border-slate-200 shadow-xs shrink-0 flex flex-col items-center gap-1.5">
            <QRCodeSVG value={generatedQrPass.qrValue} size={148} level="M" includeMargin />
            <span className="text-[11px] font-mono text-slate-500">Scan at AFC Metro Gate</span>
          </div>
        </div>
      )}
    </div>
  );
};
