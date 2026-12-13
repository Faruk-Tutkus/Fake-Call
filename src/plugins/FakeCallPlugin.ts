import {
  Capacitor,
  registerPlugin,
  WebPlugin,
  type PluginListenerHandle,
} from '@capacitor/core';
import { App as CapacitorApp } from '@capacitor/app';
import type {
  AppMinimizedEvent,
  AudioRoute,
  CallAnsweredEvent,
  CallEndedEvent,
  CallRingingEvent,
  MinimizeAppResult,
  PermissionStatus,
  ScheduleCallOptions,
  ScheduleCallResult,
} from '../types/call';
import { normalizeScheduleOptions } from '../utils/callHelpers';

export interface FakeCallPlugin {
  /**
   * Checks runtime permission status for notifications and Android 14+ full-screen intents.
   *
   * Native Android mapping:
   * - `NotificationManagerCompat.from(context).areNotificationsEnabled()`
   * - `NotificationManager.canUseFullScreenIntent()` (API 34+ / Android 14+)
   * - `TelecomManager` PhoneAccount / `MANAGE_OWN_CALLS` capability check
   */
  checkPermissions(): Promise<PermissionStatus>;

  /**
   * Requests notification permission and opens or triggers Android 14+ full-screen intent approval.
   *
   * Native Android mapping:
   * - Requests `Manifest.permission.POST_NOTIFICATIONS` on Android 13+
   * - Launches `Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT` when `canUseFullScreenIntent()` is false
   * - Registers `PhoneAccount` via `TelecomManager.registerPhoneAccount(account)`
   */
  requestPermissions(): Promise<PermissionStatus>;

  /**
   * Schedules a fake incoming call to fire after `delaySeconds`.
   *
   * Native Android mapping:
   * - Schedules exact alarm via `AlarmManager.setExactAndAllowWhileIdle(...)`
   * - When alarm fires, calls `TelecomManager.addNewIncomingCall(phoneAccountHandle, extras)`
   * - `FakeCallConnectionService.onCreateIncomingConnection(...)` displays system call UI or full-screen `IncomingCallActivity`
   */
  scheduleCall(options: ScheduleCallOptions): Promise<ScheduleCallResult>;

  /**
   * Cancels a pending scheduled fake call before it begins ringing.
   *
   * Native Android mapping:
   * - Cancels pending `PendingIntent` on `AlarmManager.cancel(...)`
   * - Clears any queued `FakeCallConnection` state in `ConnectionService`
   */
  cancelCall(options?: { callId?: string }): Promise<void>;

  /**
   * Answers the currently ringing fake call and moves the connection to active state.
   *
   * Native Android mapping:
   * - Invokes `Connection.setActive()` inside `FakeCallConnectionService`
   * - Stops `Ringtone` / `Vibrator` service on answer (silent line, no bot audio)
   */
  answerCall(): Promise<void>;

  /**
   * Rejects an incoming ringing call or terminates an active call.
   *
   * Native Android mapping:
   * - Calls `Connection.setDisconnected(DisconnectCause(DisconnectCause.LOCAL))` (or `REJECTED` when ringing)
   * - Calls `Connection.destroy()` to release `TelecomManager` audio focus and wake locks
   */
  endCall(): Promise<void>;

  /**
   * Switches the active call audio route between earpiece, speakerphone, and microphone mute.
   *
   * Native Android mapping:
   * - Calls `Connection.setAudioRoute(CallAudioState.ROUTE_EARPIECE | ROUTE_SPEAKER)`
   * - Updates `AudioManager.setMicrophoneMute(route === 'mute')`
   */
  setAudioRoute(options: { route: AudioRoute }): Promise<void>;

  /**
   * Moves the app task to the background so the scheduled native call can arrive naturally.
   *
   * Native Android mapping:
   * - Calls `activity.moveTaskToBack(true)` (equivalent to `@capacitor/app` `App.minimizeApp()`)
   */
  minimizeApp(): Promise<MinimizeAppResult>;

  /**
   * Fired when the scheduled timer expires and the call enters `ringing` state.
   * Native Android mapping: Emitted from `ConnectionService.onCreateIncomingConnection`.
   */
  addListener(
    eventName: 'callRinging',
    listenerFunc: (event: CallRingingEvent) => void
  ): Promise<PluginListenerHandle>;

  /**
   * Fired when the user answers the incoming call.
   * Native Android mapping: Emitted from `Connection.onAnswer()`.
   */
  addListener(
    eventName: 'callAnswered',
    listenerFunc: (event: CallAnsweredEvent) => void
  ): Promise<PluginListenerHandle>;

  /**
   * Fired when the call is declined, hung up locally, or times out unanswered.
   * Native Android mapping: Emitted from `Connection.onDisconnect()` / `Connection.onReject()`.
   */
  addListener(
    eventName: 'callEnded',
    listenerFunc: (event: CallEndedEvent) => void
  ): Promise<PluginListenerHandle>;

  /**
   * Fired when the app is sent to the background after scheduling a call.
   */
  addListener(
    eventName: 'appMinimized',
    listenerFunc: (event: AppMinimizedEvent) => void
  ): Promise<PluginListenerHandle>;

  removeAllListeners(): Promise<void>;
}

const PERMISSION_STORAGE_KEY = 'fakecall_web_permissions_v1';

export class FakeCallWeb extends WebPlugin implements FakeCallPlugin {
  private timerId: number | null = null;
  private ringTimeoutId: number | null = null;
  private activeCallId: string | null = null;
  private activeState: 'idle' | 'scheduled' | 'ringing' | 'active' = 'idle';
  private pendingOptions: ScheduleCallOptions | null = null;
  private permissions: PermissionStatus = this.loadStoredPermissions();

  private loadStoredPermissions(): PermissionStatus {
    if (typeof window === 'undefined') {
      return { notifications: 'prompt', fullScreenIntent: 'denied' };
    }
    try {
      const raw = window.localStorage.getItem(PERMISSION_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PermissionStatus>;
        if (
          (parsed.notifications === 'granted' ||
            parsed.notifications === 'denied' ||
            parsed.notifications === 'prompt') &&
          (parsed.fullScreenIntent === 'granted' ||
            parsed.fullScreenIntent === 'denied')
        ) {
          return {
            notifications: parsed.notifications,
            fullScreenIntent: parsed.fullScreenIntent,
          };
        }
      }
    } catch {
      // Ignore storage read errors
    }
    return { notifications: 'prompt', fullScreenIntent: 'denied' };
  }

  private saveStoredPermissions(next: PermissionStatus): void {
    this.permissions = next;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(PERMISSION_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage write errors
      }
    }
  }

  async checkPermissions(): Promise<PermissionStatus> {
    return { ...this.permissions };
  }

  async requestPermissions(): Promise<PermissionStatus> {
    const next: PermissionStatus = {
      notifications: 'granted',
      fullScreenIntent: 'granted',
    };
    this.saveStoredPermissions(next);
    return { ...next };
  }

  async scheduleCall(
    options: ScheduleCallOptions
  ): Promise<ScheduleCallResult> {
    const normalized = normalizeScheduleOptions(options);
    this.clearTimers();

    const callId = `call_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const delayMs = normalized.delaySeconds * 1000;
    const triggerTimestamp = Date.now() + delayMs;

    this.activeCallId = callId;
    this.pendingOptions = normalized;
    this.activeState = 'scheduled';

    const fireRinging = () => {
      if (!this.pendingOptions || this.activeCallId !== callId) return;
      this.activeState = 'ringing';
      const payload: CallRingingEvent = {
        callId,
        caller: this.pendingOptions.caller,
        vibrate: this.pendingOptions.vibrate,
      };
      this.notifyListeners('callRinging', payload);

      // Auto-timeout ringing after 45 seconds if unanswered
      this.ringTimeoutId = window.setTimeout(() => {
        if (this.activeCallId === callId && this.activeState === 'ringing') {
          this.activeState = 'idle';
          this.activeCallId = null;
          this.pendingOptions = null;
          this.notifyListeners('callEnded', {
            callId,
            reason: 'timeout',
          });
        }
      }, 45000);
    };

    if (delayMs === 0) {
      // Yield microtask so callers receive { callId, triggerTimestamp } before callRinging fires
      this.timerId = window.setTimeout(fireRinging, 30);
    } else {
      this.timerId = window.setTimeout(fireRinging, delayMs);
    }

    return { callId, triggerTimestamp };
  }

  async cancelCall(options?: { callId?: string }): Promise<void> {
    if (options?.callId && options.callId !== this.activeCallId) {
      return;
    }
    this.clearTimers();
    this.activeCallId = null;
    this.pendingOptions = null;
    this.activeState = 'idle';
  }

  async answerCall(): Promise<void> {
    if (!this.activeCallId) return;
    if (this.ringTimeoutId !== null) {
      window.clearTimeout(this.ringTimeoutId);
      this.ringTimeoutId = null;
    }
    this.activeState = 'active';
    this.notifyListeners('callAnswered', {
      callId: this.activeCallId,
      answeredAt: Date.now(),
    });
  }

  async endCall(): Promise<void> {
    const callId = this.activeCallId;
    const wasRinging = this.activeState === 'ringing';
    this.clearTimers();
    this.activeCallId = null;
    this.pendingOptions = null;
    this.activeState = 'idle';

    if (callId) {
      this.notifyListeners('callEnded', {
        callId,
        reason: wasRinging ? 'rejected' : 'local',
      });
    }
  }

  async setAudioRoute(_options: { route: AudioRoute }): Promise<void> {
    // Web audio routing is synchronized by callAudio in the UI layer;
    // native Android maps this to Connection.setAudioRoute / AudioManager.
  }

  async minimizeApp(): Promise<MinimizeAppResult> {
    const result: MinimizeAppResult = {
      minimized: true,
      method: 'web-fallback',
    };
    this.notifyListeners('appMinimized', {
      minimizedAt: Date.now(),
      callId: this.activeCallId ?? undefined,
      method: 'web-fallback',
    });
    return result;
  }

  private clearTimers(): void {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (this.ringTimeoutId !== null) {
      window.clearTimeout(this.ringTimeoutId);
      this.ringTimeoutId = null;
    }
  }
}

export const FakeCall = registerPlugin<FakeCallPlugin>('FakeCall', {
  web: () => new FakeCallWeb(),
});

/**
 * Sends the Capacitor app to the background after scheduling a call.
 *
 * - On native Android (Capacitor): invokes `@capacitor/app`'s `App.minimizeApp()`,
 *   which executes `Activity.moveTaskToBack(true)`, falling back to `FakeCall.minimizeApp()`.
 * - On web preview: calls `FakeCall.minimizeApp()` web fallback cleanly without throwing.
 */
export async function minimizeAppToBackground(): Promise<MinimizeAppResult> {
  if (Capacitor.isNativePlatform()) {
    try {
      await CapacitorApp.minimizeApp();
      return { minimized: true, method: 'capacitor-app' };
    } catch {
      try {
        return await FakeCall.minimizeApp();
      } catch {
        return { minimized: false, method: 'native-plugin' };
      }
    }
  }

  return FakeCall.minimizeApp();
}
