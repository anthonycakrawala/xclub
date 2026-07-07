import { useState } from 'react';
import { ArrowRight, BookOpenCheck, LockKeyhole, UsersRound } from 'lucide-react';
import { login } from '../lib/auth.js';
import { Button } from '../components/ui/Button.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import { Card } from '../components/ui/Card.jsx';
import { Logo } from '../components/layout/Logo.jsx';

export function LoginPage({ onLogin, initialError = '' }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(initialError);
  const [loading, setLoading] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      await onLogin();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <header className="login-nav"><Logo /></header>
      <section className="login-hero compact">
        <div className="hero-copy">
          <p className="eyebrow"><span />LMS ekstrakurikuler sekolah</p>
          <h1>Belajar, berkarya, dan pantau progres dalam satu tempat.</h1>
          <p className="hero-lead">
            XClub membantu sekolah mengelola tugas ekskul, submission karya, feedback pelatih, dan perkembangan siswa.
          </p>
          <div className="login-benefits">
            <div><BookOpenCheck size={20} /><span>Tugas dan portfolio siswa</span></div>
            <div><UsersRound size={20} /><span>Akses sesuai peran pengguna</span></div>
          </div>
        </div>

        <Card className="login-card" id="login">
          <div className="login-card-head">
            <LockKeyhole size={24} />
            <div>
              <p className="eyebrow"><span />Akun sekolah</p>
              <h2>Masuk</h2>
            </div>
          </div>
          <form onSubmit={submit} className="login-form">
            <Field label="Email">
              <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="nama@sekolah.id" required />
            </Field>
            <Field label="Password">
              <Input type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="Masukkan password" required />
            </Field>
            {error ? <div className="form-error">{error}</div> : null}
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Memeriksa…' : 'Masuk'} <ArrowRight size={16} />
            </Button>
          </form>
          <p className="login-help">Belum punya akun? Hubungi administrator sekolah.</p>
        </Card>
      </section>
    </main>
  );
}
