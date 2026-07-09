import { useMemo, useState } from 'react';
import { Award, BriefcaseBusiness, FileDown, FileUser, Save } from 'lucide-react';
import { AppShell } from '../components/layout/AppShell.jsx';
import { Badge } from '../components/ui/Badge.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Card, CardHeader } from '../components/ui/Card.jsx';
import { EmptyState } from '../components/ui/EmptyState.jsx';
import { Field, Input, Select, Textarea } from '../components/ui/Field.jsx';
import { buildWorkItems, getDatabase, getCurrentUser, savePortfolioProfile } from '../lib/store.js';
import { studentNavigation } from '../lib/navigation.js';
import { formatDate } from '../lib/date.js';

const templateLabels = {
  cv: 'Student CV',
  portfolio: 'Project Portfolio',
  certificate: 'Certificate'
};

export function PortfolioBuilderPage({ user, refresh }) {
  const [db, setDb] = useState(() => getDatabase());
  const currentUser = getCurrentUser(user.id) || user;
  const [headline, setHeadline] = useState(currentUser.portfolioHeadline || 'Pelajar aktif dan project-based learner');
  const [bio, setBio] = useState(currentUser.portfolioBio || 'Saya tertarik mengembangkan keterampilan melalui project ekstrakurikuler dan kolaborasi.');
  const [skills, setSkills] = useState((currentUser.portfolioSkills || []).join(', '));
  const [goal, setGoal] = useState(currentUser.portfolioGoal || 'Membangun portfolio untuk pendidikan lanjutan dan kesempatan organisasi.');
  const [template, setTemplate] = useState('portfolio');
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  const gradedItems = useMemo(() => buildWorkItems(db, { studentId: user.id }).filter((item) => item.status === 'graded'), [db, user.id]);
  const selectedProject = gradedItems.find((item) => item.id === selectedProjectId) || gradedItems[0] || null;
  const skillList = skills.split(',').map((item) => item.trim()).filter(Boolean);

  async function saveProfile(event) {
    event.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      const updated = await savePortfolioProfile({ headline, bio, skills: skillList, goal });
      setDb(updated);
      setMessage('Profil portfolio tersimpan.');
      await refresh();
    } finally {
      setSaving(false);
    }
  }

  function exportPdf() {
    document.title = `${templateLabels[template]} - ${currentUser.name}`;
    window.print();
  }

  return (
    <AppShell
      user={currentUser}
      title="Portfolio Builder"
      description="Ubah karya yang sudah diverifikasi menjadi CV, project portfolio, dan certificate PDF."
      navigation={studentNavigation}
    >
      <section className="portfolio-builder-layout">
        <Card className="portfolio-controls">
          <CardHeader eyebrow="Profile editor" title="Identitas portfolio" description="Data ini muncul pada dokumen yang diekspor." />
          <form className="stack-form" onSubmit={saveProfile}>
            <Field label="Professional headline"><Input value={headline} onChange={(event) => setHeadline(event.target.value)} /></Field>
            <Field label="Tentang saya"><Textarea rows="5" value={bio} onChange={(event) => setBio(event.target.value)} /></Field>
            <Field label="Skills" hint="Pisahkan dengan koma"><Input value={skills} onChange={(event) => setSkills(event.target.value)} placeholder="Research, Public Speaking, Figma" /></Field>
            <Field label="Target belajar"><Textarea rows="3" value={goal} onChange={(event) => setGoal(event.target.value)} /></Field>
            {message ? <div className="form-success">{message}</div> : null}
            <Button type="submit" disabled={saving}><Save size={16} /> {saving ? 'Menyimpan…' : 'Simpan Profil'}</Button>
          </form>
        </Card>

        <div className="portfolio-preview-column">
          <Card>
            <div className="document-toolbar">
              <div className="document-tabs">
                <button className={template === 'cv' ? 'active' : ''} onClick={() => setTemplate('cv')}><FileUser size={16} /> CV</button>
                <button className={template === 'portfolio' ? 'active' : ''} onClick={() => setTemplate('portfolio')}><BriefcaseBusiness size={16} /> Portfolio</button>
                <button className={template === 'certificate' ? 'active' : ''} onClick={() => setTemplate('certificate')}><Award size={16} /> Certificate</button>
              </div>
              <Button onClick={exportPdf} disabled={template === 'certificate' && !selectedProject}><FileDown size={16} /> Export PDF</Button>
            </div>
            {template === 'certificate' && gradedItems.length ? (
              <Field label="Pilih project untuk certificate">
                <Select value={selectedProject?.id || ''} onChange={(event) => setSelectedProjectId(event.target.value)}>
                  {gradedItems.map((item) => <option key={item.id} value={item.id}>{item.assignment.title}</option>)}
                </Select>
              </Field>
            ) : null}
          </Card>

          {gradedItems.length || template === 'cv' ? (
            <div className={`print-sheet template-${template}`}>
              {template === 'cv' ? (
                <CvDocument user={currentUser} headline={headline} bio={bio} goal={goal} skills={skillList} projects={gradedItems} />
              ) : null}
              {template === 'portfolio' ? (
                <PortfolioDocument user={currentUser} headline={headline} bio={bio} skills={skillList} projects={gradedItems} />
              ) : null}
              {template === 'certificate' && selectedProject ? <CertificateDocument user={currentUser} project={selectedProject} /> : null}
            </div>
          ) : <EmptyState title="Belum ada karya terverifikasi" description="Portfolio dan certificate tersedia setelah pelatih memberi nilai pada submission." />}
        </div>
      </section>
    </AppShell>
  );
}

function DocumentHeader({ user, label }) {
  return <header className="print-header"><div className="print-logo">X</div><div><strong>XClub</strong><span>{label}</span></div><small>Verified learning record</small></header>;
}

function CvDocument({ user, headline, bio, goal, skills, projects }) {
  return (
    <article>
      <DocumentHeader user={user} label="Student Curriculum Vitae" />
      <div className="cv-hero"><div><p>STUDENT CV</p><h1>{user.name}</h1><h2>{headline}</h2></div><div><strong>{user.className}</strong><span>{user.school}</span><span>{user.email}</span></div></div>
      <section className="print-section"><h3>Profile</h3><p>{bio}</p></section>
      <section className="print-section"><h3>Skills</h3><div className="print-tags">{skills.map((skill) => <span key={skill}>{skill}</span>)}</div></section>
      <section className="print-section"><h3>Selected Projects</h3>{projects.map((item) => <ProjectRow key={item.id} item={item} />)}</section>
      <section className="print-section"><h3>Learning Goal</h3><p>{goal}</p></section>
    </article>
  );
}

function PortfolioDocument({ user, headline, bio, skills, projects }) {
  return (
    <article>
      <DocumentHeader user={user} label="Verified Project Portfolio" />
      <div className="portfolio-document-hero"><p>PROJECT PORTFOLIO</p><h1>{user.name}</h1><h2>{headline}</h2><p>{bio}</p><div className="print-tags">{skills.map((skill) => <span key={skill}>{skill}</span>)}</div></div>
      <div className="print-project-grid">
        {projects.map((item, index) => <div className="print-project" key={item.id}><span>PROJECT {String(index + 1).padStart(2, '0')}</span><h3>{item.assignment.title}</h3><p>{item.pathway.name}</p><p>{item.submission.note}</p><strong>Score {item.submission.score}/{item.assignment.maxScore}</strong>{item.submission.feedback ? <blockquote>{item.submission.feedback}</blockquote> : null}</div>)}
      </div>
    </article>
  );
}

function CertificateDocument({ user, project }) {
  const certificateId = `XCLUB-${project.assignment.id.slice(0, 8).toUpperCase()}-${user.id.slice(0, 6).toUpperCase()}`;
  return (
    <article className="certificate-document">
      <DocumentHeader user={user} label="Certificate of Project Completion" />
      <Award size={72} />
      <p className="certificate-kicker">CERTIFICATE OF ACHIEVEMENT</p>
      <h1>{user.name}</h1>
      <p>has successfully completed and received mentor verification for</p>
      <h2>{project.assignment.title}</h2>
      <p>{project.pathway.name}</p>
      <div className="certificate-score"><span>Final Score</span><strong>{project.submission.score}/{project.assignment.maxScore}</strong></div>
      <div className="certificate-footer"><span>Issued {formatDate(project.submission.reviewedAt || new Date())}</span><span>Certificate ID: {certificateId}</span></div>
    </article>
  );
}

function ProjectRow({ item }) {
  return <div className="cv-project"><div><strong>{item.assignment.title}</strong><span>{item.pathway.name}</span></div><Badge tone="success">Score {item.submission.score}</Badge></div>;
}
