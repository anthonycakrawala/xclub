import { useMemo, useState } from 'react';
import { FileText, UploadCloud } from 'lucide-react';
import { AssignmentCard } from '../components/AssignmentCard.jsx';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Badge, StatusBadge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Field, Input, Textarea } from '../components/ui/Field.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { formatDate } from '../lib/date.js';
import { formatFileSize } from '../lib/file.js';
import { studentNavigation } from '../lib/navigation.js';
import { assignmentsForStudent, getDatabase, getStudentSummary, getSubmission, pathwayById, upsertSubmission } from '../lib/store.js';

export function StudentDashboard({ user, refresh }) {
  const [db, setDb] = useState(() => getDatabase());
  const [activeItem, setActiveItem] = useState(null);
  const [note, setNote] = useState('');
  const [link, setLink] = useState('');
  const [file, setFile] = useState(null);
  const [uploadError, setUploadError] = useState('');
  const [saving, setSaving] = useState(false);

  const summary = useMemo(() => getStudentSummary(db, user.id), [db, user.id]);
  const assignments = useMemo(() => assignmentsForStudent(db, user.id), [db, user.id]);
  const items = useMemo(() => assignments.map((assignment) => {
    const submission = getSubmission(db, assignment.id, user.id);
    return {
      id: `${assignment.id}-${user.id}`,
      assignment,
      student: user,
      pathway: pathwayById(db, assignment.pathwayId),
      submission,
      status: submission ? submission.status : 'not_submitted'
    };
  }), [assignments, db, user]);

  const portfolio = items.filter((item) => item.status === 'graded');
  const pathways = user.pathwayIds.map((id) => pathwayById(db, id)).filter(Boolean);

  function openSubmit(item) {
    setActiveItem(item);
    setNote(item.submission?.note || '');
    setLink(item.submission?.link || '');
    setFile(null);
    setUploadError('');
  }

  async function submitWork(event) {
    event.preventDefault();
    if (!activeItem) return;
    setSaving(true);
    setUploadError('');
    try {
      const updatedDb = upsertSubmission({
        assignmentId: activeItem.assignment.id,
        studentId: user.id,
        note,
        link,
        file
      });
      const savedDb = await updatedDb;
      setDb(savedDb);
      setActiveItem(null);
      refresh();
    } catch (err) {
      setUploadError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell
      user={user}
      title="Ruang Belajar Ekskul"
      description="Lihat tugas dari XPathway yang kamu ikuti, submit karya, dan pantau feedback dari pelatih."
      navigation={studentNavigation}
    >
      <section className="dashboard-grid" id="overview">
        <StatCard label="Total tugas" value={summary.total} helper="Dari semua ekskul" tone="cyan" />
        <StatCard label="Sudah submit" value={summary.submitted} helper={`${summary.submissionRate}% terkirim`} tone="pink" />
        <StatCard label="Sudah dinilai" value={summary.graded} helper={`${summary.completion}% selesai`} tone="green" />
        <StatCard label="Perlu revisi" value={summary.revision} helper="Butuh perbaikan" tone="orange" />
      </section>

      <Card>
        <CardHeader eyebrow="XPathway aktif" title="Ekskul yang sedang diikuti" description="Setiap ekskul punya output karya dan arah jurusan yang berbeda." />
        <div className="pathway-grid">
          {pathways.map((pathway) => (
            <div className={`pathway-card accent-${pathway.accent}`} key={pathway.id}>
              <span>{pathway.shortName}</span>
              <h3>{pathway.name}</h3>
              <p>{pathway.output}</p>
              <small>{pathway.majors}</small>
            </div>
          ))}
        </div>
      </Card>

      <Card id="assignments">
        <CardHeader eyebrow="Assignment" title="Tugas ekskul kamu" description="Submit file atau link karya. Progress dihitung otomatis dari status submission dan review pelatih." />
        <div className="assignment-grid">
          {items.map((item) => <AssignmentCard key={item.id} item={item} onSubmit={openSubmit} />)}
        </div>
      </Card>

      <Card id="portfolio">
        <CardHeader eyebrow="Portfolio builder" title="Karya yang sudah dinilai" description="Submission yang sudah dinilai otomatis masuk sebagai portfolio digital." />
        <ProgressBar label="Portfolio readiness" value={summary.completion} />
        <div className="portfolio-list">
          {portfolio.length ? portfolio.map((item) => (
            <article key={item.id} className="portfolio-item">
              <div>
                <Badge tone="success">Portfolio</Badge>
                <h3>{item.assignment.title}</h3>
                <p>{item.pathway.name} • Nilai {item.submission.score}</p>
              </div>
              <div className="portfolio-actions">
                    {item.submission.file?.dataUrl ? <a href={item.submission.file.dataUrl} target="_blank" rel="noreferrer">Lihat file</a> : null}
                {item.submission.link ? <a href={item.submission.link} target="_blank" rel="noreferrer">Buka link</a> : null}
              </div>
            </article>
          )) : <EmptyState title="Portfolio belum tersedia" description="Portfolio akan muncul setelah pelatih memberi nilai pada submission kamu." />}
        </div>
      </Card>

      <Card id="status">
        <CardHeader
          eyebrow="Status pekerjaan"
          title="Pantau progres tugas"
          description="Lihat status pengumpulan, hasil review, nilai, dan feedback dari pelatih."
        />
        {items.length ? (
          <div className="table-card">
            <table>
              <thead>
                <tr>
                  <th>Tugas</th>
                  <th>Ekskul</th>
                  <th>Deadline</th>
                  <th>Status</th>
                  <th>Nilai</th>
                  <th>Feedback</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td><strong>{item.assignment.title}</strong></td>
                    <td><Badge tone="info">{item.pathway.shortName}</Badge></td>
                    <td>{formatDate(item.assignment.dueDate)}</td>
                    <td><StatusBadge status={item.status} /></td>
                    <td>{item.submission?.score !== '' && item.submission?.score !== undefined ? item.submission.score : '-'}</td>
                    <td>{item.submission?.feedback || <span className="muted">Belum ada feedback</span>}</td>
                    <td>
                      {item.status === 'not_submitted' || item.status === 'needs_revision' ? (
                        <Button variant="outline" size="sm" onClick={() => openSubmit(item)}>
                          {item.status === 'needs_revision' ? 'Perbaiki' : 'Submit'}
                        </Button>
                      ) : <span className="muted">Menunggu proses</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="Belum ada status tugas" description="Status akan muncul setelah pelatih membuat assignment untuk ekskul kamu." />}
      </Card>

      {activeItem ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <form className="modal-card" onSubmit={submitWork}>
            <div className="modal-head">
              <div>
                <p className="eyebrow"><span />Submit tugas</p>
                <h2>{activeItem.assignment.title}</h2>
              </div>
              <StatusBadge status={activeItem.status} />
            </div>
            <p className="muted">Deadline {formatDate(activeItem.assignment.dueDate)} • {activeItem.pathway.name}</p>

            {activeItem.submission?.file?.name ? (
              <div className="current-upload">
                <UploadCloud size={18} />
                <div>
                  <strong>File saat ini</strong>
                  <p>{activeItem.submission.file.name} ({formatFileSize(activeItem.submission.file.size)})</p>
                </div>
              </div>
            ) : null}

            <Field label="Upload file karya" hint="File disimpan aman di storage sekolah.">
              <Input type="file" onChange={(event) => setFile(event.target.files?.[0] || null)} />
            </Field>
            <Field label="Link karya / portfolio">
              <Input type="url" value={link} onChange={(event) => setLink(event.target.value)} placeholder="https://..." />
            </Field>
            <Field label="Catatan untuk pelatih">
              <Textarea rows="5" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Jelaskan singkat karya yang kamu submit." required />
            </Field>
            {uploadError ? <div className="form-error">{uploadError}</div> : null}
            <div className="modal-actions">
              <Button type="button" variant="outline" onClick={() => setActiveItem(null)}>Batal</Button>
              <Button type="submit" disabled={saving}><FileText size={16} /> {saving ? 'Menyimpan...' : 'Kirim Submission'}</Button>
            </div>
          </form>
        </div>
      ) : null}
    </AppShell>
  );
}
