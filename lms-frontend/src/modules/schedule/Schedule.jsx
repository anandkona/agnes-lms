import React, { useState } from 'react';
import Swal from 'sweetalert2';
import { Box, Button, IconButton, Menu, MenuItem, Paper, TextField, Typography } from '@mui/material';
import CalendarMonthIcon from '@mui/icons-material/CalendarMonth';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import AddIcon from '@mui/icons-material/Add';
import { PageHeader, StatusChip } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import FormDialog from '../../ui/FormDialog';
import useStore from '../../ui/useStore';
import { confirm, notify } from '../../ui/feedback';
import { localDate, rows, today } from '../../demo/db';
import { cancelSession, collegeHours, collegePeriods, createSession, rescheduleSession, timingProblem, trainingHours, userName } from '../../demo/lms';
import { StatGrid } from '../../ui/kit';
import { run } from '../../ui/feedback';
import EventIcon from '@mui/icons-material/Event';
import TimerIcon from '@mui/icons-material/Timer';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import UpdateIcon from '@mui/icons-material/Update';
import { useAuth } from '../../auth/AuthContext';
import { can } from '../../demo/rbac';
import { TIME_OPTIONS, timeRange } from '../../ui/time';
import { useConflicts } from '../../ui/conflictFlow';

const COLORS = ['#4F46E5', '#818CF8', '#22B573', '#F43F5E', '#EC4899', '#0EA5E9', '#EF4444', '#14B8A6'];
const monday = (d) => { const x = new Date(d); const k = (x.getDay() + 6) % 7; x.setDate(x.getDate() - k); return x; };
const iso = (d) => localDate(d);

export function WeekView({ sessions }) {
  const [start, setStart] = useState(() => monday(new Date()));
  const days = Array.from({ length: 6 }, (_, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return d; });
  const shift = (n) => { const d = new Date(start); d.setDate(d.getDate() + n * 7); setStart(d); };
  return (
    <Paper sx={{ p: 2.5, mb: 2.5 }}>
      <Box display="flex" alignItems="center" gap={1} mb={2}>
        <IconButton onClick={() => shift(-1)}><ChevronLeftIcon /></IconButton>
        <Typography variant="h6" fontSize={17}>Week of {start.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })}</Typography>
        <IconButton onClick={() => shift(1)}><ChevronRightIcon /></IconButton>
        <Button size="small" onClick={() => setStart(monday(new Date()))}>This week</Button>
      </Box>
      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(6, 1fr)' }, gap: 1.5 }}>
        {days.map((d) => {
          const list = sessions.filter((s) => s.date === iso(d)).sort((a, b) => a.start.localeCompare(b.start));
          const isToday = iso(d) === today();
          return (
            <Box key={iso(d)} sx={{ minHeight: 150, borderRadius: 2, p: 1, bgcolor: isToday ? 'rgba(99,102,241,.12)' : 'action.hover', border: isToday ? '2px solid #4F46E5' : '1px solid transparent' }}>
              <Typography variant="caption" fontWeight={600} color={isToday ? 'primary' : 'text.secondary'}>{d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })}</Typography>
              {list.map((s) => (
                <Box key={s.id} sx={{ mt: 1, p: 1, borderRadius: 1.5, bgcolor: 'background.paper', borderLeft: `4px solid ${COLORS[s.course_id % COLORS.length]}` }}>
                  <Typography variant="caption" color="text.secondary">{timeRange(s.start, s.end)}</Typography>
                  <Typography variant="body2" fontWeight={600} lineHeight={1.3}>{s.title}</Typography>
                  <Typography variant="caption" color="text.secondary">{s.room}</Typography>
                </Box>
              ))}
            </Box>
          );
        })}
      </Box>
    </Paper>
  );
}

/* Simple timetable (students and faculty): rows are days (Mon–Sat), columns are class times, and each cell shows
   the subject, room and teacher (or batch, for faculty) on a soft colour per subject. On phones it becomes a
   day-by-day list. Faculty can click one of their classes to reschedule or cancel it. */
const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const SUBJECT_COLORS = [
  { bg: 'rgba(99,102,241,.12)', bar: '#6366F1' }, { bg: 'rgba(16,185,129,.12)', bar: '#10B981' }, { bg: 'rgba(99,102,241,.06)', bar: '#F97316' }, { bg: 'rgba(236,72,153,.08)', bar: '#EC4899' },
  { bg: 'rgba(14,165,233,.1)', bar: '#0EA5E9' }, { bg: 'rgba(202,138,4,.1)', bar: '#CA8A04' }, { bg: 'rgba(99,102,241,.12)', bar: '#818CF8' }, { bg: 'rgba(20,184,166,.1)', bar: '#14B8A6' },
];
export const colorOf = (s) => SUBJECT_COLORS[(Number(s.course_id) || 0) % SUBJECT_COLORS.length];
export const splitTitle = (t = '') => { const m = /^(.*?)\s*\(([^)]+)\)\s*$/.exec(t); return m ? { subject: m[1], kind: m[2] } : { subject: t, kind: '' }; };

function ClassCell({ s, who, onPick }) {
  const { subject, kind } = splitTitle(s.title);
  const cancelled = s.status === 'cancelled';
  const c = colorOf(s);
  const clickable = Boolean(onPick) && s.status === 'scheduled';
  return (
    <Box onClick={clickable ? (e) => onPick(s, e.currentTarget) : undefined} role={clickable ? 'button' : undefined} tabIndex={clickable ? 0 : undefined}
      onKeyDown={clickable ? (e) => { if (e.key === 'Enter') onPick(s, e.currentTarget); } : undefined}
      sx={{ p: 1, mb: 0.5, borderRadius: 1.5, bgcolor: cancelled ? 'action.hover' : c.bg, borderLeft: `4px solid ${cancelled ? '#CBD5E1' : c.bar}`, cursor: clickable ? 'pointer' : 'default', opacity: cancelled ? 0.7 : 1,
        '&:hover': clickable ? { boxShadow: `0 0 0 1px ${c.bar}55` } : undefined, '&:focus-visible': { outline: `2px solid ${c.bar}`, outlineOffset: 1 } }}>
      <Typography variant="body2" fontWeight={600} lineHeight={1.35} sx={{ textDecoration: cancelled ? 'line-through' : 'none' }}>{subject}</Typography>
      <Typography variant="caption" color="text.secondary" display="block">
        {/^https?:\/\//.test(s.room || '')
          ? <>{kind ? `${kind} · ` : ''}<Box component="a" href={s.room} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()} sx={{ color: 'tint.link', fontWeight: 600 }}>Join link</Box></>
          : [kind, s.room].filter(Boolean).join(' · ')}
      </Typography>
      <Typography variant="caption" color="text.secondary" display="block">{who(s)}</Typography>
      {cancelled && <Typography variant="caption" color="error" fontWeight={600}>Cancelled</Typography>}
      {!cancelled && s.rescheduled_from && <Typography variant="caption" color="warning.main" fontWeight={600}>Time changed</Typography>}
    </Box>
  );
}

function Timetable({ sessions, who, onPick }) {
  const [start, setStart] = useState(() => monday(new Date()));
  const days = DAY_NAMES.map((name, i) => { const d = new Date(start); d.setDate(d.getDate() + i); return { name, date: iso(d), label: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) }; });
  const week = sessions.filter((s) => days.some((d) => d.date === s.date));
  /* columns: every period of the college day (Institution & Settings → College timings), plus any class at other times */
  const periods = collegePeriods();
  const blockKind = Object.fromEntries(periods.filter((p) => p.lunch || p.brk).map((p) => [`${p.start}–${p.end}`, p.lunch ? 'lunch' : 'break']));
  const lunchSlots = { has: (t) => Boolean(blockKind[t]) }; // lunch and short breaks
  const slots = week.length ? [...new Set([...periods.map((p) => `${p.start}–${p.end}`), ...week.map((s) => `${s.start}–${s.end}`)])].sort() : [];
  const at = (date, slot) => week.filter((s) => s.date === date && `${s.start}–${s.end}` === slot);
  const shift = (n) => { const d = new Date(start); d.setDate(d.getDate() + n * 7); setStart(d); };
  const thisWeek = iso(start) === iso(monday(new Date()));
  const cellSx = { border: '1px solid', borderColor: 'divider', p: 1, verticalAlign: 'top', textAlign: 'left' };
  const headBg = (t) => (t.palette.mode === 'dark' ? '#1B1C32' : '#F1F3FA'); // solid, so cells scrolling underneath do not show through
  const stickyHead = { position: 'sticky', top: 0, zIndex: 2, bgcolor: headBg };

  return (
    <Paper sx={{ p: { xs: 1.5, md: 2.5 } }}>
      <Box display="flex" alignItems="center" justifyContent="space-between" gap={1} mb={2} flexWrap="wrap">
        <Box display="flex" alignItems="center" gap={0.5}>
          <IconButton onClick={() => shift(-1)} aria-label="Previous week"><ChevronLeftIcon /></IconButton>
          <Typography fontWeight={600}>{days[0].label} – {days[5].label}</Typography>
          <IconButton onClick={() => shift(1)} aria-label="Next week"><ChevronRightIcon /></IconButton>
        </Box>
        <Box display="flex" alignItems="center" gap={1.5}>
          {!thisWeek && <Button size="small" onClick={() => setStart(monday(new Date()))}>Back to this week</Button>}
        </Box>
      </Box>

      {!slots.length ? (() => {
        /* empty week: offer a jump to the nearest week that has classes */
        const dates = sessions.map((s) => s.date).sort();
        const next = dates.find((d) => d > days[5].date); const prev = [...dates].reverse().find((d) => d < days[0].date);
        const jump = (d) => setStart(monday(new Date(`${d}T00:00`)));
        return (
          <Box py={4} textAlign="center">
            <Typography color="text.secondary">No classes this week.</Typography>
            {!dates.length && <Typography variant="body2" color="text.secondary" mt={0.5}>There are no classes in the semester you are viewing. Check the semester selector at the top.</Typography>}
            <Box display="flex" gap={1} justifyContent="center" mt={1.5}>
              {prev && <Button size="small" onClick={() => jump(prev)}>← Last week with classes</Button>}
              {next && <Button size="small" variant="contained" onClick={() => jump(next)}>Next week with classes →</Button>}
            </Box>
          </Box>
        );
      })() : (
        <>
          {/* Rounded, bordered frame with a soft shadow; the outer cell borders are hidden so the frame draws the edge */}
          <Box sx={{ display: { xs: 'none', md: 'block' }, border: '1px solid', borderColor: 'divider', borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 18px rgba(30,27,75,.08)',
            '& tr > *:first-of-type': { borderLeftColor: 'transparent' }, '& tr > *:last-of-type': { borderRightColor: 'transparent' }, '& thead tr > *': { borderTopColor: 'transparent' }, '& tbody tr:last-of-type > *': { borderBottomColor: 'transparent' } }}>
          <Box className="tt-scroll" tabIndex={0} aria-label="Timetable, scrollable" sx={{ overflow: 'auto', maxHeight: 'min(560px, calc(100vh - 280px))', minHeight: 220 }}>{/* the grid scrolls down and sideways; the day column and the time row stay in view */}
          <Box component="table" sx={{ width: '100%', minWidth: 130 + slots.length * 128, borderCollapse: 'collapse', tableLayout: 'fixed', '& td, & th': { overflowWrap: 'normal', wordBreak: 'normal', hyphens: 'auto' } }}>
            <thead>
              <tr>
                <Box component="th" sx={{ ...cellSx, ...stickyHead, left: 0, zIndex: 3, width: 130, fontSize: 13 }}>Day</Box>
                {slots.map((t) => <Box component="th" key={t} sx={{ ...cellSx, ...stickyHead, fontSize: 13, fontWeight: 600, ...(lunchSlots.has(t) ? { width: blockKind[t] === 'break' ? 72 : 90, color: 'text.secondary' } : {}) }}>{lunchSlots.has(t) ? <>{blockKind[t] === 'break' ? 'Break' : 'Lunch'}<Typography component="span" display="block" sx={{ fontSize: 11.5, fontWeight: 400 }}>{timeRange(...t.split('–'))}</Typography></> : timeRange(...t.split('–'))}</Box>)}
              </tr>
            </thead>
            <tbody>
              {days.map((d) => {
                const isToday = d.date === today();
                return (
                  <Box component="tr" key={d.date} sx={{ bgcolor: isToday ? 'tint.soft' : 'transparent' }}>
                    <Box component="td" sx={{ ...cellSx, position: 'sticky', left: 0, zIndex: 1, bgcolor: (t) => (isToday ? (t.palette.mode === 'dark' ? '#1F2040' : '#F1F1FF') : t.palette.background.paper), boxShadow: isToday ? 'inset 4px 0 0 #4F46E5' : undefined }}>
                      <Typography variant="body2" fontWeight={600}>{d.name}</Typography>
                      <Typography variant="caption" color={isToday ? 'primary' : 'text.secondary'} fontWeight={isToday ? 600 : 400}>{isToday ? 'Today' : d.label}</Typography>
                    </Box>
                    {slots.map((t) => {
                      const list = at(d.date, t);
                      if (lunchSlots.has(t) && !list.length) return <Box component="td" key={t} sx={{ ...cellSx, bgcolor: 'rgba(245,166,35,.06)', textAlign: 'center' }}><Typography sx={{ fontSize: 18 }}>{blockKind[t] === 'break' ? '☕' : '🍽️'}</Typography></Box>;
                      return <Box component="td" key={t} sx={cellSx}>{list.length ? <Box sx={{ maxHeight: 170, overflowY: list.length > 1 ? 'auto' : 'visible' }}>{list.map((s) => <ClassCell key={s.id} s={s} who={who} onPick={onPick} />)}</Box> : <Typography variant="body2" color="text.disabled" px={1}>—</Typography>}</Box>;
                    })}
                  </Box>
                );
              })}
            </tbody>
          </Box>
          </Box>
          </Box>

          <Box sx={{ display: { xs: 'block', md: 'none' } }}>
            {days.map((d) => {
              const list = week.filter((s) => s.date === d.date).sort((a, b) => a.start.localeCompare(b.start));
              const isToday = d.date === today();
              return (
                <Box key={d.date} sx={{ mb: 1.5, border: '1px solid', borderColor: isToday ? 'primary.main' : 'divider', borderRadius: 3, overflow: 'hidden', boxShadow: '0 4px 14px rgba(30,27,75,.07)' }}>
                  <Box sx={{ px: 1.5, py: 1, bgcolor: isToday ? 'rgba(99,102,241,.12)' : 'action.hover', display: 'flex', justifyContent: 'space-between' }}>
                    <Typography variant="body2" fontWeight={600}>{d.name}</Typography>
                    <Typography variant="caption" color={isToday ? 'primary' : 'text.secondary'} fontWeight={600}>{isToday ? 'Today' : d.label}</Typography>
                  </Box>
                  {list.length ? list.map((s) => (
                    <Box key={s.id} sx={{ display: 'flex', gap: 1.5, px: 1.5, py: 1, borderTop: '1px solid', borderColor: 'divider', alignItems: 'flex-start' }}>
                      <Typography variant="body2" fontWeight={600} sx={{ minWidth: 118, pt: 1 }}>{timeRange(s.start, s.end)}</Typography>
                      <Box flexGrow={1}><ClassCell s={s} who={who} onPick={onPick} /></Box>
                    </Box>
                  )) : <Typography variant="body2" color="text.disabled" px={1.5} py={1}>No classes</Typography>}
                </Box>
              );
            })}
          </Box>
        </>
      )}
    </Paper>
  );
}

export default function Schedule() {
  useStore();
  const { role, user } = useAuth();
  const write = can(role, 'sessions.manage', 'write');
  const [form, setForm] = useState(null);
  const conflicts = useConflicts();
  /* class times offered only inside the college day (Institution & Settings → College timings) */
  const day = collegeHours();
  const startOpts = TIME_OPTIONS.filter((o) => o.value >= day.start && o.value < day.end);
  const endOpts = TIME_OPTIONS.filter((o) => o.value > day.start && o.value <= day.end);
  const dayHelp = `College day ${timeRange(day.start, day.end)}`;
  /* outside the college day: a clear alert and nothing is saved; into lunch or a break: ask first */
  const timingOk = async (f, title, text, ok) => {
    if (f.end <= f.start) { await Swal.fire({ icon: 'error', title: 'Check the class time', text: 'The end time must be after the start time.' }); return false; }
    const p = timingProblem(f.start, f.end);
    if (p.error) { await Swal.fire({ icon: 'error', title: 'Outside college timings', text: p.error, confirmButtonText: 'Change the time' }); return false; }
    if (p.warning) return confirm({ title: 'This class runs into a break', text: `${p.warning} Schedule it anyway?`, ok: 'Schedule anyway' });
    return confirm({ title, text, ok });
  };
  const [batch, setBatch] = useState('');
  const [resch, setResch] = useState(null);
  const [pick, setPick] = useState(null);
  const cancelOne = async (s) => { const r = await Swal.fire({ title: `Cancel ${s.title}?`, input: 'text', inputLabel: 'Reason (students are notified)', showCancelButton: true, confirmButtonText: 'Cancel session', confirmButtonColor: '#DC2626', inputValidator: (v) => (!v || !v.trim() ? 'Give a reason' : v.trim().length < 5 ? 'Reason is too short' : undefined) }); if (r.isConfirmed) await run(() => cancelSession(s.id, r.value.trim()), 'Session cancelled'); };
  const batches = rows('batches'), courses = rows('courses'), faculty = rows('users').filter((u) => u.user_type === 'faculty' && u.status === 'active');
  let sessions = rows('sessions');
  if (role === 'student') return (<Box><PageHeader icon={<CalendarMonthIcon />} title="Timetable" subtitle={[user.full_name, user.roll_number && `Roll No. ${user.roll_number}`, batches.find((b) => b.id === user.batch_id)?.name].filter(Boolean).join(' · ')} /><Timetable sessions={sessions.filter((s) => s.batch_id === user.batch_id)} who={(s) => userName(s.faculty_id)} /></Box>);
  if (role === 'faculty') sessions = sessions.filter((s) => s.faculty_id === user.id);
  if (role === 'hod') sessions = sessions.filter((s) => batches.find((b) => b.id === s.batch_id)?.department === user.department);
  const weekSessions = batch ? sessions.filter((s) => s.batch_id === Number(batch)) : sessions;
  const bn = (id) => batches.find((b) => b.id === id)?.name;

  return (
    <Box>
      {role === 'faculty' ? (<>
      <PageHeader icon={<CalendarMonthIcon />} title="My Schedule" subtitle="Your classes for the week"
        actions={<Button variant="contained" startIcon={<AddIcon />} onClick={() => setForm({ mode: 'classroom', date: today(), start: '10:00', end: '11:00', faculty_id: user.id })}>Schedule session</Button>} />
      <Timetable sessions={sessions} who={(s) => bn(s.batch_id)} onPick={(s, el) => setPick({ s, el })} />
      <Menu anchorEl={pick?.el} open={Boolean(pick)} onClose={() => setPick(null)}>
        <MenuItem onClick={() => { setResch(pick.s); setPick(null); }}>Reschedule</MenuItem>
        <MenuItem sx={{ color: 'error.main' }} onClick={() => { const s = pick.s; setPick(null); cancelOne(s); }}>Cancel class</MenuItem>
      </Menu>
      </>) : (<>
      <PageHeader icon={<CalendarMonthIcon />} title={role === 'student' ? 'Timetable' : 'Schedule & Sessions'} subtitle={role === 'student' ? 'Your classes this week' : 'Timetables for every batch, with clash checks on batch, trainer and room'} quote="A good plan is half the work." art="books"
        actions={<>
          {role !== 'student' && <TextField select size="small" label="Batch" value={batch} onChange={(e) => setBatch(e.target.value)} sx={{ minWidth: 170, bgcolor: 'background.paper' }}><MenuItem value="">All batches</MenuItem>{batches.map((b) => <MenuItem key={b.id} value={b.id}>{b.name}</MenuItem>)}</TextField>}
          {write && <Button variant="contained" startIcon={<AddIcon />} onClick={() => setForm({ mode: 'classroom', date: today(), start: '10:00', end: '11:00', faculty_id: role === 'faculty' ? user.id : '' })}>Schedule session</Button>}
        </>} />
      <StatGrid items={[
        { label: 'Sessions', value: weekSessions.length, icon: <EventIcon /> }, { label: 'Training hours delivered', value: `${trainingHours(weekSessions)} h`, icon: <TimerIcon /> },
        { label: 'Cancelled', value: weekSessions.filter((s) => s.status === 'cancelled').length, icon: <EventBusyIcon /> }, { label: 'Rescheduled', value: weekSessions.filter((s) => s.rescheduled_from).length, icon: <UpdateIcon /> },
      ]} />
      <WeekView sessions={weekSessions.filter((s) => s.status !== 'cancelled')} />
      <DataTable title="All sessions" exportName="sessions" rows={weekSessions} filters={[{ key: 'status', label: 'Status', options: ['scheduled', 'completed'] }]}
        columns={[{ key: 'date', label: 'Date' }, { key: 'time', label: 'Time', value: (s) => timeRange(s.start, s.end) }, { key: 'title', label: 'Session', render: (s) => <Typography variant="body2" fontWeight={600}>{s.title}</Typography> },
          { key: 'batch', label: 'Batch', value: (s) => bn(s.batch_id) }, { key: 'faculty', label: 'Trainer', value: (s) => userName(s.faculty_id) }, { key: 'mode', label: 'Mode', value: (s) => s.mode || 'classroom' }, { key: 'room', label: 'Room / link' },
          { key: 'status', label: 'Status', render: (s) => <StatusChip status={s.status === 'cancelled' ? 'rejected' : s.status} label={s.status === 'cancelled' ? 'Cancelled' : s.rescheduled_from ? `Rescheduled` : undefined} /> }]}
        actions={write ? (s) => s.status === 'scheduled' && (<Box display="flex" gap={1} justifyContent="flex-end">
          <Button size="small" onClick={() => setResch(s)}>Reschedule</Button>
          <Button size="small" color="error" onClick={async () => { const r = await Swal.fire({ title: `Cancel ${s.title}?`, input: 'text', inputLabel: 'Reason (students are notified)', showCancelButton: true, confirmButtonText: 'Cancel session', confirmButtonColor: '#DC2626', inputValidator: (v) => (!v ? 'Give a reason' : undefined) }); if (r.isConfirmed) await run(() => cancelSession(s.id, r.value), 'Session cancelled'); }}>Cancel</Button>
        </Box>) : undefined} />
      </>)}
      {/* time lists limited to the college day; outside it a clear alert, into lunch/breaks a warning */}
      <FormDialog open={Boolean(resch)} title={`Reschedule · ${resch?.title}`} initial={{ date: resch?.date, start: resch?.start, end: resch?.end }} onClose={() => setResch(null)} submitLabel="Reschedule"
        fields={[{ name: 'date', label: 'New date', type: 'date', min: today(), required: true }, { name: 'start', label: 'Start', type: 'time', required: true, half: true, options: startOpts, help: dayHelp }, { name: 'end', label: 'End', type: 'time', required: true, half: true, options: endOpts }]}
        onSubmit={async (f) => { if (!await timingOk(f, 'Reschedule this session?', 'The batch sees the new time straight away.', 'Reschedule')) return; await conflicts.handle(async ({ patch, override }) => { await rescheduleSession(resch.id, { ...f, ...patch, ...(override ? { conflict_override: override } : {}) }); notify('Rescheduled'); setResch(null); }); }} />
      <FormDialog open={Boolean(form)} title="Schedule a session" initial={form || {}} onClose={() => setForm(null)} submitLabel="Schedule"
        fields={[{ name: 'title', label: 'Session title', required: true }, { name: 'course_id', label: 'Course', type: 'select', options: courses.map((c) => ({ value: c.id, label: c.title })), required: true, half: true },
          { name: 'batch_id', label: 'Batch', type: 'select', options: batches.map((b) => ({ value: b.id, label: b.name })), required: true, half: true },
          ...(role === 'faculty' ? [] : [{ name: 'faculty_id', label: 'Trainer', type: 'select', options: faculty.map((f) => ({ value: f.id, label: f.full_name })), required: true, half: true }]),
          { name: 'mode', label: 'Mode', type: 'select', options: ['classroom', 'online'], required: true, half: true }, { name: 'room', label: 'Room or online link', required: true, half: true }, { name: 'date', label: 'Date', type: 'date', min: today(), required: true, half: true },
          { name: 'start', label: 'Start', type: 'time', required: true, half: true, options: startOpts, help: dayHelp }, { name: 'end', label: 'End', type: 'time', required: true, half: true, options: endOpts }]}
        onSubmit={async (f) => {
          if (f.date < today()) throw new Error('Pick today or a later date');
          if (new Date(f.date).getDay() === 0) throw new Error('No sessions on Sundays');
          if (!await timingOk(f, 'Schedule this session?', `${f.title} · ${f.date} ${timeRange(f.start, f.end)} · ${bn(Number(f.batch_id))}`, 'Schedule')) return;
          await conflicts.handle(async ({ patch, override }) => { await createSession({ ...f, faculty_id: role === 'faculty' ? user.id : f.faculty_id, ...patch, ...(override ? { conflict_override: override } : {}) }); notify('Session scheduled'); setForm(null); });
        }} />
      {conflicts.dialog}
    </Box>
  );
}
