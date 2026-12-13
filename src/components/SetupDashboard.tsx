import { useEffect, useState } from 'react';
import {
  BellRing,
  Clock,
  Phone,
  Play,
  Square,
  Vibrate,
  Volume2,
  X,
} from 'lucide-react';
import type {
  CallStatus,
  CallerProfile,
  RingtoneId,
  VoiceScenarioId,
} from '../types/call';
import {
  CALLER_LABELS,
  DELAY_PRESETS,
  RINGTONE_OPTIONS,
  VOICE_SCENARIOS,
} from '../data/presets';
import { formatDuration, formatTurkishPhone } from '../utils/callHelpers';

interface SetupDashboardProps {
  caller: CallerProfile;
  delaySeconds: number;
  ringtoneId: RingtoneId;
  voiceScenarioId: VoiceScenarioId;
  vibrate: boolean;
  callStatus: CallStatus;
  triggerTimestamp: number;
  previewingRingtoneId: RingtoneId | null;
  validationErrors: {
    name?: string;
    number?: string;
    delaySeconds?: string;
  };
  statusNotice: string | null;
  onUpdateCaller: (patch: Partial<CallerProfile>) => void;
  onChangeDelay: (seconds: number) => void;
  onChangeRingtone: (id: RingtoneId) => void;
  onTogglePreviewRingtone: (id: RingtoneId) => void;
  onToggleVibrate: () => void;
  onChangeVoiceScenario: (id: VoiceScenarioId) => void;
  onStartOrSchedule: () => void;
  onCancelOrStop: () => void;
}

export function SetupDashboard({
  caller,
  delaySeconds,
  ringtoneId,
  voiceScenarioId,
  vibrate,
  callStatus,
  triggerTimestamp,
  previewingRingtoneId,
  validationErrors,
  statusNotice,
  onUpdateCaller,
  onChangeDelay,
  onChangeRingtone,
  onTogglePreviewRingtone,
  onToggleVibrate,
  onChangeVoiceScenario,
  onStartOrSchedule,
  onCancelOrStop,
}: SetupDashboardProps) {
  const isPresetDelay = DELAY_PRESETS.some((d) => d.seconds === delaySeconds);
  const [customDelayInput, setCustomDelayInput] = useState<string>(
    isPresetDelay ? '' : String(delaySeconds)
  );
  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);

  useEffect(() => {
    if (callStatus !== 'scheduled') {
      setRemainingSeconds(0);
      return;
    }

    const updateRemaining = () => {
      const diffMs = Math.max(0, triggerTimestamp - Date.now());
      setRemainingSeconds(Math.ceil(diffMs / 1000));
    };

    updateRemaining();
    const timer = window.setInterval(updateRemaining, 200);
    return () => window.clearInterval(timer);
  }, [callStatus, triggerTimestamp]);

  const handleNumberBlur = () => {
    const formatted = formatTurkishPhone(caller.number);
    if (formatted && formatted !== caller.number) {
      onUpdateCaller({ number: formatted });
    }
  };

  const handleCustomDelayChange = (value: string) => {
    setCustomDelayInput(value);
    if (value.trim() === '') return;
    const parsed = Number.parseInt(value, 10);
    if (!Number.isNaN(parsed)) {
      onChangeDelay(parsed);
    }
  };

  const isRunning = callStatus === 'scheduled' || callStatus === 'ringing';
  const ctaLabel =
    delaySeconds === 0 ? 'Aramayı Başlat' : 'Aramayı Zamanla';

  return (
    <div className="min-h-screen bg-[#07080a] text-[#f4f4f6] flex flex-col">
      {/* Minimal Top Bar with subtle Raycast hero stripe wash */}
      <header className="hero-stripe-band border-b border-[#242728] pt-safe">
        <div className="relative z-10 max-w-[1120px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-7 h-7 rounded-[6px] bg-[#121212] border border-[#242728] flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <Phone className="w-3.5 h-3.5 text-[#ff6161]" />
            </div>
            <h1 className="text-[16px] font-medium tracking-[0.2px] text-white whitespace-nowrap truncate">
              Sahte Arama
            </h1>
          </div>

          <span className="hidden sm:inline-flex items-center gap-1.5 text-[12px] text-[#9c9c9d]">
            <span>Başlat</span>
            <kbd className="keycap-glyph">⌘</kbd>
            <kbd className="keycap-glyph">↵</kbd>
          </span>
        </div>
      </header>

      {/* Main Two-Section Workspace: ONLY Arayan Bilgileri + Zamanlama ve Ses Ayarları */}
      <main className="flex-1 max-w-[1120px] w-full mx-auto px-4 sm:px-6 pt-6 sm:pt-8 pb-28 lg:pb-12">
        {/* Inline Schedule / Dispatch Status Bar (no fake call screen) */}
        {(isRunning || statusNotice) && (
          <div
            role="status"
            data-testid="call-status-banner"
            className="mb-6 rounded-[10px] bg-[#0d0d0d] border border-[#242728] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span
                className={`text-[13px] font-medium tracking-[0.2px] ${
                  callStatus === 'ringing'
                    ? 'text-[#59d499]'
                    : callStatus === 'scheduled'
                      ? 'text-white'
                      : 'text-[#cdcdcd]'
                }`}
              >
                {callStatus === 'scheduled' ? (
                  <>
                    Arama zamanlandı:{' '}
                    <span className="tabular-figures font-semibold text-white">
                      {formatDuration(remainingSeconds)}
                    </span>{' '}
                    sonra ({caller.name})
                  </>
                ) : callStatus === 'ringing' ? (
                  <>
                    Arama tetiklendi: {caller.name} ({caller.number})
                  </>
                ) : (
                  statusNotice
                )}
              </span>
            </div>

            {isRunning && (
              <button
                type="button"
                onClick={onCancelOrStop}
                data-testid="cancel-or-stop-btn"
                className="min-h-[36px] px-3 py-1.5 rounded-[8px] bg-[#18191a] border border-[#ff6161]/45 hover:bg-[#ff6161]/15 text-[#ff6161] text-[13px] font-medium tracking-[0.2px] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#ff6161]"
              >
                <X className="w-3.5 h-3.5" />
                <span>
                  {callStatus === 'scheduled' ? 'İptal Et' : 'Durdur'}
                </span>
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 1. Arayan Bilgileri */}
          <section
            aria-labelledby="caller-heading"
            className="lg:col-span-5 rounded-[10px] bg-[#0d0d0d] border border-[#242728] p-5 sm:p-6 space-y-5"
          >
            <h2
              id="caller-heading"
              className="text-[18px] font-medium tracking-[0.2px] text-[#f4f4f6]"
            >
              Arayan Bilgileri
            </h2>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="caller-name"
                  className="block text-[13px] font-medium tracking-[0.1px] text-[#cdcdcd] mb-1.5"
                >
                  Arayan Adı
                </label>
                <input
                  id="caller-name"
                  type="text"
                  value={caller.name}
                  onChange={(e) => onUpdateCaller({ name: e.target.value })}
                  placeholder="Örn: Murat Bey"
                  maxLength={40}
                  className="w-full min-h-[42px] rounded-[8px] bg-[#101111] border border-[#242728] px-3 py-2 text-[14px] text-white placeholder:text-[#6a6b6c] focus:outline-none focus:border-white/25 transition-colors"
                />
                {validationErrors.name && (
                  <p
                    role="alert"
                    className="mt-1.5 text-[12px] text-[#ff6161] font-medium"
                  >
                    {validationErrors.name}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="caller-number"
                  className="block text-[13px] font-medium tracking-[0.1px] text-[#cdcdcd] mb-1.5"
                >
                  Telefon Numarası
                </label>
                <input
                  id="caller-number"
                  type="tel"
                  value={caller.number}
                  onChange={(e) => onUpdateCaller({ number: e.target.value })}
                  onBlur={handleNumberBlur}
                  placeholder="+90 555 000 00 00"
                  className="w-full min-h-[42px] rounded-[8px] bg-[#101111] border border-[#242728] px-3 py-2 text-[14px] tabular-figures text-white placeholder:text-[#6a6b6c] focus:outline-none focus:border-white/25 transition-colors"
                />
                {validationErrors.number && (
                  <p
                    role="alert"
                    className="mt-1.5 text-[12px] text-[#ff6161] font-medium"
                  >
                    {validationErrors.number}
                  </p>
                )}
              </div>

              <div>
                <span className="block text-[13px] font-medium tracking-[0.1px] text-[#cdcdcd] mb-2">
                  Hat Etiketi
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {CALLER_LABELS.map((label) => {
                    const selected = caller.label === label;
                    return (
                      <button
                        key={label}
                        type="button"
                        onClick={() => onUpdateCaller({ label })}
                        className={`min-h-[38px] px-3.5 rounded-full text-[13px] font-medium tracking-[0.1px] border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:border-white/30 ${
                          selected
                            ? 'bg-[#18191a] border-white/20 text-white'
                            : 'bg-transparent border-[#242728] text-[#9c9c9d] hover:text-[#f4f4f6]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Desktop Primary CTA */}
            <div className="hidden lg:block pt-3 border-t border-[#242728]">
              <button
                type="button"
                onClick={onStartOrSchedule}
                data-testid="desktop-start-call-btn"
                className="w-full min-h-[44px] px-4 py-2.5 rounded-[8px] bg-white active:bg-[#e8e8e8] text-black font-medium text-[14px] tracking-[0.2px] flex items-center justify-between gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
              >
                <span className="flex items-center gap-2">
                  <Phone className="w-4 h-4" />
                  <span>{ctaLabel}</span>
                </span>
                <span className="flex items-center gap-1" aria-hidden="true">
                  <kbd className="keycap-glyph-on-light">⌘</kbd>
                  <kbd className="keycap-glyph-on-light">↵</kbd>
                </span>
              </button>
            </div>
          </section>

          {/* 2. Zamanlama ve Ses Ayarları */}
          <section
            aria-labelledby="audio-schedule-heading"
            className="lg:col-span-7 rounded-[10px] bg-[#0d0d0d] border border-[#242728] p-5 sm:p-6 space-y-6"
          >
            <h2
              id="audio-schedule-heading"
              className="text-[18px] font-medium tracking-[0.2px] text-[#f4f4f6]"
            >
              Zamanlama ve Ses Ayarları
            </h2>

            {/* Delay Presets + Custom Input */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[13px] font-medium tracking-[0.1px] text-[#cdcdcd] flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#9c9c9d]" />
                  <span>Gecikme Süresi</span>
                </span>
                <span className="text-[13px] tabular-figures font-medium text-white">
                  {delaySeconds === 0 ? 'Anında' : formatDuration(delaySeconds)}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {DELAY_PRESETS.map((preset) => {
                  const active = delaySeconds === preset.seconds;
                  return (
                    <button
                      key={preset.seconds}
                      type="button"
                      onClick={() => {
                        setCustomDelayInput('');
                        onChangeDelay(preset.seconds);
                      }}
                      data-testid={`delay-${preset.seconds}`}
                      className={`min-h-[40px] px-3.5 rounded-[8px] text-[13px] font-medium tracking-[0.2px] border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:border-white/30 ${
                        active
                          ? 'bg-[#18191a] border-white/20 text-white'
                          : 'bg-[#101111] border-[#242728] text-[#cdcdcd] hover:text-white'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="mt-3 flex items-center gap-3">
                <label
                  htmlFor="custom-delay"
                  className="text-[13px] text-[#9c9c9d] whitespace-nowrap"
                >
                  Özel süre (sn):
                </label>
                <input
                  id="custom-delay"
                  type="number"
                  min={0}
                  max={3600}
                  value={customDelayInput}
                  onChange={(e) => handleCustomDelayChange(e.target.value)}
                  placeholder="Örn: 45"
                  className="w-28 min-h-[40px] rounded-[8px] bg-[#101111] border border-[#242728] px-3 py-1.5 text-[14px] tabular-figures text-white placeholder:text-[#6a6b6c] focus:outline-none focus:border-white/25"
                />
              </div>
              {validationErrors.delaySeconds && (
                <p role="alert" className="mt-1.5 text-[12px] text-[#ff6161]">
                  {validationErrors.delaySeconds}
                </p>
              )}
            </div>

            {/* Ringtone Selector + Test Play + Vibrate Toggle */}
            <div className="space-y-3 pt-4 border-t border-[#242728]">
              <div className="flex items-center justify-between">
                <span className="text-[13px] font-medium tracking-[0.1px] text-[#cdcdcd] flex items-center gap-1.5">
                  <BellRing className="w-3.5 h-3.5 text-[#9c9c9d]" />
                  <span>Zil Sesi</span>
                </span>

                <button
                  type="button"
                  role="switch"
                  aria-checked={vibrate}
                  onClick={onToggleVibrate}
                  data-testid="vibrate-toggle"
                  className="min-h-[40px] flex items-center gap-2.5 text-[13px] font-medium text-[#cdcdcd] hover:text-white focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30 rounded-[6px] px-1.5"
                >
                  <Vibrate className="w-3.5 h-3.5 text-[#9c9c9d]" />
                  <span>Titreşim</span>
                  <span
                    aria-hidden="true"
                    className={`w-9 h-5 rounded-full p-0.5 transition-colors flex items-center border ${
                      vibrate
                        ? 'bg-white border-white'
                        : 'bg-[#101111] border-[#242728]'
                    }`}
                  >
                    <span
                      className={`w-3.5 h-3.5 rounded-full transition-transform ${
                        vibrate
                          ? 'translate-x-4 bg-black'
                          : 'translate-x-0 bg-[#6a6b6c]'
                      }`}
                    />
                  </span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {RINGTONE_OPTIONS.map((tone) => {
                  const selected = ringtoneId === tone.id;
                  const isPreviewing = previewingRingtoneId === tone.id;
                  return (
                    <div
                      key={tone.id}
                      className={`flex items-center justify-between rounded-[8px] border transition-colors ${
                        selected
                          ? 'bg-[#121212] border-white/20'
                          : 'bg-[#07080a] border-[#242728]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onChangeRingtone(tone.id)}
                        className="flex-1 min-h-[48px] text-left px-3.5 py-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30 rounded-l-[8px]"
                      >
                        <p className="text-[13px] font-medium tracking-[0.2px] text-white">
                          {tone.name}
                        </p>
                        <p className="text-[12px] text-[#9c9c9d] mt-0.5">
                          {tone.detail}
                        </p>
                      </button>
                      {tone.id !== 'silent' && (
                        <button
                          type="button"
                          onClick={() => onTogglePreviewRingtone(tone.id)}
                          aria-label={
                            isPreviewing
                              ? `${tone.name} önizlemesini durdur`
                              : `${tone.name} zil sesini test et`
                          }
                          data-testid={`preview-ringtone-${tone.id}`}
                          className="min-h-[40px] min-w-[40px] mr-1 rounded-[6px] flex items-center justify-center text-[#cdcdcd] hover:text-white hover:bg-[#18191a] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30"
                        >
                          {isPreviewing ? (
                            <Square className="w-3.5 h-3.5 fill-current text-white" />
                          ) : (
                            <Play className="w-3.5 h-3.5 fill-current" />
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Voice Scenario Selector */}
            <div className="space-y-2.5 pt-4 border-t border-[#242728]">
              <span className="text-[13px] font-medium tracking-[0.1px] text-[#cdcdcd] flex items-center gap-1.5">
                <Volume2 className="w-3.5 h-3.5 text-[#9c9c9d]" />
                <span>Cevaplandığında Çalınacak Ses Senaryosu</span>
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {VOICE_SCENARIOS.map((scenario) => {
                  const selected = voiceScenarioId === scenario.id;
                  return (
                    <button
                      key={scenario.id}
                      type="button"
                      onClick={() => onChangeVoiceScenario(scenario.id)}
                      className={`min-h-[52px] text-left rounded-[8px] border px-3.5 py-2.5 transition-colors focus-visible:outline-none focus-visible:border-white/30 ${
                        selected
                          ? 'bg-[#121212] border-white/20'
                          : 'bg-[#07080a] border-[#242728] hover:bg-[#101111]'
                      }`}
                    >
                      <p className="text-[13px] font-medium tracking-[0.2px] text-white">
                        {scenario.name}
                      </p>
                      <p className="text-[12px] text-[#9c9c9d] mt-0.5 line-clamp-1">
                        {scenario.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Mobile Sticky Bottom CTA */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 px-4 pt-3 pb-safe bg-[#07080a]/95 backdrop-blur-md border-t border-[#242728]">
        <div className="max-w-lg mx-auto">
          <button
            type="button"
            onClick={onStartOrSchedule}
            data-testid="mobile-start-call-btn"
            className="w-full min-h-[48px] px-4 py-2.5 rounded-[8px] bg-white active:bg-[#e8e8e8] text-black font-medium text-[14px] tracking-[0.2px] flex items-center justify-center gap-2 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
          >
            <Phone className="w-4 h-4" />
            <span>{ctaLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
