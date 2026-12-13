import type { CallerProfile, ScheduleCallOptions } from '../types/call';

/**
 * Formats a raw phone string into Turkish mobile/landline display format:
 * e.g. "05551234567" -> "+90 555 123 45 67" or "5551234567" -> "+90 555 123 45 67".
 * Preserves special short codes or unknown labels cleanly.
 */
export function formatTurkishPhone(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  // Allow non-numeric special strings like "Özel Numara" or "Gizli"
  if (!/\d/.test(trimmed)) {
    return trimmed;
  }

  let digits = trimmed.replace(/\D/g, '');

  // Strip leading 90 or 0 if user entered 11-12 digits
  if (digits.startsWith('90') && digits.length >= 10) {
    digits = digits.slice(2);
  } else if (digits.startsWith('0') && digits.length >= 10) {
    digits = digits.slice(1);
  }

  if (digits.length === 0) return '+90 ';

  const capped = digits.slice(0, 10);
  const p1 = capped.slice(0, 3);
  const p2 = capped.slice(3, 6);
  const p3 = capped.slice(6, 8);
  const p4 = capped.slice(8, 10);

  const parts = [p1, p2, p3, p4].filter(Boolean);
  return `+90 ${parts.join(' ')}`;
}

/**
 * Formats seconds into MM:SS with zero-padded digits for countdowns and call timers.
 */
export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Extracts 1-2 uppercase initials from a caller display name.
 */
export function getCallerInitials(name: string): string {
  const withoutParens = name.replace(/\([^)]*\)/g, ' ').trim();
  const source = withoutParens || name.trim();
  const words = source
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
    .filter(Boolean);

  if (words.length === 0) return '?';
  if (words.length === 1) {
    return words[0].slice(0, 2).toLocaleUpperCase('tr-TR');
  }
  return `${words[0][0]}${words[words.length - 1][0]}`.toLocaleUpperCase('tr-TR');
}

/**
 * Calculates circular SVG stroke-dashoffset for countdown ring.
 */
export function getCountdownRingOffset(
  remainingSeconds: number,
  totalSeconds: number,
  circumference: number
): number {
  if (totalSeconds <= 0) return 0;
  const ratio = Math.min(1, Math.max(0, remainingSeconds / totalSeconds));
  return circumference * (1 - ratio);
}

export interface ValidationResult {
  valid: boolean;
  errors: {
    name?: string;
    number?: string;
    delaySeconds?: string;
  };
}

/**
 * Validates caller profile and schedule delay before invoking FakeCall.scheduleCall.
 */
export function validateCallOptions(
  caller: CallerProfile,
  delaySeconds: number
): ValidationResult {
  const errors: ValidationResult['errors'] = {};

  if (!caller.name.trim()) {
    errors.name = 'Lütfen arayan adını girin.';
  } else if (caller.name.trim().length > 40) {
    errors.name = 'Arayan adı en fazla 40 karakter olabilir.';
  }

  if (!caller.number.trim()) {
    errors.number = 'Lütfen bir telefon numarası veya etiket girin.';
  }

  if (
    Number.isNaN(delaySeconds) ||
    !Number.isFinite(delaySeconds) ||
    delaySeconds < 0 ||
    delaySeconds > 3600
  ) {
    errors.delaySeconds = 'Gecikme süresi 0 ile 3600 saniye arasında olmalıdır.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

/**
 * Sanitizes schedule options before passing across the Capacitor bridge.
 */
export function normalizeScheduleOptions(
  options: ScheduleCallOptions
): ScheduleCallOptions {
  return {
    ...options,
    delaySeconds: Math.max(0, Math.min(3600, Math.round(options.delaySeconds))),
    minimizeOnSchedule: options.minimizeOnSchedule ?? true,
    caller: {
      ...options.caller,
      name: options.caller.name.trim(),
      number: options.caller.number.trim(),
      label: options.caller.label.trim() || 'Mobil',
    },
  };
}
