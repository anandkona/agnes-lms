import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Box, Button, Grid2 as Grid, Paper, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material';
import ApartmentIcon from '@mui/icons-material/Apartment';
import GroupsIcon from '@mui/icons-material/Groups';
import SchoolIcon from '@mui/icons-material/School';
import WorkspacePremiumIcon from '@mui/icons-material/WorkspacePremium';
import AddBusinessIcon from '@mui/icons-material/AddBusiness';
import AssessmentIcon from '@mui/icons-material/Assessment';
import TuneIcon from '@mui/icons-material/Tune';
import SettingsIcon from '@mui/icons-material/Settings';
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PageHeader, Section, StatGrid, StatusChip, ShowMore, greet } from '../../ui/kit';
import useStore from '../../ui/useStore';
import { db } from '../../demo/db';
import { collegeUsage, subscriptionState } from '../../demo/lms';

const SUB_COLORS = { active: '#22B573', expiring: '#F43F5E', grace: '#F43F5E', expired: '#EF4444', suspended: '#94A3B8' };

export default function SuperDashboard() {
  useStore();
  const navigate = useNavigate();
  const colleges = db().colleges.filter((c) => !c.deleted_at);
  const usage = colleges.map((c) => ({ c, u: collegeUsage(c), st: subscriptionState(c) }));
  const students = usage.reduce((a, x) => a + x.u.students, 0), facultyN = usage.reduce((a, x) => a + x.u.faculty, 0);
  const active = usage.filter((x) => ['active', 'expiring'].includes(x.st)).length;
  /* real growth: accounts created up to the end of each of the last six months (no sample figures) */
  const people = db().users.filter((u) => !u.deleted_at && u.college_id && ['student', 'faculty'].includes(u.user_type));
  const growth = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - (5 - i));
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const upTo = (type) => people.filter((u) => u.user_type === type && String(u.created_at || '').slice(0, 7) <= key).length;
    return { m: d.toLocaleString('en', { month: 'short' }), students: upTo('student'), faculty: upTo('faculty') };
  });
  const ending = usage.filter((x) => ['expiring', 'grace', 'expired'].includes(x.st))
    .map((x) => ({ ...x, days: Math.round((new Date(`${x.c.ends_at}T00:00`) - new Date(new Date().toDateString())) / 86400000) }))
    .sort((a, b) => a.days - b.days);
  const openTickets = db().tickets.filter((t) => t.status === 'open').length;
  const full = usage.filter((x) => x.u.students / x.c.max_students >= 0.95);
  const allocated = (k) => colleges.reduce((a, c) => a + (Number(c[k]) || 0), 0);
  const subs = Object.entries(usage.reduce((a, x) => ({ ...a, [x.st]: (a[x.st] || 0) + 1 }), {})).map(([k, v]) => ({ name: k, value: v }));

  return (
    <Box>
      <PageHeader greeting title={`${greet()}, Super Admin!`} />
      <StatGrid fancy items={[
        { label: 'Total colleges', value: colleges.length, trend: `${active} active`, icon: <ApartmentIcon />, onClick: () => navigate('/super/colleges') },
        { label: 'Total students', value: students.toLocaleString('en-IN'), trend: `of ${allocated('max_students').toLocaleString('en-IN')} allocated`, icon: <GroupsIcon />, onClick: () => navigate('/super/colleges?show=students') },
        { label: 'Total faculty', value: facultyN.toLocaleString('en-IN'), trend: `of ${allocated('max_faculty').toLocaleString('en-IN')} allocated`, icon: <SchoolIcon />, onClick: () => navigate('/super/colleges?show=faculty') },
        { label: 'Active colleges', value: `${Math.round((active / Math.max(1, colleges.length)) * 100)}%`, trend: `${active}/${colleges.length}`, icon: <WorkspacePremiumIcon />, onClick: () => navigate('/super/colleges?state=active') },
      ]} />
      {ending.length > 0 && (
        <Paper sx={{ p: 2, mb: 2.5, borderLeft: '4px solid #F43F5E' }}>
          <Typography fontWeight={600} mb={1}>Colleges ending within 1 month, or on hold</Typography>
          {ending.map(({ c, st, days }) => (
            <Box key={c.id} display="flex" alignItems="center" justifyContent="space-between" gap={1.5} flexWrap="wrap" py={0.75} borderBottom="1px solid" borderColor="divider">
              <Box minWidth={0}><Typography variant="body2" fontWeight={500}>{c.name}</Typography>
                <Typography variant="caption" color="text.secondary">{st === 'expired' ? `Ended on ${c.ends_at}` : st === 'grace' ? `In grace until ${c.grace_until}` : `${days === 0 ? 'Ends today' : `${days} day${days === 1 ? '' : 's'} left`} · ends ${c.ends_at}`}</Typography></Box>
              <Box display="flex" alignItems="center" gap={1}><StatusChip status={st} /><Button size="small" onClick={() => navigate('/super/renewals')}>Renew</Button></Box>
            </Box>
          ))}
        </Paper>)}
      {(openTickets > 0 || full.length > 0) && (
        <Paper sx={{ p: 2, mb: 2.5 }}>
          <Typography fontWeight={600} mb={1}>Alerts</Typography>
          {openTickets > 0 && <Typography variant="body2">• {openTickets} open support ticket(s)</Typography>}
          {full.map(({ c }) => <Typography key={c.id} variant="body2">• {c.name}: student seats above 95% used</Typography>)}
        </Paper>)}
      <Grid container spacing={2}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Section title="Platform analytics">
            <Box height={260}>
              <ResponsiveContainer>
                <AreaChart data={growth}>
                  <defs><linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4F46E5" stopOpacity={0.25} /><stop offset="1" stopColor="#4F46E5" stopOpacity={0} /></linearGradient></defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E5EAF2" /><XAxis dataKey="m" tick={{ fontSize: 12 }} /><YAxis tick={{ fontSize: 12 }} />
                  <Tooltip /><Area type="monotone" dataKey="students" name="Students" stroke="#4F46E5" strokeWidth={3} fill="url(#gs)" />
                  <Area type="monotone" dataKey="faculty" name="Faculty" stroke="#818CF8" strokeWidth={2} fillOpacity={0} />
                </AreaChart>
              </ResponsiveContainer>
            </Box>
          </Section>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Section title="College status" action={<Button size="small" onClick={() => navigate('/super/colleges')}>View details →</Button>}>
            <Box height={180}>
              <ResponsiveContainer>
                <PieChart><Pie data={subs} dataKey="value" nameKey="name" innerRadius={55} outerRadius={80} paddingAngle={2}>{subs.map((s) => <Cell key={s.name} fill={SUB_COLORS[s.name] || '#94A3B8'} />)}</Pie><Tooltip /></PieChart>
              </ResponsiveContainer>
            </Box>
            {subs.map((s) => (
              <Box key={s.name} display="flex" justifyContent="space-between" py={0.4}>
                <Box display="flex" alignItems="center" gap={1}><Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: SUB_COLORS[s.name] }} /><Typography variant="body2" textTransform="capitalize">{s.name}</Typography></Box>
                <Typography variant="body2" fontWeight={600}>{s.value}</Typography>
              </Box>
            ))}
          </Section>
        </Grid>
        <ShowMore>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Section title="Recent colleges" action={<Button size="small" onClick={() => navigate('/super/colleges')}>View all →</Button>}>
            <Table size="small">
              <TableHead><TableRow>{['College', 'Status', 'Valid until', 'Students'].map((h) => <TableCell key={h} sx={{ color: 'text.secondary', fontWeight: 600 }}>{h}</TableCell>)}</TableRow></TableHead>
              <TableBody>
                {usage.slice().sort((a, b) => b.c.created_at.localeCompare(a.c.created_at)).slice(0, 5).map(({ c, u, st }) => (
                  <TableRow key={c.id} hover>
                    <TableCell><Typography variant="body2" fontWeight={600}>{c.name}</Typography><Typography variant="caption" color="text.secondary">{c.location}</Typography></TableCell>
                    <TableCell><StatusChip status={st} /></TableCell><TableCell>{c.ends_at}</TableCell><TableCell>{u.students.toLocaleString('en-IN')}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Section>
        </Grid>
        <Grid size={{ xs: 12, lg: 4 }}>
          <Section title="Quick actions">
            <Box display="grid" gridTemplateColumns="1fr 1fr" gap={1.5}>
              {[['Add college', <AddBusinessIcon />, '/super/onboarding'], ['View reports', <AssessmentIcon />, '/super/analytics'], ['Manage colleges', <TuneIcon />, '/super/colleges'], ['Platform settings', <SettingsIcon />, '/super/settings']].map(([l, ic, to]) => (
                <Paper key={l} onClick={() => navigate(to)} sx={{ p: 2, textAlign: 'center', cursor: 'pointer', bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(79,70,229,.14)' : 'rgba(99,102,241,.12)'), border: 'none', '&:hover': { bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(79,70,229,.22)' : 'rgba(99,102,241,.2)') }, '& svg': { color: '#4F46E5', fontSize: 28 } }}>
                  {ic}<Typography variant="body2" fontWeight={600} mt={0.5}>{l}</Typography>
                </Paper>
              ))}
            </Box>
          </Section>
        </Grid>
        </ShowMore>
      </Grid>
    </Box>
  );
}
