import React, { useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Alert, Box, Button, Checkbox, Chip, FormControlLabel, Grid2 as Grid, MenuItem, Paper, Step, StepLabel, Stepper, Switch, TextField, Tooltip, Typography } from '@mui/material';
import QuizIcon from '@mui/icons-material/Quiz';
import AddIcon from '@mui/icons-material/Add';
import EditIcon from '@mui/icons-material/Edit';
import DescriptionIcon from '@mui/icons-material/Description';
import PeopleIcon from '@mui/icons-material/People';
import TaskAltIcon from '@mui/icons-material/TaskAlt';
import EmojiEventsIcon from '@mui/icons-material/EmojiEvents';
import { PageHeader, Section, StatGrid, StatusChip } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import { RowActions, TagList } from '../../ui/table';
import useStore from '../../ui/useStore';
import { confirm, run } from '../../ui/feedback';
import { find, rows, today } from '../../demo/db';
import { LIFECYCLE, advanceAssessment, createAssessmentRequest, grantReattempt, requestAssignees, respondAssessmentRequest, saveAssessment, updateAssessmentRequest, userName } from '../../demo/lms';
import FormDialog from '../../ui/FormDialog';
import { notify } from '../../ui/feedback';
import { useConflicts } from '../../ui/conflictFlow';
import { QTYPES } from './QuestionBank';
import { useAuth } from '../../auth/AuthContext';
import { can } from '../../demo/rbac';
import { dateTime12 } from '../../ui/time';

const TYPE = { quiz: 'Quiz', mock: 'Mock test', exam: 'Exam' };

/* "13 Dec, 9:00 AM": the year is in the tooltip */
const shortDate = (v) => dateTime12(v).replace(/\s\d{4},/, ',');
/* Pending / Accepted / Rejected badge for an assessment request (showWho adds the people it went to) */
function RequestChip({ a, showWho = false }) {
  const st = a.request_status;
  const tone = { pending: 'warning', accepted: 'success', rejected: 'error' }[st] || 'default';
  const who = st === 'accepted' ? a.accepted_by_name : (a.assigned_to || []).map((id) => userName(id)).join(', ');
  return (
    <Box sx={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'flex-start', gap: 0.25 }}>
      <StatusChip status={st} label={st === 'accepted' ? 'Accepted' : st === 'rejected' ? 'Rejected' : 'Pending'} />
      {showWho && who && <Typography variant="caption" color="text.secondary" sx={{ maxWidth: 190 }} noWrap title={who}>{st === 'pending' ? 'To: ' : st === 'accepted' ? 'By: ' : 'Asked: '}{who}</Typography>}
    </Box>
  );
}
/* what the button does, so it is not mistaken for the current stage */
const NEXT_ACTION = { scheduled: 'Schedule', published: 'Publish', in_progress: 'Start', completed: 'Complete', closed: 'Close' };

export default function Assessments() {
  useStore();
  const navigate = useNavigate();
  const { role, user } = useAuth();
  const base = { college_admin: '/admin', hod: '/hod', faculty: '/faculty' }[role];
  const write = can(role, 'assessments.manage', 'write');
  const [rejecting, setRejecting] = React.useState(null);
  let list = rows('assessments');
  const trainer = role === 'faculty' || role === 'hod';
  const assignedToMe = (a) => (a.assigned_to || []).includes(user.id);
  if (role === 'faculty') list = list.filter((a) => a.created_by === user.id || assignedToMe(a) || rows('courses').find((c) => c.id === a.course_id)?.faculty_id === user.id);
  if (role === 'hod') list = list.filter((a) => a.created_by === user.id || assignedToMe(a));
  const [qs] = useSearchParams();
  const typeQ = qs.get('type');
  if (typeQ && typeQ !== 'all') list = list.filter((a) => a.type === typeQ);
  const attempts = rows('attempts');
  const batches = rows('batches');
  const [re, setRe] = React.useState(null);
  const conflicts = useConflicts();
  const myRequests = trainer ? rows('assessments').filter((a) => a.request_status && assignedToMe(a)).sort((x, y) => String(y.requested_at).localeCompare(String(x.requested_at))) : [];
  const awaiting = (a) => Boolean(a.request_status) && (a.request_status !== 'accepted' || !(a.question_ids || []).length); // no questions yet: nothing to schedule

  const advance = async (a) => {
    const next = LIFECYCLE[LIFECYCLE.indexOf(a.status) + 1];
    const text = { scheduled: 'Students in the assigned batches see it as upcoming, and it opens by itself at its start time.', published: 'Students in the assigned batches can start it inside its window.', in_progress: 'Marks the exam as running.', completed: 'No new attempts start. Grade answers, then release results.', closed: 'The assessment is archived. Released results stay visible.' }[next];
    if (await confirm({ title: `Move "${a.title}" to ${next.replace('_', ' ')}?`, text: `${text} Stages cannot be undone.`, ok: `Move to ${next.replace('_', ' ')}` })) await run(() => conflicts.handle(async ({ override }) => { await advanceAssessment(a.id, override || null); notify(`Now ${next.replace('_', ' ')}`); }));
  };

  return (
    <Box>
      <PageHeader icon={<QuizIcon />} title="Assessments & Exams" subtitle="Draft is hidden from students. From Scheduled on, students see the exam, and it opens by itself at its start time. Releasing results is a separate step." quote="Assess fairly. Grow faster." art="laptop"
        actions={write && role !== 'hod' && <Button variant="contained" startIcon={<AddIcon />} onClick={() => navigate(`${base}/assessments/new`)}>{role === 'college_admin' ? 'Send assessment request' : 'Create assessment'}</Button>} />
      <StatGrid items={[
        { label: 'Total assessments', value: list.length, icon: <DescriptionIcon /> },
        { label: 'Open now', value: list.filter((a) => ['published', 'in_progress'].includes(a.status)).length, icon: <PeopleIcon /> },
        { label: 'Attempts submitted', value: attempts.filter((t) => list.some((a) => a.id === t.assessment_id) && t.status !== 'in_progress').length, icon: <TaskAltIcon /> },
        { label: 'Results released', value: list.filter((a) => a.results_released).length, icon: <EmojiEventsIcon /> },
      ]} />
      {myRequests.length > 0 && (
        <Box mb={2.5}><Section title={`Assessment requests (${myRequests.filter((r) => r.request_status === 'pending' && !(r.request_responses || []).some((x) => x.user_id === user.id)).length} waiting for you)`}>
          <Box display="grid" gap={1.5}>
            {myRequests.map((r) => {
              const mine = (r.request_responses || []).find((x) => x.user_id === user.id);
              const open = r.request_status === 'pending' && !mine;
              const mineAccepted = r.request_status === 'accepted' && r.accepted_by === user.id;
              return (
                <Box key={r.id} sx={{ p: 2, borderRadius: 2.5, bgcolor: 'action.hover', display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Box sx={{ minWidth: 220, flex: '1 1 320px' }}>
                    <Box display="flex" alignItems="center" gap={1} flexWrap="wrap"><Typography fontWeight={600}>{r.title}</Typography><Chip size="small" label={TYPE[r.type]} variant="outlined" /><RequestChip a={r} /></Box>
                    <Typography variant="body2" color="text.secondary" mt={0.5}>From {r.requested_by_name || 'College Admin'} · {find('courses', r.course_id)?.title || 'Course'} · {[...(r.department_codes || []), ...(r.batch_ids || []).map((b) => batches.find((x) => x.id === b)?.name)].filter(Boolean).join(', ') || '—'}</Typography>
                    <Typography variant="body2" color="text.secondary">{shortDate(r.start_at)} → {shortDate(r.end_at)} · {r.duration} min</Typography>
                    {r.request_note && <Typography variant="body2" mt={0.5}>“{r.request_note}”</Typography>}
                    {mine?.status === 'rejected' && <Typography variant="caption" color="error.main">You rejected this: {mine.reason}</Typography>}
                    {r.request_status === 'accepted' && !mineAccepted && <Typography variant="caption" color="text.secondary">Accepted by {r.accepted_by_name}. Nothing for you to do.</Typography>}
                  </Box>
                  <Box display="flex" gap={1} flexWrap="wrap">
                    {open && <Button size="small" variant="outlined" color="error" onClick={() => setRejecting(r)}>Reject</Button>}
                    {open && <Button size="small" variant="contained" onClick={async () => { if (await confirm({ title: `Accept "${r.title}"?`, text: 'You will then pick the questions. The College Admin is told you accepted.', ok: 'Accept' })) await run(() => respondAssessmentRequest(r.id, true), 'Request accepted'); }}>Accept</Button>}
                    {mineAccepted && <Button size="small" variant="contained" startIcon={<EditIcon />} onClick={() => navigate(`${base}/assessments/${r.id}/edit`)}>{(r.question_ids || []).length ? 'Edit questions' : 'Design questions'}</Button>}
                  </Box>
                </Box>
              );
            })}
          </Box>
        </Section></Box>
      )}
      <DataTable exportName="assessments" rows={list} filterBar
        filters={[{ key: 'status', label: 'Status', options: LIFECYCLE }, { key: 'type', label: 'Type', options: Object.entries(TYPE).map(([v, l]) => ({ value: v, label: l })) },
          { key: 'request', label: 'Request', value: (a) => a.request_status || 'direct', options: [{ value: 'pending', label: 'Request pending' }, { value: 'accepted', label: 'Request accepted' }, { value: 'rejected', label: 'Request rejected' }, { value: 'direct', label: 'Not a request' }] }]}
        columns={[
          { key: 'title', label: 'Assessment', value: (a) => a.title, render: (a) => <Box sx={{ minWidth: 170 }}><Typography variant="body2" fontWeight={600}>{a.title}</Typography><Box display="flex" alignItems="center" gap={0.75} mt={0.25} flexWrap="wrap"><Chip size="small" label={TYPE[a.type]} variant="outlined" color="primary" sx={{ height: 20, fontSize: 11.5 }} /><Typography variant="caption" color="text.secondary">{find('courses', a.course_id)?.title}</Typography></Box></Box> },
          { key: 'request', label: 'Request', value: (a) => (a.request_status ? `${a.request_status}${a.accepted_by_name ? ` by ${a.accepted_by_name}` : ''}` : ''), render: (a) => (a.request_status ? <RequestChip a={a} showWho /> : <Typography variant="body2" color="text.disabled">—</Typography>) },
          { key: 'window', label: 'Window', value: (a) => a.start_at, render: (a) => <Tooltip title={`${dateTime12(a.start_at)} to ${dateTime12(a.end_at)}`}><Box sx={{ whiteSpace: 'nowrap' }}><Typography variant="body2">{shortDate(a.start_at)}</Typography><Typography variant="caption" color="text.secondary">to {shortDate(a.end_at)}</Typography></Box></Tooltip> },
          { key: 'batches', label: 'Batches', value: (a) => a.batch_ids.map((b) => batches.find((x) => x.id === b)?.name).join(', '), render: (a) => <TagList title="Batches" show={1} items={a.batch_ids.map((b) => batches.find((x) => x.id === b)?.name)} /> },
          { key: 'format', label: 'Format', value: (a) => `${a.duration} min · ${a.question_ids.length} Qs`, render: (a) => { const n = attempts.filter((t) => t.assessment_id === a.id && t.status !== 'in_progress').length; return <Box sx={{ whiteSpace: 'nowrap' }}><Typography variant="body2">{a.duration} min · {a.question_ids.length} Qs</Typography><Typography variant="caption" color="text.secondary">{n} attempt{n === 1 ? '' : 's'}</Typography></Box>; } },
          { key: 'status', label: 'Stage', value: (a) => `${a.status}${a.results_released ? ' · results released' : ''}`, render: (a) => <Box sx={{ whiteSpace: 'nowrap' }}><StatusChip status={a.status} /><Typography variant="caption" display="block" mt={0.5} color={a.results_released ? 'success.main' : 'text.secondary'}>{a.results_released ? 'Results released' : 'Results not released'}</Typography></Box> },
        ]}
        actions={write ? (a) => {
          const wait = awaiting(a);
          const requestEdit = a.request_status && ['pending', 'rejected'].includes(a.request_status); // the admin can still change who it goes to
          const next = !wait && a.status !== 'closed' && LIFECYCLE[LIFECYCLE.indexOf(a.status) + 1];
          const unreleased = !wait && ['completed', 'closed'].includes(a.status) && !a.results_released;
          const move = next ? { label: NEXT_ACTION[next], onClick: () => advance(a) } : null;
          /* one button for what is normally done next; the rest under ⋮ */
          const primary = unreleased ? { label: 'Evaluate', variant: 'contained', onClick: () => navigate(`${base}/evaluation`) } : move;
          return (
            <RowActions name={a.title} primary={primary}
              icons={[(role === 'college_admin' ? (!a.request_status || requestEdit) : (!a.request_status || (a.request_status === 'accepted' && a.accepted_by === user.id))) && ['draft', 'scheduled'].includes(a.status) && { label: a.request_status && role !== 'college_admin' ? 'Design questions' : 'Edit', icon: <EditIcon fontSize="small" />, onClick: () => navigate(`${base}/assessments/${a.id}/edit`) }]}
              more={[['published', 'in_progress'].includes(a.status) && { label: 'Give a re-attempt', onClick: () => setRe(a) }, unreleased && move]} />
          );
        } : undefined} />
      {conflicts.dialog}
      <FormDialog open={Boolean(rejecting)} title={`Reject request · ${rejecting?.title}`} initial={{}} onClose={() => setRejecting(null)} submitLabel="Reject request"
        fields={[{ name: 'reason', label: 'Reason (the College Admin will see this)', type: 'textarea', required: true, minLength: 5, maxLength: 300 }]}
        onSubmit={async (f) => { await respondAssessmentRequest(rejecting.id, false, f.reason); notify('Request rejected'); setRejecting(null); }} />
      <FormDialog open={Boolean(re)} title={`Grant a re-attempt · ${re?.title}`} initial={{}} onClose={() => setRe(null)} submitLabel="Grant"
        fields={[{ name: 'student_id', label: 'Student', type: 'select', options: rows('users').filter((u) => u.user_type === 'student' && u.status === 'active' && (re?.batch_ids.includes(u.batch_id) || (re?.student_ids || []).includes(u.id))).map((u) => ({ value: u.id, label: `${u.full_name} · ${u.roll_number}` })), required: true },
          { name: 'reason', label: 'Reason (kept in the attempt history)', type: 'textarea', required: true }]}
        onSubmit={async (f) => { if (!await confirm({ title: `Give ${userName(Number(f.student_id))} one more attempt?`, ok: 'Grant' })) return; await grantReattempt(re.id, f.student_id, f.reason); notify('Re-attempt granted'); setRe(null); }} />
    </Box>
  );
}

const STEPS = ['Exam details', 'Select questions', 'Settings', 'Preview'];
/* the College Admin sends a request and does not pick questions: the HOD / faculty who accepts it does */
const REQUEST_STEPS = ['Request details', 'Settings', 'Preview'];
export function AssessmentBuilder() {
  useStore();
  const navigate = useNavigate();
  const { id } = useParams();
  const { role, user } = useAuth();
  const base = { college_admin: '/admin', hod: '/hod', faculty: '/faculty' }[role];
  const existing = id ? find('assessments', id) : null;
  const isAdmin = role === 'college_admin';
  /* admin: details → settings → preview (a request). A finished assessment that already has questions is still editable without touching them. */
  const requestFlow = isAdmin && !(existing && (existing.question_ids || []).length);
  const own = rows('courses').filter((c) => c.faculty_id === user.id);
  const baseCourses = role === 'faculty' ? own : rows('courses');
  const allCourses = existing && !baseCourses.some((c) => c.id === existing.course_id) && find('courses', existing.course_id) ? [...baseCourses, find('courses', existing.course_id)] : baseCourses;
  /* departments this person may pick: admin/HOD see the college's; a trainer only those of their own courses, batches and profile */
  const mineDepts = new Set([...own.map((c) => c.department), ...rows('batches').map((b) => b.department), user.department].filter(Boolean));
  const deptOptions = rows('departments').filter((d) => d.status !== 'inactive' && (role === 'faculty' ? mineDepts.has(d.code) : role === 'hod' && user.department ? d.code === user.department : true));
  const locked = Boolean(existing?.request_status) && !isAdmin && !(existing.request_status === 'accepted' && existing.accepted_by === user.id);
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [subj, setSubj] = useState('');
  const [a, setA] = useState(() => existing ? { ...existing } : isAdmin ? { assigned_to: [], request_note: '', title: '', type: 'quiz', course_id: '', batch_ids: [], department_codes: deptOptions.length === 1 ? [deptOptions[0].code] : [], duration: 30, attempts_allowed: 1, randomize: true, negative_marking: 0, pass_percentage: 40, student_ids: [], start_at: `${today()} 10:00`, end_at: `${today()} 18:00`, question_ids: [] } : { title: '', type: 'quiz', course_id: '', batch_ids: [], department_codes: deptOptions.length === 1 ? [deptOptions[0].code] : [], duration: 30, attempts_allowed: 1, randomize: true, negative_marking: 0, pass_percentage: 40, student_ids: [], start_at: `${today()} 10:00`, end_at: `${today()} 18:00`, question_ids: [] });
  const set = (k, v) => setA({ ...a, [k]: v });
  const bank = rows('questions').filter((q) => q.status === 'approved' && (!subj || q.subject === subj));
  const chosen = a.question_ids.map((qid) => find('questions', qid)).filter(Boolean);
  const total = chosen.reduce((s, q) => s + q.marks, 0);
  const keys = requestFlow ? ['details', 'settings', 'preview'] : ['details', 'questions', 'settings', 'preview'];
  const stepKey = keys[step];
  const last = keys.length - 1;
  const people = requestAssignees();
  /* one department drives everything below it: course → batches → who the request can go to */
  const dept = (a.department_codes || [])[0] || '';
  const courses = dept ? allCourses.filter((c) => c.department === dept) : [];
  const linkedBatches = a.course_id ? rows('batch_courses').filter((l) => l.course_id === Number(a.course_id)).map((l) => l.batch_id) : [];
  const batchOptions = dept ? rows('batches').filter((b) => b.department === dept && (!linkedBatches.length || linkedBatches.includes(b.id))) : [];
  const recipients = dept ? people.filter((u) => u.department === dept || rows('courses').some((c) => c.faculty_id === u.id && c.department === dept)) : [];
  const studentOptions = dept ? rows('users').filter((u) => u.user_type === 'student' && u.status === 'active' && u.department === dept && (role !== 'faculty' || rows('batches').some((b) => b.id === u.batch_id))) : [];
  const pickDept = (code) => setA({ ...a, department_codes: code ? [code] : [], course_id: '', batch_ids: [], assigned_to: [], student_ids: [] });
  const pickCourse = (id) => setA({ ...a, course_id: Number(id), batch_ids: a.batch_ids.filter((b) => { const l = rows('batch_courses').filter((x) => x.course_id === Number(id)).map((x) => x.batch_id); return !l.length || l.includes(b); }) });

  const next = () => {
    setError('');
    if (stepKey === 'details' && requestFlow && (!a.title.trim() || !a.course_id || !dept || !a.batch_ids.length)) return setError('Add a title, choose one department, a course and at least one batch');
    if (stepKey === 'details' && requestFlow && !(a.assigned_to || []).length) return setError('Choose at least one HOD or faculty to send the request to');
    if (stepKey === 'details' && !requestFlow && (!a.title.trim() || !a.course_id || !dept || (!a.batch_ids.length && !(a.student_ids || []).length))) return setError('Add a title, choose one department, a course and at least one batch or student');
    if (stepKey === 'questions' && !a.question_ids.length) return setError('Pick at least one question');
    if (stepKey === 'settings' && (a.duration < 1 || a.attempts_allowed < 1 || a.end_at <= a.start_at)) return setError('Check duration, attempts and the time window');
    setStep(step + 1);
  };
  const conflictsB = useConflicts();
  const finish = async () => {
    if (requestFlow) {
      if (!await confirm({ title: existing ? 'Save and resend this request?' : 'Send this request?', text: 'It is saved as Pending and the HOD / faculty you chose get a notification. They accept or reject it, and the one who accepts picks the questions.', ok: existing ? 'Save' : 'Send request' })) return;
      const { id: _drop, ...data } = a;
      return run(async () => { await (existing ? updateAssessmentRequest(existing.id, { ...data, course_id: Number(a.course_id) }) : createAssessmentRequest({ ...data, course_id: Number(a.course_id) })); notify(existing ? 'Request saved' : 'Request sent'); navigate(`${base}/assessments`); return true; });
    }
    if (!await confirm({ title: existing ? 'Save changes?' : 'Create this assessment?', text: 'It is saved as a draft. Move it to scheduled and then published when it is ready.', ok: existing ? 'Save' : 'Create' })) return;
    const { id: _ignore, ...data } = a;
    const saved = await run(() => conflictsB.handle(async ({ patch, override }) => { await saveAssessment({ ...data, course_id: Number(a.course_id), ...patch, ...(override ? { conflict_override: override } : {}) }, existing?.id); notify('Assessment saved'); navigate(`${base}/assessments`); return true; }));
    return saved;
  };

  return (
    <Box>
      {conflictsB.dialog}
      <PageHeader icon={<QuizIcon />} title={requestFlow ? (existing ? 'Edit Assessment Request' : 'New Assessment Request') : existing?.request_status ? 'Design Questions' : existing ? 'Edit Assessment' : 'Create Assessment'} subtitle={requestFlow ? 'Describe the assessment and choose who prepares it' : 'Configure your exam'} quote="Give your best, achieve more." art="laptop" />
      <Paper sx={{ p: { xs: 2, md: 4 } }}>
        <Stepper activeStep={step} alternativeLabel sx={{ mb: 4 }}>{(requestFlow ? REQUEST_STEPS : STEPS).map((s) => <Step key={s}><StepLabel>{s}</StepLabel></Step>)}</Stepper>
        {locked && <Alert severity="warning" sx={{ mb: 2 }}>{existing.request_status === 'accepted' ? `This request was accepted by ${existing.accepted_by_name}.` : 'Accept this request on the Assessments page first, then you can pick the questions.'}</Alert>}
        {!locked && existing?.request_status && !isAdmin && existing.request_note && <Alert severity="info" sx={{ mb: 2 }}><b>{existing.requested_by_name || 'College Admin'} asked:</b> {existing.request_note}</Alert>}
        {step === 0 && !locked && (
          <Grid container spacing={2}>
            <Grid size={{ xs: 12, md: 8 }}><TextField fullWidth size="small" label="Exam title" value={a.title} onChange={(e) => set('title', e.target.value)} /></Grid>
            <Grid size={{ xs: 12, md: 4 }}><TextField select fullWidth size="small" label="Type" value={a.type} onChange={(e) => set('type', e.target.value)}>{Object.entries(TYPE).map(([v, l]) => <MenuItem key={v} value={v}>{l}</MenuItem>)}</TextField></Grid>
            <Grid size={{ xs: 12, md: 6 }}><TextField select fullWidth size="small" label="Course" value={courses.some((c) => c.id === a.course_id) ? a.course_id : ''} disabled={!dept} onChange={(e) => pickCourse(e.target.value)} helperText={!dept ? 'Choose a department first' : !courses.length ? 'No courses available for this department' : ''}>{courses.map((c) => <MenuItem key={c.id} value={c.id}>{c.title}</MenuItem>)}</TextField></Grid>
            <Grid size={{ xs: 12, md: 6 }}><TextField select required fullWidth size="small" label="Department" value={deptOptions.some((d) => d.code === dept) ? dept : ''} onChange={(e) => pickDept(e.target.value)} helperText={!deptOptions.length ? 'No departments available' : dept ? '' : 'Courses, batches and people appear after you choose one department'}>{deptOptions.map((d) => <MenuItem key={d.code} value={d.code}>{d.code} · {d.name}</MenuItem>)}</TextField></Grid>
            {requestFlow ? (<>
              <Grid size={12}><TextField select fullWidth size="small" label="Send this request to (HOD and/or Faculty)" required disabled={!dept} value={a.assigned_to || []} onChange={(e) => set('assigned_to', e.target.value)}
                helperText={!dept ? 'Choose a department first' : !recipients.length ? 'No faculty or HOD assigned to this department' : 'They are notified, then accept or reject. The one who accepts picks the questions.'} slotProps={{ select: { multiple: true, renderValue: (v) => v.map((id) => userName(id)).join(', ') } }}>
                {['hod', 'faculty'].map((r) => [<MenuItem key={`h-${r}`} disabled sx={{ opacity: '1 !important', fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.06em' }}>{r === 'hod' ? 'HODs' : 'Faculty'}</MenuItem>,
                  ...recipients.filter((u) => u.user_type === r).map((u) => <MenuItem key={u.id} value={u.id}><Checkbox size="small" checked={(a.assigned_to || []).includes(u.id)} />{u.full_name}{u.department ? ` · ${u.department}` : ''}</MenuItem>)])}
              </TextField></Grid>
              <Grid size={12}><TextField fullWidth size="small" multiline minRows={2} label="Instructions for them (optional)" value={a.request_note || ''} onChange={(e) => set('request_note', e.target.value)} slotProps={{ htmlInput: { maxLength: 300 } }} /></Grid>
            </>) : isAdmin ? null : (
            <Grid size={12}><TextField select fullWidth size="small" label="Also assign to individual students (optional)" disabled={!dept} helperText={dept && !studentOptions.length ? 'No students available in this department' : ''} value={a.student_ids || []} onChange={(e) => set('student_ids', e.target.value)} slotProps={{ select: { multiple: true, renderValue: (s) => s.map((id) => userName(id)).join(', ') } }}>{studentOptions.map((u) => <MenuItem key={u.id} value={u.id}><Checkbox size="small" checked={(a.student_ids || []).includes(u.id)} />{u.full_name} · {u.roll_number}</MenuItem>)}</TextField></Grid>
            )}
            <Grid size={{ xs: 12, md: 6 }}><TextField select fullWidth size="small" label="Batches" disabled={!dept} helperText={!dept ? 'Choose a department first' : !batchOptions.length ? 'No batches available' : ''} value={a.batch_ids} onChange={(e) => set('batch_ids', e.target.value)} slotProps={{ select: { multiple: true, renderValue: (s) => s.map((b) => rows('batches').find((x) => x.id === b)?.name).join(', ') } }}>{batchOptions.map((b) => <MenuItem key={b.id} value={b.id}><Checkbox size="small" checked={a.batch_ids.includes(b.id)} />{b.name}</MenuItem>)}</TextField></Grid>
          </Grid>
        )}
        {stepKey === 'questions' && !locked && (
          <Box>
            <Box display="flex" gap={2} alignItems="center" mb={2} flexWrap="wrap">
              <TextField select size="small" label="Subject" value={subj} onChange={(e) => setSubj(e.target.value)} sx={{ minWidth: 180 }}><MenuItem value="">All subjects</MenuItem>{[...new Set(rows('questions').map((q) => q.subject))].map((s) => <MenuItem key={s} value={s}>{s}</MenuItem>)}</TextField>
              <Chip color="primary" label={`${a.question_ids.length} selected · ${total} marks`} />
              <Button size="small" onClick={() => set('question_ids', [...new Set([...a.question_ids, ...bank.map((q) => q.id)])])}>Select all shown</Button>
              <Button size="small" color="inherit" disabled={!bank.some((q) => a.question_ids.includes(q.id))} onClick={() => { const shownIds = new Set(bank.map((q) => q.id)); set('question_ids', a.question_ids.filter((id) => !shownIds.has(id))); }}>Deselect all shown</Button>
            </Box>
            <Box sx={{ maxHeight: 420, overflow: 'auto', border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
              {bank.map((q) => (
                <Box key={q.id} display="flex" alignItems="center" gap={1} px={1.5} py={0.8} borderBottom="1px solid" borderColor="divider">
                  <Checkbox checked={a.question_ids.includes(q.id)} onChange={(e) => set('question_ids', e.target.checked ? [...a.question_ids, q.id] : a.question_ids.filter((x) => x !== q.id))} />
                  <Box flexGrow={1}><Typography variant="body2">{q.prompt}</Typography><Typography variant="caption" color="text.secondary">{q.subject} · {q.topic} · {QTYPES[q.question_type]} · {q.difficulty}</Typography></Box>
                  <Chip size="small" label={`${q.marks} mark${q.marks > 1 ? 's' : ''}`} />
                </Box>
              ))}
            </Box>
          </Box>
        )}
        {stepKey === 'settings' && !locked && (
          <Grid container spacing={2}>
            <Grid size={{ xs: 6, md: 3 }}><TextField fullWidth size="small" type="number" label="Duration (minutes)" value={a.duration} onChange={(e) => set('duration', Number(e.target.value))} slotProps={{ htmlInput: { min: 1, max: 300 } }} /></Grid>
            <Grid size={{ xs: 6, md: 3 }}><TextField fullWidth size="small" type="number" label="Attempts allowed" value={a.attempts_allowed} onChange={(e) => set('attempts_allowed', Number(e.target.value))} slotProps={{ htmlInput: { min: 1, max: 5 } }} /></Grid>
            <Grid size={{ xs: 6, md: 3 }}><TextField select fullWidth size="small" label="Negative marking" value={a.negative_marking} onChange={(e) => set('negative_marking', Number(e.target.value))}>{[0, 0.25, 0.33, 0.5].map((n) => <MenuItem key={n} value={n}>{n ? `−${n} per wrong answer` : 'None'}</MenuItem>)}</TextField></Grid>
            <Grid size={{ xs: 6, md: 3 }}><TextField fullWidth size="small" type="number" label="Pass mark (%)" value={a.pass_percentage ?? 40} onChange={(e) => set('pass_percentage', Number(e.target.value))} slotProps={{ htmlInput: { min: 0, max: 100 } }} /></Grid>
            <Grid size={{ xs: 6, md: 3 }}><FormControlLabel control={<Switch checked={a.randomize} onChange={(e) => set('randomize', e.target.checked)} />} label="Randomize question order" /></Grid>
            <Grid size={{ xs: 12, md: 6 }}><FormControlLabel control={<Switch checked={Boolean(a.sectioned)} onChange={(e) => set('sectioned', e.target.checked)} />} label={`Section-wise test (one section per subject: ${[...new Set(chosen.map((q) => q.subject))].join(', ') || 'pick questions first'})`} /></Grid>
            <Grid size={{ xs: 12, md: 6 }}><TextField fullWidth size="small" type="datetime-local" label="Opens" value={a.start_at.replace(' ', 'T')} onChange={(e) => set('start_at', e.target.value.replace('T', ' '))} slotProps={{ inputLabel: { shrink: true } }} /></Grid>
            <Grid size={{ xs: 12, md: 6 }}><TextField fullWidth size="small" type="datetime-local" label="Closes" value={a.end_at.replace(' ', 'T')} onChange={(e) => set('end_at', e.target.value.replace('T', ' '))} slotProps={{ inputLabel: { shrink: true } }} /></Grid>
            <Grid size={12}><Alert severity="info">Students get a countdown timer and autosave. The test submits itself when time runs out or after the tab-switch warnings set in Institution settings.</Alert></Grid>
          </Grid>
        )}
        {stepKey === 'preview' && !locked && (
          <Box>
            {[['Title', a.title], ...(requestFlow ? [['Request sent to', (a.assigned_to || []).map((id) => userName(id)).join(', ') || '—'], ['Instructions', a.request_note || '—']] : []), ['Type', TYPE[a.type]], ['Course', find('courses', a.course_id)?.title], ['Department', dept ? `${dept} · ${find('departments', rows('departments').find((d) => d.code === dept)?.id)?.name || ''}` : '—'], ['Batches', a.batch_ids.map((b) => rows('batches').find((x) => x.id === b)?.name).join(', ') || '—'], ['Sections', a.sectioned ? [...new Set(chosen.map((q) => q.subject))].join(' → ') : 'None'], ['Questions', `${a.question_ids.length} · ${total} marks`], ['Pass mark', `${a.pass_percentage ?? 40}% (${Math.ceil(total * (a.pass_percentage ?? 40) / 100)} marks)`], ['Sections', [...new Set(chosen.map((q) => q.subject))].join(', ')], ['Individual students', (a.student_ids || []).length || 'None'],
              ['Duration', `${a.duration} min`], ['Attempts', a.attempts_allowed], ['Negative marking', a.negative_marking || 'None'], ['Randomized', a.randomize ? 'Yes' : 'No'], ['Window', `${dateTime12(a.start_at)} → ${dateTime12(a.end_at)}`]].map(([k, v]) => (
              <Box key={k} display="flex" gap={2} py={0.9} borderBottom="1px solid" borderColor="divider"><Typography sx={{ width: { xs: 110, sm: 160 }, flexShrink: 0 }} color="text.secondary" variant="body2">{k}</Typography><Typography variant="body2" fontWeight={500}>{v}</Typography></Box>
            ))}
          </Box>
        )}
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        <Box display="flex" justifyContent="space-between" mt={4} gap={1}>
          <Button onClick={() => (step ? setStep(step - 1) : navigate(-1))}>{step ? 'Back' : 'Cancel'}</Button>
          {locked ? <span /> : step < last ? <Button variant="contained" onClick={next}>Next</Button> : <Button variant="contained" onClick={finish}>{requestFlow ? (existing ? 'Save request' : 'Send request') : existing?.request_status ? 'Save questions' : existing ? 'Save changes' : 'Create assessment'}</Button>}
        </Box>
      </Paper>
    </Box>
  );
}
