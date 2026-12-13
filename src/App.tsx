import { useCallback, useEffect, useState } from 'react';
import type { PluginListenerHandle } from '@capacitor/core';
import { FakeCall } from './plugins/FakeCallPlugin';
import type {
  CallStatus,
  CallerProfile,
  RingtoneId,
  VoiceScenarioId,
} from './types/call';
import { callAudio } from './utils/audio';
import { validateCallOptions } from './utils/callHelpers';
import { SetupDashboard } from './components/SetupDashboard';

const DEFAULT_CALLER: CallerProfile = {
  id: 'caller-default',
  name: 'Murat Bey',
  number: '+90 532 418 90 12',
  label: 'İş',
  avatarColor: '#57c1ff',
  theme: 'android',
};

export default function App() {
  const [caller, setCaller] = useState<CallerProfile>({ ...DEFAULT_CALLER });
  const [delaySeconds, setDelaySeconds] = useState<number>(15);
  const [ringtoneId, setRingtoneId] = useState<RingtoneId>('classic');
  const [voiceScenarioId, setVoiceScenarioId] =
    useState<VoiceScenarioId>('urgent_meeting');
  const [vibrate, setVibrate] = useState<boolean>(true);

  const [callStatus, setCallStatus] = useState<CallStatus>('idle');
  const [activeCallId, setActiveCallId] = useState<string | null>(null);
  const [triggerTimestamp, setTriggerTimestamp] = useState<number>(0);

  const [previewingRingtoneId, setPreviewingRingtoneId] =
    useState<RingtoneId | null>(null);
  const [validationErrors, setValidationErrors] = useState<{
    name?: string;
    number?: string;
    delaySeconds?: string;
  }>({});
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    const handles: PluginListenerHandle[] = [];

    const setupListeners = async () => {
      const ringHandle = await FakeCall.addListener('callRinging', (event) => {
        if (!mounted) return;
        setActiveCallId(event.callId);
        setCallStatus('ringing');
        setPreviewingRingtoneId(null);
        callAudio.startRingtone(event.ringtoneId);
        callAudio.startVibrationLoop(event.vibrate);
      });

      const endHandle = await FakeCall.addListener('callEnded', () => {
        if (!mounted) return;
        callAudio.stopAll();
        setActiveCallId(null);
        setCallStatus('idle');
        setStatusNotice('Arama durduruldu.');
      });

      handles.push(ringHandle, endHandle);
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

  const handleUpdateCaller = useCallback((patch: Partial<CallerProfile>) => {
    setCaller((prev) => ({ ...prev, ...patch }));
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

    callAudio.stopAll();
    setPreviewingRingtoneId(null);
    setValidationErrors({});
    setStatusNotice(null);
    callAudio.triggerTapHaptic();

    const result = await FakeCall.scheduleCall({
      caller,
      delaySeconds,
      ringtoneId,
      voiceScenarioId,
      vibrate,
    });

    setActiveCallId(result.callId);
    setTriggerTimestamp(result.triggerTimestamp);

    if (delaySeconds > 0) {
      setCallStatus('scheduled');
    }
  }, [caller, delaySeconds, ringtoneId, voiceScenarioId, vibrate]);

  const handleCancelOrStop = useCallback(async () => {
    callAudio.triggerTapHaptic();
    callAudio.stopAll();

    if (callStatus === 'scheduled') {
      await FakeCall.cancelCall(
        activeCallId ? { callId: activeCallId } : undefined
      );
      setActiveCallId(null);
      setCallStatus('idle');
      setStatusNotice('Zamanlanmış arama iptal edildi.');
      return;
    }

    await FakeCall.endCall();
  }, [activeCallId, callStatus]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
        event.preventDefault();
        void handleStartOrSchedule();
        return;
      }

      if (
        event.key === 'Escape' &&
        (callStatus === 'scheduled' || callStatus === 'ringing')
      ) {
        event.preventDefault();
        void handleCancelOrStop();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [callStatus, handleStartOrSchedule, handleCancelOrStop]);

  return (
    <div data-call-status={callStatus}>
      <SetupDashboard
        caller={caller}
        delaySeconds={delaySeconds}
        ringtoneId={ringtoneId}
        voiceScenarioId={voiceScenarioId}
        vibrate={vibrate}
        callStatus={callStatus}
        triggerTimestamp={triggerTimestamp}
        previewingRingtoneId={previewingRingtoneId}
        validationErrors={validationErrors}
        statusNotice={statusNotice}
        onUpdateCaller={handleUpdateCaller}
        onChangeDelay={handleChangeDelay}
        onChangeRingtone={setRingtoneId}
        onTogglePreviewRingtone={handleTogglePreviewRingtone}
        onToggleVibrate={() => {
          callAudio.triggerTapHaptic();
          setVibrate((v) => !v);
        }}
        onChangeVoiceScenario={setVoiceScenarioId}
        onStartOrSchedule={handleStartOrSchedule}
        onCancelOrStop={handleCancelOrStop}
      />
    </div>
  );
}
