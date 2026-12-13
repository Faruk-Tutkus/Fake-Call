export type CallTheme = 'android' | 'ios';
export type AudioRoute = 'earpiece' | 'speaker' | 'mute';
export type CallStatus = 'idle' | 'scheduled' | 'ringing' | 'active' | 'ended';
export type RingtoneId = 'classic' | 'digital' | 'marimba' | 'silent';
export type VoiceScenarioId =
  | 'none'
  | 'urgent_meeting'
  | 'delivery'
  | 'family_emergency';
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
  ringtoneId: RingtoneId;
  voiceScenarioId: VoiceScenarioId;
  vibrate: boolean;
}

export interface PermissionStatus {
  notifications: 'granted' | 'denied' | 'prompt';
  fullScreenIntent: 'granted' | 'denied';
}

export interface ScheduleCallResult {
  callId: string;
  triggerTimestamp: number;
}

export interface CallRingingEvent {
  callId: string;
  caller: CallerProfile;
  ringtoneId: RingtoneId;
  voiceScenarioId: VoiceScenarioId;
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

export interface QuickPreset {
  id: string;
  title: string;
  subtitle: string;
  caller: CallerProfile;
  ringtoneId: RingtoneId;
  voiceScenarioId: VoiceScenarioId;
  vibrate: boolean;
  defaultDelaySeconds: number;
}
