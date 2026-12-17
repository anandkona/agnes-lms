import React, { memo, startTransition, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Avatar, Box, Drawer, IconButton, Tooltip, Typography } from '@mui/material';
import DarkModeOutlinedIcon from '@mui/icons-material/DarkModeOutlined';
import LightModeOutlinedIcon from '@mui/icons-material/LightModeOutlined';
import { useColorMode } from '../../ui/colorMode';
import SchoolIcon from '@mui/icons-material/School';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, LifeBuoy } from 'lucide-react';
import { Menu, MenuItem } from '@mui/material';
import { PORTAL_GROUPS, PORTAL_SECTIONS, fullPath } from '../../portals/portals';
import { ROLE_LABELS, useAuth } from '../../auth/AuthContext';
import { COLORS } from '../../theme/theme';

import { db } from '../../demo/db';
import { menuAlerts } from '../../demo/lms';
import useStore from '../../ui/useStore';

/* red dot for a menu that needs attention */
const DOT = { width: 9, height: 9, borderRadius: '50%', bgcolor: '#EF4444', flexShrink: 0, boxShadow: '0 0 0 2px #1E1B4B' };

/* Only the menu icons are multicolour; everything else uses the theme colours. */
/* Platform branding set by the Super Admin (Platform Settings → Branding) */
/* College monogram when no logo is set: first letters of the main words (Agnes Institute of Technology → AIT) */
const monogram = (name = '') => name.split(/\s+/).filter((w) => w && !/^(of|and|&|the|for)$/i.test(w)).map((w) => w[0].toUpperCase()).join('').slice(0, 3);
const brand = (key, fallback) => (db().platform_settings || []).find((s) => s.key === key)?.value || fallback;
export const ICON_COLORS = ['#FCD34D', '#38BDF8', '#34D399', '#FB7185', '#F472B6', '#22D3EE', '#FB923C', '#C4B5FD', '#4ADE80', '#F87171', '#2DD4BF', '#E879F9'];

/* roles whose menu is made of dropdown categories */
const GROUPED = ['college_admin']; /* only the College Admin has dropdown categories; every other role is one plain list */
export const SIDEBAR_WIDTH = 276;
export const SIDEBAR_MINI = 76;

/* Simple list menu in the app's own colours; collapses to icons from the top bar button. */
/* Active item: icon and text turn light violet (theme primary, lightened to read on navy) on a plain violet rectangle
   whose left and right ends fade slightly. No underline, glow or animation. */
const ACTIVE = '#FFFFFF';
const SIDEBAR_DARK = '#111224';
const SIDEBAR_BG = 'linear-gradient(180deg, #2E2A8C 0%, #1E1B4B 55%, #13113A 100%)';
const ACTIVE_BG = 'linear-gradient(90deg, rgba(165,180,252,.22), rgba(165,180,252,.06))';
const ACTIVE_BAR = 'inset 3px 0 0 #A5B4FC'; /* thin light bar on the left of the active row */

function NavItem({ item, active, mini, drawer, onClick, fit }) {
  const btn = (
    <Box
      component="button"
      type="button"
      onClick={onClick}
      aria-label={item.label}
      aria-current={active ? 'page' : undefined}
      sx={{
        all: 'unset', boxSizing: 'border-box', cursor: 'pointer', position: 'relative', width: '100%',
        display: 'flex', alignItems: 'center', gap: 1.5, px: mini ? 0 : 1.75, justifyContent: mini ? 'center' : 'flex-start',
        ...(fit ? { flex: '1 1 0', minHeight: 28, maxHeight: 52, py: 0, '@media (max-height: 780px)': { gap: 1.25, '& .nav-label': { fontSize: '14.5px !important' }, '& .nav-icon svg': { fontSize: '21px !important' } } } : { py: 0.5, minHeight: 46, '@media (max-height: 900px)': { minHeight: 42 }, '@media (max-height: 820px)': { minHeight: 40 }, '@media (max-height: 740px)': { minHeight: 34, '& .nav-label': { fontSize: '14px' } } }),
        '@media (max-width:899.95px)': { gap: 1.25, ...(fit ? {} : { minHeight: 42 }), '& .nav-label': { fontSize: '15px' }, '& .nav-icon svg': { fontSize: '22px' } },
        borderRadius: '10px', color: active ? '#fff' : 'rgba(255,255,255,.86)', transition: 'color .15s, background-color .15s',
        /* Active row: rounded, soft lavender fade with a thin bar on the left. Hover: the row lightens */
        background: active ? ACTIVE_BG : 'transparent', boxShadow: active && !mini ? ACTIVE_BAR : 'none',
        '&:hover': { bgcolor: active ? undefined : 'rgba(165,180,252,.1)', color: '#fff' },
        '&:focus-visible': { outline: '2px solid #C7D2FE', outlineOffset: 2 },
      }}
    >
      <Box className="nav-icon" sx={{ position: 'relative', display: 'grid', placeItems: 'center', color: active ? ACTIVE : item.color, transition: 'color .15s', '& svg': { fontSize: 24 } }}>{item.icon}{mini && item.badge ? <Box sx={{ ...DOT, position: 'absolute', top: -2, right: -3 }} /> : null}</Box>
      {!mini && (
        <Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex' }}>
          <Typography component="span" noWrap className="nav-label" sx={{ position: 'relative', fontSize: 15.5, fontWeight: active ? 600 : 400, maxWidth: '100%' }}>{item.label}</Typography>
        </Box>
      )}
      {!mini && item.badge ? <Box aria-label={`${item.badge} need attention`} sx={{ position: 'relative', textAlign: 'center', minWidth: 18, boxSizing: 'border-box', px: 0.6, borderRadius: 99, bgcolor: '#EF4444', color: '#fff', fontSize: 11, fontWeight: 600, lineHeight: '18px' }}>{item.badge}</Box> : null}
    </Box>
  );
  return mini ? <Tooltip title={item.label} placement="right" arrow>{btn}</Tooltip> : btn;
}

/* Parent category: icon + label + animated chevron. In icon-only mode it opens a small flyout list. */
function GroupHeader({ group, open, hasActive, mini, onClick, onPick, current }) {
  const [anchor, setAnchor] = useState(null);
  const Icon = group.icon;
  const color = '#fff';
  const btn = (
    <Box component="button" type="button" aria-expanded={mini ? undefined : open} aria-label={group.label}
      onClick={(e) => (mini ? setAnchor(e.currentTarget) : onClick())}
      sx={{ all: 'unset', boxSizing: 'border-box', cursor: 'pointer', width: '100%', display: 'flex', alignItems: 'center', gap: 1.5, px: mini ? 0 : 1.75, minHeight: 44, '@media (max-height: 900px)': { minHeight: 42 }, '@media (max-height: 820px)': { minHeight: 40 }, '@media (max-height: 740px)': { minHeight: 34 }, justifyContent: mini ? 'center' : 'flex-start',
        '@media (max-width:899.95px)': { minHeight: 42, gap: 1.25, fontSize: 15, '& .grp-label': { fontSize: '15px' }, '& .grp-icon svg': { width: 22, height: 22 } },
        borderRadius: '10px', color, background: hasActive && (mini || !open) ? ACTIVE_BG : 'transparent', boxShadow: hasActive && (mini || !open) && !mini ? ACTIVE_BAR : 'none', transition: 'color .15s, background-color .15s',
        '&:hover': { bgcolor: 'rgba(165,180,252,.1)', color: '#fff' }, '&:focus-visible': { outline: '2px solid #C7D2FE', outlineOffset: 2 } }}>
      <Box className="grp-icon" sx={{ display: 'grid', placeItems: 'center', flexShrink: 0, color: hasActive ? ACTIVE : group.color, transition: 'color .15s' }}><Icon size={23} strokeWidth={1.8} /></Box>
      {!open && group.items.some((it) => it.badge) ? <Box aria-label="needs attention" sx={mini ? { ...DOT, position: 'absolute', ml: 2.5, mt: -2 } : DOT} /> : null}
      {!mini && <Typography component="span" noWrap className="grp-label" sx={{ flexGrow: 1, fontSize: 15.5, fontWeight: hasActive ? 600 : 400 }}>{group.label}</Typography>}
      {!mini && <Box sx={{ display: 'grid', opacity: 1, transition: 'transform .25s ease', transform: open ? 'rotate(180deg)' : 'none' }}><ChevronDown size={17} /></Box>}
    </Box>
  );
  if (!mini) return btn;
  return (
    <>
      <Tooltip title={group.label} placement="right" arrow>{btn}</Tooltip>
      <Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)} anchorOrigin={{ vertical: 'top', horizontal: 'right' }} slotProps={{ paper: { sx: { ml: 1, minWidth: 190, bgcolor: '#1E1B4B', color: '#fff', border: '1px solid rgba(255,255,255,.12)' } } }}>
        <Typography sx={{ px: 2, py: .75, fontSize: 11.5, letterSpacing: '.06em', textTransform: 'uppercase', color: 'rgba(255,255,255,.9)' }}>{group.label}</Typography>
        {group.items.map((it) => (
          <MenuItem key={it.path} selected={current(it.path)} onClick={() => { setAnchor(null); onPick(it); }} sx={{ fontSize: 14, color: '#fff', '&.Mui-selected': { bgcolor: 'rgba(255,255,255,.22)' }, '&:hover': { bgcolor: 'rgba(255,255,255,.08)' } }}>{it.label}</MenuItem>
        ))}
      </Menu>
    </>
  );
}

/* Child row inside an open category */
function ChildItem({ item, active, onClick }) {
  return (
    <Box component="button" type="button" onClick={onClick} aria-current={active ? 'page' : undefined}
      sx={{ all: 'unset', boxSizing: 'border-box', cursor: 'pointer', width: '100%', display: 'flex', alignItems: 'center', gap: 1.25, pl: 2.5, pr: 1.5, minHeight: 38, '@media (max-height: 900px)': { minHeight: 36 }, '@media (max-height: 820px)': { minHeight: 34 }, '@media (max-height: 740px)': { minHeight: 30 }, borderRadius: '10px', '@media (max-width:899.95px)': { minHeight: 38, fontSize: 13.5 },
        color: '#fff', fontSize: 15, fontWeight: active ? 600 : 400, background: active ? ACTIVE_BG : 'transparent', boxShadow: active ? ACTIVE_BAR : 'none', transition: 'color .15s, background-color .15s',
        '&:hover': { color: active ? ACTIVE : '#fff', bgcolor: active ? undefined : 'rgba(165,180,252,.1)' }, '&:focus-visible': { outline: '2px solid #C7D2FE', outlineOffset: 2 } }}>
      <Box sx={{ width: 6, height: 6, borderRadius: '50%', flexShrink: 0, bgcolor: active ? ACTIVE : 'rgba(255,255,255,.8)' }} />
      <Typography component="span" noWrap className="nav-label" sx={{ fontSize: 'inherit', fontWeight: 'inherit', transition: 'transform .2s' }}>{item.label}</Typography>
      {item.badge ? <Box sx={{ ml: 'auto', px: 0.8, borderRadius: 99, bgcolor: '#EF4444', color: '#fff', fontSize: 11, fontWeight: 600, lineHeight: '18px' }}>{item.badge}</Box> : null}
    </Box>
  );
}

/* Default college emblem: round seal with an open book and a flame (used until the college uploads its own logo) */
function Emblem({ size = 54 }) {
  return (
    <Box component="svg" viewBox="0 0 64 64" role="img" aria-label="College emblem" sx={{ width: size, height: size, flexShrink: 0 }}>
      <circle cx="32" cy="32" r="31" fill="#fff" />
      <circle cx="32" cy="32" r="28" fill="#1E1B4B" stroke="#F43F5E" strokeWidth="2" />
      <circle cx="32" cy="32" r="22.5" fill="none" stroke="#F43F5E" strokeWidth=".8" strokeDasharray="1.6 2.2" />
      <path d="M32 14c3.2 3.6 4.6 6.4 4.6 8.8a4.6 4.6 0 0 1-9.2 0c0-1.4.6-2.4 1.6-3.6.2 1.2.8 2 1.6 2.4-.6-2.8-.2-5.2 1.4-7.6Z" fill="#F43F5E" />
      <path d="M32 29c-3.2-2.2-7.6-2.6-11-1.6v15c3.4-1 7.8-.6 11 1.6 3.2-2.2 7.6-2.6 11-1.6v-15c-3.4-1-7.8-.6-11 1.6Z" fill="#F8FAFF" />
      <path d="M32 29v15" stroke="#1E1B4B" strokeWidth="1.2" />
      <path d="M23 33.5c2-.5 4-.4 6 .5M23 37c2-.5 4-.4 6 .5M35 34c2-.9 4-1 6-.5M35 37.5c2-.9 4-1 6-.5" stroke="#A5B4FC" strokeWidth=".9" fill="none" strokeLinecap="round" />
    </Box>
  );
}

/* Line-art campus building shown above the platform footer */
function Campus() {
  const c = '#A5B4FC';
  return (
    <Box component="svg" viewBox="0 0 200 96" aria-hidden sx={{ width: '100%', maxWidth: 190, height: 'auto', opacity: .9 }}>
      <defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={c} stopOpacity=".55" /><stop offset="1" stopColor={c} stopOpacity=".08" /></linearGradient></defs>
      <g fill="url(#cg)" stroke={c} strokeWidth="1.3" strokeLinejoin="round">
        <rect x="8" y="52" width="46" height="40" rx="1" /><rect x="146" y="52" width="46" height="40" rx="1" />
        <rect x="64" y="40" width="72" height="52" rx="1" />
        <rect x="84" y="20" width="32" height="72" rx="1" />
        <path d="M80 20 L100 4 L120 20 Z" /><path d="M100 4 V-2" />
        <circle cx="100" cy="30" r="5" />
        <path d="M92 92 V74 a8 8 0 0 1 16 0 V92" />
      </g>
      <g stroke={c} strokeWidth="1.1" fill="none" opacity=".8">
        {[16, 28, 40].map((x) => <path key={x} d={`M${x} 62 v8 M${x + 152 - 16 + 8 - 8} 62 v8`} />)}
        {[72, 82, 118, 128].map((x) => <path key={x} d={`M${x} 52 v8 M${x} 68 v8`} />)}
        <path d="M4 92 H196" />
      </g>
    </Box>
  );
}

/* light / dark switch at the edge of the profile card */
function ModeToggle() {
  const { mode, toggle } = useColorMode();
  const dark = mode === 'dark';
  return (
    <Tooltip title={dark ? 'Switch to light mode' : 'Switch to dark mode'} placement="top">
      <IconButton onClick={toggle} aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        sx={{ width: 32, height: 32, flexShrink: 0, color: dark ? '#FCD34D' : '#fff', bgcolor: 'rgba(255,255,255,.08)', border: '1px solid rgba(255,255,255,.14)', transition: 'all .25s',
          '&:hover': { bgcolor: 'rgba(255,255,255,.16)', transform: 'rotate(-20deg)' } }}>
        {dark ? <LightModeOutlinedIcon sx={{ fontSize: 18 }} /> : <DarkModeOutlinedIcon sx={{ fontSize: 18 }} />}
      </IconButton>
    </Tooltip>
  );
}

/* Vertical layout of a grouped menu (College Admin): every parent row sits in an equal-sized cell that shares the free height of the
   menu area, and the row is centred in it, so the gaps between all parents are the same whether or not a section label is above one.
   A cell holding an open dropdown keeps its natural height and the other cells share what is left. Cells never shrink below their
   content, so nothing overlaps the footer; if the open dropdown is still too tall, only the menu area scrolls. A cell is capped
   (about 60px) so a very tall screen does not spread the rows too far apart. Plain list menus (fit) do not use cells. */
function MenuCell({ open, children }) {
  return <Box sx={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', flexShrink: 0, flexGrow: open ? 0 : 1, maxHeight: open ? 'none' : 60 }}>{children}</Box>;
}

function Sidebar({ mobileOpen, onClose, onLogout, portal, collapsed }) {
  const { mode: colorMode } = useColorMode();
  const navigate = useNavigate();
  const location = useLocation();
  // highlight the clicked item immediately; the page itself renders as a background transition
  const [pending, setPending] = useState(null);
  useEffect(() => { setPending(null); }, [location.pathname]);
  const { user, role } = useAuth();
  useStore(); // redraw when tickets, colleges or seats change
  const alerts = menuAlerts(user);
  const items = (portal?.items || []).filter((it) => !it.hidden).map((it, i) => ({ key: it.path, label: it.label, path: fullPath(portal, it), icon: it.icon, badge: alerts[it.path] || it.badge, color: ICON_COLORS[i % ICON_COLORS.length] }));
  const home = items[0]?.path;
  const cur = pending || location.pathname;
  /* College branding: the signed-in user's college (Super Admin has none and shows the AGNES platform brand) */
  const college = user?.college_id != null ? (db().colleges || []).find((c) => c.id === user.college_id) : null;
  const platform = brand('branding.logo_text', 'Agnes CRT & LMS');
  // Browser tab title: page · college · platform
  const activeItem = items.find((it) => location.pathname === it.path || (it.path !== home && location.pathname.startsWith(`${it.path}/`)));
  useEffect(() => { document.title = [activeItem?.label, college?.name, platform].filter(Boolean).join(' · '); }, [activeItem?.label, college?.name, platform]);
  /* Categories for this role: only items the user may see, empty categories dropped, leftovers under "More" */
  const groups = useMemo(() => {
    /* dropdown categories for the College Admin and the Student; everyone else keeps the plain list */
    if (!GROUPED.includes(role)) return items.map((it, i) => ({ id: it.path, flat: true, items: [it], color: ICON_COLORS[i % ICON_COLORS.length] }));
    const defs = PORTAL_GROUPS[role] || [];
    const used = new Set();
    const out = defs.map((g, gi) => {
      const its = g.paths.map((k) => items.find((it) => it.key === k)).filter(Boolean);
      its.forEach((it) => used.add(it.key));
      return { ...g, items: its, color: ICON_COLORS[gi % ICON_COLORS.length], id: g.label };
    }).filter((g) => g.items.length);
    const rest = items.filter((it) => !used.has(it.key));
    if (rest.length) out.push({ label: 'More', icon: LifeBuoy, items: rest, color: ICON_COLORS[out.length % ICON_COLORS.length], id: 'More' });
    return out;
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, portal, JSON.stringify(alerts)]);
  /* Section labels: every group goes under the first section that names it; leftovers join the last section */
  const sections = useMemo(() => {
    const defs = PORTAL_SECTIONS[role] || [];
    const keyOf = (g) => (g.flat && !GROUPED.includes(role) ? g.items[0].key : g.label);
    const out = defs.map(([label]) => ({ label, groups: [] }));
    groups.forEach((g) => {
      const k = keyOf(g);
      const at = defs.findIndex(([, keys]) => keys.includes(k));
      if (at >= 0) out[at].groups.push(g);
      else if (out.length) out[out.length - 1].groups.push(g);
      else out.push({ label: '', groups: [g] });
    });
    return out.filter((x) => x.groups.length);
  }, [groups, role]);
  const isActive = (p) => cur === p || (p !== home && cur.startsWith(p + '/')) || (p === '/dashboard' && cur === '/');

  /* Only one category is open at a time; the one holding the current page opens by itself */
  const activeGroup = groups.find((g) => !g.flat && g.items.some((it) => isActive(it.path)))?.id || null;
  /* accordion: one parent menu open at a time. Opening one closes the others; clicking the open one closes it. */
  const [openMenu, setOpenMenu] = useState(activeGroup);
  useEffect(() => { if (activeGroup) setOpenMenu(activeGroup); }, [activeGroup]);
  const toggleGroup = (id) => setOpenMenu((o) => (o === id ? null : id));
  const go = (item) => { if (item.path === location.pathname) { onClose?.(); return; } setPending(item.path); onClose?.(); startTransition(() => navigate(item.path)); };

  const fit = !GROUPED.includes(role); /* roles with a plain list get a menu that always fits the screen; grouped menus (College Admin, Student) have the same roomy rows and scroll if needed */
  const content = (drawer, mini) => (
    <Box sx={{ height: '100%', display: 'flex', flexDirection: 'column', color: '#fff', background: colorMode === 'dark' ? SIDEBAR_DARK : SIDEBAR_BG, borderRight: colorMode === 'dark' ? '1px solid #2A2760' : 'none' }}>
      {/* Brand: round logo with college name and tagline */}
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, px: mini ? 0 : 2.25, py: fit ? 1.5 : 2, flexShrink: 0, justifyContent: mini ? 'center' : 'flex-start', borderBottom: '1px solid rgba(255,255,255,.1)', '@media (max-width:899.95px)': { py: 1.25, gap: 1.25, '& .brand-title': { fontSize: '15px' }, '& .brand-tag': { fontSize: '12px' } } }}>
        {(() => {
          const sz = mini ? 40 : 56;
                    const tile = { width: sz, height: sz, borderRadius: '12px', flexShrink: 0, bgcolor: '#fff', display: 'grid', placeItems: 'center', overflow: 'hidden' };
          if (college?.logo_url) return <Box sx={tile}><Box component="img" src={college.logo_url} alt={`${college.name} logo`} sx={{ width: '82%', height: '82%', objectFit: 'contain' }} /></Box>;
          if (!college) return <Box sx={tile}><Box component="img" src="/images/agnes-logo.png" alt="Agnes CRT and LMS" sx={{ width: '78%', height: '78%', objectFit: 'contain' }} /></Box>;
          return <Emblem size={sz} />;
        })()}
        {!mini && (
          <Box sx={{ minWidth: 0 }}>
            <Typography className="brand-title" sx={{ fontSize: 17, fontWeight: 600, lineHeight: 1.25, color: '#fff' }}>{college?.name || platform}</Typography>
            <Typography noWrap className="brand-tag" sx={{ fontSize: 13, mt: 0.25, color: 'rgba(255,255,255,.72)' }}>{brand('branding.tagline', 'Learn • Practice • Excel')}</Typography>
          </Box>
        )}
      </Box>

      {/* Menu */}
      <Box className="side-scroll" sx={{ flexGrow: 1, minHeight: 0, overflowY: fit ? 'hidden' : 'auto', overflowX: 'hidden', overscrollBehavior: 'contain', px: mini ? 1 : 1.5, py: fit ? 0.75 : 0.5, display: 'flex', flexDirection: 'column', gap: fit ? 0.6 : 0, '@media (max-height: 900px)': { gap: fit ? 0.4 : 0 }, '@media (max-height: 820px)': { gap: fit ? 0.25 : 0 } }}>
        {sections.map((sec, si) => {
          const label = sec.label && (mini
            ? (si > 0 && <Box aria-hidden sx={{ height: '1px', bgcolor: 'rgba(255,255,255,.12)', mx: 1, my: 0.75, flexShrink: 0 }} />)
            : <Typography component="div" sx={{ flexShrink: 0, px: 1.75, pt: si === 0 ? 0.5 : 0.75, pb: 0.5, fontSize: 12, fontWeight: 600, letterSpacing: '.08em', textTransform: 'uppercase', color: 'rgba(255,255,255,.6)', '@media (max-height: 820px)': { pt: 0.25, pb: 0.25, fontSize: 11 }, '@media (max-height: 740px)': { display: 'none' } }}>{sec.label}</Typography>);
          return (
            <React.Fragment key={sec.label || si}>
              {fit && label}
              {sec.groups.map((g, gi) => {
                const open = !mini && !g.flat && openMenu === g.id;
                const body = g.flat ? <NavItem item={g.items[0]} active={isActive(g.items[0].path)} mini={mini} drawer={drawer} fit={fit} onClick={() => go(g.items[0])} /> : (
                  <Box sx={{ flexShrink: 0 }}>
                    <GroupHeader group={g} open={open} hasActive={g.items.some((it) => isActive(it.path))} mini={mini} current={isActive} onPick={go} onClick={() => toggleGroup(g.id)} />
                    <AnimatePresence initial={false}>
                      {open && (
                        <motion.div key="body" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: .22, ease: 'easeInOut' }} style={{ overflow: 'hidden' }}>
                          <Box sx={{ ml: 3.1, pl: .5, mt: .5, mb: 1, py: .75, display: 'flex', flexDirection: 'column', gap: 1, '@media (max-height: 900px)': { gap: .5, mb: .5, py: .5 }, '@media (max-height: 820px)': { gap: .25, mb: .25, py: .25 }, borderLeft: '1px solid rgba(255,255,255,.12)' }}>
                            {g.items.map((it) => <ChildItem key={it.path} item={it} active={isActive(it.path)} onClick={() => go(it)} />)}
                          </Box>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </Box>);
                return fit ? <React.Fragment key={g.id}>{body}</React.Fragment> : <MenuCell key={g.id} open={open}>{gi === 0 && label}{body}</MenuCell>;
              })}
            </React.Fragment>
          );
        })}
      </Box>

      {/* Campus artwork (tall screens only) */}
      {!mini && <Box sx={{ textAlign: 'center', px: 2, display: 'none', '@media (min-height: 900px)': { display: 'block' } }}><Campus /></Box>}

      {/* Footer: platform name and version with the light / dark switch */}
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: mini ? 'center' : 'space-between', gap: 1, px: mini ? 0 : 1.75, py: 1, minHeight: 56, flexShrink: 0, m: mini ? 0.75 : 1.5, mt: 0.5, borderRadius: '12px', border: mini ? 'none' : '1px solid rgba(255,255,255,.12)', bgcolor: mini ? 'transparent' : 'rgba(255,255,255,.08)' }}>
        {!mini && (
          <Box sx={{ minWidth: 0 }}>
            <Typography noWrap sx={{ fontSize: 13.5, fontWeight: 600, lineHeight: 1.35 }}>Agnes IT Solutions</Typography>
            <Typography noWrap sx={{ fontSize: 12.5, color: 'rgba(255,255,255,.75)', lineHeight: 1.35 }}>Platform v1.0</Typography>
          </Box>
        )}
        <ModeToggle />
      </Box>
    </Box>
  );

  const width = collapsed ? SIDEBAR_MINI : SIDEBAR_WIDTH;
  return (
    <Box component="nav" aria-label="Main menu" sx={{ width: { md: width }, flexShrink: { md: 0 } }}>
      <Drawer variant="temporary" open={mobileOpen} onClose={onClose} ModalProps={{ keepMounted: true }}
        sx={{ display: { xs: 'block', md: 'none' }, '& .MuiDrawer-paper': { width: 'min(80vw, 256px)', border: 'none' } }}>
        {content('mobile', false)}
      </Drawer>
      <Drawer variant="permanent" open
        sx={{ display: { xs: 'none', md: 'block' }, '& .MuiDrawer-paper': { width, border: 'none', overflowX: 'hidden', transition: 'width .2s cubic-bezier(.4,0,.2,1)', willChange: 'width', contain: 'layout paint' } }}>
        {content('desktop', collapsed)}
      </Drawer>
    </Box>
  );
}

export default memo(Sidebar);
