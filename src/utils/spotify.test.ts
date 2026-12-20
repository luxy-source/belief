import test from 'node:test';
import assert from 'node:assert/strict';
import { parseSpotifyUrl } from './spotify';

test('parses standard Spotify playlist URL with query params', () => {
  const result = parseSpotifyUrl(
    'https://open.spotify.com/playlist/37i9dQZF1DX4WYpdgoIcn6?si=abc123',
  );
  assert.equal(result.valid, true);
  assert.equal(result.type, 'playlist');
  assert.equal(result.id, '37i9dQZF1DX4WYpdgoIcn6');
  assert.equal(
    result.embedUrl,
    'https://open.spotify.com/embed/playlist/37i9dQZF1DX4WYpdgoIcn6?utm_source=generator&theme=0',
  );
  assert.equal(
    result.openUrl,
    'https://open.spotify.com/playlist/37i9dQZF1DX4WYpdgoIcn6',
  );
});

test('parses localized Spotify URL with intl prefix and embed path', () => {
  const result = parseSpotifyUrl(
    'https://open.spotify.com/intl-id/embed/album/4aawyAB9vmqN3uQ7FjRGTy',
  );
  assert.equal(result.valid, true);
  assert.equal(result.type, 'album');
  assert.equal(result.id, '4aawyAB9vmqN3uQ7FjRGTy');
});

test('parses spotify URI format', () => {
  const result = parseSpotifyUrl('spotify:playlist:37i9dQZF1DWWQRwui0ExPn');
  assert.equal(result.valid, true);
  assert.equal(result.type, 'playlist');
  assert.equal(result.id, '37i9dQZF1DWWQRwui0ExPn');
});

test('parses raw Spotify ID', () => {
  const result = parseSpotifyUrl('37i9dQZF1DX0SM0LYsmbMT');
  assert.equal(result.valid, true);
  assert.equal(result.type, 'playlist');
  assert.equal(result.id, '37i9dQZF1DX0SM0LYsmbMT');
});

test('rejects unsafe javascript URLs and non-Spotify domains', () => {
  assert.equal(parseSpotifyUrl('javascript:alert(1)').valid, false);
  assert.equal(parseSpotifyUrl('https://evil.example/playlist/37i9dQZF1DX4WYpdgoIcn6').valid, false);
  assert.equal(parseSpotifyUrl('data:text/html,<script>alert(1)</script>').valid, false);
  assert.equal(parseSpotifyUrl('').valid, false);
});
