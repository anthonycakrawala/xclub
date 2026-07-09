import { useMemo, useState } from 'react';
import { BookOpenCheck, CheckCircle2, Clock3, ExternalLink, PlayCircle, Target } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { ProgressBar } from '../components/ui/ProgressBar.jsx';
import { StatCard } from '../components/ui/StatCard.jsx';
import { getDatabase, pathwayById, updateModuleProgress } from '../lib/store.js';
import { studentNavigation } from '../lib/navigation.js';

export function LearningModulesPage({ user, refresh }) {
  const [db, setDb] = useState(() => getDatabase());
  const [activeModule, setActiveModule] = useState(null);
  const [savingId, setSavingId] = useState('');

  const modules = useMemo(() => db.learningModules
    .filter((module) => user.pathwayIds.includes(module.pathwayId))
    .map((module) => ({
      ...module,
      pathway: pathwayById(db, module.pathwayId),
      progress: db.moduleProgress.find((item) => item.moduleId === module.id && item.studentId === user.id)
    })), [db, user.id, user.pathwayIds]);
  const completed = modules.filter((module) => module.progress?.status === 'completed').length;
  const progressValue = modules.length ? Math.round((completed / modules.length) * 100) : 0;

  async function setProgress(module, status) {
    setSavingId(module.id);
    try {
      const updated = await updateModuleProgress(module.id, user.id, status);
      setDb(updated);
      await refresh();
    } finally {
      setSavingId('');
    }
  }

  return (
    <AppShell
      user={user}
      title="Learning Modules"
      description="Kurikulum terstruktur, video pilihan mentor, trainer notes, dan project challenge."
      navigation={studentNavigation}
    >
      <section className="dashboard-grid">
        <StatCard label="Total modul" value={modules.length} helper="Sesuai ekskul kamu" tone="cyan" />
        <StatCard label="Selesai" value={completed} helper={`${progressValue}% completion`} tone="green" />
        <StatCard label="Durasi belajar" value={`${modules.reduce((sum, item) => sum + item.durationMinutes, 0)}m`} helper="Estimasi total" tone="pink" />
        <StatCard label="Challenges" value={modules.filter((item) => item.challengePrompt).length} helper="Project praktis" tone="orange" />
      </section>

      <Card>
        <CardHeader eyebrow="Learning pathway" title="Progres pembelajaran" description="Selesaikan modul secara berurutan dan praktikkan melalui challenge." />
        <ProgressBar value={progressValue} label="Overall module completion" />
      </Card>

      <section className="module-grid">
        {modules.length ? modules.map((module) => {
          const isComplete = module.progress?.status === 'completed';
          return (
            <Card className="module-card" key={module.id}>
              <div className="module-card-meta">
                <Badge tone="info">{module.pathway?.shortName}</Badge>
                <span><Clock3 size={14} /> {module.durationMinutes} menit</span>
              </div>
              <div className="module-play"><PlayCircle size={36} /></div>
              <h2>{module.title}</h2>
              <p>{module.description}</p>
              <div className="module-actions">
                <Button variant="outline" onClick={() => setActiveModule(module)}><BookOpenCheck size={16} /> Buka Modul</Button>
                <Button disabled={isComplete || savingId === module.id} onClick={() => setProgress(module, 'completed')}>
                  <CheckCircle2 size={16} /> {isComplete ? 'Selesai' : 'Tandai Selesai'}
                </Button>
              </div>
            </Card>
          );
        }) : <EmptyState title="Belum ada learning module" description="Modul akan muncul setelah pelatih mempublikasikannya untuk ekskul kamu." />}
      </section>

      {activeModule ? (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card wide module-detail">
            <div className="modal-head">
              <div><p className="eyebrow"><span />{activeModule.pathway?.name}</p><h2>{activeModule.title}</h2></div>
              <Badge tone={activeModule.progress?.status === 'completed' ? 'success' : 'info'}>{activeModule.progress?.status === 'completed' ? 'Selesai' : 'Belajar'}</Badge>
            </div>
            <p>{activeModule.description}</p>
            {activeModule.videoUrl ? <a className="video-link" href={activeModule.videoUrl} target="_blank" rel="noreferrer"><PlayCircle /> Tonton Video Module <ExternalLink size={16} /></a> : null}
            <div className="learning-detail-grid">
              <Card tone="cyan"><h3>Trainer Notes</h3><p>{activeModule.trainerNotes || 'Trainer notes belum tersedia.'}</p></Card>
              <Card tone="pink"><Target size={24} /><h3>Project Challenge</h3><p>{activeModule.challengePrompt || 'Challenge belum tersedia.'}</p></Card>
            </div>
            <div className="modal-actions">
              <Button variant="outline" onClick={() => setActiveModule(null)}>Tutup</Button>
              <Button onClick={() => setProgress(activeModule, 'completed')}><CheckCircle2 size={16} /> Tandai Selesai</Button>
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
