import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Box, Button, MenuItem, Paper, Table, TableBody, TableCell, TableHead, TablePagination, TableRow, TableSortLabel, TextField, Typography } from '@mui/material';
import SearchBox from './SearchBox';
import DownloadIcon from '@mui/icons-material/Download';
import { Empty } from './kit';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';
import { downloadPdf } from './exportPdf';
import { useAuth } from '../auth/AuthContext';
import { db } from '../demo/db';

export function downloadCsv(name, header, data) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [header.map(esc).join(','), ...data.map((r) => r.map(esc).join(','))].join('\n');
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' })), download: name });
  a.click(); URL.revokeObjectURL(a.href);
}

/* Searchable, filterable, sortable, paginated table with CSV export.
   columns: [{ key, label, render?(row), value?(row) for sort/search/export, align?, width? }]
   filters: [{ key, label, options:[{value,label}] | string[], value?(row) }] */
export default function DataTable({ title, columns, rows, filters = [], actions, toolbar, exportName, empty, pageSize = 25, dense, onRowClick, filterBar = false, initialFilters = {}, initialSort = { key: null, dir: 'asc' }, exportColumns }) {
  const [q, setQ] = useState('');
  const { user } = useAuth();
  const org = (db().colleges || []).find((c) => c.id === user?.college_id)?.name || 'Agnes CRT & LMS';
  const [f, setF] = useState(initialFilters);
  const [sort, setSort] = useState(initialSort);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(pageSize);

  const val = (c, r) => (c.value ? c.value(r) : r[c.key]);
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    let out = rows.filter((r) => filters.every((fl) => !f[fl.key] || String(fl.value ? fl.value(r) : r[fl.key]) === String(f[fl.key])));
    if (needle) out = out.filter((r) => columns.some((c) => String(val(c, r) ?? '').toLowerCase().includes(needle)));
    if (sort.key) {
      const c = columns.find((x) => x.key === sort.key);
      out = [...out].sort((a, b) => { const x = val(c, a), y = val(c, b); const r = typeof x === 'number' && typeof y === 'number' ? x - y : String(x ?? '').localeCompare(String(y ?? ''), undefined, { numeric: true }); return sort.dir === 'asc' ? r : -r; });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, q, f, sort, columns, filters]);

  /* what the search can suggest: the values shown in the columns, and the single fields that make them up */
  const words = () => rows.flatMap((r) => {
    const cells = columns.map((col) => val(col, r)).filter((v) => typeof v === 'string' || typeof v === 'number').map(String);
    const parts = Object.values(r).filter((v) => typeof v === 'string' && v && cells.some((cell) => cell.includes(v)));
    return [...parts, ...cells.filter((cell) => !parts.some((p) => p.length > 2 && p !== cell && cell.includes(p)))]; // skip joined-up cells such as name + roll number
  });
  const visible = shown.slice(page * size, page * size + size);
  /* only the main columns are shown; the others open under the row (▸). The status column always stays in view. */
  /* every column is in the row. A table wider than its card first tightens its spacing, then scrolls sideways. */
  const box = useRef(null);
  const [tight, setTight] = useState(false);
  useLayoutEffect(() => { const el = box.current; if (el && !tight && window.innerWidth >= 900 && el.scrollWidth > el.clientWidth + 2) setTight(true); });
  const cols = actions ? [...columns, { key: '__actions', label: '', align: 'right', render: actions, nosort: true }] : columns;

  return (
    <Paper sx={{ p: 2.5 }}>
      <Box display="flex" alignItems="center" gap={1.5} flexWrap="wrap" mb={2}>
        {title && <Typography variant="h6" fontSize={17} sx={{ mr: 'auto' }}>{title}</Typography>}
        <SearchBox value={q} onChange={(v) => { setQ(v); setPage(0); }} values={words} sx={{ minWidth: 220, flex: title ? '0 1 260px' : 1 }} />
        {/* no filter boxes; a list opened already filtered (from a dashboard card) can be widened again */}
        {Object.values(f).some(Boolean) && <Button size="small" onClick={() => { setF({}); setPage(0); }}>Show all</Button>}
        {exportName && (
          <>
            <Button variant="outlined" size="small" startIcon={<DownloadIcon />} onClick={() => { const out = exportColumns || columns; downloadCsv(`${exportName}.csv`, out.map((c) => c.label), shown.map((r) => out.map((c) => val(c, r)))); }}>Excel</Button>
            <Button variant="outlined" size="small" startIcon={<PictureAsPdfOutlinedIcon />} onClick={() => { const out = exportColumns || columns; downloadPdf({ name: exportName, title: title || exportName.replace(/[_-]+/g, ' '), org, header: out.map((c) => c.label), data: shown.map((r) => out.map((c) => val(c, r))) }); }}>PDF</Button>
          </>
        )}
        {typeof toolbar === 'function' ? toolbar(shown) : toolbar}
      </Box>
      {/* opt-in filter row (filterBar): one dropdown per entry of `filters`, e.g. Department, Batch, Status */}
      {filterBar && filters.length > 0 && (
        <Box display="flex" alignItems="center" gap={1.5} flexWrap="wrap" mb={2}>
          {filters.map((fl) => {
            const opts = (fl.options || []).map((o) => (typeof o === 'object' ? o : { value: o, label: String(o) })).filter((o) => o.value != null && o.value !== '');
            return (
              <TextField key={fl.key} select size="small" label={fl.label} value={f[fl.key] ?? ''} onChange={(e) => { setF({ ...f, [fl.key]: e.target.value }); setPage(0); }}
                sx={{ minWidth: 150, flex: { xs: '1 1 140px', sm: '0 1 190px' }, '& .MuiSelect-select': { textTransform: 'capitalize' } }}>
                <MenuItem value="">All</MenuItem>
                {opts.map((o) => <MenuItem key={String(o.value)} value={o.value} sx={{ textTransform: 'capitalize' }}>{o.label}</MenuItem>)}
              </TextField>
            );
          })}
          <Typography variant="body2" color="text.secondary" sx={{ ml: { sm: 'auto' } }}>{shown.length === rows.length ? `${rows.length} total` : `${shown.length} of ${rows.length}`}</Typography>
        </Box>
      )}
      {shown.length ? (
        <Box ref={box} className="tbl-scroll" sx={{ overflow: 'auto', maxHeight: 'min(780px, 84vh)' }}>
          <Table size={dense ? 'small' : 'medium'} sx={{ minWidth: { xs: 640, md: 0 }, '& td, & th': { py: dense ? 0.6 : 0.9, ...(tight ? { px: 1 } : {}) } }}>
            <TableHead>
              <TableRow>
                {cols.map((c) => (
                  <TableCell key={c.key} align={c.align} sx={{ fontWeight: 600, color: 'text.secondary', bgcolor: (t) => (t.palette.mode === 'dark' ? '#1B1C32' : '#F1F3FA'), position: 'sticky', top: 0, zIndex: 2, whiteSpace: 'normal', lineHeight: 1.3, width: c.width }}>
                    {c.nosort || c.render && !c.value && c.key.startsWith('_') ? c.label : (
                      <TableSortLabel active={sort.key === c.key} direction={sort.key === c.key ? sort.dir : 'asc'} onClick={() => setSort({ key: c.key, dir: sort.key === c.key && sort.dir === 'asc' ? 'desc' : 'asc' })}>{c.label}</TableSortLabel>
                    )}
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {visible.map((r, i) => (
                <TableRow key={r.id ?? i} hover onClick={onRowClick ? () => onRowClick(r) : undefined} sx={onRowClick ? { cursor: 'pointer' } : undefined}>
                  {cols.map((c) => {
                    const v = c.render ? c.render(r) : val(c, r) ?? '—';
                    // short values stay on one line; long text wraps so the table fits without scrolling
                    const short = c.nowrap || (typeof v !== 'object' && String(v).length <= 22);
                    return <TableCell key={c.key} align={c.align} onClick={c.key === '__actions' ? (e) => e.stopPropagation() : undefined} sx={{ whiteSpace: short ? 'nowrap' : 'normal', overflowWrap: 'break-word' }}>{v}</TableCell>;
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Box>
      ) : <Empty text={empty || 'No records match.'} />}
      {shown.length > size && (
        <TablePagination component="div" count={shown.length} page={page} rowsPerPage={size} onPageChange={(e, p) => setPage(p)}
          onRowsPerPageChange={(e) => { setSize(+e.target.value); setPage(0); }} rowsPerPageOptions={[10, 25, 50, 100]} />
      )}
    </Paper>
  );
}
