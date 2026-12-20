import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clampVolume,
  isAllowedAudioFilename,
  isAllowedImageFilename,
  isSafeHref,
  isSafeMediaUrl,
  sanitizeSlug,
  validatePasswordStrength,
} from './validators';

test('validates safe href schemes and rejects dangerous protocols', () => {
  assert.equal(isSafeHref('https://instagram.com/bilif'), true);
  assert.equal(isSafeHref('mailto:bilifsumakulw@gmail.com'), true);
  assert.equal(isSafeHref('/music'), true);
  assert.equal(isSafeHref('//evil.com'), false);
  assert.equal(isSafeHref('javascript:alert(1)'), false);
  assert.equal(isSafeHref('data:text/html,hi'), false);
});

test('validates safe media URLs', () => {
  assert.equal(isSafeMediaUrl('/api/media/audio/rain.mp3'), true);
  assert.equal(isSafeMediaUrl('https://cdn.example.com/song.mp3'), true);
  assert.equal(isSafeMediaUrl('data:audio/mp3;base64,AAAA'), false);
  assert.equal(isSafeMediaUrl('javascript:void(0)'), false);
});

test('validates audio and image extensions', () => {
  assert.equal(isAllowedAudioFilename('rain-loop.mp3'), true);
  assert.equal(isAllowedAudioFilename('track.WAV'), true);
  assert.equal(isAllowedAudioFilename('shell.sh'), false);
  assert.equal(isAllowedImageFilename('portrait.webp'), true);
  assert.equal(isAllowedImageFilename('payload.svg'), false);
});

test('clamps volume and validates password strength', () => {
  assert.equal(clampVolume(1.5), 1);
  assert.equal(clampVolume(-0.2), 0);
  assert.equal(clampVolume(0.456), 0.46);
  assert.equal(validatePasswordStrength('short'), 'Kata sandi minimal harus 8 karakter.');
  assert.equal(validatePasswordStrength('validpass123'), null);
  assert.equal(sanitizeSlug('Rain on Glass!.mp3'), 'rain-on-glass-mp3');
});
