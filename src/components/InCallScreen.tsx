import { useEffect, useState } from 'react';
import {
  Grid3x3,
  Mic,
  MicOff,
  PhoneOff,
  UserPlus,
  Users,
  Video,
  Volume2,
  X,
} from 'lucide-react';
import type { CallerProfile, VoiceScenarioId } from '../types/call';
import { formatDuration } from '../utils/callHelpers';
import { callAudio } from '../utils/audio';
import { CallerAvatar } from './CallerAvatar';

interface InCallScreenProps {
  caller: CallerProfile;
  voiceScenarioId: VoiceScenarioId;
  isMuted: boolean;
  isSpeaker: boolean;
  voiceAmplitude: number;
  currentLine: string | null;
  onToggleMute: () => void;
  onToggleSpeaker: () => void;
  onEndCall: () => void;
}

const KEYPAD_KEYS = [
  { digit: '1', sub: '' },
  { digit: '2', sub: 'ABC' },
  { digit: '3', sub: 'DEF' },
  { digit: '4', sub: 'GHI' },
  { digit: '5', sub: 'JKL' },
  { digit: '6', sub: 'MNO' },
  { digit: '7', sub: 'PQRS' },
  { digit: '8', sub: 'TUV' },
  { digit: '9', sub: 'WXYZ' },
  { digit: '*', sub: '' },
  { digit: '0', sub: '+' },
  { digit: '#', sub: '' },
];

export function InCallScreen({
  caller,
  voiceScenarioId,
  isMuted,
  isSpeaker,
  voiceAmplitude,
  currentLine,
  onToggleMute,
  onToggleSpeaker,
  onEndCall,
}: InCallScreenProps) {
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [showKeypad, setShowKeypad] = useState(false);
  const [dialedDigits, setDialedDigits] = useState('');
  const [showContactCard, setShowContactCard] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const handleDigitPress = (digit: string) => {
    callAudio.playDtmfTone(digit);
    callAudio.triggerTapHaptic();
    setDialedDigits((prev) => `${prev}${digit}`.slice(-18));
  };

  const waveHeights = [0.45, 0.85, 1.0, 0.72, 0.52];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${caller.name} ile aktif görüşme`}
      data-testid="in-call-screen"
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#07080a] text-[#f4f4f6] select-none pt-safe-screen pb-safe-screen px-6"
    >
      {/* Top Identity & Live Timer */}
      <div className="flex flex-col items-center text-center pt-4">
        <div className="mb-3">
          <CallerAvatar
            name={caller.name}
            color={caller.avatarColor}
            size="lg"
            variant={caller.theme === 'android' ? 'circle' : 'tile'}
          />
        </div>
        <h2 className="text-[24px] sm:text-[28px] font-medium tracking-[0.2px] text-white">
          {caller.name}
        </h2>
        <p className="text-[13px] text-[#9c9c9d] tabular-figures mt-1">
          {caller.number} · {caller.label}
        </p>

        <div className="mt-2.5 flex items-center gap-2.5">
          <span
            data-testid="call-duration"
            className="tabular-figures text-[16px] font-medium text-[#59d499]"
          >
            {formatDuration(elapsedSeconds)}
          </span>
          {voiceScenarioId !== 'none' && (
            <div
              className="flex items-end gap-0.5 h-3.5"
              aria-label="Ahize ses simülasyonu aktif"
            >
              {waveHeights.map((mult, idx) => {
                const activeScale = Math.max(0.25, voiceAmplitude * mult);
                return (
                  <span
                    key={idx}
                    className="w-0.5 rounded-full bg-[#59d499] transition-transform duration-150"
                    style={{
                      height: '13px',
                      transform: `scaleY(${activeScale})`,
                      transformOrigin: 'bottom',
                    }}
                  />
                );
              })}
            </div>
          )}
        </div>

        {(currentLine || actionNotice) && (
          <p className="mt-3 max-w-xs text-[13px] text-[#cdcdcd] bg-[#0d0d0d] border border-[#242728] rounded-[8px] px-3.5 py-2 leading-[1.5]">
            {actionNotice ?? `“${currentLine}”`}
          </p>
        )}
      </div>

      {/* Middle: 6-Button Control Grid, DTMF Keypad, or Contact Card */}
      <div className="w-full max-w-xs mx-auto my-auto py-4">
        {showKeypad ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between bg-[#0d0d0d] border border-[#242728] rounded-[8px] px-3.5 py-2 min-h-[44px]">
              <span className="tabular-figures text-[16px] tracking-wider text-white truncate">
                {dialedDigits || 'Tuş Takımı'}
              </span>
              <button
                type="button"
                onClick={() => setShowKeypad(false)}
                aria-label="Tuş takımını kapat"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#9c9c9d] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-3 justify-items-center">
              {KEYPAD_KEYS.map((item) => (
                <button
                  key={item.digit}
                  type="button"
                  onClick={() => handleDigitPress(item.digit)}
                  className="w-16 h-16 rounded-full bg-[#101111] border border-[#242728] hover:bg-[#18191a] active:bg-[#121212] flex flex-col items-center justify-center transition-colors focus-visible:outline-none focus-visible:border-white/40"
                >
                  <span className="text-[20px] font-medium leading-none text-white">
                    {item.digit}
                  </span>
                  {item.sub && (
                    <span className="text-[10px] tracking-[0.4px] text-[#9c9c9d] mt-1">
                      {item.sub}
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>
        ) : showContactCard ? (
          <div className="rounded-[10px] bg-[#0d0d0d] border border-[#242728] p-5 space-y-3">
            <div className="flex items-center justify-between border-b border-[#242728] pb-2.5">
              <span className="text-[14px] font-medium tracking-[0.2px] text-white">
                Kişi Bilgisi
              </span>
              <button
                type="button"
                onClick={() => setShowContactCard(false)}
                aria-label="Kişi bilgisini kapat"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center text-[#9c9c9d] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-1.5 text-[13px]">
              <p className="text-[#9c9c9d]">
                Ad: <span className="text-white font-medium">{caller.name}</span>
              </p>
              <p className="text-[#9c9c9d]">
                Numara:{' '}
                <span className="text-white tabular-figures">
                  {caller.number}
                </span>
              </p>
              <p className="text-[#9c9c9d]">
                Etiket: <span className="text-white">{caller.label}</span>
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-y-6 gap-x-4 justify-items-center">
            {/* 1. Mute */}
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={onToggleMute}
                aria-pressed={isMuted}
                aria-label={isMuted ? 'Sesi Aç' : 'Sessize Al'}
                data-testid="mute-btn"
                className={`w-16 h-16 rounded-full border flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:border-white/40 ${
                  isMuted
                    ? 'bg-white border-white text-black'
                    : 'bg-[#101111] border-[#242728] hover:bg-[#18191a] text-white'
                }`}
              >
                {isMuted ? (
                  <MicOff className="w-5 h-5" />
                ) : (
                  <Mic className="w-5 h-5" />
                )}
              </button>
              <span className="text-[12px] font-medium tracking-[0.2px] text-[#cdcdcd] whitespace-nowrap">
                Sessize Al
              </span>
            </div>

            {/* 2. Keypad */}
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActionNotice(null);
                  setShowKeypad(true);
                }}
                aria-label="Klavye"
                data-testid="keypad-btn"
                className="w-16 h-16 rounded-full bg-[#101111] border border-[#242728] hover:bg-[#18191a] text-white flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:border-white/40"
              >
                <Grid3x3 className="w-5 h-5" />
              </button>
              <span className="text-[12px] font-medium tracking-[0.2px] text-[#cdcdcd] whitespace-nowrap">
                Klavye
              </span>
            </div>

            {/* 3. Speaker */}
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={onToggleSpeaker}
                aria-pressed={isSpeaker}
                aria-label={isSpeaker ? 'Hoparlörü Kapat' : 'Hoparlörü Aç'}
                data-testid="speaker-btn"
                className={`w-16 h-16 rounded-full border flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:border-white/40 ${
                  isSpeaker
                    ? 'bg-white border-white text-black'
                    : 'bg-[#101111] border-[#242728] hover:bg-[#18191a] text-white'
                }`}
              >
                <Volume2 className="w-5 h-5" />
              </button>
              <span className="text-[12px] font-medium tracking-[0.2px] text-[#cdcdcd] whitespace-nowrap">
                Hoparlör
              </span>
            </div>

            {/* 4. Add Call */}
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setActionNotice('İkinci hat konferans modu bu aramada kapalı.')
                }
                aria-label="Arama Ekle"
                className="w-16 h-16 rounded-full bg-[#101111] border border-[#242728] hover:bg-[#18191a] text-white flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:border-white/40"
              >
                <UserPlus className="w-5 h-5" />
              </button>
              <span className="text-[12px] font-medium tracking-[0.2px] text-[#cdcdcd] whitespace-nowrap">
                Arama Ekle
              </span>
            </div>

            {/* 5. Video */}
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setActionNotice('Karşı taraf görüntülü görüşmeyi desteklemiyor.')
                }
                aria-label="Görüntülü"
                className="w-16 h-16 rounded-full bg-[#101111] border border-[#242728] hover:bg-[#18191a] text-white flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:border-white/40"
              >
                <Video className="w-5 h-5" />
              </button>
              <span className="text-[12px] font-medium tracking-[0.2px] text-[#cdcdcd] whitespace-nowrap">
                Görüntülü
              </span>
            </div>

            {/* 6. Contacts */}
            <div className="flex flex-col items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setActionNotice(null);
                  setShowContactCard(true);
                }}
                aria-label="Kişiler"
                className="w-16 h-16 rounded-full bg-[#101111] border border-[#242728] hover:bg-[#18191a] text-white flex items-center justify-center transition-colors focus-visible:outline-none focus-visible:border-white/40"
              >
                <Users className="w-5 h-5" />
              </button>
              <span className="text-[12px] font-medium tracking-[0.2px] text-[#cdcdcd] whitespace-nowrap">
                Kişiler
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Bottom End Call Button */}
      <div className="flex flex-col items-center pb-4">
        <button
          type="button"
          onClick={onEndCall}
          aria-label="Çağrıyı Sonlandır"
          data-testid="end-call-btn"
          className="w-[70px] h-[70px] rounded-full bg-[#ff6161] active:scale-95 text-[#07080a] flex items-center justify-center transition-transform focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
        >
          <PhoneOff className="w-7 h-7" />
        </button>
      </div>
    </div>
  );
}
