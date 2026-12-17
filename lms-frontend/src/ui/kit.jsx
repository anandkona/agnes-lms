/* Shared building blocks used by every module page, in the app's existing style:
   page header with banner, stat cards, section cards, status chips, empty states. */
import React from 'react';
import { Box, Button, Chip, LinearProgress, Paper, Typography } from '@mui/material';
import { motion } from 'framer-motion';
import Art from './Art';
import { CountUp, MPaper, ease, hoverLift, rise, stagger, useTween } from './motion';
import { COLORS, ink } from '../theme/theme';

export const PALETTE = [
  { color: '#4F46E5', bg: 'rgba(99,102,241,.12)' }, { color: '#10B981', bg: 'rgba(16,185,129,.12)' }, { color: '#F97316', bg: 'rgba(249,115,22,.12)' }, { color: '#EC4899', bg: 'rgba(236,72,153,.12)' },
  { color: '#14B8A6', bg: 'rgba(20,184,166,.12)' }, { color: '#F43F5E', bg: 'rgba(244,63,94,.12)' },
];

/* Page accents: each page gets its own colour (picked from its title), so the app isn't one colour. */
export const ACCENTS = [
  { c: '#4F46E5', c2: '#818CF8', soft: 'linear-gradient(110deg,rgba(99,102,241,.12) 0%,#E9E1FF 50%,#D9CCFF 100%)' },
  { c: '#10B981', c2: '#14B8A6', soft: 'linear-gradient(110deg,rgba(16,185,129,.12) 0%,#D1FAE5 50%,#A7F3D0 100%)' },
  { c: '#F97316', c2: '#F43F5E', soft: 'linear-gradient(110deg,rgba(99,102,241,.06) 0%,rgba(249,115,22,.14) 50%,#FED7AA 100%)' },
  { c: '#EC4899', c2: '#F43F5E', soft: 'linear-gradient(110deg,rgba(236,72,153,.08) 0%,rgba(236,72,153,.12) 50%,#FBCFE8 100%)' },
  { c: '#14B8A6', c2: '#06B6D4', soft: 'linear-gradient(110deg,rgba(20,184,166,.1) 0%,#CCFBF1 50%,#99F6E4 100%)' },
  { c: '#F43F5E', c2: '#EAB308', soft: 'linear-gradient(110deg,rgba(245,158,11,.1) 0%,rgba(244,63,94,.12) 50%,#FECDD3 100%)' },
];
export const accentFor = (key = '') => ACCENTS[[...String(key)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) % ACCENTS.length];

/* Time-of-day greeting used on every dashboard */
export const greet = (d = new Date()) => (d.getHours() < 12 ? 'Good morning' : d.getHours() < 17 ? 'Good afternoon' : 'Good evening');

/* Title row. Normal pages: icon tile + title. Dashboards (greeting): a small "Home / Dashboard" trail, a large red greeting,
   a muted line under it and the page's main buttons on the right, as in the design mockup. */
export function PageHeader({ icon, title, subtitle, actions, greeting = false, logo }) {
  const a = accentFor(title);
  if (greeting) {
    return (
      <Box component={motion.div} initial="hidden" animate="show" variants={stagger} sx={{ display: 'flex', alignItems: { xs: 'flex-start', md: 'flex-end' }, justifyContent: 'space-between', gap: 2, mb: { xs: 2.5, md: 3 }, flexWrap: 'wrap' }}>
        <Box component={motion.div} variants={rise} sx={{ minWidth: 0, flex: '1 1 320px' }}>
          <Typography sx={{ fontSize: 13, color: 'text.secondary' }}>Home / Dashboard</Typography>
          <Typography component="h1" sx={{ m: 0, mt: 0.5, fontSize: { xs: 22, sm: 25, md: 28 }, fontWeight: 700, lineHeight: 1.25, letterSpacing: '-.01em', color: (t) => (t.palette.mode === 'dark' ? '#FF7A7A' : COLORS.greeting) }}>{title}</Typography>
          {subtitle && <Typography sx={{ mt: 0.5, fontSize: { xs: 14, md: 15 }, color: 'text.secondary', lineHeight: 1.5 }}>{subtitle}</Typography>}
        </Box>
        {actions && <Box component={motion.div} variants={rise} sx={{ display: 'flex', gap: 1.25, flexWrap: 'wrap', width: { xs: '100%', sm: 'auto' }, '& > .MuiButton-root': { flex: { xs: '1 1 auto', sm: 'none' }, minHeight: 40, borderRadius: '10px', fontWeight: 600 } }}>{actions}</Box>}
      </Box>
    );
  }
  return (
    <Box component={motion.div} initial="hidden" animate="show" variants={stagger} sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1.5, md: 2 }, mb: { xs: 2.5, md: 3.5 }, flexWrap: { xs: 'wrap', lg: 'nowrap' } }}>
      {logo && <Box component={motion.img} variants={rise} src={logo} alt="Agnes CRT and LMS logo" sx={{ width: { xs: 42, md: 48 }, height: { xs: 42, md: 48 }, flexShrink: 0 }} />}
      {icon && !logo && (
        <Box component={motion.div} variants={rise} sx={{
            width: { xs: 42, md: 46 }, height: { xs: 42, md: 46 }, borderRadius: 2, color: '#fff', display: 'grid', placeItems: 'center', flexShrink: 0,
            background: a.c,
            '& svg': { fontSize: 24 },
          }}>{icon}</Box>
      )}
      <Box component={motion.div} variants={rise} sx={{ flexGrow: 1, minWidth: 220, minHeight: { xs: 42, md: 46 }, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <Typography variant="h4" sx={{ fontSize: { xs: 21, sm: 24, md: 27 }, lineHeight: 1.2 }}>{title}</Typography>
        {subtitle && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, lineHeight: 1.45 }}>{subtitle}</Typography>}
      </Box>
      {actions && <Box component={motion.div} variants={rise} sx={{ display: 'flex', gap: 1, flexWrap: 'wrap', flexShrink: 0, width: { xs: '100%', lg: 'auto' }, '& > .MuiButton-root, & > label': { flex: { xs: '1 1 auto', lg: 'none' }, whiteSpace: 'nowrap' } }}>{actions}</Box>}
    </Box>
  );
}

/* Moves the spotlight glow to the cursor (see .spotlight in effects.css). */
export const spot = (e) => {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
};

/* Row of stat cards: label and a small icon tile on top, the number below. Compact and calm. */
export function StatGrid({ items, fancy = false }) { /* fancy: the dashboards' result cards get the rising gradient-border hover */
  return (
    <Box component={motion.div} initial="hidden" animate="show" variants={stagger} sx={{ display: 'grid', gap: { xs: 1.25, md: 1.75 }, gridTemplateColumns: { xs: items.length > 1 ? 'repeat(2,minmax(0,1fr))' : '1fr', lg: `repeat(${Math.min(items.length, 4)},minmax(0,1fr))` }, mb: { xs: 2.5, md: 3 } }}>
      {items.map((s, i) => {
        const p = PALETTE[i % PALETTE.length];
        const c = s.color || p.color;
        return (
          <MPaper key={s.label} variants={rise} {...hoverLift} {...(fancy ? { className: 'spotlight', onMouseMove: spot } : {})} onClick={s.onClick} role={s.onClick ? 'button' : undefined} tabIndex={s.onClick ? 0 : undefined}
            onKeyDown={s.onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); s.onClick(); } } : undefined}
            sx={{ p: { xs: 1.75, md: 2 }, display: 'flex', flexDirection: 'column', gap: 0.5, minWidth: 0, cursor: s.onClick ? 'pointer' : 'default', position: 'relative', overflow: 'hidden',
              ...(fancy ? { '&:hover .stat-icon': { transform: 'scale(1.12) rotate(-8deg)' }, '&::before': { content: '""', position: 'absolute', left: 0, top: 0, bottom: 0, width: 3, bgcolor: c, transform: 'scaleY(0)', transition: 'transform .3s', transformOrigin: 'bottom' }, '&:hover::before': { transform: 'scaleY(1)' } } : {}) }}>
            <Box display="flex" alignItems="center" justifyContent="space-between" gap={1}>
              <Typography variant="body2" color="text.secondary" fontWeight={500} title={s.label} sx={{ fontSize: { xs: 12.5, md: 13.5 }, lineHeight: 1.3, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{s.label}</Typography>
              <Box className="stat-icon" sx={{ transition: 'transform .25s', width: { xs: 32, md: 34 }, height: { xs: 32, md: 34 }, '& svg': { fontSize: { xs: 18, md: 19 } }, borderRadius: 2, bgcolor: `${c}1A`, color: c, display: 'grid', placeItems: 'center', flexShrink: 0 }}>{s.icon}</Box>
            </Box>
            <Box display="flex" alignItems="center" flexWrap="wrap" columnGap={1} rowGap={0.25}>
              <Typography variant="h5" fontWeight={700} noWrap sx={{ flexShrink: 0, fontSize: { xs: 22, md: 25 }, lineHeight: 1.2, letterSpacing: '-.02em' }}>{typeof s.value === 'string' || typeof s.value === 'number' ? <CountUp value={s.value} /> : s.value}</Typography>
              {s.trend && <Chip label={s.trend} size="small" sx={{ height: 'auto', minHeight: 20, maxWidth: '100%', fontSize: 11, fontWeight: 600, bgcolor: p.bg, color: (t) => ink(t, p.color), '& .MuiChip-label': { whiteSpace: 'normal', py: 0.25 } }} />}
            </Box>
            {s.sub && <Typography variant="caption" color="text.secondary" noWrap display="block" sx={{ fontSize: 12.5 }}>{s.sub}</Typography>}
          </MPaper>
        );
      })}
    </Box>
  );
}

export function Section({ title, icon, action, children, sx }) {
  return (
    <MPaper className="section-card" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3, ease }}
      sx={{ p: { xs: 1.75, md: 2.25 }, height: '100%', minWidth: 0, ...sx }}>
      {(title || action) && (
        <Box display="flex" alignItems="center" justifyContent="space-between" gap={1} mb={2} flexWrap="wrap">
          <Box display="flex" alignItems="center" gap={1} sx={{ '& svg': { color: COLORS.primary } }}>{icon}<Typography variant="h6" sx={{ fontSize: { xs: 15.5, md: 16.5 }, lineHeight: 1.3 }}>{title}</Typography></Box>
          {action}
        </Box>
      )}
      {children}
    </MPaper>
  );
}

const STATUS = {
  active: 'success', published: 'success', approved: 'success', graded: 'success', valid: 'success', completed: 'success', present: 'success', released: 'success', resolved: 'success', submitted: 'info', verified: 'success',
  draft: 'default', scheduled: 'info', in_progress: 'info', closed: 'default', archived: 'default', inactive: 'default', upcoming: 'info', invited: 'info', open: 'info',
  accepted: 'success', pending: 'warning', grace: 'warning', expiring: 'warning', late: 'warning', leave: 'info', needs_grading: 'warning', not_submitted: 'warning', overdue: 'error',
  suspended: 'error', expired: 'error', rejected: 'error', absent: 'error', revoked: 'error', not_found: 'error', inactive_: 'default',
};
const SOFT = { success: ['#E3F6EA', '#166534', '#12301F', '#4ADE80'], info: ['#E0F0FF', '#0B68B5', '#10294A', '#7DC3FF'], warning: ['rgba(245,158,11,.14)', '#B45309', '#3A2A10', '#FBBF24'], error: ['#FEE4E4', '#B91C1C', '#3F1717', '#F87171'] };
export function StatusChip({ status, label }) {
  const s = String(status || '').toLowerCase();
  const kind = STATUS[s] || 'default';
  const soft = SOFT[kind];
  return <Chip size="small" label={label || { expired: 'on hold', expiring: 'ending soon' }[s] || s.replace(/_/g, ' ')} variant={soft ? 'filled' : 'outlined'}
    sx={{ textTransform: 'capitalize', fontWeight: 600, height: 24, ...(soft ? { bgcolor: (t) => (t.palette.mode === 'dark' ? soft[2] : soft[0]), color: (t) => (t.palette.mode === 'dark' ? soft[3] : soft[1]) } : {}) }} />;
}

export function Empty({ text = 'Nothing here yet.', art = 'books' }) {
  return (
    <Box sx={{ textAlign: 'center', py: 5, color: 'text.secondary' }}>
      <Art name={art} height={70} />
      <Typography variant="body2" mt={1}>{text}</Typography>
    </Box>
  );
}

export function Meter({ value, max = 100, color, label }) {
  const pct = max ? Math.min(100, Math.round((value / max) * 100)) : 0;
  const c = color || (pct >= 95 ? '#EF4444' : pct >= 85 ? '#F43F5E' : COLORS.primary);
  return (
    <Box display="flex" alignItems="center" gap={1.2} minWidth={140}>
      <LinearProgress variant="determinate" value={pct} sx={{ flex: 1, height: 8, borderRadius: 4, bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(255,255,255,.10)' : '#E4E7F1'), '& .MuiLinearProgress-bar': { bgcolor: c, borderRadius: 4 } }} />
      <Typography variant="caption" fontWeight={600} sx={{ minWidth: 34 }}>{label ?? `${pct}%`}</Typography>
    </Box>
  );
}

/* Big round percentage ring like the mockups (Course Progress, Readiness, Attendance). */
export function Ring({ value, size = 140, color = COLORS.primary, label }) {
  const v = useTween(Number(value) || 0, 1.2);
  return (
    <Box sx={{ width: size, height: size, borderRadius: '50%', mx: 'auto', display: 'grid', placeItems: 'center', background: (t) => `conic-gradient(${color} ${v * 3.6}deg, ${t.palette.mode === 'dark' ? 'rgba(255,255,255,.10)' : '#E4E7F1'} 0)`, filter: `drop-shadow(0 6px 14px ${color}33)` }}>
      <Box sx={{ width: size - 26, height: size - 26, borderRadius: '50%', bgcolor: 'background.paper', display: 'grid', placeItems: 'center', textAlign: 'center' }}>
        <Box><Typography variant="h4" fontWeight={600} lineHeight={1}>{Math.round(v)}%</Typography>{label && <Typography variant="caption" color="text.secondary">{label}</Typography>}</Box>
      </Box>
    </Box>
  );
}

/* Course card with image (or a coloured banner with the course code), like the mockups. */
export const courseColor = (course) => (!course?.color || /^#(6C47FF|2563EB|1E40AF|0F274D|1E1538|4C2BC9)$/i.test(course.color) ? PALETTE[(Number(course?.id) || 0) % PALETTE.length].color : course.color);
export function CourseBanner({ course, height = 120 }) {
  return course.image ? (
    <Box className="zoom-media" sx={{ height }}><Box component="img" src={course.image} alt="" sx={{ width: '100%', height, objectFit: 'cover', display: 'block' }} /></Box>
  ) : (
    <Box className="zoom-media shine" sx={{ height, display: 'grid', placeItems: 'center', color: '#fff', fontSize: 30, fontWeight: 700, letterSpacing: 1,
      background: `linear-gradient(135deg, ${courseColor(course)} 0%, ${courseColor(course)}CC 55%, #1E1B4B 140%)`, position: 'relative', overflow: 'hidden' }}>
      <Box className="zoom-target" sx={{ position: 'absolute', inset: 0, backgroundImage: 'radial-gradient(rgba(255,255,255,.15) 1px, transparent 1px)', backgroundSize: '14px 14px' }} />
      <span style={{ position: 'relative' }}>{(course.code || '').split('-').pop()}</span>
    </Box>
  );
}

/* Secondary dashboard boxes stay folded until asked for. Put it inside a Grid container. */
export function ShowMore({ children }) {
  const [open, setOpen] = React.useState(false);
  return (<>
    {open && children}
    <Box sx={{ width: '100%', textAlign: 'center' }}><Button variant="text" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? 'Show less' : 'Show more'}</Button></Box>
  </>);
}
