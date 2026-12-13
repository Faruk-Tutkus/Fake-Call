import { useCallback, useEffect, useState } from 'react';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import { FakeCall, minimizeAppToBackground } from './plugins/FakeCallPlugin';
import type { CallStatus, CallerProfile } from './types/call';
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
  const [vibrate, setVibrate] = useState<boolean>(true);

  const [callStatus, setCallStatus] = useState<CallStatus>('idle');
  const [activeCallId, setActiveCallId] = useState<string | null>(null);
  const [triggerTimestamp, setTriggerTimestamp] = useState<number>(0);
  const [appBackgrounded, setAppBackgrounded] = useState<boolean>(false);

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
        callAudio.startVibrationLoop(event.vibrate);
      });

      const endHandle = await FakeCall.addListener('callEnded', () => {
        if (!mounted) return;
        callAudio.stopAll();
        setActiveCallId(null);
        setCallStatus('idle');
        setAppBackgrounded(false);
        setStatusNotice('Arama durduruldu.');
      });

      const minimizeHandle = await FakeCall.addListener('appMinimized', () => {
        if (!mounted) return;
        setAppBackgrounded(true);
      });

      handles.push(ringHandle, endHandle, minimizeHandle);

      if (Capacitor.isNativePlatform()) {
        const appStateHandle = await CapacitorApp.addListener(
          'appStateChange',
          ({ isActive }) => {
            if (!mounted) return;
            setAppBackgrounded(!isActive);
          }
        );
        handles.push(appStateHandle);
      }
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

  const handleStartOrSchedule = useCallback(async () => {
    const check = validateCallOptions(caller, delaySeconds);
    if (!check.valid) {
      setValidationErrors(check.errors);
      return;
    }

    callAudio.stopAll();
    setValidationErrors({});
    setStatusNotice(null);
    callAudio.triggerTapHaptic();

    const shouldMinimize = delaySeconds > 0;

    const result = await FakeCall.scheduleCall({
      caller,
      delaySeconds,
      vibrate,
      minimizeOnSchedule: shouldMinimize,
    });

    setActiveCallId(result.callId);
    setTriggerTimestamp(result.triggerTimestamp);

    if (shouldMinimize) {
      setCallStatus('scheduled');
      const minimizeResult = await minimizeAppToBackground();
      if (minimizeResult.minimized) {
        setAppBackgrounded(true);
      }
    }
  }, [caller, delaySeconds, vibrate]);

  const handleCancelOrStop = useCallback(async () => {
    callAudio.triggerTapHaptic();
    callAudio.stopAll();
    setAppBackgrounded(false);

    if (callStatus === 'scheduled') {
      await FakeCall.cancelCall(
        activeCallId ? { callId: activeCallId } : undefined
      );
      setActiveCallId(null);
      setCallStatus('idle');
      setStatusNotice('Planlanmış arama iptal edildi.');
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
    <div
      data-call-status={callStatus}
      data-app-backgrounded={appBackgrounded ? 'true' : 'false'}
    >
      <SetupDashboard
        caller={caller}
        delaySeconds={delaySeconds}
        vibrate={vibrate}
        callStatus={callStatus}
        triggerTimestamp={triggerTimestamp}
        appBackgrounded={appBackgrounded}
        validationErrors={validationErrors}
        statusNotice={statusNotice}
        onUpdateCaller={handleUpdateCaller}
        onChangeDelay={handleChangeDelay}
        onToggleVibrate={() => {
          callAudio.triggerTapHaptic();
          setVibrate((v) => !v);
        }}
        onStartOrSchedule={handleStartOrSchedule}
        onCancelOrStop={handleCancelOrStop}
      />
    </div>
  );
}
