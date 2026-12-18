import React, { useEffect, useState } from 'react';
import { Alert, Box, Button, Checkbox, Chip, Dialog, DialogActions, DialogContent, DialogTitle, FormControlLabel, FormHelperText, MenuItem, TextField, Typography } from '@mui/material';
import { TIME_OPTIONS, time12 } from './time';
import { validateField, validateForm } from './validation';
import PasswordField from './PasswordField';

/* Dialog built from a field list.
   field: { name, label, type: text|email|tel|url|number|date|datetime|time|select|multiselect|textarea|checkbox|tags|section,
            options, required, min, max, minLength, maxLength, pattern, patternMessage, integer, half, help }
   label, help, min and max may be functions of the form, for limits that depend on another field.
   A number field with strict: true takes digits only and refuses any keystroke that would go above max.
   Every field is checked on submit (see ui/validation.js) and errors show under the field.
   validate(form) may return an extra error message for rules that involve several fields. */
export default function FormDialog({ open, title, fields, initial = {}, submitLabel = 'Save', onClose, onSubmit, maxWidth = 'sm', validate }) {
  const [form, setForm] = useState(initial);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [toggled, setToggled] = useState({}); // section name → opened or closed by the person
  useEffect(() => { if (open) { setForm(initial); setErrors({}); setError(''); setToggled({}); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const resolve = (fd) => ['label', 'help', 'min', 'max', 'text'].reduce((o, k) => (typeof o[k] === 'function' ? { ...o, [k]: o[k](form) } : o), fd);
  const shown = fields.map(resolve);

  const typeStrict = (fd, text) => {
    if (!/^\d*$/.test(text)) return;
    if (text !== '' && fd.max != null && Number(text) > fd.max) {
      setErrors((e) => ({ ...e, [fd.name]: fd.max > 0 ? `The most you can enter is ${fd.max.toLocaleString('en-IN')}` : 'No more seats can be added' }));
      return;
    }
    set(fd.name, text);
  };

  const set = (k, v) => {
    setForm((f) => ({ ...f, [k]: v }));
    if (errors[k]) setErrors((e) => ({ ...e, [k]: undefined }));
  };
  const blur = (fd) => { const msg = validateField(fd, form[fd.name], form); if (msg) setErrors((e) => ({ ...e, [fd.name]: msg })); };

  const submit = async (e) => {
    e.preventDefault();
    const { errors: errs, values } = validateForm(shown, form);
    setErrors(errs);
    if (Object.keys(errs).length) {
      setError('Please fix the highlighted fields.');
      const first = shown.find((fd) => errs[fd.name]);
      document.querySelector(`[name="${first?.name}"]`)?.focus();
      return;
    }
    const msg = validate?.(values);
    if (msg) { setError(msg); return; }
    setBusy(true); setError('');
    try { await onSubmit(values); } catch (er) { setError(er.message); } finally { setBusy(false); }
  };

  /* never list blank/null entries; keep a saved value that is no longer in the list so an edit form still shows it */
  const opts = (fd) => {
    const list = (fd.options || []).map((o) => (typeof o === 'object' && o ? o : { value: o, label: o }))
      .filter((o) => o.value != null && o.label != null && !/^\s*(null|undefined)?\s*$|\b(null|undefined)\b/.test(String(o.label)));
    const saved = form[fd.name];
    if (fd.type === 'select' && saved != null && saved !== '' && !list.some((o) => o.value === saved)) {
      const match = list.find((o) => String(o.value) === String(saved));
      list.push(match ? { value: saved, label: match.label } : { value: saved, label: `${saved} (no longer in the list)` });
    }
    return list;
  };
  const none = (fd) => (!opts(fd).length ? <MenuItem disabled value="__none">Nothing to choose yet. Add it first.</MenuItem> : null);
  const input = (fd) => {
    const v = form[fd.name];
    const err = errors[fd.name];
    const common = { fullWidth: true, size: 'small', name: fd.name, label: fd.label, required: fd.required, error: Boolean(err), helperText: err || fd.help, value: v ?? '', onChange: (e) => set(fd.name, e.target.value), onBlur: () => blur(fd) };
    switch (fd.type) {
      case 'file': return (
        <Box>
          <Button component="label" variant="outlined" size="small">{v?.name ? 'Change file' : 'Choose file'}<input hidden type="file" accept={fd.accept || ''} onChange={(e) => { const f = e.target.files?.[0]; if (f) set(fd.name, f); e.target.value = ''; }} /></Button>
          <Typography variant="body2" component="span" sx={{ ml: 1.5 }}>{v?.name || fd.label}</Typography>
          {(err || fd.help) && <FormHelperText error={Boolean(err)}>{err || fd.help}</FormHelperText>}
        </Box>
      );
      case 'note': return fd.text ? <Typography variant="body2" role="status" sx={{ color: (t) => (t.palette.mode === 'dark' ? '#E0989A' : '#A8484B'), fontWeight: 500 }}>{fd.text}</Typography> : null;
      case 'select': return <TextField select {...common}>{none(fd)}{opts(fd).map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}</TextField>;
      case 'multiselect': return (
        <TextField select {...common} value={v || []} onChange={(e) => set(fd.name, e.target.value)}
          slotProps={{ select: { multiple: true, renderValue: (sel) => <Box display="flex" gap={0.5} flexWrap="wrap">{sel.map((s) => <Chip key={s} size="small" label={opts(fd).find((o) => o.value === s)?.label ?? s} />)}</Box> } }}>
          {none(fd)}
          {opts(fd).map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}
        </TextField>
      );
      case 'textarea': return <TextField {...common} multiline minRows={3} slotProps={{ htmlInput: { maxLength: fd.maxLength || 5000 } }} />;
      case 'checkbox': return (
        <Box>
          <FormControlLabel control={<Checkbox name={fd.name} checked={Boolean(v)} onChange={(e) => set(fd.name, e.target.checked)} />} label={fd.label} />
          {(err || fd.help) && <FormHelperText error={Boolean(err)} sx={{ mt: -0.5 }}>{err || fd.help}</FormHelperText>}
        </Box>
      );
      case 'tags': return <TextField {...common} value={Array.isArray(v) ? v.join(', ') : v ?? ''} onChange={(e) => set(fd.name, e.target.value.split(',').map((x) => x.trim()).filter(Boolean))} helperText={err || fd.help || 'Separate with commas'} />;
      /* 12-hour time picker (value stays "HH:MM") */
      case 'time': {
        const base = fd.options ? opts(fd) : TIME_OPTIONS; const list = base.some((o) => o.value === v) || !v ? base : [{ value: v, label: time12(v) }, ...base];
        return <TextField select {...common} slotProps={{ select: { MenuProps: { PaperProps: { sx: { maxHeight: 300 } } } } }}>{list.map((o) => <MenuItem key={o.value} value={o.value}>{o.label}</MenuItem>)}</TextField>;
      }
      case 'number':
        if (fd.strict) return <TextField {...common} type="text" onChange={(e) => typeStrict(fd, e.target.value)} slotProps={{ inputLabel: { shrink: true }, htmlInput: { inputMode: 'numeric', autoComplete: 'off' } }} />;
      // falls through
      case 'date': return <TextField {...common} type={fd.type} slotProps={{ inputLabel: { shrink: true }, htmlInput: { min: fd.min, max: fd.max, step: fd.step } }} />;
      case 'email': return <TextField {...common} type="email" slotProps={{ htmlInput: { maxLength: 120, autoComplete: 'off' } }} />;
      case 'tel': return <TextField {...common} type="tel" slotProps={{ htmlInput: { maxLength: 14, inputMode: 'numeric' } }} />;
      case 'url': return <TextField {...common} type="url" placeholder="https://" />;
      case 'datetime': return <TextField {...common} type="datetime-local" value={(v || '').replace(' ', 'T')} onChange={(e) => set(fd.name, e.target.value.replace('T', ' '))} slotProps={{ inputLabel: { shrink: true } }} />;
      default: return /password/.test(fd.name)
        ? <PasswordField {...common} slotProps={{ htmlInput: { maxLength: 72, autoComplete: 'new-password' } }} />
        : <TextField {...common} type="text" slotProps={{ htmlInput: { maxLength: fd.maxLength || 200 } }} />;
    }
  };

  /* Long forms: each section can be folded. It starts open if it is the first or holds a required field, and opens by itself when it holds an error. */
  const groups = [];
  shown.forEach((fd) => { if (fd.type === 'section') groups.push({ head: fd, fields: [] }); else { if (!groups.length) groups.push({ head: null, fields: [] }); groups[groups.length - 1].fields.push(fd); } });
  const foldable = groups.filter((g) => g.head).length >= 3;
  const isOpen = (g, i) => !foldable || !g.head || g.fields.some((fd) => errors[fd.name]) || (toggled[g.head.name] ?? (i === 0 || g.fields.some((fd) => fd.required)));
  const grid = (list) => (
    <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: '1fr 1fr' }, gap: 2 }}>
      {list.map((fd) => <Box key={fd.name} sx={{ gridColumn: fd.half ? 'auto' : '1 / -1' }}>{input(fd)}</Box>)}
    </Box>
  );

  return (
    <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth={maxWidth}
      sx={{ '& .MuiDialog-paper': { m: { xs: 1.5, sm: 4 }, width: { xs: 'calc(100% - 24px)', sm: '100%' }, maxHeight: { xs: 'calc(100% - 24px)', sm: 'calc(100% - 64px)' } } }}>
      {/* the form is a flex column inside the dialog: title and buttons stay in view, only the fields scroll */}
      <Box component="form" onSubmit={submit} noValidate sx={{ display: 'flex', flexDirection: 'column', flex: '1 1 auto', minHeight: 0, overflow: 'hidden' }}>
        <DialogTitle sx={{ fontWeight: 600 }}>{title}</DialogTitle>
        <DialogContent dividers>
          {groups.map((g, i) => (
            <Box key={g.head?.name || 'fields'} sx={{ mt: i ? 1.5 : 0 }}>
              {g.head && (
                <Box component={foldable ? 'button' : 'div'} type={foldable ? 'button' : undefined} aria-expanded={foldable ? isOpen(g, i) : undefined} onClick={foldable ? () => setToggled({ ...toggled, [g.head.name]: !isOpen(g, i) }) : undefined}
                  sx={{ all: 'unset', boxSizing: 'border-box', display: 'flex', width: '100%', alignItems: 'center', justifyContent: 'space-between', cursor: foldable ? 'pointer' : 'default', py: 1, mb: isOpen(g, i) ? 1.5 : 0, borderBottom: '1px solid', borderColor: 'divider', '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main' } }}>
                  <Typography sx={{ fontSize: 14, fontWeight: 600, color: 'primary.main' }}>{g.head.label}</Typography>
                  {foldable && <Typography variant="caption" color="text.secondary">{isOpen(g, i) ? 'Hide' : 'Show'}</Typography>}
                </Box>
              )}
              {isOpen(g, i) && grid(g.fields)}
            </Box>
          ))}
          {error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}
        </DialogContent>
        <DialogActions sx={{ px: 3, py: 1.5 }}>
          <Button onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" variant="contained" disabled={busy}>{submitLabel}</Button>
        </DialogActions>
      </Box>
    </Dialog>
  );
}
