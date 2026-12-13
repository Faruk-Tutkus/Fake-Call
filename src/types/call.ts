export type CallTheme = 'android' | 'ios';
export type AudioRoute = 'earpiece' | 'speaker' | 'mute';
export type CallStatus = 'idle' | 'scheduled' | 'ringing' | 'active' | 'ended';
export type CallEndReason = 'rejected' | 'local' | 'timeout';

export interface CallerProfile {
  id: string;
  name: string;
  number: string;
  label: string;
  avatarColor: string;
  theme: CallTheme;
}

export interface ScheduleCallOptions {
  caller: CallerProfile;
  delaySeconds: number;
  vibrate: boolean;
  minimizeOnSchedule?: boolean;
}

export interface PermissionStatus {
  notifications: 'granted' | 'denied' | 'prompt';
  fullScreenIntent: 'granted' | 'denied';
}

export interface ScheduleCallResult {
  callId: string;
  triggerTimestamp: number;
}

export type MinimizeMethod =
  | 'capacitor-app'
  | 'native-plugin'
  | 'web-fallback';

export interface MinimizeAppResult {
  minimized: boolean;
  method: MinimizeMethod;
}

export interface AppMinimizedEvent {
  minimizedAt: number;
  callId?: string;
  method: MinimizeMethod;
}

export interface CallRingingEvent {
  callId: string;
  caller: CallerProfile;
  vibrate: boolean;
}

export interface CallAnsweredEvent {
  callId: string;
  answeredAt: number;
}

export interface CallEndedEvent {
  callId: string;
  reason: CallEndReason;
}
