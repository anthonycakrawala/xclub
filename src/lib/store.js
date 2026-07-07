import { supabase } from './supabase.js';

const emptyDatabase = () => ({
  users: [],
  pathways: [],
  assignments: [],
  submissions: [],
  counselorNotes: []
});

let database = emptyDatabase();

const clone = (value) => JSON.parse(JSON.stringify(value));
const requireData = ({ data, error }) => {
  if (error) throw error;
  return data || [];
};

function mapProfile(profile, memberships, parentLinks) {
  return {
    id: profile.id,
    role: profile.role,
    name: profile.name,
    email: profile.email,
    className: profile.class_name || '',
    school: profile.school || '',
    title: profile.title || '',
    pathwayIds: memberships.filter((item) => item.profile_id === profile.id).map((item) => item.pathway_id),
    childIds: parentLinks.filter((item) => item.parent_id === profile.id).map((item) => item.student_id)
  };
}

function mapAssignment(assignment) {
  return {
    id: assignment.id,
    pathwayId: assignment.pathway_id,
    title: assignment.title,
    description: assignment.description,
    dueDate: assignment.due_date,
    maxScore: assignment.max_score,
    attachmentName: assignment.attachment_name || '',
    createdBy: assignment.created_by,
    createdAt: assignment.created_at
  };
}

function mapSubmission(submission) {
  return {
    id: submission.id,
    assignmentId: submission.assignment_id,
    studentId: submission.student_id,
    submittedAt: submission.submitted_at,
    status: submission.status,
    note: submission.note || '',
    link: submission.link || '',
    file: submission.file_path ? {
      path: submission.file_path,
      name: submission.file_name,
      size: submission.file_size,
      dataUrl: submission.file_url || ''
    } : null,
    feedback: submission.feedback || '',
    score: submission.score ?? '',
    reviewedBy: submission.reviewed_by || '',
    reviewedAt: submission.reviewed_at || ''
  };
}

export async function loadDatabase() {
  const [profiles, pathways, memberships, parentLinks, assignments, submissions, notes] = await Promise.all([
    supabase.from('profiles').select('*').order('name'),
    supabase.from('pathways').select('*').order('name'),
    supabase.from('profile_pathways').select('*'),
    supabase.from('parent_students').select('*'),
    supabase.from('assignments').select('*').order('due_date'),
    supabase.from('submissions').select('*').order('submitted_at', { ascending: false }),
    supabase.from('counselor_notes').select('*').order('created_at', { ascending: false })
  ]);

  const profileRows = requireData(profiles);
  const membershipRows = requireData(memberships);
  const parentRows = requireData(parentLinks);
  const submissionRows = requireData(submissions);

  await Promise.all(submissionRows.map(async (submission) => {
    if (!submission.file_path) return;
    const { data } = await supabase.storage.from('submissions').createSignedUrl(submission.file_path, 3600);
    submission.file_url = data?.signedUrl || '';
  }));

  database = {
    users: profileRows.map((profile) => mapProfile(profile, membershipRows, parentRows)),
    pathways: requireData(pathways).map((pathway) => ({
      id: pathway.id,
      name: pathway.name,
      shortName: pathway.short_name,
      accent: pathway.accent,
      curriculum: pathway.curriculum,
      output: pathway.output,
      majors: pathway.majors
    })),
    assignments: requireData(assignments).map(mapAssignment),
    submissions: submissionRows.map(mapSubmission),
    counselorNotes: requireData(notes).map((note) => ({
      id: note.id,
      studentId: note.student_id,
      createdBy: note.created_by,
      createdAt: note.created_at,
      text: note.text
    }))
  };

  return database;
}

export function getDatabase() {
  return database;
}

export function getCurrentUser(userId) {
  return database.users.find((user) => user.id === userId) || null;
}

export function pathwayById(db, pathwayId) {
  return db.pathways.find((pathway) => pathway.id === pathwayId) || null;
}

export function userById(db, userId) {
  return db.users.find((user) => user.id === userId) || null;
}

export function students(db) {
  return db.users.filter((user) => user.role === 'student');
}

export function assignmentsForStudent(db, studentId) {
  const student = userById(db, studentId);
  if (!student) return [];
  return db.assignments
    .filter((assignment) => student.pathwayIds.includes(assignment.pathwayId))
    .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate));
}

export function getSubmission(db, assignmentId, studentId) {
  return db.submissions.find((submission) => submission.assignmentId === assignmentId && submission.studentId === studentId) || null;
}

export function getWorkStatus(submission) {
  if (!submission) return 'not_submitted';
  return submission.status || 'submitted';
}

export const statusCopy = {
  not_submitted: 'Belum submit',
  submitted: 'Terkirim',
  needs_revision: 'Perlu revisi',
  graded: 'Dinilai'
};

export function statusTone(status) {
  if (status === 'graded') return 'success';
  if (status === 'needs_revision') return 'warning';
  if (status === 'submitted') return 'info';
  return 'muted';
}

export function buildWorkItems(db, options = {}) {
  const { studentId = null, pathwayId = null, assignmentId = null } = options;
  const studentList = students(db).filter((student) => !studentId || student.id === studentId);
  const assignmentList = db.assignments.filter((assignment) => {
    if (pathwayId && assignment.pathwayId !== pathwayId) return false;
    if (assignmentId && assignment.id !== assignmentId) return false;
    return true;
  });

  const items = [];
  assignmentList.forEach((assignment) => {
    studentList.forEach((student) => {
      if (!student.pathwayIds.includes(assignment.pathwayId)) return;
      const submission = getSubmission(db, assignment.id, student.id);
      items.push({
        id: `${assignment.id}-${student.id}`,
        assignment,
        student,
        pathway: pathwayById(db, assignment.pathwayId),
        submission,
        status: getWorkStatus(submission)
      });
    });
  });

  return items.sort((a, b) => {
    const dateDiff = new Date(a.assignment.dueDate) - new Date(b.assignment.dueDate);
    return dateDiff || a.student.name.localeCompare(b.student.name);
  });
}

export function getStudentSummary(db, studentId) {
  const items = buildWorkItems(db, { studentId });
  const total = items.length;
  const submitted = items.filter((item) => item.status !== 'not_submitted').length;
  const graded = items.filter((item) => item.status === 'graded').length;
  const revision = items.filter((item) => item.status === 'needs_revision').length;
  const waiting = items.filter((item) => item.status === 'submitted').length;
  return {
    total,
    submitted,
    graded,
    revision,
    waiting,
    completion: total ? Math.round((graded / total) * 100) : 0,
    submissionRate: total ? Math.round((submitted / total) * 100) : 0
  };
}

export async function upsertSubmission({ assignmentId, studentId, note, link, file }) {
  let filePath = null;
  let fileName = null;
  let fileSize = null;

  if (file) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '-');
    filePath = `${studentId}/${assignmentId}/${Date.now()}-${safeName}`;
    const { error: uploadError } = await supabase.storage.from('submissions').upload(filePath, file);
    if (uploadError) throw uploadError;
    fileName = file.name;
    fileSize = file.size;
  }

  const { error } = await supabase.rpc('submit_work', {
    p_assignment_id: assignmentId,
    p_note: note,
    p_link: link || null,
    p_file_path: filePath,
    p_file_name: fileName,
    p_file_size: fileSize
  });
  if (error) throw error;
  return loadDatabase();
}

export async function createAssignment({ pathwayId, title, description, dueDate, maxScore, attachmentName, createdBy }) {
  const { error } = await supabase.from('assignments').insert({
    pathway_id: pathwayId,
    title,
    description,
    due_date: dueDate,
    max_score: Number(maxScore) || 100,
    attachment_name: attachmentName || null,
    created_by: createdBy
  });
  if (error) throw error;
  return loadDatabase();
}

export async function reviewSubmission({ assignmentId, studentId, feedback, score, status }) {
  const { error } = await supabase.rpc('review_work', {
    p_assignment_id: assignmentId,
    p_student_id: studentId,
    p_feedback: feedback,
    p_score: status === 'graded' ? Number(score) || 0 : null,
    p_status: status
  });
  if (error) throw error;
  return loadDatabase();
}

export async function saveCounselorNote({ studentId, counselorId, text }) {
  const { error } = await supabase.from('counselor_notes').insert({
    student_id: studentId,
    created_by: counselorId,
    text
  });
  if (error) throw error;
  return loadDatabase();
}

export function getCounselorNotes(db, studentId) {
  return clone(db.counselorNotes)
    .filter((note) => note.studentId === studentId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function createManagedUser(payload) {
  const { data, error } = await supabase.functions.invoke('admin-users', {
    method: 'POST',
    body: payload
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return loadDatabase();
}

export async function deleteManagedUser(userId) {
  const { data, error } = await supabase.functions.invoke('admin-users', {
    method: 'DELETE',
    body: { userId }
  });
  if (error) throw error;
  if (data?.error) throw new Error(data.error);
  return loadDatabase();
}

export function exportWorkItemsCsv(items) {
  const header = ['Siswa', 'Kelas', 'Ekskul', 'Tugas', 'Deadline', 'Status', 'Nilai', 'Link', 'Catatan'];
  const rows = items.map((item) => [
    item.student.name,
    item.student.className,
    item.pathway?.name || '-',
    item.assignment.title,
    item.assignment.dueDate,
    statusCopy[item.status],
    item.submission?.score || '',
    item.submission?.link || '',
    item.submission?.note || ''
  ]);
  const csv = [header, ...rows]
    .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(','))
    .join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `xclub-status-${new Date().toISOString().slice(0, 10)}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}
