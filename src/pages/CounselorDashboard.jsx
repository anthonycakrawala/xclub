import { useMemo, useState } from 'react';
import { Download, NotebookPen, Search } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Badge, StatusBadge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Field, Select, Textarea } from '../components/ui/Field.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { formatDate, formatDateTime } from '../lib/date.js';
import { buildWorkItems, exportWorkItemsCsv, getCounselorNotes, getDatabase, getStudentSummary, pathwayById, saveCounselorNote, students, statusCopy } from '../lib/store.js';

export function CounselorDashboard({ user, refresh }) {
  const [db, setDb] = useState(() => getDatabase());
  const [studentFilter, setStudentFilter] = useState('all');
  const [pathwayFilter, setPathwayFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('student-andira');
  const [note, setNote] = useState('');

  const studentList = students(db);
  const selectedStudent = studentList.find((student) => student.id === selectedStudentId) || studentList[0];
  const selectedSummary = selectedStudent ? getStudentSummary(db, selectedStudent.id) : null;
  const notes = selectedStudent ? getCounselorNotes(db, selectedStudent.id) : [];

  const workItems = useMemo(() => {
    return buildWorkItems(db)
      .filter((item) => studentFilter === 'all' || item.student.id === studentFilter)
      .filter((item) => pathwayFilter === 'all' || item.pathway.id === pathwayFilter)
      .filter((item) => statusFilter === 'all' || item.status === statusFilter)
      .filter((item) => {
        if (!query.trim()) return true;
        const haystack = `${item.student.name} ${item.student.className} ${item.assignment.title} ${item.pathway.name} ${item.status}`.toLowerCase();
        return haystack.includes(query.trim().toLowerCase());
      });
  }, [db, pathwayFilter, query, statusFilter, studentFilter]);

  const graded = workItems.filter((item) => item.status === 'graded').length;
  const submitted = workItems.filter((item) => item.status !== 'not_submitted').length;
  const atRisk = studentList.filter((student) => getStudentSummary(db, student.id).submissionRate < 50).length;

  async function submitNote(event) {
    event.preventDefault();
    if (!selectedStudent || !note.trim()) return;
    const updated = await saveCounselorNote({ studentId: selectedStudent.id, counselorId: user.id, text: note });
    setDb(updated);
    setNote('');
    refresh();
  }

  return (
    <AppShell
      user={user}
      title="Dashboard Guru BK"
      description="Pantau rekam jejak minat, keterlibatan, dan status pekerjaan siswa di semua ekskul."
    >
      <section className="dashboard-grid" id="overview">
        <StatCard label="Total siswa" value={studentList.length} helper="Siswa aktif" tone="cyan" />
        <StatCard label="Work items" value={workItems.length} helper="Setelah filter" tone="pink" />
        <StatCard label="Sudah submit" value={submitted} helper={`${graded} dinilai`} tone="green" />
        <StatCard label="Butuh perhatian" value={atRisk} helper="Submission rate < 50%" tone="orange" />
      </section>

      <section className="two-column-layout">
        <Card>
          <CardHeader eyebrow="Siswa" title="Profil monitoring siswa" description="Pilih siswa untuk melihat ringkasan dan catatan BK." />
          <Field label="Pilih siswa">
            <Select value={selectedStudentId} onChange={(event) => setSelectedStudentId(event.target.value)}>
              {studentList.map((student) => <option key={student.id} value={student.id}>{student.name} — {student.className}</option>)}
            </Select>
          </Field>
          {selectedStudent && selectedSummary ? (
            <div className="student-profile-box">
              <h3>{selectedStudent.name}</h3>
              <p>{selectedStudent.className} • {selectedStudent.school}</p>
              <div className="mini-tags">
                {selectedStudent.pathwayIds.map((id) => {
                  const pathway = pathwayById(db, id);
                  return pathway ? <Badge key={id} tone="info">{pathway.shortName}</Badge> : null;
                })}
              </div>
              <ProgressBar label="Submission rate" value={selectedSummary.submissionRate} />
              <ProgressBar label="Portfolio readiness" value={selectedSummary.completion} />
            </div>
          ) : null}
        </Card>

        <Card tone="pink">
          <CardHeader eyebrow="Catatan BK" title="Rekam jejak konseling" description="Catatan hanya untuk monitoring internal guru BK." />
          <form className="stack-form" onSubmit={submitNote}>
            <Field label="Tambah catatan">
              <Textarea rows="5" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Contoh: Minat kuat pada riset dan teknologi..." />
            </Field>
            <Button type="submit"><NotebookPen size={16} /> Simpan Catatan</Button>
          </form>
          <div className="note-list">
            {notes.length ? notes.map((item) => (
              <article key={item.id}>
                <strong>{formatDateTime(item.createdAt)}</strong>
                <p>{item.text}</p>
              </article>
            )) : <p className="muted">Belum ada catatan untuk siswa ini.</p>}
          </div>
        </Card>
      </section>

      <Card id="status">
        <CardHeader
          eyebrow="Status pekerjaan"
          title="Semua murid lintas ekskul"
          description="Guru BK bisa melihat semua status, tetapi tidak melakukan review submission."
          action={<Button variant="outline" size="sm" onClick={() => exportWorkItemsCsv(workItems)}><Download size={15} /> Export CSV</Button>}
        />
        <div className="filter-bar">
          <div className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari siswa, kelas, tugas, ekskul" /></div>
          <Select value={studentFilter} onChange={(event) => setStudentFilter(event.target.value)}>
            <option value="all">Semua siswa</option>
            {studentList.map((student) => <option key={student.id} value={student.id}>{student.name}</option>)}
          </Select>
          <Select value={pathwayFilter} onChange={(event) => setPathwayFilter(event.target.value)}>
            <option value="all">Semua ekskul</option>
            {db.pathways.map((pathway) => <option key={pathway.id} value={pathway.id}>{pathway.name}</option>)}
          </Select>
          <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
            <option value="all">Semua status</option>
            {Object.entries(statusCopy).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </Select>
        </div>
        {workItems.length ? (
          <div className="table-card">
            <table>
              <thead>
                <tr>
                  <th>Siswa</th>
                  <th>Ekskul</th>
                  <th>Tugas</th>
                  <th>Deadline</th>
                  <th>Status</th>
                  <th>Nilai</th>
                  <th>Feedback</th>
                </tr>
              </thead>
              <tbody>
                {workItems.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.student.name}</strong><br /><span>{item.student.className}</span></td>
                    <td><Badge tone="info">{item.pathway.shortName}</Badge></td>
                    <td>{item.assignment.title}</td>
                    <td>{formatDate(item.assignment.dueDate)}</td>
                    <td><StatusBadge status={item.status} /></td>
                    <td>{item.submission?.score || '-'}</td>
                    <td>{item.submission?.feedback || <span className="muted">Belum ada</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="Tidak ada data" description="Coba ubah filter monitoring." />}
      </Card>
    </AppShell>
  );
}
