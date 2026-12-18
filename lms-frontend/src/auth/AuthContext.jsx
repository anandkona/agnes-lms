import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { LIVE, audit, clearRemote, db, flushSync, loadRemote, onSyncError, persist, setActor } from '../demo/db';
import { recordLogin, subscriptionState } from '../demo/lms';
import api, { SESSION_EXPIRED, getCsrf, initCsrf, setCsrf } from '../services/api';
import { snack } from '../ui/snackbar';
import LoadingScreen from '../ui/LoadingScreen';

/* Sign-in state for every portal.
   Live mode: the PHP API checks the password (bcrypt) and keeps the session in an HttpOnly cookie;
   the page then loads the user's data from /api/data/bootstrap. Demo mode: the browser database.
   Rules from the documentation: inactive users cannot sign in, and a suspended or expired
   college locks access for its users without deleting any data. */

const SESSION_KEY = 'agnes-crt-session';
const AuthContext = createContext(null);

export const ROLE_LABELS = { super_admin: 'Super Admin', college_admin: 'College Admin', hod: 'HOD / Training Coordinator', faculty: 'Faculty / Trainer', student: 'Student' };
export const ROLE_HOME = { super_admin: '/super', college_admin: '/admin', hod: '/hod', faculty: '/faculty', student: '/dashboard' };

function restore() {
  try {
    const s = JSON.parse(localStorage.getItem(SESSION_KEY));
    const u = s && db().users.find((x) => x.id === s.user_id && !x.deleted_at && x.status === 'active');
    if (u) { setActor(u); return u; }
  } catch { /* fall through */ }
  return null;
}

/* only a 401/422 means "wrong details"; a 5xx or a missing answer (API down, proxy error, sleeping Render server) is a server problem and must not be reported as a wrong password */
const apiError = (e, fallback) => {
  const st = e?.response?.status;
  const msg = e?.response?.data?.error;
  if (msg) return msg;
  if (!st) return 'Cannot reach the server. Check your internet connection and that the API is running.';
  if (st >= 500) return 'The server is not responding right now (error ' + st + '). Please wait a moment and try again. If it keeps happening, the API may be down or waking up.';
  return fallback;
};

export function AuthProvider({ children }) {
  const [user, setUser] = useState(LIVE ? null : restore);
  const [ready, setReady] = useState(!LIVE);

  /* live: the server ended the session (idle too long, or signed out elsewhere) → sign out here too, once */
  useEffect(() => {
    if (!LIVE) return undefined;
    const onExpired = () => {
      setUser((u) => {
        if (!u) return u;
        setActor(null); clearRemote();
        snack({ type: 'warning', title: 'Session expired', message: 'You were signed out. Please sign in again.' });
        return null;
      });
    };
    window.addEventListener(SESSION_EXPIRED, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED, onExpired);
  }, []);

  /* live: reopen the session from the cookie when the page loads */
  useEffect(() => {
    if (!LIVE) return undefined;
    onSyncError((msg) => snack({ type: 'error', title: 'Not saved', message: msg }));
    let alive = true;
    (async () => {
      try {
        /* all three at once instead of one after another (each is a network round trip) */
        const [{ data }] = await Promise.all([api.get('/auth/me'), initCsrf(), loadRemote()]);
        const u = db().users.find((x) => x.id === data.user.id);
        if (alive && u) { setActor(u); setUser(u); }
      } catch { /* not signed in, or the college is locked: show the sign-in page */ }
      if (alive) setReady(true);
    })();
    return () => { alive = false; };
  }, []);

  /* students pass { student: true }: the first value is then their roll number */
  const login = useCallback(async (email, password, { student = false, collegeCode = '' } = {}) => {
    if (!password || password.length < 6) throw new Error('Enter your password (at least 6 characters)');
    if (LIVE) {
      let me;
      let preloaded;
      try {
        if (!getCsrf()) await initCsrf(); // the sign-in page already fetched it while the user was typing
        const send = () => (student
          ? api.post('/auth/student-login', { roll_number: String(email).trim(), password, college_code: collegeCode })
          : api.post('/auth/login', { email: String(email).trim(), password }));
        let data;
        try { ({ data } = await send()); } catch (e) {
          if ([403, 419].includes(e?.response?.status) && /csrf/i.test(String(e.response?.data?.error || ''))) { await initCsrf(); ({ data } = await send()); } else throw e; // stale token: fetch a fresh one once
        }
        setCsrf(data.csrf_token);
        me = data.user;
        preloaded = data.data; // the app's data, sent with the sign-in answer
      } catch (e) { throw Object.assign(new Error(apiError(e, student ? 'Roll number or password is not correct' : 'Email or password is incorrect')), { needCollegeCode: Boolean(e?.response?.data?.need_college_code) }); }
      try { await loadRemote(preloaded); } catch (e) {
        await api.post('/auth/logout').catch(() => {});
        throw new Error(apiError(e, 'Could not load your data'));
      }
      const u = db().users.find((x) => x.id === me.id);
      if (!u) throw new Error('Your account was not found');
      setActor(u);
      recordLogin(u);
      setUser(u);
      return u;
    }
    const id = String(email).trim().toLowerCase();
    const u = db().users.find((x) => !x.deleted_at && (student ? x.user_type === 'student' && String(x.roll_number || '').toLowerCase() === id : x.user_type !== 'student' && x.email.toLowerCase() === id));
    if (!u) throw new Error(student ? 'Roll number or password is not correct' : 'Email or password is incorrect');
    if (u.status !== 'active') throw new Error('This account is not active. Contact your college admin.');
    if (u.college_id != null) {
      const c = db().colleges.find((x) => x.id === u.college_id);
      const st = c && subscriptionState(c);
      if (!c || ['suspended', 'expired', 'archived'].includes(st)) throw new Error('Your college is on hold. Please contact Agnes IT Solutions. Your data is safe.');
    }
    setActor(u);
    audit('auth.login', `users#${u.id}`);
    const sess = recordLogin(u);
    localStorage.setItem('agnes-crt-login-session', String(sess.id));
    localStorage.setItem(SESSION_KEY, JSON.stringify({ user_id: u.id }));
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(async () => {
    if (LIVE) {
      await flushSync();
      await api.post('/auth/logout').catch(() => {});
      setActor(null); clearRemote(); setUser(null);
      return;
    }
    if (user) { audit('auth.logout', `users#${user.id}`); persist(); }
    setActor(null);
    localStorage.removeItem(SESSION_KEY);
    setUser(null);
  }, [user]);

  const updateUser = useCallback((patch) => {
    const u = db().users.find((x) => x.id === user?.id);
    if (!u) return;
    Object.assign(u, patch); audit('profile.update', `users#${u.id}`); persist();
    setUser({ ...u });
  }, [user]);

  const value = useMemo(() => ({ user, role: user?.user_type || null, demo: !LIVE, login, logout, updateUser }), [user, login, logout, updateUser]);
  if (!ready) return <LoadingScreen />;
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
