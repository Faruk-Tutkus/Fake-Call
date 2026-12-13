import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatDuration,
  formatTurkishPhone,
  getCallerInitials,
  getCountdownRingOffset,
  normalizeScheduleOptions,
  validateCallOptions,
} from './callHelpers';

test('formatTurkishPhone formats 10 and 11 digit Turkish numbers cleanly', () => {
  assert.equal(formatTurkishPhone('05551234567'), '+90 555 123 45 67');
  assert.equal(formatTurkishPhone('5324189012'), '+90 532 418 90 12');
  assert.equal(formatTurkishPhone('+905336421805'), '+90 533 642 18 05');
  assert.equal(formatTurkishPhone('Özel Numara'), 'Özel Numara');
  assert.equal(formatTurkishPhone(''), '');
});

test('formatDuration renders MM:SS with zero padding', () => {
  assert.equal(formatDuration(0), '00:00');
  assert.equal(formatDuration(5), '00:05');
  assert.equal(formatDuration(75), '01:15');
  assert.equal(formatDuration(-3), '00:00');
});

test('getCallerInitials extracts 1-2 Turkish initials', () => {
  assert.equal(getCallerInitials('Annem'), 'AN');
  assert.equal(getCallerInitials('Murat Bey'), 'MB');
  assert.equal(getCallerInitials('Murat Bey (Patron)'), 'MB');
  assert.equal(getCallerInitials('çağlar demir'), 'ÇD');
  assert.equal(getCallerInitials('  '), '?');
});

test('getCountdownRingOffset calculates proportional stroke offset', () => {
  const circumference = 200;
  assert.equal(getCountdownRingOffset(10, 10, circumference), 0);
  assert.equal(getCountdownRingOffset(5, 10, circumference), 100);
  assert.equal(getCountdownRingOffset(0, 10, circumference), 200);
});

test('validateCallOptions rejects empty caller name, empty number, or out-of-range delay', () => {
  const invalid = validateCallOptions(
    {
      id: '1',
      name: '   ',
      number: '',
      label: 'Mobil',
      avatarColor: '#4F46E5',
      theme: 'android',
    },
    -5
  );
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.number);
  assert.ok(invalid.errors.delaySeconds);

  const valid = validateCallOptions(
    {
      id: '2',
      name: 'Patron',
      number: '+90 555 000 00 00',
      label: 'İş',
      avatarColor: '#4F46E5',
      theme: 'ios',
    },
    15
  );
  assert.equal(valid.valid, true);
});

test('normalizeScheduleOptions trims strings, clamps delay, and applies defaults', () => {
  const normalized = normalizeScheduleOptions({
    caller: {
      id: 'c1',
      name: '  Kurye  ',
      number: ' +90 555 111 22 33 ',
      label: '',
      avatarColor: '#D97706',
      theme: 'android',
    },
    delaySeconds: 14.6,
    vibrate: true,
  });

  assert.equal(normalized.delaySeconds, 15);
  assert.equal(normalized.caller.name, 'Kurye');
  assert.equal(normalized.caller.number, '+90 555 111 22 33');
  assert.equal(normalized.caller.label, 'Mobil');
  assert.equal(normalized.minimizeOnSchedule, true);
});
