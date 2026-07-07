import { useMemo, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Badge, StatusBadge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { formatDate } from '../lib/date.js';
import { buildWorkItems, getDatabase, getStudentSummary, pathwayById, userById } from '../lib/store.js';

export function ParentDashboard({ user, refresh }) {
  const [db, setDb] = useState(() => getDatabase());
  const child = user.childIds?.length ? userById(db, user.childIds[0]) : null;
  const summary = child ? getStudentSummary(db, child.id) : null;
  const workItems = useMemo(() => child ? buildWorkItems(db, { studentId: child.id }) : [], [child, db]);
  const portfolio = workItems.filter((item) => item.status === 'graded');

  return (
    <AppShell
      user={user}
      title="Dashboard Orang Tua"
      description="Orang tua hanya melihat status pekerjaan, feedback, dan portfolio anaknya sendiri."
    >
      {child && summary ? (
        <>
          <Card className="child-hero">
            <div>
              <p className="eyebrow"><span />Profil anak</p>
              <h2>{child.name}</h2>
              <p>{child.className} • {child.school}</p>
              <div className="mini-tags">
                {child.pathwayIds.map((id) => {
                  const pathway = pathwayById(db, id);
                  return pathway ? <Badge key={id} tone="info">{pathway.shortName}</Badge> : null;
                })}
              </div>
            </div>
            <div className="child-progress">
              <ProgressBar label="Submission rate" value={summary.submissionRate} />
              <ProgressBar label="Portfolio readiness" value={summary.completion} />
            </div>
          </Card>

          <section className="dashboard-grid" id="overview">
            <StatCard label="Total tugas" value={summary.total} helper="Semua ekskul anak" tone="cyan" />
            <StatCard label="Sudah submit" value={summary.submitted} helper={`${summary.submissionRate}% terkirim`} tone="pink" />
            <StatCard label="Sudah dinilai" value={summary.graded} helper="Masuk portfolio" tone="green" />
            <StatCard label="Perlu revisi" value={summary.revision} helper="Perlu perhatian" tone="orange" />
          </section>

          <Card id="assignments">
            <CardHeader eyebrow="Status pekerjaan anak" title="Tugas dan feedback" description="Orang tua tidak bisa mengubah data, hanya memantau pekerjaan anak." />
            <div className="parent-work-list">
              {workItems.map((item) => (
                <article key={item.id} className="parent-work-item">
                  <div>
                    <Badge tone="info">{item.pathway.shortName}</Badge>
                    <h3>{item.assignment.title}</h3>
                    <p>{item.assignment.description}</p>
                    <small>Deadline {formatDate(item.assignment.dueDate)}</small>
                  </div>
                  <div className="parent-status-panel">
                    <StatusBadge status={item.status} />
                    {item.submission?.score !== '' && item.submission?.score !== undefined ? <strong>Nilai {item.submission.score}</strong> : null}
                    {item.submission?.feedback ? <p>{item.submission.feedback}</p> : <p className="muted">Belum ada feedback.</p>}
                    {item.submission?.link ? <a href={item.submission.link} target="_blank" rel="noreferrer">Buka karya <ExternalLink size={14} /></a> : null}
                  </div>
                </article>
              ))}
            </div>
          </Card>

          <Card id="portfolio">
            <CardHeader eyebrow="Portfolio anak" title="Karya yang sudah dinilai" description="Portfolio hanya berisi submission yang sudah diberi nilai oleh pelatih." />
            <div className="portfolio-list">
              {portfolio.length ? portfolio.map((item) => (
                <article key={item.id} className="portfolio-item">
                  <div>
                    <Badge tone="success">Portfolio</Badge>
                    <h3>{item.assignment.title}</h3>
                    <p>{item.pathway.name} • Nilai {item.submission.score}</p>
                  </div>
                  <div className="portfolio-actions">
                    {item.submission.link ? <a href={item.submission.link} target="_blank" rel="noreferrer">Buka link</a> : null}
                    {item.submission.file?.dataUrl ? <a href={item.submission.file.dataUrl} target="_blank" rel="noreferrer">Lihat file</a> : null}
                  </div>
                </article>
              )) : <EmptyState title="Belum ada portfolio" description="Portfolio anak akan muncul setelah karya dinilai oleh pelatih." />}
            </div>
          </Card>
        </>
      ) : <EmptyState title="Data anak belum tersedia" description="Hubungkan akun orang tua dengan akun siswa terlebih dahulu." />}
    </AppShell>
  );
}
