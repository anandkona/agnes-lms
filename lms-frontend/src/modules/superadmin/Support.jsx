import React, { useRef, useState } from 'react';
import { useTabParam } from '../../ui/useTabParam';
import { Box, Button, Chip, CircularProgress, Grid2 as Grid, Paper, Tab, Tabs, TextField, Typography } from '@mui/material';
import SupportAgentIcon from '@mui/icons-material/SupportAgent';
import AddIcon from '@mui/icons-material/Add';
import CampaignIcon from '@mui/icons-material/Campaign';
import { Empty, PageHeader, Section, StatusChip } from '../../ui/kit';
import DataTable from '../../ui/DataTable';
import FormDialog from '../../ui/FormDialog';
import useStore from '../../ui/useStore';
import { confirm, notify, run } from '../../ui/feedback';
import { db, rows } from '../../demo/db';
import { platformAnnounce, raiseTicket, replyTicket } from '../../demo/lms';
import { useAuth } from '../../auth/AuthContext';

/* Reply box under a ticket. "Send reply" keeps the ticket open; "Reply & resolve" (Super Admin) sends and closes it.
   Both need a message, show a spinner while saving and ignore a second click. The text stays if saving fails. */
function ReplyBox({ ticket, canResolve }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(null); // 'send' | 'resolve' | null
  const lock = useRef(false);
  const empty = !text.trim();
  const go = async (resolve) => {
    if (lock.current || empty) return;
    if (resolve && !await confirm({ title: 'Reply and resolve this ticket?', text: 'Your reply is sent and the ticket is marked Resolved.', ok: 'Reply & resolve' })) return;
    lock.current = true; setBusy(resolve ? 'resolve' : 'send');
    const done = await run(() => replyTicket(ticket.id, text, resolve), resolve ? 'Reply sent · ticket resolved' : 'Reply sent');
    lock.current = false; setBusy(null);
    if (done) setText('');
  };
  const spin = <CircularProgress size={16} color="inherit" />;
  const showResolve = canResolve && ticket.status === 'open';
  return (
    <Box sx={{ mt: 2, pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
      <TextField fullWidth multiline minRows={3} placeholder="Write a reply…" value={text} disabled={Boolean(busy)} onChange={(e) => setText(e.target.value)} slotProps={{ htmlInput: { 'aria-label': 'Reply message', maxLength: 2000 } }} />
      <Box display="flex" alignItems="center" justifyContent="space-between" gap={1.5} flexWrap="wrap" mt={1.5}>
        <Typography variant="caption" color="text.secondary" sx={{ flex: '1 1 240px', lineHeight: 1.5 }}>
          {showResolve ? <><b>Send reply</b> keeps the ticket open. <b>Reply &amp; resolve</b> sends your message and closes the ticket.</>
            : ticket.status === 'resolved' ? 'This ticket is resolved. Sending a reply will reopen it.' : 'Your reply is sent to the other side and the ticket stays open.'}
        </Typography>
        <Box display="flex" gap={1} flexWrap="wrap" sx={{ width: { xs: '100%', sm: 'auto' }, '& .MuiButton-root': { flex: { xs: '1 1 auto', sm: 'none' } } }}>
          <Button variant={showResolve ? 'outlined' : 'contained'} disabled={empty || Boolean(busy)} onClick={() => go(false)} startIcon={busy === 'send' ? spin : null}>{busy === 'send' ? 'Sending…' : 'Send reply'}</Button>
          {showResolve && <Button variant="contained" disabled={empty || Boolean(busy)} onClick={() => go(true)} startIcon={busy === 'resolve' ? spin : null}>{busy === 'resolve' ? 'Resolving…' : 'Reply & resolve'}</Button>}
        </Box>
      </Box>
    </Box>
  );
}

/* Module 1: support between colleges and Agnes IT Solutions, plus platform announcements */
export default function Support() {
  useStore();
  const { role } = useAuth();
  const isSuper = role === 'super_admin';
  const [tab, setTab] = useTabParam('open');
  const [sel, setSel] = useState(null);
  const [raise, setRaise] = useState(false);
  const [ann, setAnn] = useState({ title: '', body: '' });
  const all = isSuper ? db().tickets : rows('tickets');
  const list = tab === 'announcements' ? [] : all.filter((t) => t.status === tab);
  const cur = all.find((t) => t.id === sel);
  const cname = (id) => db().colleges.find((c) => c.id === id)?.name;

  return (
    <Box>
      <PageHeader icon={<SupportAgentIcon />} title={isSuper ? 'Support & Announcements' : 'Help & Support'} subtitle={isSuper ? 'Tickets from colleges and announcements to every college' : 'Raise a request with Agnes IT Solutions (licences, technical issues, billing)'}
        quote="Here to help, every day." art="chat" actions={!isSuper && <Button variant="contained" startIcon={<AddIcon />} onClick={() => setRaise(true)}>Raise ticket</Button>} />
      <Paper sx={{ mb: 2, px: 1 }}><Tabs value={tab} onChange={(e, v) => { setTab(v); setSel(null); }}>
        <Tab value="open" label={`Open (${all.filter((t) => t.status === 'open').length})`} /><Tab value="resolved" label={`Resolved (${all.filter((t) => t.status === 'resolved').length})`} />{isSuper && <Tab value="announcements" label="Platform announcements" />}</Tabs></Paper>
      {tab === 'announcements' ? (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 5 }}><Section title="Announce to all colleges" icon={<CampaignIcon />}>
            <Box display="grid" gap={2}>
              <TextField size="small" label="Title" value={ann.title} onChange={(e) => setAnn({ ...ann, title: e.target.value })} />
              <TextField multiline minRows={4} label="Message" value={ann.body} onChange={(e) => setAnn({ ...ann, body: e.target.value })} />
              <Button variant="contained" onClick={async () => { if (!await confirm({ title: 'Send to every active college?', text: 'College Admins get it as a notification.', ok: 'Send' })) return; if (await run(() => platformAnnounce(ann.title, ann.body), 'Announcement sent')) setAnn({ title: '', body: '' }); }}>Send announcement</Button>
            </Box></Section></Grid>
          <Grid size={{ xs: 12, md: 7 }}><DataTable title="Sent" rows={db().platform_announcements} columns={[{ key: 'sent_at', label: 'Sent' }, { key: 'title', label: 'Title' }, { key: 'body', label: 'Message', wrap: true }, { key: 'sent_by', label: 'By' }]} /></Grid>
        </Grid>
      ) : (
        <Grid container spacing={2}>
          <Grid size={{ xs: 12, md: 5 }}>
            <Paper sx={{ p: 1 }}>
              {list.length ? list.map((t) => (
                <Box key={t.id} onClick={() => setSel(t.id)} sx={{ p: 1.5, borderRadius: 2, cursor: 'pointer', bgcolor: t.id === sel ? 'rgba(99,102,241,.12)' : 'transparent', '&:hover': { bgcolor: 'action.hover' } }}>
                  <Box display="flex" justifyContent="space-between" gap={1}><Typography fontWeight={600}>{t.subject}</Typography>{t.category !== 'Licence' && t.priority && <Chip size="small" label={t.priority} color={{ high: 'error', medium: 'warning', low: 'default' }[t.priority]} />}</Box>
                  <Typography variant="caption" color="text.secondary">#{t.id} · {isSuper ? `${cname(t.college_id)} · ` : ''}{t.category} · {t.created_at}</Typography>
                </Box>)) : <Empty text="No tickets here." art="chat" />}
            </Paper>
          </Grid>
          <Grid size={{ xs: 12, md: 7 }}>
            {cur ? (
              <Section title={cur.subject} action={<StatusChip status={cur.status} />}>
                {cur.messages.map((m, i) => (
                  <Box key={i} sx={{ mb: 1.5, p: 1.5, borderRadius: 2, bgcolor: m.by === 'Agnes Support' ? 'rgba(99,102,241,.12)' : 'action.hover', ml: m.by === 'Agnes Support' ? 4 : 0, mr: m.by === 'Agnes Support' ? 0 : 4 }}>
                    <Typography variant="caption" fontWeight={600}>{m.by} · {m.at}</Typography><Typography variant="body2" whiteSpace="pre-wrap">{m.text}</Typography>
                  </Box>))}
                <ReplyBox key={cur.id} ticket={cur} canResolve={isSuper} />
              </Section>
            ) : <Paper><Empty text="Pick a ticket to see the conversation." art="chat" /></Paper>}
          </Grid>
        </Grid>
      )}
      <FormDialog open={raise} title="Raise a ticket" initial={{ category: 'Technical', priority: 'medium' }} onClose={() => setRaise(false)} submitLabel="Submit ticket"
        fields={[{ name: 'subject', label: 'Subject', required: true }, { name: 'category', label: 'Category', type: 'select', options: ['Technical', 'Licence', 'Billing', 'Training content', 'Other'], half: true }, { name: 'priority', label: 'Priority', type: 'select', options: ['low', 'medium', 'high'], half: true }, { name: 'message', label: 'Describe the issue', type: 'textarea', required: true }]}
        onSubmit={async (f) => { await raiseTicket(f); notify('Ticket raised'); setRaise(false); }} />
    </Box>
  );
}
