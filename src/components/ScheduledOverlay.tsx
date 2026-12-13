import { useEffect, useState } from 'react';
import { PhoneOff, X } from 'lucide-react';
import type { CallerProfile } from '../types/call';
import {
  formatDuration,
  getCountdownRingOffset,
} from '../utils/callHelpers';
import { CallerAvatar } from './CallerAvatar';

interface ScheduledOverlayProps {
  caller: CallerProfile;
  totalDelaySeconds: number;
  triggerTimestamp: number;
  onCancel: () => void;
}

const RING_RADIUS = 86;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function ScheduledOverlay({
  caller,
  totalDelaySeconds,
  triggerTimestamp,
  onCancel,
}: ScheduledOverlayProps) {
  const [remainingSeconds, setRemainingSeconds] = useState<number>(() =>
    Math.max(0, Math.ceil((triggerTimestamp - Date.now()) / 1000))
  );

  useEffect(() => {
    const updateRemaining = () => {
      const diffMs = Math.max(0, triggerTimestamp - Date.now());
      setRemainingSeconds(Math.ceil(diffMs / 1000));
    };

    updateRemaining();
    const interval = window.setInterval(updateRemaining, 200);
    return () => window.clearInterval(interval);
  }, [triggerTimestamp]);

  const strokeDashoffset = getCountdownRingOffset(
    remainingSeconds,
    totalDelaySeconds,
    RING_CIRCUMFERENCE
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Zamanlanmış Sahte Arama Geri Sayımı"
      data-testid="scheduled-overlay"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#07080a]/96 backdrop-blur-md text-[#f4f4f6] px-4 pt-safe-screen pb-safe-screen"
    >
      <div className="w-full max-w-md rounded-[16px] bg-[#0d0d0d] border border-[#242728] overflow-hidden">
        {/* Top bar */}
        <div className="px-4 py-3 border-b border-[#242728] bg-[#101111] flex items-center justify-between">
          <span className="text-[13px] font-medium tracking-[0.2px] text-[#cdcdcd]">
            Arama Zamanlandı
          </span>
          <div className="flex items-center gap-2">
            <kbd className="hidden sm:inline-flex keycap-glyph" aria-hidden="true">
              Esc
            </kbd>
            <button
              type="button"
              onClick={onCancel}
              aria-label="Zamanlanmış aramayı kapat ve iptal et"
              className="min-h-[36px] min-w-[36px] rounded-[6px] flex items-center justify-center text-[#9c9c9d] hover:text-white hover:bg-[#18191a] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Countdown Body */}
        <div className="p-6 flex flex-col items-center text-center">
          <div className="relative w-52 h-52 flex items-center justify-center mb-6">
            <svg
              viewBox="0 0 200 200"
              className="w-full h-full -rotate-90"
              aria-hidden="true"
            >
              <circle
                cx="100"
                cy="100"
                r={RING_RADIUS}
                fill="none"
                stroke="#242728"
                strokeWidth="6"
              />
              <circle
                cx="100"
                cy="100"
                r={RING_RADIUS}
                fill="none"
                stroke="#ffffff"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={strokeDashoffset}
                className="transition-[stroke-dashoffset] duration-300 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                data-testid="countdown-timer"
                className="tabular-figures text-[44px] font-semibold leading-none tracking-tight text-white"
              >
                {formatDuration(remainingSeconds)}
              </span>
              <span className="text-[12px] tracking-[0.4px] text-[#9c9c9d] mt-2">
                Aramaya kalan süre
              </span>
            </div>
          </div>

          <div className="w-full rounded-[8px] bg-[#101111] border border-[#242728] p-3.5 flex items-center gap-3.5 text-left">
            <CallerAvatar
              name={caller.name}
              color={caller.avatarColor}
              size="sm"
              variant="tile"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[14px] font-medium tracking-[0.2px] text-white truncate">
                {caller.name}
              </p>
              <p className="text-[13px] text-[#9c9c9d] tabular-figures truncate">
                {caller.number} · {caller.label}
              </p>
            </div>
            <span className="rounded-[4px] bg-[#121212] border border-[#242728] px-1.5 py-0.5 text-[11px] font-medium text-[#cdcdcd] shrink-0">
              {caller.theme === 'ios' ? 'iOS' : 'Android'}
            </span>
          </div>

          <p className="mt-4 text-[13px] text-[#9c9c9d] leading-[1.6]">
            Ekranı kilitleyebilir veya uygulamayı arka plana atabilirsiniz. Süre
            dolduğunda tam ekran sahte arama otomatik başlatılır.
          </p>

          <button
            type="button"
            onClick={onCancel}
            className="mt-6 w-full min-h-[44px] rounded-[8px] bg-[#18191a] border border-[#ff6161]/45 hover:bg-[#ff6161]/15 active:bg-[#ff6161]/20 text-[#ff6161] font-medium text-[14px] tracking-[0.2px] flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#ff6161]/50"
          >
            <PhoneOff className="w-4 h-4" />
            <span>Aramayı İptal Et</span>
          </button>
        </div>
      </div>
    </div>
  );
}
