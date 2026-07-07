import { useMemo, useState } from 'react';
import { ShieldCheck, Trash2, UserPlus } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { Field, Input, Select } from '../components/ui/Field.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { createManagedUser, deleteManagedUser, getDatabase, students } from '../lib/store.js';

const roleLabels = {
  admin: 'Admin',
  student: 'Student',
  coach: 'Pelatih',
  counselor: 'Guru BK',
  parent: 'Orang Tua'
};

export function AdminDashboard({ user, refresh }) {
  const [db, setDb] = useState(() => getDatabase());
  const [role, setRole] = useState('student');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const studentList = useMemo(() => students(db), [db]);

  async function handleCreate(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const pathwayId = form.get('pathwayId');
      const childId = form.get('childId');
      const updated = await createManagedUser({
        email: form.get('email'),
        password: form.get('password'),
        name: form.get('name'),
        role,
        className: form.get('className') || '',
        school: form.get('school') || '',
        title: form.get('title') || '',
        pathwayIds: pathwayId ? [pathwayId] : [],
        childIds: childId ? [childId] : []
      });
      setDb(updated);
      event.currentTarget.reset();
      setRole('student');
      setMessage('Akun berhasil dibuat dan siap digunakan.');
      await refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(account) {
    if (account.id === user.id) return;
    if (!window.confirm(`Hapus akun ${account.name}? Tindakan ini tidak dapat dibatalkan.`)) return;
    setError('');
    try {
      const updated = await deleteManagedUser(account.id);
      setDb(updated);
      await refresh();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <AppShell
      user={user}
      title="Administrasi XClub"
      description="Kelola akun sekolah dan tentukan akses setiap pengguna."
    >
      <section className="dashboard-grid" id="overview">
        <StatCard label="Total akun" value={db.users.length} helper="Semua pengguna" tone="cyan" />
        <StatCard label="Siswa" value={studentList.length} helper="Akun aktif" tone="pink" />
        <StatCard label="Pelatih" value={db.users.filter((item) => item.role === 'coach').length} helper="Pengelola ekskul" tone="green" />
        <StatCard label="Admin" value={db.users.filter((item) => item.role === 'admin').length} helper="Akses penuh" tone="orange" />
      </section>

      <section className="two-column-layout admin-layout">
        <Card id="accounts">
          <CardHeader eyebrow="Akun baru" title="Tambah pengguna" description="Hanya admin yang dapat membuat akun dan menentukan perannya." />
          <form className="stack-form" onSubmit={handleCreate}>
            <div className="form-row">
              <Field label="Nama lengkap"><Input name="name" required /></Field>
              <Field label="Role">
                <Select name="role" value={role} onChange={(event) => setRole(event.target.value)}>
                  {Object.entries(roleLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Select>
              </Field>
            </div>
            <Field label="Email"><Input name="email" type="email" required /></Field>
            <Field label="Password awal" hint="Minimal 8 karakter. Pengguna dapat menggantinya kemudian.">
              <Input name="password" type="password" minLength="8" required />
            </Field>
            {role === 'student' ? (
              <div className="form-row">
                <Field label="Kelas"><Input name="className" placeholder="XI IPA 2" required /></Field>
                <Field label="Sekolah"><Input name="school" required /></Field>
              </div>
            ) : null}
            {role === 'coach' || role === 'counselor' ? (
              <Field label="Jabatan"><Input name="title" placeholder="Lead Mentor / Guru BK" /></Field>
            ) : null}
            {role === 'student' || role === 'coach' ? (
              <Field label="Ekskul awal">
                <Select name="pathwayId" required>
                  <option value="">Pilih ekskul</option>
                  {db.pathways.map((pathway) => <option key={pathway.id} value={pathway.id}>{pathway.name}</option>)}
                </Select>
              </Field>
            ) : null}
            {role === 'parent' ? (
              <Field label="Hubungkan ke siswa">
                <Select name="childId" required>
                  <option value="">Pilih siswa</option>
                  {studentList.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}
                </Select>
              </Field>
            ) : null}
            {error ? <div className="form-error">{error}</div> : null}
            {message ? <div className="form-success">{message}</div> : null}
            <Button type="submit" disabled={saving}><UserPlus size={16} /> {saving ? 'Membuat…' : 'Buat Akun'}</Button>
          </form>
        </Card>

        <Card tone="cyan">
          <ShieldCheck size={34} />
          <h2>Registrasi tertutup</h2>
          <p>Akun tidak dapat mendaftar sendiri. Admin membuat akun, memilih role, lalu menghubungkannya ke ekskul atau siswa.</p>
        </Card>
      </section>

      <Card id="users">
        <CardHeader eyebrow="User management" title="Semua pengguna" description="Hapus akun yang sudah tidak memiliki akses ke LMS." />
        <div className="table-card">
          <table>
            <thead><tr><th>Nama</th><th>Email</th><th>Role</th><th>Kelas / Jabatan</th><th>Ekskul</th><th>Action</th></tr></thead>
            <tbody>
              {db.users.map((account) => (
                <tr key={account.id}>
                  <td><strong>{account.name}</strong></td>
                  <td>{account.email}</td>
                  <td><Badge tone={account.role === 'admin' ? 'warning' : 'info'}>{roleLabels[account.role]}</Badge></td>
                  <td>{account.className || account.title || '-'}</td>
                  <td>{account.pathwayIds.map((id) => db.pathways.find((item) => item.id === id)?.shortName).filter(Boolean).join(', ') || '-'}</td>
                  <td>
                    <Button variant="ghost" size="sm" disabled={account.id === user.id} onClick={() => handleDelete(account)}>
                      <Trash2 size={14} /> Hapus
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </AppShell>
  );
}
