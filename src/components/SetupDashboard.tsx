import { useState } from 'react';
import {
  BellRing,
  Check,
  Clock,
  Phone,
  Play,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Square,
  Vibrate,
  Volume2,
} from 'lucide-react';
import type {
  CallTheme,
  CallerProfile,
  PermissionStatus,
  QuickPreset,
  RingtoneId,
  VoiceScenarioId,
} from '../types/call';
import {
  AVATAR_COLORS,
  CALLER_LABELS,
  DELAY_PRESETS,
  QUICK_PRESETS,
  RINGTONE_OPTIONS,
  VOICE_SCENARIOS,
} from '../data/presets';
import { formatDuration, formatTurkishPhone } from '../utils/callHelpers';
import { CallerAvatar } from './CallerAvatar';

interface SetupDashboardProps {
  caller: CallerProfile;
  delaySeconds: number;
  ringtoneId: RingtoneId;
  voiceScenarioId: VoiceScenarioId;
  vibrate: boolean;
  activePresetId: string | null;
  permissions: PermissionStatus;
  previewingRingtoneId: RingtoneId | null;
  validationErrors: {
    name?: string;
    number?: string;
    delaySeconds?: string;
  };
  lastCallNotice: string | null;
  onSelectPreset: (preset: QuickPreset) => void;
  onUpdateCaller: (patch: Partial<CallerProfile>) => void;
  onChangeDelay: (seconds: number) => void;
  onChangeRingtone: (id: RingtoneId) => void;
  onTogglePreviewRingtone: (id: RingtoneId) => void;
  onToggleVibrate: () => void;
  onChangeVoiceScenario: (id: VoiceScenarioId) => void;
  onRequestPermissions: () => void;
  onStartOrSchedule: () => void;
}

export function SetupDashboard({
  caller,
  delaySeconds,
  ringtoneId,
  voiceScenarioId,
  vibrate,
  activePresetId,
  permissions,
  previewingRingtoneId,
  validationErrors,
  lastCallNotice,
  onSelectPreset,
  onUpdateCaller,
  onChangeDelay,
  onChangeRingtone,
  onTogglePreviewRingtone,
  onToggleVibrate,
  onChangeVoiceScenario,
  onRequestPermissions,
  onStartOrSchedule,
}: SetupDashboardProps) {
  const isPresetDelay = DELAY_PRESETS.some((d) => d.seconds === delaySeconds);
  const [customDelayInput, setCustomDelayInput] = useState<string>(
    isPresetDelay ? '' : String(delaySeconds)
  );

  const permissionGranted =
    permissions.fullScreenIntent === 'granted' &&
    permissions.notifications === 'granted';

  const selectedScenario = VOICE_SCENARIOS.find(
    (s) => s.id === voiceScenarioId
  );
  const selectedRingtone = RINGTONE_OPTIONS.find((r) => r.id === ringtoneId);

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

  const ctaLabel =
    delaySeconds === 0 ? 'Sahte Aramayı Başlat' : 'Sahte Aramayı Zamanla';

  return (
    <div className="min-h-screen bg-[#07080a] text-[#f4f4f6] flex flex-col">
      {/* Primary Nav — 56px, #07080a, 1px #242728 hairline bottom rule */}
      <header className="sticky top-0 z-30 bg-[#07080a]/95 backdrop-blur-md border-b border-[#242728] pt-safe">
        <div className="max-w-[1240px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-7 h-7 rounded-[6px] bg-[#121212] border border-[#242728] flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              <Phone className="w-3.5 h-3.5 text-[#ff6161]" />
            </div>
            <span className="text-[15px] font-medium tracking-[0.2px] text-white whitespace-nowrap truncate">
              Sahte Arama
            </span>
          </div>

          <button
            type="button"
            onClick={onRequestPermissions}
            data-testid="permission-status-btn"
            aria-label={
              permissionGranted
                ? 'Android 14 tam ekran izni aktif'
                : 'Android 14 tam ekran izni ver'
            }
            className="min-h-[38px] px-3.5 py-1.5 rounded-[8px] bg-[#101111] border border-white/16 text-[13px] font-medium tracking-[0.2px] text-white flex items-center gap-2 transition-colors hover:bg-[#18191a] active:bg-[#121212] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:border-white/40"
          >
            {permissionGranted ? (
              <>
                <ShieldCheck className="w-4 h-4 text-[#59d499] shrink-0" />
                <span>Tam Ekran İzni Aktif</span>
              </>
            ) : (
              <>
                <ShieldAlert className="w-4 h-4 text-[#ffc533] shrink-0" />
                <span>İzin Ver (Android 14+)</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* Signature One-Time Hero Diagonal Red Stripe Band */}
      <section className="hero-stripe-band border-b border-[#242728]/70">
        <div className="relative z-10 max-w-[1240px] mx-auto px-4 sm:px-6 pt-7 pb-6 sm:pt-9 sm:pb-8 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="max-w-xl">
            <h1 className="font-display-raycast text-[28px] sm:text-[36px] font-semibold leading-[1.12] tracking-normal text-[#f4f4f6] text-balance">
              Gerçekçi gelen arama, saniyeler içinde.
            </h1>
            <p className="mt-2 text-[14px] sm:text-[15px] leading-[1.6] text-[#9c9c9d]">
              Arayan profilini seçin, süreyi ayarlayın ve iOS veya Android
              arayüzüyle tam ekran sahte çağrıyı tetikleyin.
            </p>
          </div>
          <div className="hidden lg:flex items-center gap-2 text-[13px] text-[#9c9c9d] shrink-0 pb-1">
            <span>Hızlı başlat</span>
            <kbd className="keycap-glyph">⌘</kbd>
            <kbd className="keycap-glyph">↵</kbd>
          </div>
        </div>
      </section>

      {/* Main Content Workspace */}
      <main className="flex-1 max-w-[1240px] w-full mx-auto px-4 sm:px-6 pt-6 pb-28 lg:pb-14">
        {lastCallNotice && (
          <div
            role="status"
            className="mb-5 rounded-[8px] bg-[#101111] border border-[#242728] px-4 py-2.5 text-[14px] text-[#cdcdcd] flex items-center justify-between gap-3"
          >
            <span>{lastCallNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Quick Presets, Caller Form, Schedule & Audio */}
          <div className="lg:col-span-7 space-y-6">
            {/* Quick Presets — Raycast store-extension-card grid */}
            <section aria-labelledby="presets-heading">
              <div className="flex items-baseline justify-between mb-3">
                <h2
                  id="presets-heading"
                  className="text-[14px] font-medium tracking-[0.2px] text-[#f4f4f6]"
                >
                  Hızlı Senaryolar
                </h2>
                <span className="text-[12px] tracking-[0.4px] text-[#9c9c9d]">
                  Tek dokunuşla doldur
                </span>
              </div>

              <div className="flex gap-3 overflow-x-auto pb-1.5 no-scrollbar lg:grid lg:grid-cols-2 lg:gap-4 lg:overflow-visible lg:pb-0">
                {QUICK_PRESETS.map((preset, index) => {
                  const isActive = activePresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        setCustomDelayInput('');
                        onSelectPreset(preset);
                      }}
                      data-testid={`preset-${preset.id}`}
                      className={`min-w-[204px] lg:min-w-0 shrink-0 text-left rounded-[8px] p-4 border transition-colors focus-visible:outline-none focus-visible:border-white/30 ${
                        isActive
                          ? 'bg-[#121212] border-white/20'
                          : 'bg-[#0d0d0d] border-[#242728] hover:bg-[#101111]'
                      }`}
                    >
                      <div className="flex items-center gap-3.5">
                        <CallerAvatar
                          name={preset.caller.name}
                          color={preset.caller.avatarColor}
                          size="sm"
                          variant="tile"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-[14px] font-medium tracking-[0.2px] text-white truncate">
                            {preset.title}
                          </p>
                          <p className="text-[13px] tracking-[0.1px] text-[#9c9c9d] truncate mt-0.5">
                            {preset.subtitle}
                          </p>
                        </div>
                        <kbd
                          className="hidden sm:inline-flex keycap-glyph shrink-0"
                          aria-hidden="true"
                        >
                          {index + 1}
                        </kbd>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Caller Customization Card — feature-card-dark (#0d0d0d, 1px #242728, rounded 10px, padding 20-24px) */}
            <section
              aria-labelledby="caller-heading"
              className="rounded-[10px] bg-[#0d0d0d] border border-[#242728] p-5 sm:p-6 space-y-5"
            >
              <div className="flex items-center justify-between gap-4">
                <h2
                  id="caller-heading"
                  className="text-[18px] font-medium tracking-[0.2px] text-[#f4f4f6]"
                >
                  Arayan Bilgileri
                </h2>
                <span className="text-[12px] tracking-[0.4px] text-[#9c9c9d]">
                  {caller.theme === 'ios' ? 'iOS Görünümü' : 'Android Görünümü'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                    placeholder="Örn: Murat Bey (Patron)"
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
              </div>

              {/* Hat Etiketi — Raycast pill-tab / pill-tab-active strip */}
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

              {/* Avatar Accent Swatch + Call Theme Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2 border-t border-[#242728]">
                <div className="pt-2">
                  <span className="block text-[13px] font-medium tracking-[0.1px] text-[#cdcdcd] mb-2.5">
                    Avatar Vurgusu
                  </span>
                  <div className="flex items-center gap-2.5">
                    {AVATAR_COLORS.map((swatch) => {
                      const active = caller.avatarColor === swatch.hex;
                      return (
                        <button
                          key={swatch.id}
                          type="button"
                          onClick={() =>
                            onUpdateCaller({ avatarColor: swatch.hex })
                          }
                          aria-label={`${swatch.label} avatar rengi`}
                          aria-pressed={active}
                          className={`w-10 h-10 rounded-[8px] flex items-center justify-center border transition-colors focus-visible:outline-none focus-visible:border-white/50 ${
                            active
                              ? 'border-white/50 bg-[#18191a]'
                              : 'border-[#242728] bg-[#101111]'
                          }`}
                        >
                          <span
                            className="w-5 h-5 rounded-full flex items-center justify-center"
                            style={{ backgroundColor: swatch.hex }}
                          >
                            {active && (
                              <Check className="w-3 h-3 text-[#07080a] stroke-[3]" />
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2">
                  <span className="block text-[13px] font-medium tracking-[0.1px] text-[#cdcdcd] mb-2.5">
                    Gelen Arama Teması
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 p-1 rounded-[8px] bg-[#07080a] border border-[#242728]">
                    {(
                      [
                        { id: 'android', label: 'Android' },
                        { id: 'ios', label: 'iOS' },
                      ] as Array<{ id: CallTheme; label: string }>
                    ).map((item) => {
                      const active = caller.theme === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => onUpdateCaller({ theme: item.id })}
                          data-testid={`theme-${item.id}`}
                          aria-pressed={active}
                          className={`min-h-[38px] rounded-[6px] text-[13px] font-medium tracking-[0.2px] flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/30 ${
                            active
                              ? 'bg-[#18191a] text-white border border-white/14'
                              : 'text-[#9c9c9d] hover:text-white border border-transparent'
                          }`}
                        >
                          <Smartphone className="w-3.5 h-3.5" />
                          <span>{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </section>

            {/* Schedule & Audio Card — feature-card-dark */}
            <section
              aria-labelledby="audio-schedule-heading"
              className="rounded-[10px] bg-[#0d0d0d] border border-[#242728] p-5 sm:p-6 space-y-6"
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
                    {delaySeconds === 0
                      ? 'Anında'
                      : formatDuration(delaySeconds)}
                  </span>
                </div>

                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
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
                        className={`min-h-[40px] px-2 rounded-[8px] text-[13px] font-medium tracking-[0.2px] border transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:border-white/30 ${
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

              {/* Ringtone Command Rows + Monochrome Vibrate Switch */}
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

              {/* Voice Scenario Command Rows */}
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

          {/* Right Column: Raycast Command-Palette Card Live Preview + Single White CTA */}
          <aside className="hidden lg:block lg:col-span-5 lg:sticky lg:top-[76px]">
            <div className="rounded-[16px] bg-[#0d0d0d] border border-[#242728] overflow-hidden">
              {/* Command-palette window chrome strip */}
              <div className="px-4 py-3 border-b border-[#242728] flex items-center justify-between gap-3 bg-[#101111]">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden="true"
                    className="flex items-center gap-1.5"
                  >
                    <span className="w-2.5 h-2.5 rounded-full bg-[#242728]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#242728]" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#242728]" />
                  </span>
                  <span className="text-[12px] font-medium tracking-[0.2px] text-[#9c9c9d] ml-1">
                    Canlı Arama Önizlemesi
                  </span>
                </div>
                <span className="rounded-[4px] bg-[#18191a] border border-[#242728] px-1.5 py-0.5 text-[11px] font-medium tracking-[0.4px] text-white/75">
                  {caller.theme === 'ios' ? 'iOS' : 'Android'}
                </span>
              </div>

              <div className="p-5 space-y-5">
                {/* Preview Surface */}
                <div className="rounded-[10px] bg-[#07080a] border border-[#242728] p-6 text-center space-y-3.5">
                  <p className="text-[12px] tracking-[0.4px] text-[#9c9c9d]">
                    {caller.label} · gelen arama
                  </p>
                  <div className="flex justify-center py-1">
                    <CallerAvatar
                      name={caller.name || 'Arayan'}
                      color={caller.avatarColor}
                      size="lg"
                      variant={caller.theme === 'android' ? 'circle' : 'tile'}
                    />
                  </div>
                  <div>
                    <p className="text-[20px] font-medium tracking-[0.2px] text-[#f4f4f6] truncate">
                      {caller.name || 'Arayan Adı'}
                    </p>
                    <p className="text-[14px] tabular-figures text-[#9c9c9d] mt-0.5">
                      {caller.number || '+90 555 000 00 00'}
                    </p>
                  </div>
                </div>

                {/* Command-palette summary rows */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between px-2.5 py-2 rounded-[6px] bg-[#121212] text-[13px]">
                    <span className="text-[#9c9c9d]">Zamanlama</span>
                    <span className="tabular-figures font-medium text-white">
                      {delaySeconds === 0
                        ? 'Hemen (0sn)'
                        : `${delaySeconds} saniye sonra`}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-2.5 py-2 rounded-[6px] text-[13px]">
                    <span className="text-[#9c9c9d]">Zil Sesi</span>
                    <span className="font-medium text-[#cdcdcd]">
                      {selectedRingtone?.name} ·{' '}
                      {vibrate ? 'Titreşimli' : 'Titreşimsiz'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-2.5 py-2 rounded-[6px] text-[13px]">
                    <span className="text-[#9c9c9d]">Ses Senaryosu</span>
                    <span className="font-medium text-[#cdcdcd] truncate max-w-[210px]">
                      {selectedScenario?.name}
                    </span>
                  </div>
                </div>

                {/* Universal Raycast White Primary CTA */}
                <button
                  type="button"
                  onClick={onStartOrSchedule}
                  data-testid="desktop-start-call-btn"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-[8px] bg-white active:bg-[#e8e8e8] text-black font-medium text-[14px] tracking-[0.2px] flex items-center justify-between gap-3 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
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
            </div>
          </aside>
        </div>
      </main>

      {/* Mobile Sticky Bottom Bar — Universal Raycast White Primary CTA */}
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
