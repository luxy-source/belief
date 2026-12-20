import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, KeyRound, ShieldCheck } from 'lucide-react';
import { GlassSurface } from '../../components/GlassSurface';
import { soundEngine } from '../../audio/soundEngine';

interface AdminAuthCardProps {
  needsSetup: boolean;
  hasEnvPasscode: boolean;
  onAuthenticated: (token: string, message: string) => void;
}

export function AdminAuthCard({
  needsSetup,
  hasEnvPasscode,
  onAuthenticated,
}: AdminAuthCardProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!password) {
      soundEngine.play('error');
      setError('Masukkan kata sandi terlebih dahulu.');
      return;
    }

    if (needsSetup) {
      if (password.length < 8) {
        soundEngine.play('error');
        setError('Kata sandi admin minimal 8 karakter.');
        return;
      }
      if (password !== confirmPassword) {
        soundEngine.play('error');
        setError('Konfirmasi kata sandi tidak cocok.');
        return;
      }
    }

    setLoading(true);
    try {
      const endpoint = needsSetup ? '/api/auth/setup' : '/api/auth/login';
      const payload = needsSetup ? { password, confirmPassword } : { password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { token?: string; error?: string };

      if (!res.ok || !data.token) {
        soundEngine.play('error');
        setError(data.error || 'Gagal memproses akses admin.');
        return;
      }

      soundEngine.play('success');
      onAuthenticated(
        data.token,
        needsSetup
          ? 'Kata sandi admin berhasil dibuat dan kamu sudah masuk.'
          : 'Berhasil masuk ke Admin Studio.',
      );
    } catch {
      soundEngine.play('error');
      setError('Tidak dapat terhubung ke server.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-[460px] mx-auto py-8 sm:py-14">
      <GlassSurface strong className="rounded-[28px] p-7 sm:p-9">
        <div className="space-y-6">
          <div className="space-y-3">
            <div
              className="w-11 h-11 rounded-2xl inline-flex items-center justify-center"
              style={{ background: 'var(--accent-soft)', color: 'var(--accent)' }}
            >
              {needsSetup ? (
                <ShieldCheck className="w-5 h-5" aria-hidden="true" />
              ) : (
                <KeyRound className="w-5 h-5" aria-hidden="true" />
              )}
            </div>

            <h1
              className="font-display text-3xl font-medium tracking-tight"
              style={{ color: 'var(--ink-primary)' }}
            >
              {needsSetup ? 'Buat Kata Sandi Admin' : 'Masuk ke Admin Studio'}
            </h1>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              {needsSetup
                ? 'Ini akses admin pertama kali. Tentukan kata sandi pilihanmu untuk mengunci pengaturan backsound, playlist Spotify, profil, dan ekspor ZIP.'
                : 'Masukkan kata sandi admin untuk mengganti backsound, memperbarui playlist Spotify, atau mengedit isi website.'}
            </p>
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="admin-password-input"
                className="block text-xs font-medium"
                style={{ color: 'var(--ink-secondary)' }}
              >
                {needsSetup ? 'Kata Sandi Admin Baru (min. 8 karakter)' : 'Kata Sandi Admin'}
              </label>
              <div className="relative">
                <input
                  id="admin-password-input"
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={needsSetup ? 'new-password' : 'current-password'}
                  placeholder="••••••••"
                  className="glass-input pr-11"
                />
                <button
                  type="button"
                  onClick={() => {
                    soundEngine.play('button', 2);
                    setShowPass((s) => !s);
                  }}
                  aria-label={showPass ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full inline-flex items-center justify-center cursor-pointer focus-ring"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {needsSetup && (
              <div className="space-y-1.5">
                <label
                  htmlFor="admin-password-confirm"
                  className="block text-xs font-medium"
                  style={{ color: 'var(--ink-secondary)' }}
                >
                  Konfirmasi Kata Sandi
                </label>
                <input
                  id="admin-password-confirm"
                  type={showPass ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  autoComplete="new-password"
                  placeholder="Ulangi kata sandi"
                  className="glass-input"
                />
              </div>
            )}

            {error && (
              <p
                role="alert"
                className="text-xs font-medium rounded-xl px-3.5 py-2.5 border"
                style={{
                  background: 'rgba(220, 68, 68, 0.2)',
                  borderColor: 'rgba(252, 165, 165, 0.35)',
                  color: '#fecaca',
                }}
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-accent py-3 rounded-full text-sm font-semibold cursor-pointer focus-ring disabled:opacity-60"
            >
              {loading
                ? 'Memproses...'
                : needsSetup
                  ? 'Simpan & Buka Admin Studio'
                  : 'Masuk'}
            </button>
          </form>

          {hasEnvPasscode && !needsSetup && (
            <p
              className="text-[11px] leading-relaxed border-t pt-4"
              style={{ color: 'var(--ink-muted)', borderColor: 'var(--glass-hairline)' }}
            >
              Akses admin menggunakan variabel lingkungan ADMIN_PASSCODE pada server.
            </p>
          )}
        </div>
      </GlassSurface>
    </div>
  );
}
