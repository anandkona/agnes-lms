import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AppBar, Avatar, Badge, Box, Button, ClickAwayListener, Divider, Grow, IconButton, InputAdornment, MenuItem, Paper, Popper, Select, TextField, Toolbar, Tooltip, Typography
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import MenuOpenIcon from '@mui/icons-material/MenuOpen';
import SearchIcon from '@mui/icons-material/Search';
import NotificationsNoneIcon from '@mui/icons-material/NotificationsNone';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import VerifiedOutlinedIcon from '@mui/icons-material/VerifiedOutlined';
import CampaignOutlinedIcon from '@mui/icons-material/CampaignOutlined';
import AlarmOutlinedIcon from '@mui/icons-material/AlarmOutlined';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import DoneAllIcon from '@mui/icons-material/DoneAll';
import TuneIcon from '@mui/icons-material/Tune';
import CloseIcon from '@mui/icons-material/Close';
import { AnimatePresence, motion } from 'framer-motion';
import { SIDEBAR_MINI, SIDEBAR_WIDTH } from './Sidebar';
import { ROLE_LABELS, useAuth } from '../../auth/AuthContext';
import { fullPath } from '../../portals/portals';
import { markAllRead, markRead, myNotifications } from '../../demo/lms';
import useStore from '../../ui/useStore';
import { currentSemester, rows, semesterChoice, semesterList, setSemester, viewSemester } from '../../demo/db';

const NOTE_ICON = { announcement: [<CampaignOutlinedIcon key="a" />, '#4F46E5'], reminder: [<AlarmOutlinedIcon key="r" />, '#F43F5E'], system: [<InfoOutlinedIcon key="s" />, '#818CF8'] };

/* Animated dropdown card used by every top-bar menu. */
function DropCard({ open, anchor, onClose, width = 340, children, placement = 'bottom-end' }) {
  return (
    <Popper open={open} anchorEl={anchor} placement={placement} transition sx={{ zIndex: 1300 }} modifiers={[{ name: 'offset', options: { offset: [0, 10] } }]}>
      {({ TransitionProps }) => (
        <Grow {...TransitionProps} style={{ transformOrigin: placement.endsWith('start') ? 'top left' : 'top right' }} timeout={220}>
          <Paper sx={{ width: { xs: 'calc(100vw - 24px)', sm: width }, maxWidth: width, borderRadius: 3, overflow: 'hidden', boxShadow: '0 24px 60px rgba(30,27,75,.18)', border: '1px solid #E5EAF2' }}>
            <ClickAwayListener onClickAway={onClose}><Box>{children}</Box></ClickAwayListener>
          </Paper>
        </Grow>
      )}
    </Popper>
  );
}

function ago(ts) {
  const m = Math.round((Date.now() - new Date(String(ts).replace(' ', 'T')).getTime()) / 60000);
  if (!Number.isFinite(m)) return '';
  if (m < 1) return 'just now'; if (m < 60) return `${m} min ago`; if (m < 1440) return `${Math.round(m / 60)} h ago`;
  return `${Math.round(m / 1440)} d ago`;
}

/* Wraps every typed word found in the text in a highlight */
const escRx = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function Mark({ text, q }) {
  const words = String(q || '').trim().split(/\s+/).filter(Boolean);
  if (!words.length || !text) return text || null;
  const parts = String(text).split(new RegExp(`(${words.map(escRx).join('|')})`, 'ig'));
  return parts.map((p, i) => (i % 2 ? <Box component="mark" key={i} sx={{ bgcolor: 'rgba(245,158,11,.35)', color: 'inherit', borderRadius: '3px', px: '1px' }}>{p}</Box> : p));
}
/* Every typed word must appear; matches at the start of the title rank first */
function rank(h, q) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return 1;
  const label = h.label.toLowerCase(), all = `${label} ${(h.sub || '').toLowerCase()}`;
  if (!words.every((w) => all.includes(w))) return 0;
  return (label.startsWith(words[0]) ? 4 : label.split(/\s+/).some((x) => x.startsWith(words[0])) ? 3 : label.includes(words[0]) ? 2 : 1);
}

export default function Topbar({ onMenuClick, onToggleSidebar, collapsed, search, onSearchChange, portal, onLogout }) {
  useStore();
  const navigate = useNavigate();
  const { user, role, demo } = useAuth();
  const base = portal?.base ?? '';
  const name = (user?.full_name || 'User').replace(/^(Dr|Mr|Ms|Mrs|Prof)\.?\s+/, '');
  const [menu, setMenu] = useState(null); // 'profile' | 'notes'
  const profileRef = useRef(null);
  const notesRef = useRef(null);
  const searchBox = useRef(null);
  const [searchOpen, setSearchOpen] = useState(false);

  const notes = myNotifications();
  const unread = notes.filter((n) => !n.read_by.includes(user.id)).length;

  /* Top-bar search: pages of this portal plus the records this role works with, with a filter
     (All / Pages / Students / Faculty / Courses / Exams / Assignments / Colleges, depending on the role) */
  const [filter, setFilter] = useState('all');
  const itemFor = (key) => (portal?.items || []).find((it) => it.path === key && !it.hidden);
  const link = (key, id) => { const it = itemFor(key); if (!it) return null; return id != null && (it.children || []).some((c) => c.endsWith('/:id')) ? `${fullPath(portal, it)}/${id}` : fullPath(portal, it); };
  const GROUPS = useMemo(() => {
    const g = [{ key: 'pages', label: 'Pages', color: '#4F46E5', items: () => (portal?.items || []).filter((it) => !it.hidden).map((it) => ({ label: it.label, sub: 'Page', path: fullPath(portal, it), icon: it.icon })) }];
    const add = (key, label, color, pageKey, make) => { const it = itemFor(pageKey); if (it) g.push({ key, label, color, icon: it.icon, items: make }); };
    add('colleges', 'Colleges', '#0EA5E9', 'colleges', () => rows('colleges').map((c) => ({ label: c.name, sub: `${c.code} · ${c.location || ''} · ${c.status}`, path: link('colleges') })));
    add('students', 'Students', '#22B573', 'students', () => rows('users').filter((u) => u.user_type === 'student').map((u) => ({ label: u.full_name, sub: [u.roll_number, u.department, u.email].filter(Boolean).join(' · '), path: link('students') })));
    add('faculty', 'Faculty', '#F97316', 'faculty', () => rows('users').filter((u) => ['faculty', 'hod'].includes(u.user_type)).map((u) => ({ label: u.full_name, sub: [u.employee_id, u.department, u.email].filter(Boolean).join(' · '), path: link('faculty') })));
    add('courses', 'Courses', '#818CF8', 'courses', () => rows('courses').map((c) => ({ label: c.title, sub: [c.code, c.track, c.status].filter(Boolean).join(' · '), path: link('courses', c.id) })));
    const examKey = itemFor('exams') ? 'exams' : 'assessments';
    add('exams', 'Exams', '#EC4899', examKey, () => rows('assessments', { all: true }).map((a) => ({ label: a.title, sub: [a.type, a.status, a.start_at && `opens ${a.start_at}`].filter(Boolean).join(' · '), path: link(examKey) })));
    add('assignments', 'Assignments', '#F43F5E', 'assignments', () => rows('assignments', { all: true }).map((a) => ({ label: a.title, sub: `due ${a.due_at}`, path: link('assignments') })));
    return g;
  }, [portal]); // eslint-disable-line react-hooks/exhaustive-deps
  const hitGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return GROUPS.filter((g) => filter === 'all' || g.key === filter).map((g) => {
      const list = g.items().map((h) => ({ h, r: rank(h, q) })).filter((x) => x.r > 0).sort((a, b) => b.r - a.r).map((x) => x.h);
      return { ...g, hits: list.slice(0, filter === 'all' ? (q ? 4 : (g.key === 'pages' ? 6 : 0)) : 12).map((h) => ({ ...h, icon: h.icon || g.icon, color: g.color })) };
    }).filter((g) => g.hits.length);
  }, [GROUPS, filter, search]);
  const hits = hitGroups.flatMap((g) => g.hits);
  const go = (path) => { if (!path) return; setSearchOpen(false); onSearchChange?.(''); navigate(path); };
  const filterLabel = GROUPS.find((g) => g.key === filter)?.label || 'All';
  const searchInput = useRef(null);
  const [active, setActive] = useState(0);
  useEffect(() => setActive(0), [search, filter]);

  const width = collapsed ? SIDEBAR_MINI : SIDEBAR_WIDTH;
  const profilePath = `${base}/profile`;
  const settingsPath = role === 'student' ? '/settings' : `${base}/profile?tab=settings`;

  return (
    <AppBar position="fixed" elevation={0}
      sx={{
        background: (t) => (t.palette.mode === 'dark' ? '#15133A' : '#FFFFFF'),
        color: 'text.primary', borderBottom: (t) => `1px solid ${t.palette.mode === 'dark' ? '#1E1B4B' : '#E5E7EF'}`,
        width: { md: `calc(100% - ${width}px)` }, ml: { md: `${width}px` },
      }}>
      <Toolbar sx={{ justifyContent: 'space-between', gap: { xs: 1, sm: 1.5 }, minHeight: { xs: 56, sm: 64 }, px: { xs: 1.5, sm: 2 } }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexGrow: 1, maxWidth: 480, minWidth: 0 }}>
          <IconButton onClick={onMenuClick} sx={{ display: { md: 'none' } }} aria-label="Open menu"><MenuIcon /></IconButton>
          <Tooltip title={collapsed ? 'Expand menu' : 'Collapse menu'}>
            <IconButton onClick={onToggleSidebar} sx={{ display: { xs: 'none', md: 'inline-flex' }, color: 'text.secondary' }} aria-label="Toggle menu">
              <MenuOpenIcon sx={{ transform: collapsed ? 'scaleX(-1)' : 'none', transition: 'transform .3s' }} />
            </IconButton>
          </Tooltip>
          <Box ref={searchBox} sx={{ flexGrow: 1, minWidth: 0 }}>
            <TextField
              size="small" fullWidth value={search}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => { onSearchChange?.(e.target.value); setSearchOpen(true); }}
              inputRef={searchInput}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') { e.preventDefault(); setSearchOpen(true); setActive((a) => Math.min(a + 1, hits.length - 1)); }
                if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(a - 1, 0)); }
                if (e.key === 'Enter' && hits[active]) go(hits[active].path);
                if (e.key === 'Escape') { setSearchOpen(false); e.target.blur(); }
              }}
              placeholder={filter === 'all' ? 'Search pages, people, courses…' : `Search ${filterLabel.toLowerCase()}…`}
              InputProps={{ startAdornment: <InputAdornment position="start"><SearchIcon fontSize="small" sx={{ color: 'text.secondary' }} /></InputAdornment>,
                endAdornment: (
                  <InputAdornment position="end" sx={{ gap: 0.25 }}>
                    {search && <IconButton size="small" aria-label="Clear search" onClick={() => { onSearchChange?.(''); searchInput.current?.focus(); }}><CloseIcon sx={{ fontSize: 16 }} /></IconButton>}
                    <Tooltip title="Filter results">
                      <Button size="small" onClick={() => { setSearchOpen(true); searchInput.current?.focus(); }} startIcon={<TuneIcon sx={{ fontSize: '16px !important' }} />}
                        sx={{ display: { xs: 'none', sm: 'inline-flex' }, minHeight: 26, height: 26, px: 1, borderRadius: 4, fontSize: 12, fontWeight: 500, color: filter === 'all' ? 'text.secondary' : '#4F46E5', bgcolor: filter === 'all' ? 'transparent' : 'rgba(79,70,229,.1)', display: { xs: 'none', sm: 'inline-flex' } }}>
                        {filterLabel === 'All' ? 'Filter' : filterLabel}
                      </Button>
                    </Tooltip>
                  </InputAdornment>
                ) }}
              sx={{ '& .MuiOutlinedInput-root': { borderRadius: 6, bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(255,255,255,.08)' : 'rgba(255,255,255,.85)'), transition: 'box-shadow .2s, background-color .2s', '& fieldset': { borderColor: (th) => (th.palette.mode === 'dark' ? 'rgba(165,180,252,.35)' : '#B8BFD8'), borderWidth: 1 }, '&:hover fieldset': { borderColor: '#4F46E5' }, '&.Mui-focused': { bgcolor: 'background.paper', boxShadow: '0 0 0 4px rgba(79,70,229,.12)' } } }}
            />
          </Box>
          <DropCard open={searchOpen} anchor={searchBox.current} onClose={(e) => { if (!searchBox.current?.contains(e.target)) setSearchOpen(false); }} width={420} placement="bottom-start">
            {/* filter chips */}
            <Box sx={{ display: 'flex', gap: 0.75, flexWrap: 'wrap', px: 1.5, pt: 1.5, pb: 1, borderBottom: '1px solid', borderColor: 'divider' }}>
              {[{ key: 'all', label: 'All' }, ...GROUPS].map((g) => {
                const on = filter === g.key;
                return (
                  <Box key={g.key} component="button" type="button" onClick={() => { setFilter(g.key); searchInput.current?.focus(); }}
                    sx={{ all: 'unset', cursor: 'pointer', fontSize: 12.5, fontWeight: 500, px: 1.25, py: 0.4, borderRadius: 4, border: '1px solid', transition: 'all .15s',
                      borderColor: on ? '#4F46E5' : 'divider', bgcolor: on ? '#4F46E5' : 'transparent', color: on ? '#fff' : 'text.secondary', '&:hover': { borderColor: '#4F46E5', color: on ? '#fff' : '#4F46E5' } }}>
                    {g.label}
                  </Box>
                );
              })}
            </Box>
            <Box sx={{ p: 0.75, maxHeight: 420, overflowY: 'auto' }}>
              {hitGroups.length ? hitGroups.map((g) => (
                <Box key={g.key}>
                  <Typography sx={{ px: 1.25, pt: 1, pb: 0.25, fontSize: 11, fontWeight: 600, color: 'text.secondary', textTransform: 'uppercase', letterSpacing: '.06em' }}>{!search && filter === 'all' ? 'Quick jump' : g.label}</Typography>
                  {g.hits.map((h) => {
                    const i = hits.indexOf(h);
                    return (
                      <MenuItem key={`${g.key}-${h.label}-${i}`} selected={i === active} onMouseEnter={() => setActive(i)} onClick={() => go(h.path)} sx={{ borderRadius: 2, gap: 1.25, py: 0.8, '&.Mui-selected, &.Mui-selected:hover': { bgcolor: 'rgba(79,70,229,.08)' } }}>
                        <Box sx={{ width: 30, height: 30, flexShrink: 0, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: `${h.color}1f`, color: h.color, '& svg': { fontSize: 17 } }}>{h.icon}</Box>
                        <Box minWidth={0}>
                          <Typography fontSize={14} noWrap><Mark text={h.label} q={search} /></Typography>
                          {h.sub && h.sub !== 'Page' && <Typography fontSize={12} color="text.secondary" noWrap><Mark text={h.sub} q={search} /></Typography>}
                        </Box>
                      </MenuItem>
                    );
                  })}
                </Box>
              )) : <Typography sx={{ px: 1.5, py: 2, fontSize: 14, color: 'text.secondary' }}>{search ? `Nothing in ${filterLabel === 'All' ? 'any section' : filterLabel.toLowerCase()} matches “${search}”.` : `Type to search ${filterLabel.toLowerCase()}.`}</Typography>}
            </Box>
          </DropCard>
        </Box>

        <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 0.5, sm: 1.25 } }}>
          {/* Semester view: filters sessions, attendance, assessments and assignments on every page */}
          {role !== 'super_admin' && semesterList().length > 0 && (() => {
            const cur = currentSemester(); const sel = viewSemester(); const choice = semesterChoice();
            const isCurrent = choice === 'current' || (cur && sel && cur.id === sel.id);
            return (
                <Select size="small" value={isCurrent ? 'current' : String(choice)} onChange={(e) => setSemester(e.target.value)}
                  renderValue={(v) => (v === 'current' ? `Current · ${cur?.name || 'Semester'}` : `Viewing ${sel?.name}`)}
                  sx={{ display: { xs: 'none', md: 'inline-flex' }, borderRadius: 2.5, fontSize: 13, fontWeight: 500, '& .MuiSelect-select': { py: 0.8 },
                    ...(isCurrent ? {} : { bgcolor: '#FFE4E6', color: '#92400E', '& .MuiOutlinedInput-notchedOutline': { borderColor: '#F43F5E' } }) }}>
                  <MenuItem value="current" sx={{ fontSize: 13.5, display: 'block' }}>Current semester{cur ? ` (${cur.name})` : ''}{cur?.starts_at && <Typography component="span" display="block" sx={{ fontSize: 11.5, color: 'text.secondary' }}>{cur.starts_at} to {cur.ends_at}</Typography>}</MenuItem>
                  {semesterList().filter((s) => s.id !== cur?.id).map((s) => (
                    <MenuItem key={s.id} value={String(s.id)} sx={{ fontSize: 13.5, display: 'block' }}>{s.name}{s.status === 'upcoming' ? ' · upcoming' : s.status === 'closed' ? ' · past' : ''}{s.starts_at && <Typography component="span" display="block" sx={{ fontSize: 11.5, color: 'text.secondary' }}>{s.starts_at} to {s.ends_at}</Typography>}</MenuItem>
                  ))}
                </Select>
            );
          })()}

          {demo && <Typography variant="caption" sx={{ display: { xs: 'none', lg: 'block' }, px: 1, py: 0.3, borderRadius: 99, bgcolor: '#FFE4E6', color: '#92400E', fontWeight: 600 }}>Demo mode</Typography>}

          <Tooltip title="Notifications">
            <IconButton ref={notesRef} onClick={() => setMenu(menu === 'notes' ? null : 'notes')} aria-label="Notifications"
              sx={{ bgcolor: menu === 'notes' ? 'rgba(79,70,229,.1)' : 'transparent' }}>
              <Badge badgeContent={unread} color="error" max={9}>
                <motion.span key={unread} animate={unread ? { rotate: [0, -14, 12, -8, 0] } : {}} transition={{ duration: 0.7 }} style={{ display: 'grid' }}><NotificationsNoneIcon /></motion.span>
              </Badge>
            </IconButton>
          </Tooltip>
          <DropCard open={menu === 'notes'} anchor={notesRef.current} onClose={(e) => { if (!notesRef.current?.contains(e.target)) setMenu(null); }} width={370}>
            <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center', gap: 1, bgcolor: 'action.hover' }}>
              <Typography fontWeight={600} flexGrow={1}>Notifications</Typography>
              {unread > 0 && <Box sx={{ px: 1, borderRadius: 99, bgcolor: '#4F46E5', color: '#fff', fontSize: 12, fontWeight: 600 }}>{unread} new</Box>}
              <Tooltip title="Mark all as read"><span><IconButton size="small" disabled={!unread} onClick={() => markAllRead()}><DoneAllIcon fontSize="small" /></IconButton></span></Tooltip>
            </Box>
            <Box sx={{ maxHeight: 340, overflowY: 'auto' }}>
              <AnimatePresence initial={false}>
                {notes.slice(0, 6).map((n, i) => {
                  const [ic, c] = NOTE_ICON[n.type] || NOTE_ICON.system;
                  const isNew = !n.read_by.includes(user.id);
                  return (
                    <Box key={n.id} component={motion.div} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}
                      onClick={() => markRead(n.id)}
                      sx={{ display: 'flex', gap: 1.25, px: 2, py: 1.25, cursor: 'pointer', borderBottom: '1px solid #F1F4F9', bgcolor: isNew ? 'rgba(79,70,229,.04)' : 'transparent', '&:hover': { bgcolor: (t) => (t.palette.mode === 'dark' ? 'rgba(255,255,255,.05)' : '#F8FAFF') } }}>
                      <Box sx={{ width: 34, height: 34, borderRadius: 2, flexShrink: 0, display: 'grid', placeItems: 'center', bgcolor: `${c}1a`, color: c, '& svg': { fontSize: 18 } }}>{ic}</Box>
                      <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                        <Typography noWrap fontSize={13.5} fontWeight={isNew ? 600 : 500}>{n.title}</Typography>
                        <Typography fontSize={12.5} color="text.secondary" sx={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.4 }}>{n.body}</Typography>
                        <Typography fontSize={11.5} color="text.disabled" mt={0.25}>{ago(n.created_at)}</Typography>
                      </Box>
                      {isNew && <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: '#4F46E5', mt: 0.75, flexShrink: 0 }} />}
                    </Box>
                  );
                })}
              </AnimatePresence>
              {!notes.length && <Typography sx={{ p: 3, textAlign: 'center', color: 'text.secondary', fontSize: 14 }}>You're all caught up.</Typography>}
            </Box>
            <Button fullWidth onClick={() => { setMenu(null); navigate(`${base}/notifications`); }} sx={{ borderRadius: 0, py: 1.1 }}>View all notifications</Button>
          </DropCard>

          <Box ref={profileRef} onClick={() => setMenu(menu === 'profile' ? null : 'profile')} role="button" tabIndex={0} aria-label="Account menu"
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') setMenu('profile'); }}
            sx={{ display: 'flex', alignItems: 'center', gap: 1, cursor: 'pointer', pl: 0.5, pr: { xs: 0.5, sm: 1.25 }, py: 0.5, borderRadius: 99, bgcolor: 'background.paper',
              border: '1.5px solid', borderColor: menu === 'profile' ? 'primary.main' : 'rgba(79,70,229,.28)', boxShadow: menu === 'profile' ? '0 0 0 3px rgba(79,70,229,.12)' : '0 1px 3px rgba(30,27,75,.06)',
              transition: 'all .2s', '&:hover': { borderColor: 'primary.main', boxShadow: '0 0 0 3px rgba(79,70,229,.10)' }, '&:focus-visible': { outline: 'none', borderColor: 'primary.main', boxShadow: '0 0 0 3px rgba(79,70,229,.2)' } }}>
            <Avatar sx={{ width: 34, height: 34, fontSize: 14, fontWeight: 600, bgcolor: '#4F46E5' }}>{name[0]}</Avatar>
            <Box sx={{ display: { xs: 'none', sm: 'block' } }}>
              <Typography variant="body2" fontWeight={600} lineHeight={1.2}>{name.split(' ')[0]}</Typography>
              <Typography variant="caption" color="text.secondary" lineHeight={1.2} display="block">{ROLE_LABELS[role] || ''}</Typography>
            </Box>
            <KeyboardArrowDownIcon fontSize="small" sx={{ display: { xs: 'none', sm: 'block' }, color: 'text.secondary', transition: 'transform .25s', transform: menu === 'profile' ? 'rotate(180deg)' : 'none' }} />
          </Box>
          <DropCard open={menu === 'profile'} anchor={profileRef.current} onClose={(e) => { if (!profileRef.current?.contains(e.target)) setMenu(null); }} width={290}>
            <Box sx={{ p: 2, color: '#fff', bgcolor: '#312E81', display: 'flex', gap: 1.5, alignItems: 'center' }}>
              <Avatar sx={{ width: 44, height: 44, bgcolor: 'rgba(255,255,255,.2)', border: '2px solid rgba(255,255,255,.5)', fontWeight: 600 }}>{name[0]}</Avatar>
              <Box minWidth={0}>
                <Typography fontWeight={600} noWrap>{user?.full_name}</Typography>
                <Typography fontSize={12.5} sx={{ opacity: 0.8 }} noWrap>{user?.email}</Typography>
                <Box component="span" sx={{ display: 'inline-block', mt: 0.5, px: 1, borderRadius: 99, bgcolor: 'rgba(255,255,255,.18)', fontSize: 11.5 }}>{ROLE_LABELS[role]}</Box>
              </Box>
            </Box>
            <Box sx={{ p: 0.75 }}>
              {[
                [<PersonOutlineIcon key="p" />, 'My profile', '#4F46E5', () => navigate(profilePath)],
                [<ManageAccountsOutlinedIcon key="a" />, 'Account', '#6366F1', () => navigate(`${profilePath}?tab=account`)],
                [<SettingsOutlinedIcon key="s" />, 'Settings', '#818CF8', () => navigate(settingsPath)],
                ...(role !== 'super_admin' ? [[<VerifiedOutlinedIcon key="v" />, 'Verify a certificate', '#10B981', () => navigate(`${base}/verify`)]] : []),
              ].map(([ic, label, c, fn], i) => (
                <MenuItem key={label} onClick={() => { setMenu(null); fn(); }} sx={{ borderRadius: 2, gap: 1.25, py: 0.9, animation: `dropIn .25s ${i * 0.04}s both`, '&:hover .mi': { transform: 'translateX(2px) scale(1.08)' } }}>
                  <Box className="mi" sx={{ width: 30, height: 30, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: `${c}1a`, color: c, transition: 'transform .2s', '& svg': { fontSize: 18 } }}>{ic}</Box>
                  <Typography fontSize={14}>{label}</Typography>
                </MenuItem>
              ))}
              <Divider sx={{ my: 0.5 }} />
              <MenuItem onClick={() => { setMenu(null); onLogout?.(); }} sx={{ borderRadius: 2, gap: 1.25, py: 0.9, color: 'error.main' }}>
                <Box sx={{ width: 30, height: 30, borderRadius: 2, display: 'grid', placeItems: 'center', bgcolor: '#FEE2E2', '& svg': { fontSize: 18 } }}><LogoutIcon /></Box>
                <Typography fontSize={14}>Log out</Typography>
              </MenuItem>
            </Box>
          </DropCard>
        </Box>
      </Toolbar>
    </AppBar>
  );
}
