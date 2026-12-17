import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Box, Button, Grid2 as Grid, Paper, Step, StepLabel, Stepper, TextField, Typography } from '@mui/material';
import AddBusinessIcon from '@mui/icons-material/AddBusiness';
import { PageHeader } from '../../ui/kit';
import { confirm, run } from '../../ui/feedback';
import { today } from '../../demo/db';
import Swal from 'sweetalert2';
import { FEATURES, FEATURE_LABEL, MAX_SEATS, addDuration, fmtDate, onboardCollege, onboardingProblems } from '../../demo/lms';
import { Checkbox, FormControlLabel } from '@mui/material';

const STEPS = ['College details', 'Seats & duration', 'Review & confirm'];
const SEATS = [['max_students', 'How many students?'], ['max_faculty', 'How many faculty?'], ['max_admins', 'How many college admins?']];
/* digits only, so a number box cannot take "-", "e" or decimals */
const digits = (v, len) => v.replace(/\D/g, '').slice(0, len);

export default function Onboarding() {
  const navigate = useNavigate();
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [f, setF] = useState({ name: '', code: '', location: '', email: '', phone: '', admin_name: '', admin_email: '', address: '', contact_person: '', logo_url: '', features: Object.fromEntries(FEATURES.map((x) => [x, true])), starts_at: today(), years: '1', months: '0', max_students: '', max_faculty: '', max_admins: '' });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const num = (k, len) => (e) => setF({ ...f, [k]: digits(e.target.value, len) });
  const ends = f.starts_at && (Number(f.years) || Number(f.months)) && Number(f.months || 0) <= 11 && Number(f.years || 0) <= 20 ? addDuration(f.starts_at, f.years, f.months) : '';
  const howLong = [Number(f.years) ? `${f.years} year${Number(f.years) > 1 ? 's' : ''}` : '', Number(f.months) ? `${f.months} month${Number(f.months) > 1 ? 's' : ''}` : ''].filter(Boolean).join(' ') || '—';

  const next = () => {
    setError('');
    /* the same rules the data layer enforces, checked at every step so mistakes are fixed before the wizard moves on */
    const bad = onboardingProblems(f, step); if (bad.length) return setError(bad[0]);
    setStep(step + 1);
  };
  const finish = async () => {
    const bad = onboardingProblems(f); if (bad.length) { setError(bad[0]); return; }
    if (!await confirm({ title: `Onboard ${f.name}?`, text: `Creates the college with ${f.max_students} students, ${f.max_faculty} faculty and ${f.max_admins} admins for ${howLong} (starts on ${fmtDate(f.starts_at)}, ends on ${fmtDate(ends)}), and invites ${f.admin_email} as the first College Admin.`, ok: 'Create college' })) return;
    const c = await run(() => onboardCollege({ ...f, code: f.code.toUpperCase() }), 'College onboarded');
    if (!c) return;
    const link = `${window.location.origin}/c/${c.code}`;
    const text = `College: ${c.name}\nSign-in page: ${link}\nCollege Admin email: ${f.admin_email.trim()}`;
    const r = await Swal.fire({ icon: 'success', title: 'College created', confirmButtonText: 'Done', showDenyButton: true, denyButtonText: 'Copy details',
      html: `<div style="text-align:left;font-size:14px;line-height:1.9"><b>College:</b> ${c.name}<br><b>Sign-in page:</b> ${link}<br><b>College Admin email:</b> ${f.admin_email.trim()}<br><span style="color:#64748B;font-size:12.5px">The College Admin sets a password with the emailed link, or with "Forgot password" on the sign-in page.</span></div>` });
    if (r.isDenied) { try { await navigator.clipboard.writeText(text); } catch { /* clipboard blocked */ } }
    navigate('/super/colleges');
  };

  return (
    <Box>
      <PageHeader icon={<AddBusinessIcon />} title="College Onboarding" subtitle="Add a new college, its seats and how long it gets access" quote="Welcome aboard!" art="building" />
      <Paper sx={{ p: { xs: 2, md: 4 } }}>
        <Stepper activeStep={step} alternativeLabel sx={{ mb: 4 }}>{STEPS.map((s) => <Step key={s}><StepLabel>{s}</StepLabel></Step>)}</Stepper>
        {step === 0 && (
          <Grid container spacing={2}>
            <Grid size={12}><Typography variant="subtitle1">College information</Typography></Grid>
            <Grid size={{ xs: 12, md: 8 }}><TextField fullWidth size="small" required label="College name" value={f.name} onChange={set('name')} /></Grid>
            <Grid size={{ xs: 12, md: 4 }}><TextField fullWidth size="small" required label="College code" helperText="3–10 letters/digits, unique" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} /></Grid>
            <Grid size={{ xs: 12, md: 4 }}><TextField fullWidth size="small" required label="Location" value={f.location} onChange={set('location')} /></Grid>
            <Grid size={{ xs: 12, md: 4 }}><TextField fullWidth size="small" required type="email" label="Official email" value={f.email} onChange={set('email')} /></Grid>
            <Grid size={{ xs: 12, md: 4 }}><TextField fullWidth size="small" label="Phone" value={f.phone} onChange={set('phone')} slotProps={{ htmlInput: { inputMode: 'tel', maxLength: 16 } }} helperText="10-digit mobile number" /></Grid>
            <Grid size={{ xs: 12, md: 8 }}><TextField fullWidth size="small" label="Address" value={f.address} onChange={set('address')} /></Grid>
            <Grid size={{ xs: 12, md: 4 }}><TextField fullWidth size="small" label="Contact person (principal / TPO)" value={f.contact_person} onChange={set('contact_person')} /></Grid>
            <Grid size={12}><TextField fullWidth size="small" label="Logo URL (optional)" value={f.logo_url} onChange={set('logo_url')} helperText="Shown on certificates and the college portal" /></Grid>
            <Grid size={12}><Typography variant="subtitle1" mt={1}>First College Admin</Typography></Grid>
            <Grid size={{ xs: 12, md: 6 }}><TextField fullWidth size="small" required label="Full name" value={f.admin_name} onChange={set('admin_name')} /></Grid>
            <Grid size={{ xs: 12, md: 6 }}><TextField fullWidth size="small" required type="email" label="Email (invite is sent here)" value={f.admin_email} onChange={set('admin_email')} /></Grid>
          </Grid>
        )}
        {step === 1 && (
          <Grid container spacing={2}>
            <Grid size={12}><Typography variant="subtitle1">Seats</Typography></Grid>
            {SEATS.map(([k, l]) => (
              <Grid key={k} size={{ xs: 12, md: 4 }}><TextField fullWidth size="small" required label={l} value={f[k]} onChange={num(k, 6)} helperText={`A number from 1 to ${MAX_SEATS.toLocaleString('en-IN')}`} slotProps={{ htmlInput: { inputMode: 'numeric' } }} /></Grid>
            ))}
            <Grid size={12}><Typography variant="subtitle1" mt={1}>How long do they want access?</Typography></Grid>
            <Grid size={{ xs: 12, md: 4 }}><TextField fullWidth size="small" type="date" label="Starts on" value={f.starts_at} onChange={set('starts_at')} slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: today() } }} helperText="Today or a later date" /></Grid>
            <Grid size={{ xs: 6, md: 4 }}><TextField fullWidth size="small" label="Years" value={f.years} onChange={num('years', 2)} helperText="0 to 20" slotProps={{ htmlInput: { inputMode: 'numeric' } }} /></Grid>
            <Grid size={{ xs: 6, md: 4 }}><TextField fullWidth size="small" label="Months" value={f.months} onChange={num('months', 2)} helperText="0 to 11" slotProps={{ htmlInput: { inputMode: 'numeric' } }} /></Grid>
            {ends && <Grid size={12}><Alert severity="info">Access for <b>{howLong}</b> · starts on <b>{fmtDate(f.starts_at)}</b> · ends on <b>{fmtDate(ends)}</b></Alert></Grid>}
            <Grid size={12}><Typography variant="subtitle2">Enabled features</Typography>
              {FEATURES.map((x) => <FormControlLabel key={x} label={FEATURE_LABEL[x]} control={<Checkbox checked={f.features[x]} onChange={(e) => setF({ ...f, features: { ...f.features, [x]: e.target.checked } })} />} />)}</Grid>
          </Grid>
        )}
        {step === 2 && (
          <Box>
            {[['College', `${f.name} (${f.code})`], ['Location', f.location], ['Email', f.email], ['First admin', `${f.admin_name} · ${f.admin_email}`], ['Seats', `${f.max_students} students · ${f.max_faculty} faculty · ${f.max_admins} admins`], ['Duration', howLong], ['Access', `Starts on ${fmtDate(f.starts_at)} · ends on ${fmtDate(ends)}`], ['Address', f.address || '—'], ['Contact', f.contact_person || '—'], ['Features', FEATURES.filter((x) => f.features[x]).map((x) => FEATURE_LABEL[x]).join(', ')]].map(([k, v]) => (
              <Box key={k} display="flex" gap={2} py={1} borderBottom="1px solid" borderColor="divider"><Typography sx={{ width: 140 }} color="text.secondary" variant="body2">{k}</Typography><Typography variant="body2" fontWeight={500}>{v}</Typography></Box>
            ))}
          </Box>
        )}
        {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        <Box display="flex" justifyContent="space-between" mt={4}>
          <Button onClick={() => (step ? setStep(step - 1) : navigate('/super/colleges'))}>{step ? 'Back' : 'Cancel'}</Button>
          {step < 2 ? <Button variant="contained" onClick={next}>Next</Button> : <Button variant="contained" onClick={finish}>Create college</Button>}
        </Box>
      </Paper>
    </Box>
  );
}
