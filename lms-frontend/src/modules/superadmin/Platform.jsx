import React, { useState } from 'react';
import { Box, Button, Grid2 as Grid, MenuItem, Paper, Select, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography } from '@mui/material';
import SettingsIcon from '@mui/icons-material/Settings';
import BackupIcon from '@mui/icons-material/Backup';
import AdminPanelSettingsIcon from '@mui/icons-material/AdminPanelSettings';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import { PageHeader, Section, StatusChip } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import useStore from '../../ui/useStore';
import { confirm, notify, run } from '../../ui/feedback';
import { LIVE, audit, db, persist, resetDb, rows } from '../../demo/db';
import EmailSettings from './EmailSettings';
import { canRestore, createBackup, restoreBackup, savePlatformSetting } from '../../demo/lms';
import { ROLES, buildRbac } from '../../demo/rbac';
import { useAuth } from '../../auth/AuthContext';

/* Module 20: platform settings, security and backups */
/* Only the settings the app really uses, in plain words. The others stay in the database untouched. */
const SETTINGS = [
  ['Name shown in the app', [['branding.logo_text', 'Platform name', 'Shown in the side menu and browser tab'], ['branding.tagline', 'Tagline', 'The short line under the name']]],
  ['Sign-in safety', [['security.password_min_length', 'Shortest password allowed', 'Characters, from 8 to 64', 'number'], ['security.login_attempts_before_lock', 'Wrong tries before a student is locked', 'From 3 to 10; the lock lasts 15 minutes', 'number']]],
  ['Seats', [['licenses.release_on_deactivate', 'A deactivated user frees their seat', 'Yes: you can add someone else in their place', 'yesno']]],
  ['AI practice and assistant', [['ai.enabled', 'AI features', 'Question drafts, interview practice and the assistant', 'yesno'], ['ai.default_daily_limit', 'AI requests per person per day', 'From 0 to 500', 'number'], ['ai.share_student_data', 'AI may use a student’s own marks', 'Gives more personal advice', 'yesno']]],
];

export function PlatformSettings() {
  useStore();
  const [vals, setVals] = useState({});
  const byKey = Object.fromEntries(db().platform_settings.map((s) => [s.key, s]));
  return (
    <Box>
      <PageHeader icon={<SettingsIcon />} title="Platform Settings" subtitle="Settings for the whole LMS and CRT platform" quote="Your learning. Our priority." art="shield" />
      <Grid container spacing={2}>
        {LIVE && <Grid size={12}><EmailSettings /></Grid>}
        {SETTINGS.map(([title, list]) => (
          <Grid key={title} size={{ xs: 12, md: 6 }}>
            <Section title={title}>
              {list.filter(([k]) => byKey[k]).map(([key, label, help, type]) => {
                const s = byKey[key]; const v = vals[s.id] ?? String(s.value);
                return (
                  <Box key={key} display="flex" alignItems="center" gap={1.5} flexWrap="wrap" py={1} borderBottom="1px solid" borderColor="divider">
                    <Box flex="1 1 220px"><Typography variant="body2" fontWeight={500}>{label}</Typography><Typography variant="caption" color="text.secondary">{help}</Typography></Box>
                    <TextField size="small" select={type === 'yesno'} value={v} onChange={(e) => setVals({ ...vals, [s.id]: type === 'number' ? e.target.value.replace(/\D/g, '').slice(0, 3) : e.target.value })} sx={{ width: 200 }} slotProps={{ htmlInput: { 'aria-label': label, inputMode: type === 'number' ? 'numeric' : undefined } }}>
                      {type === 'yesno' ? [<MenuItem key="t" value="true">Yes</MenuItem>, <MenuItem key="f" value="false">No</MenuItem>] : null}
                    </TextField>
                    <Button size="small" disabled={vals[s.id] == null || vals[s.id] === String(s.value)} onClick={async () => {
                      if (!await confirm({ title: 'Save this setting?', text: label, ok: 'Save' })) return;
                      await run(() => savePlatformSetting(s.id, vals[s.id]), 'Setting saved'); setVals({ ...vals, [s.id]: undefined });
                    }}>Save</Button>
                  </Box>
                );
              })}
            </Section>
          </Grid>
        ))}
        <Grid size={12}>
          <Section title="Backups" icon={<BackupIcon />} action={<Box display="flex" gap={1}>
            <Button variant="contained" onClick={async () => { if (await confirm({ title: 'Create a backup now?', ok: 'Create backup' })) await run(createBackup, (b) => `Backup ${b.file} created`); }}>Create backup</Button>
            {!LIVE && <Button color="error" startIcon={<RestartAltIcon />} onClick={async () => { if (await confirm({ title: 'Reset all demo data?', text: 'Every change in this browser is replaced with fresh demo data.', ok: 'Reset', danger: true })) { resetDb(); notify('Demo data reset'); } }}>Reset demo data</Button>}
          </Box>}>
            <Box className="tbl-box" sx={{ overflowX: 'auto' }}><Table size="small" sx={{ minWidth: 520 }}>
              <TableHead><TableRow>{['File', 'Size', 'Type', 'Created', 'Status', ''].map((h) => <TableCell key={h} sx={{ fontWeight: 600, color: 'text.secondary' }}>{h}</TableCell>)}</TableRow></TableHead>
              <TableBody>{db().backups.map((b) => <TableRow key={b.id}><TableCell>{b.file}</TableCell><TableCell>{b.size_mb} MB</TableCell><TableCell>{b.type}</TableCell><TableCell>{b.created_at}</TableCell><TableCell><StatusChip status={b.status} /></TableCell>
                <TableCell align="right">{canRestore(b) ? <Button size="small" onClick={async () => { if (await confirm({ title: `Restore ${b.file}?`, text: 'All current data is replaced with this backup. Changes made after it are lost.', ok: 'Restore', danger: true })) await run(() => restoreBackup(b.id), 'Backup restored'); }}>Restore</Button> : <Typography variant="caption" color="text.disabled" title="This backup cannot be restored from here">No copy</Typography>}</TableCell></TableRow>)}</TableBody>
            </Table></Box>
          </Section>
        </Grid>
      </Grid>
    </Box>
  );
}

/* The permission matrix stored as data and editable here */
export function RbacMatrix() {
  useStore();
  const m = db().rbac;
  const change = async (cap, role, lvl) => {
    if (!await confirm({ title: 'Change permission?', text: `${m[cap].label} for ${ROLES.find((r) => r.code === role).name}: ${m[cap].levels[role]} → ${lvl}`, ok: 'Change' })) return;
    m[cap].levels[role] = lvl; audit('rbac.update', `${cap}:${role}=${lvl}`); persist(); notify('Permission updated');
  };
  const LEVEL = { F: 'Full', S: 'Scoped', R: 'Read', '-': 'None' };
  return (
    <Box>
      <PageHeader icon={<AdminPanelSettingsIcon />} title="Roles & Permissions" subtitle="F = full · S = scoped (own college, batch or records) · R = read only · – = no access. The Super Admin column is locked." quote="The right access for every role." art="shield"
        actions={<Button startIcon={<RestartAltIcon />} onClick={async () => { if (await confirm({ title: 'Restore the default matrix?', text: 'Every role goes back to the standard access levels.', ok: 'Restore', danger: true })) { db().rbac = buildRbac(); audit('rbac.reset', 'defaults'); persist(); notify('Defaults restored'); } }}>Restore defaults</Button>} />
      <Paper sx={{ p: 2.5, overflowX: 'auto' }}>
        <Table size="small">
          <TableHead><TableRow><TableCell sx={{ fontWeight: 600 }}>Capability</TableCell>{ROLES.map((r) => <TableCell key={r.code} align="center" sx={{ fontWeight: 600 }}>{r.name}<Typography variant="caption" display="block" color="text.secondary">{r.scope}</Typography></TableCell>)}</TableRow></TableHead>
          <TableBody>
            {Object.entries(m).map(([cap, row]) => (
              <TableRow key={cap} hover>
                <TableCell><Typography variant="body2" fontWeight={500}>{row.label}</Typography></TableCell>
                {ROLES.map((r) => (
                  <TableCell key={r.code} align="center">
                    <Select size="small" disabled={r.code === 'super_admin'} value={row.levels[r.code]} onChange={(e) => change(cap, r.code, e.target.value)} sx={{ minWidth: 96, fontWeight: 600, color: { F: 'success.main', S: 'primary.main', R: 'warning.main', '-': 'text.disabled' }[row.levels[r.code]] }}>
                      {Object.entries(LEVEL).map(([k, l]) => <MenuItem key={k} value={k}>{k} · {l}</MenuItem>)}
                    </Select>
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Paper>
    </Box>
  );
}

/* 'users.create.student' → 'Users create student', 'class_sessions#4' → 'Class sessions #4' */
const words = (v) => { const t = String(v || '').replace(/#/, ' #').replace(/[._:]+/g, ' ').trim(); return t.charAt(0).toUpperCase() + t.slice(1); };

/* Audit logs: platform-wide for Super Admin, own college for College Admin */
export function AuditLogs() {
  useStore();
  const { role } = useAuth();
  const list = role === 'super_admin' ? db().audit : rows('audit');
  return (
    <Box>
      <PageHeader icon={<ReceiptLongIcon />} title="Audit Logs" subtitle="Who did what, when and to which record. Passwords and secrets are never written here." quote="Verify. Trust. Validate." art="shield" />
      <DataTable exportName="audit_logs" rows={list} dense
        filters={[{ key: 'kind', label: 'Action type', options: [...new Set(list.map((a) => a.action.split('.')[0]))].map((v) => ({ value: v, label: words(v) })), value: (a) => a.action.split('.')[0] }]}
        columns={[{ key: 'at', label: 'When' }, { key: 'actor', label: 'Actor' }, ...(role === 'super_admin' ? [{ key: 'college_id', label: 'College', value: (a) => (a.college_id ? db().colleges.find((c) => c.id === a.college_id)?.code : 'Platform') }] : []),
          { key: 'action', label: 'Action', value: (a) => words(a.action) }, { key: 'target', label: 'Record', value: (a) => words(a.target) }, { key: 'ip', label: 'IP address' }]} />
    </Box>
  );
}
