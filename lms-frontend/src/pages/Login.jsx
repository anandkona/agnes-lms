/* Sign-in page: full violet background with a particle constellation; brand message on the left,
   compact sign-in card on the right. */
import React, { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { LIVE, db } from '../demo/db';
import { Box, Button, Checkbox, Chip, CircularProgress, FormControlLabel, IconButton, InputAdornment, Link, TextField, Typography } from '@mui/material';
import MailOutlineIcon from '@mui/icons-material/MailOutline';
import BadgeOutlinedIcon from '@mui/icons-material/BadgeOutlined';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { motion } from 'framer-motion';
import Swal from 'sweetalert2';
import { ROLE_HOME, ROLE_LABELS, useAuth } from '../auth/AuthContext';
import { getCsrf, initCsrf } from '../services/api';
import { requestPasswordReset } from '../demo/lms';
import { ease } from '../ui/motion';
import ParticlesBg from '../ui/ParticlesBg';
import { snack } from '../ui/snackbar';
import { isEmail } from '../ui/validation';
import { COLORS } from '../theme/theme';

/* Demo accounts: the same emails as database/seed_users_pgsql.php */
const DEMO = [['student', '22AG1A0501'], ['faculty', 'faculty@agnes.edu'], ['hod', 'hod@agnes.edu'], ['college_admin', 'collegeadmin@agnes.edu'], ['super_admin', 'superadmin@agnes.com']];
/* one-tap test-account buttons fill in the e-mail only; the password is typed by hand on a deployed site (never stored in the build) */
const SHOW_TEST_ACCOUNTS = import.meta.env.VITE_HIDE_TEST_ACCOUNTS !== 'true'; // shown for testing; set VITE_HIDE_TEST_ACCOUNTS=true on the host to hide them before going live
const TEST_PASSWORD = import.meta.env.DEV ? (LIVE ? 'Admin@123' : 'demo1234') : ''; // never present in a production build
const POINTS = ['CRT tracks, courses and practice tests', 'Proctored exams with instant results', 'Readiness scores and QR certificates'];

export default function Login() {
  const navigate = useNavigate();
  const { login, logout } = useAuth();
  /* College portal entry (/c/CODE): shows the college and only lets that college's users in */
  const { code } = useParams();
  const location = useLocation();
  const college = code ? (db().colleges || []).find((c) => c.code.toUpperCase() === code.toUpperCase()) : null;
  const [email, setEmail] = useState(() => location.state?.loginId || localStorage.getItem('agnes-remember-email') || ''); // staff type their e-mail, students their roll number
  const [collegeCode, setCollegeCode] = useState('');
  const [askCode, setAskCode] = useState(false);
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(() => Boolean(localStorage.getItem('agnes-remember-email')));
  const [show, setShow] = useState(false);
  const [caps, setCaps] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const signInRef = useRef(null);
  useEffect(() => { if (LIVE && !getCsrf()) initCsrf(); }, []); // fetch the CSRF token now so Sign in does not wait for it

  const signIn = async (em = email, pw = password) => {
    em = String(em).trim();
    if (!em) return setError('Enter your email address or roll number');
    const asStudent = !em.includes('@'); // anything with @ is an e-mail address, anything else a roll number
    if (!asStudent && !isEmail(em)) return setError('Enter a valid email address (like name@college.edu)');
    if (!pw) return setError('Enter your password');
    setError(''); setBusy(true);
    try {
      const u = await login(em, pw, { student: asStudent, collegeCode: code || collegeCode });
      if (college && u.user_type !== 'super_admin' && u.college_id !== college.id) { await logout(); throw new Error(`This account does not belong to ${college.name}. Use your own college's portal link.`); }
      if (code && !college) { await logout(); throw new Error('Unknown college portal link. Check the link with your college.'); }
      if (remember) localStorage.setItem('agnes-remember-email', em); else localStorage.removeItem('agnes-remember-email');
      snack({ type: 'success', greeting: true, title: `Welcome, ${u.full_name}`, message: 'You are signed in.' });
      navigate(ROLE_HOME[u.user_type], { replace: true });
    } catch (e) {
      if (e.needCollegeCode) setAskCode(true);
      setError(e.message || 'Sign-in failed');
    } finally { setBusy(false); }
  };

  const forgot = async () => {
    if (LIVE) return navigate(code ? `/c/${code}/forgot-password` : '/forgot-password', { state: { id: email, college: code || '' } });
    const r = await Swal.fire({ title: 'Reset your password', input: 'email', inputLabel: 'Your account email', inputValue: email, showCancelButton: true, confirmButtonText: 'Send reset link', inputValidator: (v) => (!isEmail(v) ? 'Enter a valid email address' : undefined) });
    if (r.isConfirmed) Swal.fire({ icon: 'info', title: 'Check your email', text: await requestPasswordReset(r.value) });
  };

  const field = { '& .MuiOutlinedInput-root': { borderRadius: 2.5, minHeight: { xs: 46, sm: 48 } }, '& .MuiInputAdornment-root svg': { color: 'text.disabled', fontSize: 20 } };

  return (
    <Box sx={{ height: '100dvh', minHeight: '100vh', position: 'relative', overflow: 'hidden', color: '#fff',
      /* Wide screens: light page behind the card. Phones: the photo fills the page under a violet tint. */
      bgcolor: { xs: '#1E1B4B', lg: '#F8FAFF' },
      backgroundImage: { xs: 'linear-gradient(rgba(30,27,75,.82), rgba(19,17,58,.9)), url(/images/graduates-caps-bg.jpg)', lg: 'none' },
      backgroundSize: 'cover', backgroundPosition: 'center 60%' }}>
      {/* Photo of graduates throwing their caps, filling the right side behind the whole card */}
      <Box aria-hidden sx={{ display: { xs: 'none', lg: 'block' }, position: 'absolute', top: 0, bottom: 0, left: '38%', right: 0,
        backgroundImage: 'linear-gradient(rgba(30,27,75,.10), rgba(30,27,75,.28)), url(/images/graduates-caps-bg.jpg)',
        backgroundSize: 'cover', backgroundPosition: '18% center', backgroundRepeat: 'no-repeat' }} />
      {/* Violet brand panel with particles; a large oval masked out of it gives the curved right edge */}
      <Box aria-hidden sx={{ display: { xs: 'none', lg: 'block' }, position: 'absolute', inset: 0,
        background: 'radial-gradient(ellipse at 15% 10%, rgba(129,140,248,.5), transparent 55%), linear-gradient(160deg, #4338CA 0%, #312E81 50%, #13113A 100%)',
        WebkitMaskImage: 'radial-gradient(45vw 75vh at 85vw 50%, transparent 99.7%, #000 100%)',
        maskImage: 'radial-gradient(45vw 75vh at 85vw 50%, transparent 99.7%, #000 100%)' }}>
        <ParticlesBg />
      </Box>
      {/* Glowing violet ring along the curve */}
      <Box aria-hidden sx={{ display: { xs: 'none', lg: 'block' }, position: 'absolute', pointerEvents: 'none', left: '40vw', width: '90vw', top: '-25vh', height: '150vh', borderRadius: '50%',
        border: '8px solid rgba(129,140,248,.6)', boxShadow: 'inset 24px 0 36px rgba(19,17,58,.35)' }} />
      {/* Phones: particles over the tinted photo */}
      <Box aria-hidden sx={{ display: { xs: 'block', lg: 'none' }, position: 'absolute', inset: 0 }}><ParticlesBg /></Box>
      <Box sx={{ position: 'relative', zIndex: 1, height: '100%', maxWidth: 1360, mx: 'auto', display: 'grid', alignItems: 'center', overflow: 'hidden', columnGap: { lg: 6, xl: 10 },
        gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) minmax(420px, 470px)' }, px: { xs: 1.5, sm: 4, lg: 6 }, py: { xs: 1.5, sm: 4 } }}>

        {/* Left: brand message over the background */}
        <Box component={motion.div} initial={{ opacity: 0, x: -24 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6, ease }}
          sx={{ display: { xs: 'none', lg: 'flex' }, flexDirection: 'column', alignItems: 'flex-start', maxWidth: 460, pointerEvents: 'none' }}>
          <Box display="flex" alignItems="center" gap={1.25} mb={3.5}>
            <Box component="img" src="/images/agnes-logo.png" alt="Agnes" sx={{ width: 48, height: 48, objectFit: 'contain', flexShrink: 0 }} />
            <Box><Typography sx={{ fontSize: 17, fontWeight: 600, lineHeight: 1.2 }}>{college ? college.name : 'Agnes CRT & LMS'}</Typography><Typography sx={{ fontSize: 13, opacity: 0.75 }}>{college ? `College portal · ${college.code}` : 'Agnes IT Solutions'}</Typography></Box>
          </Box>
          <Typography component="h1" sx={{ fontSize: { lg: 42, xl: 48 }, fontWeight: 600, lineHeight: 1.1, letterSpacing: '-.015em', m: 0 }}>Train today.<br />Get placed tomorrow.</Typography>
          <Typography sx={{ fontSize: 16, opacity: 0.82, mt: 2, maxWidth: 480, lineHeight: 1.6 }}>One platform for courses, CRT training, proctored exams, attendance, certificates and placement readiness.</Typography>
          <Box mt={3} display="flex" flexDirection="column" gap={1.25}>
            {POINTS.map((p) => (
              <Box key={p} display="flex" alignItems="center" gap={1.25}><CheckCircleOutlineIcon sx={{ fontSize: 20, color: '#A5B4FC' }} /><Typography sx={{ fontSize: 15, opacity: 0.92 }}>{p}</Typography></Box>
            ))}
          </Box>
        </Box>

        {/* Right: sign-in card */}
        <Box sx={{ position: 'relative', width: '100%', maxWidth: { xs: 380, sm: 440, lg: 470 }, mx: { xs: 'auto', lg: 0 }, justifySelf: { lg: 'end' }, minWidth: 0 }}>
        {/* Phones and tablets: brand message above the card */}
        <Box sx={{ display: { xs: 'block', lg: 'none' }, textAlign: 'center', mb: { xs: 1.5, sm: 2.25 }, px: 1 }}>
          <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 1, mb: { xs: 0.75, sm: 1.25 } }}>
            <Box component="img" src="/images/agnes-logo.png" alt="Agnes" sx={{ width: 36, height: 36, objectFit: 'contain', flexShrink: 0 }} />
            <Typography sx={{ fontSize: 15, fontWeight: 600 }}>{college ? college.name : 'Agnes CRT & LMS'}</Typography>
          </Box>
          <Typography component="h1" sx={{ fontSize: { xs: 21, sm: 28 }, fontWeight: 600, lineHeight: 1.2, m: 0 }}>Train today. Get placed tomorrow.</Typography>
          <Typography sx={{ fontSize: 13.5, opacity: 0.82, mt: 1, lineHeight: 1.5, '@media (max-width:599.95px)': { display: 'none' } }}>Courses, CRT training, proctored exams and certificates in one place.</Typography>
        </Box>
        <Box component={motion.div} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5, ease }}
          sx={{ position: 'relative', overflow: 'hidden', bgcolor: 'background.paper', color: 'text.primary', borderRadius: { xs: 3.5, sm: 4 }, px: { xs: 2, sm: 4 }, py: { xs: 2, sm: 3.5 }, width: '100%',
            border: '1px solid #E0E7FF',
            boxShadow: '0 2px 6px rgba(30,27,75,.06), 0 24px 60px rgba(30,27,75,.16)' }}>
                    <Typography sx={{ fontSize: { xs: 21, sm: 26 }, fontWeight: 700, color: COLORS.greeting, lineHeight: 1.25, textAlign: 'center', mb: { xs: 0.75, sm: 0 } }}>Welcome back!</Typography>
          <Typography sx={{ fontSize: 14.5, color: 'text.secondary', mt: 0.5, mb: { xs: 1.5, sm: 3 }, textAlign: 'center', '@media (max-height:700px) and (max-width:599.95px)': { display: 'none' } }}>Sign in to continue to your LMS account.</Typography>

          <Box component="form" noValidate onSubmit={(e) => { e.preventDefault(); signIn(); }} display="flex" flexDirection="column" gap={{ xs: 1.5, sm: 1.75 }}>
            <TextField label="Email address or Roll number" required fullWidth value={email} onChange={(e) => { setEmail(e.target.value); setError(''); setAskCode(false); }} autoComplete="username" sx={field}
              InputProps={{ startAdornment: <InputAdornment position="start">{email && !email.includes('@') ? <BadgeOutlinedIcon /> : <MailOutlineIcon />}</InputAdornment> }} />
            {askCode && !code && <TextField label="College code" required fullWidth value={collegeCode} onChange={(e) => setCollegeCode(e.target.value.toUpperCase().slice(0, 10))} sx={field} />}
            <TextField label="Password" type={show ? 'text' : 'password'} required fullWidth value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" sx={field}
              onKeyUp={(e) => setCaps(e.getModifierState?.('CapsLock'))}
              helperText={caps ? 'Caps Lock is on' : undefined} FormHelperTextProps={{ sx: { color: '#B45309', mx: 0.5, mt: 0.5 } }}
              InputProps={{
                startAdornment: <InputAdornment position="start"><LockOutlinedIcon /></InputAdornment>,
                endAdornment: <InputAdornment position="end"><IconButton size="small" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide password' : 'Show password'}>{show ? <VisibilityOffOutlinedIcon /> : <VisibilityOutlinedIcon />}</IconButton></InputAdornment>,
              }} />

            {error && (
              <Box role="alert" sx={{ display: 'flex', alignItems: 'center', gap: 1, px: 1.25, py: 1, borderRadius: 2, bgcolor: '#FEF2F2', color: '#B91C1C', fontSize: 13.5 }}><ErrorOutlineIcon sx={{ fontSize: 18 }} />{error}</Box>
            )}

            <Box display="flex" alignItems="center" justifyContent="space-between" flexWrap="wrap" columnGap={1} mt={-1} mb={-0.5}>
              <FormControlLabel control={<Checkbox size="small" checked={remember} onChange={(e) => setRemember(e.target.checked)} />} label={<Typography fontSize={13.5}>Remember me</Typography>} sx={{ ml: -0.75 }} />
              <Link component="button" type="button" onClick={forgot} underline="hover" sx={{ fontSize: 13.5 }}>Forgot password?</Link>
            </Box>

            <Button ref={signInRef} type="submit" variant="contained" disabled={busy} sx={{ minHeight: 48, borderRadius: 2.5, fontSize: 15.5, boxShadow: '0 10px 22px rgba(79,70,229,.35)', '&:hover': { boxShadow: '0 14px 28px rgba(79,70,229,.45)' } }}>
              {busy ? <CircularProgress size={22} sx={{ color: '#fff' }} /> : 'Sign in'}
            </Button>
          </Box>

          {SHOW_TEST_ACCOUNTS && (<>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, mt: { xs: 1.75, sm: 2.5 }, mb: { xs: 1, sm: 1.75 }, ...(error ? { '@media (max-width:599.95px) and (max-height:760px)': { display: 'none' } } : {}) }}>
            <Box sx={{ flex: 1, minWidth: 12, height: '1px', bgcolor: 'divider' }} />
            <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center', whiteSpace: { sm: 'nowrap' } }}>{LIVE ? 'Test accounts · tap one, type its password, then Sign in' : 'Demo accounts · tap one, then Sign in'}</Typography>
            <Box sx={{ flex: 1, minWidth: 12, height: '1px', bgcolor: 'divider' }} />
          </Box>
          <Box sx={{ display: 'flex', gap: 1, justifyContent: { sm: 'center' }, flexWrap: { xs: 'nowrap', sm: 'wrap' }, ...(error ? { '@media (max-width:599.95px) and (max-height:760px)': { display: 'none' } } : {}), overflowX: { xs: 'auto', sm: 'visible' }, mx: { xs: -0.5, sm: 0 }, px: { xs: 0.5, sm: 0 }, pb: { xs: 0.5, sm: 0 }, '& .MuiChip-root': { flexShrink: 0 } }}>
            {DEMO.map(([role, em]) => (
              <Chip key={role} label={ROLE_LABELS[role]} color="primary" clickable disabled={busy}
                variant={email === em ? 'filled' : 'outlined'}
                onClick={() => { setAskCode(false); setEmail(em); setPassword(TEST_PASSWORD); setError(''); signInRef.current?.focus(); }} />
            ))}
          </Box>
          </>)}
          <Typography sx={{ fontSize: 13.5, color: 'text.secondary', textAlign: 'center', mt: { xs: 1.5, sm: 2.5 } }}>
            Have a certificate to check? <Link component="button" type="button" underline="hover" onClick={() => navigate('/verify')} sx={{ fontSize: 13, verticalAlign: 'baseline' }}>Verify a certificate</Link>
          </Typography>
        </Box>
        </Box>
      </Box>
    </Box>
  );
}
