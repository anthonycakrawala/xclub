import { CalendarDays, FileText, Link as LinkIcon, UploadCloud } from 'lucide-react';
import { formatDate, formatDateTime, daysUntil } from '../lib/date.js';
import { formatFileSize } from '../lib/file.js';
import { StatusBadge } from './ui/Badge.jsx';
import { Button } from './ui/Button.jsx';

export function AssignmentCard({ item, onSubmit }) {
  const { assignment, pathway, submission, status } = item;
  const days = daysUntil(assignment.dueDate);

  return (
    <article className={`assignment-card accent-${pathway?.accent || 'cyan'}`}>
      <div className="assignment-topline">
        <span>{pathway?.name}</span>
        <StatusBadge status={status} />
      </div>
      <h3>{assignment.title}</h3>
      <p>{assignment.description}</p>
      <div className="assignment-meta">
        <span><CalendarDays size={15} /> Deadline {formatDate(assignment.dueDate)}</span>
        <span><FileText size={15} /> {assignment.attachmentName || 'Tidak ada lampiran'}</span>
      </div>
      <div className="deadline-note">
        {days < 0 ? 'Lewat deadline' : days === 0 ? 'Deadline hari ini' : `${days} hari lagi`}
      </div>

      {submission ? (
        <div className="submission-preview">
          <strong>Submission terbaru</strong>
          <p>{submission.note || 'Tidak ada catatan.'}</p>
          <div className="submission-links">
            {submission.file?.name ? (
              submission.file.dataUrl ? (
                <a href={submission.file.dataUrl} target="_blank" rel="noreferrer"><UploadCloud size={14} /> {submission.file.name} ({formatFileSize(submission.file.size)})</a>
              ) : (
                <span><UploadCloud size={14} /> {submission.file.name} ({formatFileSize(submission.file.size)})</span>
              )
            ) : null}
            {submission.link ? <a href={submission.link} target="_blank" rel="noreferrer"><LinkIcon size={14} /> Link karya</a> : null}
          </div>
          <small>Submit: {formatDateTime(submission.submittedAt)}</small>
          {submission.feedback ? (
            <div className="feedback-box">
              <span>Feedback pelatih</span>
              <p>{submission.feedback}</p>
              {submission.score !== '' ? <strong>Nilai: {submission.score}</strong> : null}
            </div>
          ) : null}
        </div>
      ) : null}

      <Button variant={status === 'graded' ? 'outline' : 'primary'} onClick={() => onSubmit(item)}>
        {submission ? 'Perbarui Submission' : 'Submit Tugas'}
      </Button>
    </article>
  );
}
