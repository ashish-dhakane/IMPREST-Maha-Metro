    /**
     * FinanceAnalytics.jsx
     *
     * Displays analytics for Finance users (L1, L2, L3, Final Approval):
     *  - Summary cards: Total, Approved, Rejected, Correction, Pending
     *  - Department-wise breakdown table
     *  - Action audit log: who approved/rejected/corrected, timestamps, dept name, user name
     *
     * Props:
     *  - token        : auth token
     *  - socket       : Socket.IO socket from AuthContext
     *  - financeLevel : 1 | 2 | 3 (determines which badge is shown in header)
     *
     * Real-time:
     *  - Listens to 'finance_refresh' and 'expense_status_updated' socket events
     *  - Auto-reloads data when triggered
     *
     * Extensible:
     *  - All filter state is in one place at the top — easy to add new filters
     *  - Audit log table columns are defined in an array — easy to add columns
     */

    import React, { useState, useEffect, useCallback, useMemo } from 'react';
    import {
        Box, Paper, Typography, Grid, Card, CardContent, CircularProgress,
        Table, TableHead, TableRow, TableCell, TableBody, TableContainer,
        Stack, FormControl, InputLabel, Select, MenuItem, TextField,
        Chip, Divider, Button, Tooltip, Alert,
    } from '@mui/material';
    import RefreshIcon from '@mui/icons-material/Refresh';
    import CheckCircleIcon from '@mui/icons-material/CheckCircle';
    import CancelIcon from '@mui/icons-material/Cancel';
    import WarningAmberIcon from '@mui/icons-material/WarningAmber';
    import HourglassEmptyIcon from '@mui/icons-material/HourglassEmpty';
    import AssessmentIcon from '@mui/icons-material/Assessment';
    import expenseApi from '../api/expenseApi';

    // ── Constants ────────────────────────────────────────────────────────────────

    const MONTHS = [
        { value: 1, label: 'January' }, { value: 2, label: 'February' },
        { value: 3, label: 'March' }, { value: 4, label: 'April' },
        { value: 5, label: 'May' }, { value: 6, label: 'June' },
        { value: 7, label: 'July' }, { value: 8, label: 'August' },
        { value: 9, label: 'September' }, { value: 10, label: 'October' },
        { value: 11, label: 'November' }, { value: 12, label: 'December' },
    ];

    const STATUS_OPTIONS = ['All', 'Approved', 'Rejected', 'Correction', 'Pending'];

    const CURRENT_YEAR = new Date().getFullYear();
    const YEARS = Array.from({ length: 4 }, (_, i) => CURRENT_YEAR - i);

    // Maps action_type string → readable label + chip color
    const ACTION_META = {
        Final_Approved: { label: 'Final Approved', color: 'success' },
        Finance_L1_Approved: { label: 'Approved (L1)', color: 'success' },
        Finance_L2_Approved: { label: 'Approved (L2)', color: 'success' },
        Finance_L3_Approved: { label: 'Approved (L3)', color: 'success' },
        Manager_Approved: { label: 'Manager Approved', color: 'success' },
        Finance_Rejected: { label: 'Finance Rejected', color: 'error' },
        Manager_Rejected: { label: 'Manager Rejected', color: 'error' },
        Correction_Requested: { label: 'Correction Requested', color: 'warning' },
        Manager_Correction_Requested: { label: 'Mgr Correction', color: 'warning' },
        Finance_Correction_Requested: { label: 'Finance Correction', color: 'warning' },
        Submitted: { label: 'Submitted', color: 'info' },
        Resubmitted: { label: 'Resubmitted', color: 'info' },
    };

    const actionMeta = (type) =>
        ACTION_META[type] ?? { label: type ?? '—', color: 'default' };

    // ── Summary Card ─────────────────────────────────────────────────────────────

    function SummaryCard({ label, value, icon, color, bgColor }) {
        return (
            <Card sx={{ borderRadius: 3, border: `2px solid ${color}20`, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' }}>
                <CardContent sx={{ pb: '16px !important' }}>
                    <Stack direction="row" alignItems="center" justifyContent="space-between">
                        <Box>
                            <Typography variant="body2" color="text.secondary" fontWeight={500}>
                                {label}
                            </Typography>
                            <Typography variant="h4" fontWeight="bold" sx={{ color, mt: 0.5 }}>
                                {value}
                            </Typography>
                        </Box>
                        <Box sx={{ bgcolor: bgColor, borderRadius: 2, p: 1.5, display: 'flex' }}>
                            {icon}
                        </Box>
                    </Stack>
                </CardContent>
            </Card>
        );
    }

    // ── Main Component ────────────────────────────────────────────────────────────

    export default function FinanceAnalytics({ token, socket }) {
        const today = new Date();

        // ── Filter state ──────────────────────────────────────────
        const [startMonth, setStartMonth] = useState(today.getMonth() + 1);
const [startYear, setStartYear] = useState(today.getFullYear());
const [endMonth, setEndMonth] = useState(today.getMonth() + 1);
const [endYear, setEndYear] = useState(today.getFullYear());
        const [statusFilter, setStatus] = useState('All');
        const [deptFilter, setDept] = useState('');   // departmentId string, '' = All
        const [financeLevelFilter, setFinanceLevel] = useState('');

        const [search, setSearch] = useState('');

        // ── ADD MORE FILTERS HERE ──────────────────────────────────
        // Example: const [categoryFilter, setCategory] = useState('');

        // ── Data state ────────────────────────────────────────────
        const [loading, setLoading] = useState(false);
        const [data, setData] = useState(null);   // { summary, departmentBreakdown, auditLog }
        const [error, setError] = useState('');

        // ── Load analytics data ───────────────────────────────────
        const load = useCallback(async () => {
            if (!token) return;
            setLoading(true);
            setError('');
            try {
const params = { startMonth, startYear, endMonth, endYear };
                if (deptFilter) params.departmentId = deptFilter;
                if (statusFilter !== 'All') params.status = statusFilter.toLowerCase();
                if (search.trim()) params.search = search.trim();
if (financeLevelFilter) params.financeLevel = financeLevelFilter;

                const result = await expenseApi.getFinanceAnalytics(token, params);
if (result) {
    console.log('DEPT BREAKDOWN:', JSON.stringify(result.departmentBreakdown));
    setData(result);
                } else {
                    setError('Failed to load analytics. Please try again.');
                }
            } catch (err) {
                console.error('FinanceAnalytics load error:', err);
                setError('Failed to load analytics data.');
            } finally {
                setLoading(false);
            }
}, [token, startMonth, startYear, endMonth, endYear, deptFilter, statusFilter, search, financeLevelFilter]);

        // Initial load + reload on filter change
        useEffect(() => { load(); }, [load]);

        // ── Real-time: reload on socket events ────────────────────
        useEffect(() => {
            if (!socket) return;

            const handleRefresh = () => load();

            // Listen for any status change that should update analytics
            socket.on('finance_refresh', handleRefresh);
            socket.on('expense_status_updated', handleRefresh);
            socket.on('dashboard_refresh', handleRefresh);

            return () => {
                socket.off('finance_refresh', handleRefresh);
                socket.off('expense_status_updated', handleRefresh);
                socket.off('dashboard_refresh', handleRefresh);
            };
        }, [socket, load]);

        // ── Derived: dept options list for filter dropdown ────────
        const deptOptions = useMemo(() => {
            if (!data?.departmentBreakdown) return [];
            return data.departmentBreakdown.filter(d => d.total > 0);
        }, [data]);

        // ── Derived: filtered audit log (client-side search as well) ─
       const filteredAudit = useMemo(() => {
    if (!data?.auditLog) return [];
    if (!deptFilter) return []; // hide audit log when no dept selected
    let list = data.auditLog;

            // Additional client-side search (backend also filters, this is instant UX)
            if (search.trim()) {
                const q = search.trim().toLowerCase();
                list = list.filter(r =>
                    (r.userName || '').toLowerCase().includes(q) ||
                    (r.actionByName || '').toLowerCase().includes(q) ||
                    (r.departmentName || '').toLowerCase().includes(q) ||
                    (r.particulars || '').toLowerCase().includes(q)
                );
            }
            return list;
        }, [data, search]);

        // ── Summary cards config ──────────────────────────────────
        const summaryCards = data ? [
            {
                label: 'Total Requests',
                value: data.summary.total,
                color: '#1e3a8a',
                bgColor: '#eff6ff',
                icon: <AssessmentIcon sx={{ color: '#1e3a8a' }} />,
            },
            {
                label: 'Approved',
                value: data.summary.approved,
                color: '#16a34a',
                bgColor: '#f0fdf4',
                icon: <CheckCircleIcon sx={{ color: '#16a34a' }} />,
            },
            {
                label: 'Rejected',
                value: data.summary.rejected,
                color: '#dc2626',
                bgColor: '#fef2f2',
                icon: <CancelIcon sx={{ color: '#dc2626' }} />,
            },
            {
                label: 'Correction Required',
                value: data.summary.correction,
                color: '#d97706',
                bgColor: '#fffbeb',
                icon: <WarningAmberIcon sx={{ color: '#d97706' }} />,
            },
            {
                label: 'Pending',
                value: data.summary.pending,
                color: '#7c3aed',
                bgColor: '#f5f3ff',
                icon: <HourglassEmptyIcon sx={{ color: '#7c3aed' }} />,
            },
        ] : [];

        // ─────────────────────────────────────────────────────────
        return (
            <Box>
                {/* ── Page Header ──────────────────────────────────── */}
                <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ sm: 'center' }} mb={3}>
                    <Box>
                        <Typography variant="h5" fontWeight="bold" color="#1e3a8a">
                            📊 Analytics &amp; Statistics
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Request breakdown, approvals, rejections and correction audit trail
                        </Typography>
                    </Box>
                    <Button
                        startIcon={<RefreshIcon />}
                        onClick={load}
                        variant="outlined"
                        disabled={loading}
                        sx={{ mt: { xs: 2, sm: 0 } }}
                    >
                        Refresh
                    </Button>
                </Stack>

                {error && (
                    <Alert severity="error" sx={{ mb: 3 }}>{error}</Alert>
                )}

                {/* ── Filters ──────────────────────────────────────── */}
                <Paper sx={{ p: 2, mb: 3, borderRadius: 2 }}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} alignItems="center" flexWrap="wrap">
                        {/* From Month */}
<FormControl size="small" sx={{ minWidth: 130 }}>
    <InputLabel>From Month</InputLabel>
    <Select value={startMonth} label="From Month" onChange={e => setStartMonth(e.target.value)}>
        {MONTHS.map(m => <MenuItem key={m.value} value={m.value}>{m.label}</MenuItem>)}
    </Select>
</FormControl>

{/* From Year */}
<FormControl size="small" sx={{ minWidth: 100 }}>
    <InputLabel>From Year</InputLabel>
    <Select value={startYear} label="From Year" onChange={e => setStartYear(e.target.value)}>
        {YEARS.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
    </Select>
</FormControl>

{/* To Month */}
<FormControl size="small" sx={{ minWidth: 130 }}>
    <InputLabel>To Month</InputLabel>
    <Select value={endMonth} label="To Month" onChange={e => setEndMonth(e.target.value)}>
        {MONTHS.map(m => <MenuItem key={m.value} value={m.value}>{m.label}</MenuItem>)}
    </Select>
</FormControl>

{/* To Year */}
<FormControl size="small" sx={{ minWidth: 100 }}>
    <InputLabel>To Year</InputLabel>
    <Select value={endYear} label="To Year" onChange={e => setEndYear(e.target.value)}>
        {YEARS.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}
    </Select>
</FormControl>

                        {/* Status */}
                        <FormControl size="small" sx={{ minWidth: 160 }}>
                            <InputLabel>Status</InputLabel>
                            <Select value={statusFilter} label="Status" onChange={e => setStatus(e.target.value)}>
                                {STATUS_OPTIONS.map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}
                            </Select>
                        </FormControl>
{/* Finance Level Filter */}
<FormControl size="small" sx={{ minWidth: 160 }}>
  <InputLabel>Finance Level</InputLabel>
  <Select value={financeLevelFilter} label="Finance Level" onChange={e => setFinanceLevel(e.target.value)}>
    <MenuItem value="">All Levels</MenuItem>
    <MenuItem value="1">Finance L1</MenuItem>
    <MenuItem value="2">Finance L2</MenuItem>
    <MenuItem value="3">Finance L3</MenuItem>
  </Select>
</FormControl>
                        {/* Department */}
                        <FormControl size="small" sx={{ minWidth: 180 }}>
                            <InputLabel>Department</InputLabel>
                            <Select value={deptFilter} label="Department" onChange={e => setDept(e.target.value)}>
                                <MenuItem value="">All Departments</MenuItem>
                                {deptOptions.map(d => (
                                    <MenuItem key={d.departmentId} value={String(d.departmentId)}>
                                        {d.departmentName}
                                    </MenuItem>
                                ))}
                            </Select>
                        </FormControl>

                        {/* Search */}
                        <TextField
                            size="small"
                            placeholder="Search user, dept, description..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            sx={{ minWidth: 240, flexGrow: 1 }}
                        />

                        {/* ADD MORE FILTERS HERE */}
                        {/* Example:
            <FormControl size="small" sx={{ minWidth: 140 }}>
                <InputLabel>Category</InputLabel>
                <Select value={categoryFilter} label="Category" onChange={e => setCategory(e.target.value)}>
                <MenuItem value="">All</MenuItem>
                </Select>
            </FormControl>
            */}
                    </Stack>
                </Paper>

                {/* ── Loading ───────────────────────────────────────── */}
                {loading && (
                    <Box display="flex" justifyContent="center" py={6}>
                        <CircularProgress />
                    </Box>
                )}

                {!loading && data && (
                    <>
                        {/* ── Summary Cards ─────────────────────────────── */}
                        <Grid container spacing={2} mb={4}>
                            {summaryCards.map(card => (
                                <Grid item xs={12} sm={6} md={4} lg key={card.label}>
                                    <SummaryCard {...card} />
                                </Grid>
                            ))}
                        </Grid>

                        {/* ── Department Breakdown ──────────────────────── */}
                        <Paper sx={{ borderRadius: 2, mb: 4, overflow: 'hidden' }}>
                            <Box sx={{ px: 3, py: 2, bgcolor: '#1e3a8a' }}>
                                <Typography variant="subtitle1" fontWeight="bold" color="#fff">
                                    Department-wise Breakdown
                                </Typography>
                            </Box>
                            <TableContainer>
                                <Table size="small">
                                    <TableHead>
                                        <TableRow sx={{ bgcolor: '#f0f4ff' }}>
                                            {['Department', 'Total', 'Approved', 'Rejected', 'Correction', 'Pending', 'Approved Amount'].map(h => (
                                                <TableCell key={h} sx={{ fontWeight: 'bold', color: '#1e3a8a' }}>{h}</TableCell>
                                            ))}
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {data.departmentBreakdown.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={7} align="center" sx={{ py: 4, color: 'text.secondary' }}>
                                                    No department data available.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            data.departmentBreakdown.map(dept => (
<TableRow 
  key={dept.departmentId} 
  hover 
  onClick={() => setDept(String(dept.departmentId))}
  sx={{ 
    '&:nth-of-type(odd)': { bgcolor: '#f8faff' },
    cursor: 'pointer',
    '&:hover': { bgcolor: '#dbeafe' }
  }}
>                                                    <TableCell sx={{ fontWeight: 500 }}>{dept.departmentName}</TableCell>
                                                    <TableCell>{dept.total}</TableCell>
                                                    <TableCell>
                                                        <Chip label={dept.approved} color="success" size="small" variant="outlined" />
                                                    </TableCell>
                                                    <TableCell>
                                                        <Chip label={dept.rejected} color="error" size="small" variant="outlined" />
                                                    </TableCell>
                                                    <TableCell>
                                                        <Chip label={dept.correction} color="warning" size="small" variant="outlined" />
                                                    </TableCell>
                                                    <TableCell>
                                                        <Chip label={dept.pending} color="info" size="small" variant="outlined" />
                                                    </TableCell>
                                                    <TableCell sx={{ fontWeight: 500, color: '#16a34a' }}>
                                                        ₹{Number(dept.approvedAmount).toFixed(2)}
                                                    </TableCell>
                                                </TableRow>
                                            ))
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Paper>

                        {/* ── Action Audit Log ──────────────────────────── */}
                        <Paper sx={{ borderRadius: 2, overflow: 'hidden' }}>
                            <Box sx={{ px: 3, py: 2, bgcolor: '#1e3a8a', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                                <Typography variant="subtitle1" fontWeight="bold" color="#fff">
                                    Action Audit Log
                                </Typography>
                                <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.7)' }}>
                                    {filteredAudit.length} record{filteredAudit.length !== 1 ? 's' : ''}
                                </Typography>
                            </Box>
                            <TableContainer sx={{ maxHeight: 520 }}>
                                <Table size="small" stickyHeader>
                                    <TableHead>
                                        <TableRow>
                                            {/* ADD MORE AUDIT LOG COLUMNS HERE */}
                                            {['Date & Time', 'Action', 'Done By', 'Request Owner', 'Department', 'Amount', 'Remarks / Correction Reason'].map(h => (
                                                <TableCell key={h} sx={{ fontWeight: 'bold', bgcolor: '#f0f4ff', color: '#1e3a8a' }}>
                                                    {h}
                                                </TableCell>
                                            ))}
                                        </TableRow>
                                    </TableHead>
                                    <TableBody>
                                        {filteredAudit.length === 0 ? (
                                            <TableRow>
                                                <TableCell colSpan={7} align="center" sx={{ py: 5, color: 'text.secondary' }}>
                                                    No audit records for the selected filters.
                                                </TableCell>
                                            </TableRow>
                                        ) : (
                                            filteredAudit.map(row => {
                                                const meta = actionMeta(row.actionType);
                                                const displayRemarks = row.correctionReason || row.remarks || '—';
                                                return (
                                                    <TableRow
                                                        key={row.historyId}
                                                        hover
                                                        sx={{ '&:nth-of-type(odd)': { bgcolor: '#f8faff' } }}
                                                    >
                                                        {/* Date */}
                                                        <TableCell sx={{ fontSize: '0.75rem', whiteSpace: 'nowrap', color: 'text.secondary' }}>
                                                            {row.actionDate
                                                                ? new Date(row.actionDate).toLocaleString('en-IN', {
                                                                    day: '2-digit', month: 'short', year: 'numeric',
                                                                    hour: '2-digit', minute: '2-digit',
                                                                })
                                                                : '—'}
                                                        </TableCell>

                                                        {/* Action type chip */}
                                                        <TableCell>
                                                            <Chip
                                                                label={meta.label}
                                                                color={meta.color}
                                                                size="small"
                                                                sx={{ fontSize: '0.7rem' }}
                                                            />
                                                        </TableCell>

                                                        {/* Who did the action */}
                                                        <TableCell sx={{ fontWeight: 500 }}>
                                                            {row.actionByName || '—'}
                                                        </TableCell>

                                                        {/* Request owner (who submitted) */}
                                                        <TableCell>{row.userName || '—'}</TableCell>

                                                        {/* Department */}
                                                        <TableCell>{row.departmentName || '—'}</TableCell>

                                                        {/* Amount */}
                                                        <TableCell sx={{ fontWeight: 500 }}>
                                                            {row.amount != null ? `₹${Number(row.amount).toFixed(2)}` : '—'}
                                                        </TableCell>

                                                        {/* Remarks / correction reason */}
                                                        <TableCell sx={{ maxWidth: 260 }}>
                                                            <Tooltip title={displayRemarks} placement="top">
                                                                <Typography variant="caption" sx={{
                                                                    display: '-webkit-box',
                                                                    WebkitLineClamp: 2,
                                                                    WebkitBoxOrient: 'vertical',
                                                                    overflow: 'hidden',
                                                                    color: row.correctionReason ? '#d97706' : 'text.primary',
                                                                }}>
                                                                    {displayRemarks}
                                                                </Typography>
                                                            </Tooltip>
                                                        </TableCell>

                                                        {/* ADD MORE AUDIT LOG COLUMNS HERE */}
                                                        {/* Example: expense ID, batch reference, category name */}
                                                    </TableRow>
                                                );
                                            })
                                        )}
                                    </TableBody>
                                </Table>
                            </TableContainer>
                        </Paper>
                    </>
                )}

                {!loading && !data && !error && (
                    <Box textAlign="center" py={8}>
                        <AssessmentIcon sx={{ fontSize: 64, color: 'text.secondary', mb: 1 }} />
                        <Typography color="text.secondary">Select filters and click Refresh to load analytics.</Typography>
                    </Box>
                )}
            </Box>
        );
    }