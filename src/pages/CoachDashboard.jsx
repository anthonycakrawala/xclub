import { useMemo, useState } from 'react';
import { Eye, FilePlus2, MessageSquareText, PlayCircle, Search, Trash2 } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Badge, StatusBadge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Field, Input, Select, Textarea } from '../components/ui/Field.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { formatDate, formatDateTime } from '../lib/date.js';
import { formatFileSize } from '../lib/file.js';
import { buildWorkItems, createAssignment, createLearningModule, deleteLearningModule, getDatabase, pathwayById, reviewSubmission, statusCopy } from '../lib/store.js';

export function CoachDashboard({ user, refresh }) {
  const [db, setDb] = useState(() => getDatabase());
  const [pathwayFilter, setPathwayFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [reviewItem, setReviewItem] = useState(null);
  const [feedback, setFeedback] = useState('');
  const [score, setScore] = useState('');
  const [reviewStatus, setReviewStatus] = useState('graded');

  const coachPathways = user.pathwayIds.map((id) => pathwayById(db, id)).filter(Boolean);
  const workItems = useMemo(() => {
    return buildWorkItems(db)
      .filter((item) => user.pathwayIds.includes(item.pathway.id))
      .filter((item) => pathwayFilter === 'all' || item.pathway.id === pathwayFilter)
      .filter((item) => statusFilter === 'all' || item.status === statusFilter)
      .filter((item) => {
        if (!query.trim()) return true;
        const haystack = `${item.student.name} ${item.student.className} ${item.assignment.title} ${item.pathway.name}`.toLowerCase();
        return haystack.includes(query.trim().toLowerCase());
      });
  }, [db, pathwayFilter, query, statusFilter, user.pathwayIds]);

  const assignments = db.assignments.filter((assignment) => user.pathwayIds.includes(assignment.pathwayId));
  const submitted = workItems.filter((item) => item.status !== 'not_submitted').length;
  const waiting = workItems.filter((item) => item.status === 'submitted').length;
  const graded = workItems.filter((item) => item.status === 'graded').length;
  const revisions = workItems.filter((item) => item.status === 'needs_revision').length;

  async function handleCreateAssignment(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const updated = await createAssignment({
      pathwayId: form.get('pathwayId'),
      title: form.get('title'),
      description: form.get('description'),
      dueDate: form.get('dueDate'),
      maxScore: form.get('maxScore'),
      attachmentName: form.get('attachmentName'),
      createdBy: user.id
    });
    setDb(updated);
    event.currentTarget.reset();
    refresh();
  }

  async function handleCreateModule(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const updated = await createLearningModule({
      pathwayId: form.get('pathwayId'),
      title: form.get('title'),
      description: form.get('description'),
      durationMinutes: form.get('durationMinutes'),
      videoUrl: form.get('videoUrl'),
      trainerNotes: form.get('trainerNotes'),
      challengePrompt: form.get('challengePrompt'),
      createdBy: user.id
    });
    setDb(updated);
    event.currentTarget.reset();
    refresh();
  }

  async function handleDeleteModule(moduleId) {
    if (!window.confirm('Hapus learning module ini?')) return;
    const updated = await deleteLearningModule(moduleId);
    setDb(updated);
    refresh();
  }

  function openReview(item) {
    setReviewItem(item);
    setFeedback(item.submission?.feedback || '');
    setScore(item.submission?.score || '');
    setReviewStatus(item.submission?.status === 'needs_revision' ? 'needs_revision' : 'graded');
  }

  async function submitReview(event) {
    event.preventDefault();
    if (!reviewItem?.submission) return;
    const updated = await reviewSubmission({
      assignmentId: reviewItem.assignment.id,
      studentId: reviewItem.student.id,
      reviewerId: user.id,
      feedback,
      score,
      status: reviewStatus
    });
    setDb(updated);
    setReviewItem(null);
    refresh();
  }

  return (
    <AppShell
      user={user}
      title="Pelatih XPathway"
      description="Buat tugas per ekskul, pantau status semua murid, dan review submission karya."
      navigation={[["#overview", "Overview"], ["#modules", "Learning Modules"], ["#status", "Student Status"]]}
    >
      <section className="dashboard-grid" id="overview">
        <StatCard label="Assignment aktif" value={assignments.length} helper="Dibuat pelatih" tone="cyan" />
        <StatCard label="Submission masuk" value={submitted} helper="Dari semua murid" tone="pink" />
        <StatCard label="Menunggu review" value={waiting} helper="Perlu feedback" tone="orange" />
        <StatCard label="Sudah dinilai" value={graded} helper={`${revisions} perlu revisi`} tone="green" />
      </section>

      <section className="two-column-layout">
        <Card>
          <CardHeader eyebrow="Upload tugas" title="Buat assignment ekskul" description="Assignment muncul hanya ke siswa yang mengambil ekskul tersebut." />
          <form className="stack-form" onSubmit={handleCreateAssignment}>
            <Field label="Ekskul / XPathway">
              <Select name="pathwayId" required defaultValue="">
                <option value="" disabled>Pilih ekskul</option>
                {coachPathways.map((pathway) => <option key={pathway.id} value={pathway.id}>{pathway.name}</option>)}
              </Select>
            </Field>
            <Field label="Judul tugas">
              <Input name="title" placeholder="Contoh: Draft proposal riset" required />
            </Field>
            <Field label="Deskripsi tugas">
              <Textarea name="description" rows="4" placeholder="Instruksi, output yang diminta, dan kriteria penilaian." required />
            </Field>
            <div className="form-row">
              <Field label="Deadline"><Input name="dueDate" type="date" required /></Field>
              <Field label="Maks. nilai"><Input name="maxScore" type="number" min="1" defaultValue="100" /></Field>
            </div>
            <Field label="Nama lampiran / template" hint="Untuk demo: simpan nama lampiran saja. Production bisa pakai storage.">
              <Input name="attachmentName" placeholder="Rubrik tugas.pdf" />
            </Field>
            <Button type="submit"><FilePlus2 size={16} /> Buat Tugas</Button>
          </form>
        </Card>

        <Card tone="cyan">
          <CardHeader eyebrow="Role logic" title="Akses pelatih" description="Pelatih dapat melihat seluruh status pekerjaan siswa untuk ekskul yang ia tangani." />
          <div className="access-list">
            <div><strong>✓</strong><span>Buat assignment per ekskul</span></div>
            <div><strong>✓</strong><span>Lihat file/link submission siswa</span></div>
            <div><strong>✓</strong><span>Review, feedback, nilai, dan revisi</span></div>
            <div><strong>✓</strong><span>Status dashboard semua murid</span></div>
          </div>
        </Card>
      </section>

      <Card id="modules">
        <CardHeader eyebrow="Digital curriculum" title="Learning modules & project challenge" description="Publikasikan video, trainer notes, dan challenge praktis ke siswa pada ekskul yang kamu tangani." />
        <section className="two-column-layout module-authoring-layout">
          <form className="stack-form" onSubmit={handleCreateModule}>
            <Field label="Ekskul / XPathway">
              <Select name="pathwayId" required defaultValue="">
                <option value="" disabled>Pilih ekskul</option>
                {coachPathways.map((pathway) => <option key={pathway.id} value={pathway.id}>{pathway.name}</option>)}
              </Select>
            </Field>
            <Field label="Judul module"><Input name="title" required /></Field>
            <Field label="Deskripsi"><Textarea name="description" rows="3" required /></Field>
            <div className="form-row">
              <Field label="Durasi (menit)"><Input name="durationMinutes" type="number" min="1" defaultValue="20" /></Field>
              <Field label="Video URL"><Input name="videoUrl" type="url" placeholder="https://youtube.com/..." /></Field>
            </div>
            <Field label="Trainer notes"><Textarea name="trainerNotes" rows="4" required /></Field>
            <Field label="Project challenge"><Textarea name="challengePrompt" rows="4" required /></Field>
            <Button type="submit"><PlayCircle size={16} /> Publikasikan Module</Button>
          </form>
          <div className="coach-module-list">
            {db.learningModules.filter((module) => user.pathwayIds.includes(module.pathwayId)).map((module) => (
              <article key={module.id}>
                <div><Badge tone="info">{pathwayById(db, module.pathwayId)?.shortName}</Badge><h3>{module.title}</h3><p>{module.durationMinutes} menit • {module.published ? 'Published' : 'Draft'}</p></div>
                <Button variant="ghost" size="sm" onClick={() => handleDeleteModule(module.id)}><Trash2 size={14} /> Hapus</Button>
              </article>
            ))}
          </div>
        </section>
      </Card>

      <Card id="status">
        <CardHeader eyebrow="Monitoring" title="Dashboard status pekerjaan semua murid" description="Filter berdasarkan ekskul, status, atau nama siswa." />
        <div className="filter-bar">
          <div className="search-box"><Search size={16} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari siswa, kelas, atau tugas" /></div>
          <Select value={pathwayFilter} onChange={(event) => setPathwayFilter(event.target.value)}>
            <option value="all">Semua ekskul</option>
            {coachPathways.map((pathway) => <option key={pathway.id} value={pathway.id}>{pathway.name}</option>)}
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
                  <th>Submission</th>
                  <th>Action</th>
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
                    <td>
                      {item.submission ? (
                        <div className="submission-cell">
                          <span>{formatDateTime(item.submission.submittedAt)}</span>
                          {item.submission.file?.name ? <small>{item.submission.file.name}</small> : null}
                        </div>
                      ) : <span className="muted">Belum ada</span>}
                    </td>
                    <td>
                      <Button variant="outline" size="sm" disabled={!item.submission} onClick={() => openReview(item)}><Eye size={14} /> Review</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <EmptyState title="Tidak ada pekerjaan cocok" description="Coba ubah filter atau buat assignment baru." />}
      </Card>

      {reviewItem ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <form className="modal-card wide" onSubmit={submitReview}>
            <div className="modal-head">
              <div>
                <p className="eyebrow"><span />Review submission</p>
                <h2>{reviewItem.assignment.title}</h2>
              </div>
              <StatusBadge status={reviewItem.status} />
            </div>
            <div className="review-grid">
              <div className="review-submission">
                <h3>{reviewItem.student.name}</h3>
                <p>{reviewItem.pathway.name} • Submit {formatDateTime(reviewItem.submission.submittedAt)}</p>
                <div className="submission-preview strong">
                  <strong>Catatan siswa</strong>
                  <p>{reviewItem.submission.note || '-'}</p>
                  <div className="submission-links">
                    {reviewItem.submission.file?.name ? (
                      reviewItem.submission.file.dataUrl ? <a href={reviewItem.submission.file.dataUrl} target="_blank" rel="noreferrer">{reviewItem.submission.file.name} ({formatFileSize(reviewItem.submission.file.size)})</a> : <span>{reviewItem.submission.file.name}</span>
                    ) : null}
                    {reviewItem.submission.link ? <a href={reviewItem.submission.link} target="_blank" rel="noreferrer">Buka link karya</a> : null}
                  </div>
                </div>
              </div>
              <div>
                <Field label="Status review">
                  <Select value={reviewStatus} onChange={(event) => setReviewStatus(event.target.value)}>
                    <option value="graded">Dinilai</option>
                    <option value="needs_revision">Perlu revisi</option>
                  </Select>
                </Field>
                {reviewStatus === 'graded' ? (
                  <Field label="Nilai">
                    <Input type="number" min="0" max={reviewItem.assignment.maxScore} value={score} onChange={(event) => setScore(event.target.value)} required />
                  </Field>
                ) : null}
                <Field label="Feedback untuk siswa">
                  <Textarea rows="6" value={feedback} onChange={(event) => setFeedback(event.target.value)} placeholder="Tuliskan feedback yang jelas dan actionable." required />
                </Field>
              </div>
            </div>
            <div className="modal-actions">
              <Button type="button" variant="outline" onClick={() => setReviewItem(null)}>Batal</Button>
              <Button type="submit"><MessageSquareText size={16} /> Simpan Review</Button>
            </div>
          </form>
        </div>
      ) : null}
    </AppShell>
  );
}
