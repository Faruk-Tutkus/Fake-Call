import { useCallback, useEffect, useRef, useState } from 'react';
import type { PluginListenerHandle } from '@capacitor/core';
import { FakeCall } from './plugins/FakeCallPlugin';
import type {
  CallStatus,
  CallerProfile,
  PermissionStatus,
  QuickPreset,
  RingtoneId,
  VoiceScenarioId,
} from './types/call';
import { QUICK_PRESETS } from './data/presets';
import { callAudio } from './utils/audio';
import { validateCallOptions } from './utils/callHelpers';
import { SetupDashboard } from './components/SetupDashboard';
import { ScheduledOverlay } from './components/ScheduledOverlay';
import { IncomingCallScreen } from './components/IncomingCallScreen';
import { InCallScreen } from './components/InCallScreen';

const INITIAL_PRESET = QUICK_PRESETS[0];

export default function App() {
  const [caller, setCaller] = useState<CallerProfile>({
    ...INITIAL_PRESET.caller,
  });
  const [delaySeconds, setDelaySeconds] = useState<number>(
    INITIAL_PRESET.defaultDelaySeconds
  );
  const [ringtoneId, setRingtoneId] = useState<RingtoneId>(
    INITIAL_PRESET.ringtoneId
  );
  const [voiceScenarioId, setVoiceScenarioId] = useState<VoiceScenarioId>(
    INITIAL_PRESET.voiceScenarioId
  );
  const [vibrate, setVibrate] = useState<boolean>(INITIAL_PRESET.vibrate);
  const [activePresetId, setActivePresetId] = useState<string | null>(
    INITIAL_PRESET.id
  );

  const [callStatus, setCallStatus] = useState<CallStatus>('idle');
  const [activeCallId, setActiveCallId] = useState<string | null>(null);
  const [triggerTimestamp, setTriggerTimestamp] = useState<number>(0);
  const [scheduledDelaySeconds, setScheduledDelaySeconds] = useState<number>(0);
  const [activeCaller, setActiveCaller] = useState<CallerProfile>(
    INITIAL_PRESET.caller
  );
  const [activeVoiceScenario, setActiveVoiceScenario] =
    useState<VoiceScenarioId>(INITIAL_PRESET.voiceScenarioId);

  const [permissions, setPermissions] = useState<PermissionStatus>({
    notifications: 'prompt',
    fullScreenIntent: 'denied',
  });
  const [previewingRingtoneId, setPreviewingRingtoneId] =
    useState<RingtoneId | null>(null);
  const [validationErrors, setValidationErrors] = useState<{
    name?: string;
    number?: string;
    delaySeconds?: string;
  }>({});
  const [lastCallNotice, setLastCallNotice] = useState<string | null>(null);

  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [isSpeaker, setIsSpeaker] = useState<boolean>(false);
  const [voiceAmplitude, setVoiceAmplitude] = useState<number>(0.2);
  const [currentLine, setCurrentLine] = useState<string | null>(null);

  const activeVoiceScenarioRef = useRef<VoiceScenarioId>(voiceScenarioId);
  activeVoiceScenarioRef.current = activeVoiceScenario;

  // Check initial permissions & wire Capacitor FakeCall event listeners
  useEffect(() => {
    let mounted = true;
    const handles: PluginListenerHandle[] = [];

    void FakeCall.checkPermissions().then((status) => {
      if (mounted) setPermissions(status);
    });

    const setupListeners = async () => {
      const ringHandle = await FakeCall.addListener('callRinging', (event) => {
        if (!mounted) return;
        setActiveCallId(event.callId);
        setActiveCaller(event.caller);
        setActiveVoiceScenario(event.voiceScenarioId);
        setCallStatus('ringing');
        setPreviewingRingtoneId(null);
        callAudio.startRingtone(event.ringtoneId);
        callAudio.startVibrationLoop(event.vibrate);
      });

      const answerHandle = await FakeCall.addListener('callAnswered', () => {
        if (!mounted) return;
        callAudio.stopRingtone();
        callAudio.stopVibrationLoop();
        setIsMuted(false);
        setIsSpeaker(false);
        callAudio.setAudioRoute('earpiece');
        setCallStatus('active');
        callAudio.startVoiceScenario(
          activeVoiceScenarioRef.current,
          (line) => {
            if (mounted) setCurrentLine(line);
          },
          (amp) => {
            if (mounted) setVoiceAmplitude(amp);
          }
        );
      });

      const endHandle = await FakeCall.addListener('callEnded', (event) => {
        if (!mounted) return;
        callAudio.stopAll();
        setCurrentLine(null);
        setVoiceAmplitude(0.2);
        setIsMuted(false);
        setIsSpeaker(false);
        setActiveCallId(null);
        setCallStatus('idle');

        if (event.reason === 'rejected') {
          setLastCallNotice('Gelen arama reddedildi.');
        } else if (event.reason === 'timeout') {
          setLastCallNotice('Cevapsız arama zaman aşımına uğradı.');
        } else {
          setLastCallNotice('Görüşme sonlandırıldı.');
        }
      });

      handles.push(ringHandle, answerHandle, endHandle);
    };

    void setupListeners();

    return () => {
      mounted = false;
      callAudio.stopAll();
      handles.forEach((h) => {
        void h.remove();
      });
    };
  }, []);

  const handleRequestPermissions = useCallback(async () => {
    callAudio.triggerTapHaptic();
    const updated = await FakeCall.requestPermissions();
    setPermissions(updated);
    setLastCallNotice(
      'Bildirim ve Android 14+ tam ekran arama izni doğrulandı.'
    );
  }, []);

  const handleSelectPreset = useCallback((preset: QuickPreset) => {
    callAudio.triggerTapHaptic();
    setCaller({ ...preset.caller });
    setRingtoneId(preset.ringtoneId);
    setVoiceScenarioId(preset.voiceScenarioId);
    setVibrate(preset.vibrate);
    setDelaySeconds(preset.defaultDelaySeconds);
    setActivePresetId(preset.id);
    setValidationErrors({});
    setLastCallNotice(null);
  }, []);

  const handleUpdateCaller = useCallback((patch: Partial<CallerProfile>) => {
    setCaller((prev) => ({ ...prev, ...patch }));
    setActivePresetId(null);
    setValidationErrors((prev) => ({
      ...prev,
      name: patch.name !== undefined ? undefined : prev.name,
      number: patch.number !== undefined ? undefined : prev.number,
    }));
  }, []);

  const handleChangeDelay = useCallback((seconds: number) => {
    setDelaySeconds(seconds);
    setValidationErrors((prev) => ({ ...prev, delaySeconds: undefined }));
  }, []);

  const handleTogglePreviewRingtone = useCallback(
    (id: RingtoneId) => {
      callAudio.triggerTapHaptic();
      if (previewingRingtoneId === id) {
        callAudio.stopPreview();
        setPreviewingRingtoneId(null);
        return;
      }
      setPreviewingRingtoneId(id);
      callAudio.previewRingtone(id, () => {
        setPreviewingRingtoneId((current) => (current === id ? null : current));
      });
    },
    [previewingRingtoneId]
  );

  const handleStartOrSchedule = useCallback(async () => {
    const check = validateCallOptions(caller, delaySeconds);
    if (!check.valid) {
      setValidationErrors(check.errors);
      return;
    }

    callAudio.stopPreview();
    setPreviewingRingtoneId(null);
    setValidationErrors({});
    setLastCallNotice(null);
    callAudio.triggerTapHaptic();

    const result = await FakeCall.scheduleCall({
      caller,
      delaySeconds,
      ringtoneId,
      voiceScenarioId,
      vibrate,
    });

    setActiveCallId(result.callId);
    setActiveCaller({ ...caller });
    setActiveVoiceScenario(voiceScenarioId);
    setScheduledDelaySeconds(delaySeconds);
    setTriggerTimestamp(result.triggerTimestamp);

    if (delaySeconds > 0) {
      setCallStatus('scheduled');
    }
  }, [caller, delaySeconds, ringtoneId, voiceScenarioId, vibrate]);

  const handleCancelScheduled = useCallback(async () => {
    callAudio.triggerTapHaptic();
    await FakeCall.cancelCall(
      activeCallId ? { callId: activeCallId } : undefined
    );
    setActiveCallId(null);
    setCallStatus('idle');
    setLastCallNotice('Zamanlanmış arama iptal edildi.');
  }, [activeCallId]);

  const handleAnswerCall = useCallback(async () => {
    callAudio.triggerTapHaptic();
    await FakeCall.answerCall();
  }, []);

  const handleEndOrRejectCall = useCallback(async () => {
    callAudio.triggerTapHaptic();
    await FakeCall.endCall();
  }, []);

  const handleToggleMute = useCallback(async () => {
    callAudio.triggerTapHaptic();
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);
    const nextRoute = nextMuted
      ? 'mute'
      : isSpeaker
        ? 'speaker'
        : 'earpiece';
    callAudio.setAudioRoute(nextRoute);
    await FakeCall.setAudioRoute({ route: nextRoute });
  }, [isMuted, isSpeaker]);

  const handleToggleSpeaker = useCallback(async () => {
    callAudio.triggerTapHaptic();
    const nextSpeaker = !isSpeaker;
    setIsSpeaker(nextSpeaker);
    const nextRoute = isMuted
      ? 'mute'
      : nextSpeaker
        ? 'speaker'
        : 'earpiece';
    callAudio.setAudioRoute(nextRoute);
    await FakeCall.setAudioRoute({ route: nextRoute });
  }, [isMuted, isSpeaker]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        if (callStatus === 'idle') {
          event.preventDefault();
          void handleStartOrSchedule();
        }
        return;
      }

      if (event.key === 'Escape' && callStatus === 'scheduled') {
        event.preventDefault();
        void handleCancelScheduled();
        return;
      }

      const target = event.target as HTMLElement | null;
      const isEditing =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);

      if (!isEditing && callStatus === 'idle' && !event.metaKey && !event.ctrlKey && !event.altKey) {
        const idx = Number.parseInt(event.key, 10) - 1;
        if (idx >= 0 && idx < QUICK_PRESETS.length) {
          handleSelectPreset(QUICK_PRESETS[idx]);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    callStatus,
    handleStartOrSchedule,
    handleCancelScheduled,
    handleSelectPreset,
  ]);

  return (
    <div data-call-status={callStatus}>
      <SetupDashboard
        caller={caller}
        delaySeconds={delaySeconds}
        ringtoneId={ringtoneId}
        voiceScenarioId={voiceScenarioId}
        vibrate={vibrate}
        activePresetId={activePresetId}
        permissions={permissions}
        previewingRingtoneId={previewingRingtoneId}
        validationErrors={validationErrors}
        lastCallNotice={lastCallNotice}
        onSelectPreset={handleSelectPreset}
        onUpdateCaller={handleUpdateCaller}
        onChangeDelay={handleChangeDelay}
        onChangeRingtone={(id) => {
          setRingtoneId(id);
          setActivePresetId(null);
        }}
        onTogglePreviewRingtone={handleTogglePreviewRingtone}
        onToggleVibrate={() => {
          callAudio.triggerTapHaptic();
          setVibrate((v) => !v);
        }}
        onChangeVoiceScenario={(id) => {
          setVoiceScenarioId(id);
          setActivePresetId(null);
        }}
        onRequestPermissions={handleRequestPermissions}
        onStartOrSchedule={handleStartOrSchedule}
      />

      {callStatus === 'scheduled' && (
        <ScheduledOverlay
          caller={activeCaller}
          totalDelaySeconds={scheduledDelaySeconds}
          triggerTimestamp={triggerTimestamp}
          onCancel={handleCancelScheduled}
        />
      )}

      {callStatus === 'ringing' && (
        <IncomingCallScreen
          caller={activeCaller}
          onAnswer={handleAnswerCall}
          onReject={handleEndOrRejectCall}
        />
      )}

      {callStatus === 'active' && (
        <InCallScreen
          caller={activeCaller}
          voiceScenarioId={activeVoiceScenario}
          isMuted={isMuted}
          isSpeaker={isSpeaker}
          voiceAmplitude={voiceAmplitude}
          currentLine={currentLine}
          onToggleMute={handleToggleMute}
          onToggleSpeaker={handleToggleSpeaker}
          onEndCall={handleEndOrRejectCall}
        />
      )}
    </div>
  );
}
