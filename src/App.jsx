import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './pages/AdminDashboard.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { StudentDashboard } from './pages/StudentDashboard.jsx';
import { CoachDashboard } from './pages/CoachDashboard.jsx';
import { CounselorDashboard } from './pages/CounselorDashboard.jsx';
import { ParentDashboard } from './pages/ParentDashboard.jsx';
import { getCurrentUser, loadDatabase } from './lib/store.js';
import { supabase } from './lib/supabase.js';
import './styles/globals.css';

export default function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const refresh = useCallback(async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      await loadDatabase();
      const profile = getCurrentUser(session.user.id);
      if (!profile) throw new Error('Profil akun belum dibuat oleh admin.');
      setUser(profile);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const { data: { subscription } } = supabase.auth.onAuthStateChange(() => {
      window.setTimeout(refresh, 0);
    });
    return () => subscription.unsubscribe();
  }, [refresh]);

  if (loading) return <main className="app-loading">Menyiapkan XClub LMS…</main>;
  if (!user) return <LoginPage onLogin={refresh} initialError={error} />;
  if (user.role === 'admin') return <AdminDashboard user={user} refresh={refresh} />;
  if (user.role === 'student') return <StudentDashboard user={user} refresh={refresh} />;
  if (user.role === 'coach') return <CoachDashboard user={user} refresh={refresh} />;
  if (user.role === 'counselor') return <CounselorDashboard user={user} refresh={refresh} />;
  if (user.role === 'parent') return <ParentDashboard user={user} refresh={refresh} />;

  return <LoginPage onLogin={refresh} initialError="Role akun tidak dikenali." />;
}
