import { useState } from 'react';
import { Clock, MessageSquare, Phone, PhoneOff } from 'lucide-react';
import type { CallerProfile } from '../types/call';
import { CallerAvatar } from './CallerAvatar';

interface IncomingCallScreenProps {
  caller: CallerProfile;
  onAnswer: () => void;
  onReject: () => void;
}

const QUICK_REPLIES = [
  'Şu an toplantıdayım, sonra arayayım.',
  'Birazdan dönüş yapacağım.',
  'Yoldayım, 10 dakikaya oradayım.',
];

export function IncomingCallScreen({
  caller,
  onAnswer,
  onReject,
}: IncomingCallScreenProps) {
  const [helperNotice, setHelperNotice] = useState<string | null>(null);
  const [showMessageSheet, setShowMessageSheet] = useState(false);

  if (caller.theme === 'ios') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`${caller.name} gelen arama ekranı`}
        data-testid="incoming-call-screen"
        data-theme="ios"
        className="fixed inset-0 z-50 flex flex-col justify-between text-[#f4f4f6] overflow-hidden select-none pt-safe-screen pb-safe-screen px-6 bg-[#07080a]"
        style={{
          background: `radial-gradient(circle at 50% 10%, ${caller.avatarColor}2a 0%, #0d0d0d 45%, #07080a 100%)`,
        }}
      >
        <div
          aria-hidden="true"
          className="absolute inset-0 backdrop-blur-2xl bg-[#07080a]/45 pointer-events-none"
        />

        {/* Top caller identity */}
        <div className="relative z-10 flex flex-col items-center text-center pt-6 sm:pt-10">
          <div className="flex items-center gap-1.5 text-[13px] font-medium tracking-[0.2px] text-white/72 mb-2">
            <Phone className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{caller.label}</span>
            <span aria-hidden="true">·</span>
            <span>gelen arama</span>
          </div>
          <h2 className="font-display-raycast text-[32px] sm:text-[40px] font-semibold leading-[1.15] text-white text-balance max-w-sm">
            {caller.name}
          </h2>
          <p className="mt-1.5 text-[15px] text-[#9c9c9d] tabular-figures">
            {caller.number}
          </p>
        </div>

        {/* Center feedback / quick message drawer */}
        <div className="relative z-10 flex flex-col items-center justify-center my-auto px-2">
          {helperNotice && (
            <div className="rounded-[8px] bg-[#101111]/95 border border-[#242728] px-4 py-2.5 text-[13px] text-[#cdcdcd] text-center max-w-xs">
              {helperNotice}
            </div>
          )}

          {showMessageSheet && (
            <div className="w-full max-w-xs rounded-[10px] bg-[#0d0d0d]/95 backdrop-blur-xl border border-[#242728] p-2.5 space-y-1">
              <p className="text-[12px] font-medium tracking-[0.2px] text-[#9c9c9d] px-2.5 py-1.5">
                Hızlı Yanıtla ve Reddet
              </p>
              {QUICK_REPLIES.map((msg) => (
                <button
                  key={msg}
                  type="button"
                  onClick={() => {
                    setShowMessageSheet(false);
                    onReject();
                  }}
                  className="w-full text-left text-[13px] text-[#f4f4f6] hover:bg-[#121212] rounded-[6px] px-2.5 py-2.5 transition-colors min-h-[44px]"
                >
                  {msg}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setShowMessageSheet(false)}
                className="w-full text-center text-[12px] font-medium text-[#9c9c9d] hover:text-white py-2 min-h-[40px]"
              >
                Vazgeç
              </button>
            </div>
          )}
        </div>

        {/* Bottom iOS auxiliary + Decline / Accept controls */}
        <div className="relative z-10 w-full max-w-sm mx-auto pb-4 space-y-8">
          <div className="grid grid-cols-2 gap-6 px-6">
            <button
              type="button"
              onClick={() => {
                setShowMessageSheet(false);
                setHelperNotice('15 dakika sonrası için anımsatıcı işaretlendi.');
              }}
              className="flex flex-col items-center gap-1.5 text-white/75 hover:text-white transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/40 rounded-[8px] py-1"
            >
              <Clock className="w-5 h-5" />
              <span className="text-[12px] font-medium tracking-[0.2px]">
                Anımsat
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setHelperNotice(null);
                setShowMessageSheet((prev) => !prev);
              }}
              className="flex flex-col items-center gap-1.5 text-white/75 hover:text-white transition-colors min-h-[44px] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/40 rounded-[8px] py-1"
            >
              <MessageSquare className="w-5 h-5" />
              <span className="text-[12px] font-medium tracking-[0.2px]">
                Mesaj
              </span>
            </button>
          </div>

          <div className="flex items-center justify-between px-6">
            <div className="flex flex-col items-center gap-2.5">
              <button
                type="button"
                onClick={onReject}
                aria-label="Aramayı Reddet"
                data-testid="reject-call-btn"
                className="w-[70px] h-[70px] rounded-full bg-[#ff3b30] active:scale-95 text-white flex items-center justify-center transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <PhoneOff className="w-7 h-7" />
              </button>
              <span className="text-[13px] font-medium tracking-[0.2px] text-[#cdcdcd]">
                Reddet
              </span>
            </div>

            <div className="flex flex-col items-center gap-2.5">
              <button
                type="button"
                onClick={onAnswer}
                aria-label="Aramayı Kabul Et"
                data-testid="answer-call-btn"
                className="w-[70px] h-[70px] rounded-full bg-[#34c759] active:scale-95 text-white flex items-center justify-center transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <Phone className="w-7 h-7" />
              </button>
              <span className="text-[13px] font-medium tracking-[0.2px] text-[#cdcdcd]">
                Kabul Et
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Android OneUI / Pixel style incoming call screen on Raycast #07080a dark canvas
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${caller.name} gelen arama ekranı`}
      data-testid="incoming-call-screen"
      data-theme="android"
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#07080a] text-[#f4f4f6] select-none pt-safe-screen pb-safe-screen px-6"
    >
      <div className="flex flex-col items-center text-center pt-6 sm:pt-10">
        <p className="text-[13px] font-medium tracking-[0.2px] text-[#9c9c9d]">
          Gelen arama · {caller.label}
        </p>
        <h2 className="mt-2 font-display-raycast text-[32px] sm:text-[40px] font-semibold leading-[1.15] text-white text-balance max-w-sm">
          {caller.name}
        </h2>
        <p className="mt-1.5 text-[15px] text-[#9c9c9d] tabular-figures">
          {caller.number}
        </p>
      </div>

      <div className="flex flex-col items-center justify-center my-auto">
        <CallerAvatar
          name={caller.name}
          color={caller.avatarColor}
          size="xl"
          variant="circle"
          showPulse
        />
        <p className="mt-8 text-[12px] tracking-[0.4px] text-[#6a6b6c]">
          Cevaplamak veya reddetmek için dokunun
        </p>
      </div>

      <div className="w-full max-w-sm mx-auto pb-6 flex items-center justify-between px-6">
        <div className="flex flex-col items-center gap-2.5">
          <button
            type="button"
            onClick={onReject}
            aria-label="Aramayı Reddet"
            data-testid="reject-call-btn"
            className="w-[70px] h-[70px] rounded-full bg-[#ff6161] active:scale-95 text-[#07080a] flex items-center justify-center transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            <PhoneOff className="w-7 h-7" />
          </button>
          <span className="text-[13px] font-medium tracking-[0.2px] text-[#cdcdcd]">
            Reddet
          </span>
        </div>

        <div className="flex flex-col items-center gap-2.5">
          <div className="relative inline-flex items-center justify-center">
            <span
              aria-hidden="true"
              className="absolute inset-0 rounded-full bg-[#59d499]/30 animate-ring-ripple pointer-events-none"
            />
            <button
              type="button"
              onClick={onAnswer}
              aria-label="Aramayı Kabul Et"
              data-testid="answer-call-btn"
              className="relative z-10 w-[70px] h-[70px] rounded-full bg-[#59d499] active:scale-95 text-[#07080a] flex items-center justify-center transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              <Phone className="w-7 h-7" />
            </button>
          </div>
          <span className="text-[13px] font-medium tracking-[0.2px] text-[#cdcdcd]">
            Kabul Et
          </span>
        </div>
      </div>
    </div>
  );
}
