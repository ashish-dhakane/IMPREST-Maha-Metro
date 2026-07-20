import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  AppBar, Toolbar, IconButton, Typography, Box, CssBaseline, useMediaQuery,
  Button, Modal, Paper, FormControl, InputLabel, Select, MenuItem, TextField,
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  Grid, Card, CardContent, Chip, CircularProgress, Snackbar, Alert,
  Badge, Divider, Stack, Collapse, List, ListItem, ListItemText, Link,
  Tooltip, Avatar
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import LogoutIcon from "@mui/icons-material/Logout";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import VisibilityIcon from "@mui/icons-material/Visibility";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import RefreshIcon from "@mui/icons-material/Refresh";
import AssignmentIcon from "@mui/icons-material/Assignment";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import GroupIcon from "@mui/icons-material/Group";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import CurrencyRupeeIcon from "@mui/icons-material/CurrencyRupee";
import AccountBalanceIcon from "@mui/icons-material/AccountBalance";
import DownloadIcon from "@mui/icons-material/Download";
import { useAuth } from "../contexts/AuthContext";
import expenseApi from "../api/expenseApi";
import departmentApi from "../api/departmentApi";
import { formatDateTime } from "../utils/dateFormatter";
import NotificationBell from "../components/NotificationBell";
import WorkflowTracker from "../components/WorkflowTracker";
import FinanceAnalytics from "../components/FinanceAnalytics";
import { useLocation, useNavigate } from "react-router-dom";

// ── helpers ──────────────────────────────────────────────
const formatCurrency = (n) =>
  isNaN(n) ? "₹0.00" : `₹${Number(n).toFixed(2)}`;

const cleanFileName = (name = "") => {
  const parts = name.split("_");
  return parts.length > 1 ? parts.slice(1).join("_") : name;
};

const workflowLabel = (ws) => {
  switch (ws) {
    case 0: return { label: "Draft", color: "default" };
    case 1: return { label: "Submitted", color: "info" };
    case 2: return { label: "Manager Review", color: "warning" };
    case 3: return { label: "Pending Finance L1", color: "warning" };
    case 4: return { label: "Approved", color: "success" };
    case 5: return { label: "Finance Rejected", color: "error" };
    case 7: return { label: "Manager Rejected", color: "error" };
    case 8: return { label: "Pending Finance L2", color: "warning" };
    case 9: return { label: "Pending Finance L3", color: "warning" };
    case 10: return { label: "Correction Requested", color: "info" };
    case 11: return { label: "Pending Final Approval", color: "warning" };
    default: return { label: "Unknown", color: "default" };
  }
};

const months = [
  { value: 1, label: "January" }, { value: 2, label: "February" }, { value: 3, label: "March" },
  { value: 4, label: "April" }, { value: 5, label: "May" }, { value: 6, label: "June" },
  { value: 7, label: "July" }, { value: 8, label: "August" }, { value: 9, label: "September" },
  { value: 10, label: "October" }, { value: 11, label: "November" }, { value: 12, label: "December" },
];
// ── Department Card ────────────────────────────────────────
const DepartmentCard = ({ dept, onClick }) => (
  <Card
    onClick={onClick}
    sx={{
      position: "relative",
      minHeight: 140,
      borderRadius: 3,
      cursor: "pointer",
      background: dept.pendingCount > 0
        ? "linear-gradient(135deg, #fff7f7 0%, #ffeaea 100%)"
        : "linear-gradient(135deg, #f8fffe 0%, #e8f5e9 100%)",
      border: dept.pendingCount > 0 ? "2px solid #ef4444" : "1.5px solid #c8e6c9",
      boxShadow: dept.pendingCount > 0
        ? "0 4px 20px rgba(239,68,68,0.18)"
        : "0 2px 12px rgba(0,0,0,0.07)",
      transition: "all 0.25s ease",
      "&:hover": { transform: "translateY(-5px)", boxShadow: "0 8px 28px rgba(0,0,0,0.14)" },
    }}
  >
    {dept.pendingCount > 0 && (
      <NotificationsActiveIcon
        color="error"
        sx={{ position: "absolute", top: 14, right: 14 }}
      />
    )}
    <CardContent sx={{ pt: 3 }}>
      <Typography variant="h6" fontWeight="bold" color={dept.pendingCount > 0 ? "#c62828" : "#2e7d32"}>
        {dept.departmentName}
      </Typography>
      <Typography variant="h4" fontWeight="bold" sx={{ my: 1 }}>
        {dept.pendingCount > 0 ? "⚠️" : "✓"}
      </Typography>
      <Typography variant="body2" color={dept.pendingCount > 0 ? "#c62828" : "#2e7d32"}>
        {dept.pendingCount > 0 ? "requests pending" : "no pending requests"}
      </Typography>
    </CardContent>
  </Card>
);
const BatchGroup = ({
  batch, token, onApprove, onReject, onCorrection, onApproveBatch, onViewAttachment, onTrack, financeLevel, pendingStatusForUser, highlightedExpenseId
}) => {
  const containsHighlighted = useMemo(() => {
    return highlightedExpenseId && batch.expenses.some(e => String(e.expenseId) === String(highlightedExpenseId) || String(e.expense_id) === String(highlightedExpenseId));
  }, [batch, highlightedExpenseId]);

  const [open, setOpen] = useState(true);

  useEffect(() => {
    if (containsHighlighted) {
      setOpen(true);
    }
  }, [containsHighlighted]);

  const pendingCount = batch.expenses.filter(e => e.workflowStatus === pendingStatusForUser).length;
  const totalAmount = batch.expenses.reduce((s, e) => s + parseFloat(e.amount || 0), 0);

  return (
    <Paper sx={{ mb: 2, borderRadius: 2, overflow: "hidden", boxShadow: 2 }}>
      <Box
        sx={{
          display: "flex", alignItems: "center", px: 2, py: 1.5,
          background: "linear-gradient(90deg, #1e40af 0%, #2563eb 100%)",
          color: "white", cursor: "pointer"
        }}
        onClick={() => setOpen(o => !o)}
      >
        <Avatar sx={{ width: 32, height: 32, mr: 1.5, bgcolor: "rgba(255,255,255,0.2)", fontSize: 14 }}>
          <GroupIcon fontSize="small" />
        </Avatar>
        <Box sx={{ flexGrow: 1 }}>
          <Typography fontWeight="bold">{batch.userName}</Typography>
          <Typography variant="caption" sx={{ opacity: 0.85 }}>
            {batch.expenses.length} item{batch.expenses.length !== 1 ? "s" : ""} · {formatCurrency(totalAmount)}
          </Typography>
        </Box>
        {pendingCount > 0 && (
          <Chip label={`${pendingCount} pending`} color="warning" size="small" sx={{ mr: 1 }} />
        )}
        {pendingCount > 0 && (
          <Tooltip title="Approve entire batch (Enterprise)">
            <Button
              size="small" variant="contained" color="success"
              startIcon={<DoneAllIcon />}
              sx={{ mr: 1, fontSize: 12 }}
              onClick={(e) => { e.stopPropagation(); onApproveBatch(batch.batchReferenceId); }}
            >
              Approve All
            </Button>
          </Tooltip>
        )}
        {open ? <ExpandLessIcon /> : <ExpandMoreIcon />}
      </Box>

      <Collapse in={open}>
        <TableContainer>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ background: "#f5f5f5" }}>
                <TableCell>#</TableCell>
                <TableCell>Date</TableCell>
                <TableCell>Particulars</TableCell>
                <TableCell>Category</TableCell>
                <TableCell align="right">Amount</TableCell>
                <TableCell>Status</TableCell>
                <TableCell>Remark / Reason</TableCell>
                <TableCell>Files</TableCell>
                <TableCell>Actions</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {batch.expenses.map((row, idx) => {
                const ws = workflowLabel(row.workflowStatus);
                const isPending = row.workflowStatus === pendingStatusForUser;
                const attachments = row.attachments || [];
                const isHighlighted = highlightedExpenseId && (String(row.expenseId) === String(highlightedExpenseId) || String(row.expense_id) === String(highlightedExpenseId));

                return (
                  <TableRow
                    key={row.expenseId}
                    id={`expense-row-${row.expenseId}`}
                    hover
                    sx={{
                      transition: "background-color 0.5s ease",
                      backgroundColor: isHighlighted ? "rgba(254, 240, 138, 0.6)" : "inherit",
                      animation: isHighlighted ? "pulseHighlight 1s infinite alternate" : "none",
                    }}
                  >
                    <TableCell>{idx + 1}</TableCell>
                    <TableCell>{formatDateTime(row.createdAt)}</TableCell>
                    <TableCell sx={{ maxWidth: 200 }}>
                      <Typography variant="body2" noWrap title={row.particulars}>
                        {row.particulars}
                      </Typography>
                    </TableCell>
                    <TableCell>{row.categoryName || "—"}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: "bold" }}>
                      {formatCurrency(row.amount)}
                    </TableCell>
                    <TableCell>
                      <Chip label={ws.label} color={ws.color} size="small" />
                    </TableCell>
                    <TableCell sx={{ maxWidth: 180 }}>
                      {row.financeRejectionReason || row.rejectionReason ? (
                        <Typography variant="caption" color="error.main">
                          {row.financeRejectionReason || row.rejectionReason}
                        </Typography>
                      ) : row.remark ? (
                        <Typography variant="caption" color="text.secondary">
                          {row.remark}
                        </Typography>
                      ) : "—"}
                    </TableCell>
                    <TableCell>
                      {attachments.length > 0 ? (
                        <Stack direction="row" spacing={0.5} flexWrap="wrap">
                          {attachments.map((att, i) => (
                            <Tooltip key={i} title={cleanFileName(att.fileName || '')}>
                              <IconButton
                                size="small"
                                onClick={() => onViewAttachment(att)}
                                sx={{ color: "#1e40af" }}
                              >
                                <AttachFileIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          ))}
                        </Stack>
                      ) : (
                        row.hasAttachments ? (
                          <Chip label="Files" size="small" icon={<AttachFileIcon />}
                            onClick={() => onViewAttachment(null, row.expenseId)} />
                        ) : "—"
                      )}
                    </TableCell>
                    <TableCell>
                      <Stack direction="row" spacing={0.5} alignItems="center">
                        {isPending && (
                          <>
                            <Tooltip title="Approve (Enterprise)">
                              <Button
                                size="small" variant="contained" color="success"
                                onClick={() => onApprove(row.expenseId)}
                                sx={{ minWidth: 0, px: 1 }}
                              >
                                <CheckIcon fontSize="small" />
                              </Button>
                            </Tooltip>
                            <Tooltip title="Reject (Enterprise)">
                              <Button
                                size="small" variant="contained" color="error"
                                onClick={() => onReject(row.expenseId)}
                                sx={{ minWidth: 0, px: 1 }}
                              >
                                <CloseIcon fontSize="small" />
                              </Button>
                            </Tooltip>
                            <Tooltip title="Request Correction">
                              <Button
                                size="small" variant="contained" color="info"
                                onClick={() => onCorrection(row.expenseId)}
                                sx={{ minWidth: 0, px: 1 }}
                              >
                                <AssignmentIcon fontSize="small" />
                              </Button>
                            </Tooltip>
                          </>
                        )}
                        <Tooltip title="Track workflow timeline">
                          <Button
                            size="small" variant="outlined" color="primary"
                            onClick={() => onTrack(row.expenseId)}
                            sx={{ minWidth: 0, px: 1 }}
                          >
                            Track
                          </Button>
                        </Tooltip>
                      </Stack>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      </Collapse>
    </Paper>
  );
};

export default function FinanceDashboard() {
  const { token, logoutUser, user, triggerGlobalRefresh, globalRefreshTrigger, socket } = useAuth();
  const isDesktop = useMediaQuery("(min-width:600px)");
  const today = new Date();
  const location = useLocation();
  const navigate = useNavigate();

  const [selectedMonth, setSelectedMonth] = useState(today.getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(today.getFullYear());
  const years = useMemo(() => Array.from({ length: 3 }, (_, i) => today.getFullYear() - i), []);

  const [view, setView] = useState("home");
  const [selectedDept, setSelectedDept] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [homeLoading, setHomeLoading] = useState(false);
  const [batches, setBatches] = useState([]);
  const [deptLoading, setDeptLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [highlightedExpenseId, setHighlightedExpenseId] = useState(null);
  const [trackOpen, setTrackOpen] = useState(false);
  const [trackExpenseId, setTrackExpenseId] = useState(null);

  const financeLevel = useMemo(() => {
    if (!user?.role) return 1;
    const r = user.role.toLowerCase().trim();
    if (r === "finance l1") return 1;
    if (r === "finance l2") return 2;
    if (r === "finance l3") return 3;
    return 1;
  }, [user]);

  const pendingStatusForUser = useMemo(() => {
    if (financeLevel === 2) return 8;
    if (financeLevel === 3) return 9;
    return 3;
  }, [financeLevel]);

  const [actionExpenseId, setActionExpenseId] = useState(null);
  const [actionType, setActionType] = useState(null); 
  const [actionRemarks, setActionRemarks] = useState("");
  const [actionModalOpen, setActionModalOpen] = useState(false);
  const [batchApproveId, setBatchApproveId] = useState(null);
  const [batchRemarks, setBatchRemarks] = useState("");
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [attachModal, setAttachModal] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const [attachLoading, setAttachLoading] = useState(false);
  const [snack, setSnack] = useState({ open: false, msg: "", sev: "success" });
  const openSnack = (msg, sev = "success") => setSnack({ open: true, msg, sev });
  const closeSnack = () => setSnack(s => ({ ...s, open: false }));

  const [sidebarView, setSidebarView] = useState("dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [historyData, setHistoryData] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyFilter, setHistoryFilter] = useState("All"); 
  const [historySearch, setHistorySearch] = useState("");
  
  // Change 1
  const [historyFinanceLevel, setHistoryFinanceLevel] = useState('');

  const [historyMonth, setHistoryMonth] = useState(today.getMonth() + 1);
  const [historyYear, setHistoryYear] = useState(today.getFullYear());
  const [historyStartMonth, setHistoryStartMonth] = useState(today.getMonth() + 1);
  const [historyStartYear, setHistoryStartYear] = useState(today.getFullYear());
  const [historyEndMonth, setHistoryEndMonth] = useState(today.getMonth() + 7 > 12 ? (today.getMonth() + 7) - 12 : today.getMonth() + 7);
  const [historyEndYear, setHistoryEndYear] = useState(today.getMonth() + 7 > 12 ? today.getFullYear() + 1 : today.getFullYear());

  useEffect(() => {
    const handleUrlNotification = async () => {
      const openId = location.state?.openExpenseId;
      if (!openId || !token) return;

      try {
        const exp = await expenseApi.getExpenseWithAttachments(openId, token);
        if (exp) {
          const targetDeptId = exp.departmentId || exp.department_id;
          const targetMonth = exp.monthOfExpense ? new Date(exp.monthOfExpense).getMonth() + 1 : null;
          const targetYear = exp.monthOfExpense ? new Date(exp.monthOfExpense).getFullYear() : null;

          if (targetMonth) setSelectedMonth(targetMonth);
          if (targetYear) setSelectedYear(targetYear);

          const depts = await expenseApi.getDepartmentsWithPendingCount(token, pendingStatusForUser, targetMonth || selectedMonth, targetYear || selectedYear);
          setDepartments(depts);
          const foundDept = depts.find(d => String(d.departmentId) === String(targetDeptId));
          if (foundDept) {
            setSelectedDept(foundDept);
            setView("dept");
            setStatusFilter("All");
            search("");

            const grouped = await expenseApi.getExpensesGroupedByBatch(token, foundDept.departmentId, targetMonth || selectedMonth, targetYear || selectedYear);
            setBatches(grouped);
          }

          setHighlightedExpenseId(openId);
          navigate(location.pathname, { replace: true, state: {} });

          setTimeout(() => {
            const el = document.getElementById(`expense-row-${openId}`);
            if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
          }, 600);

          setTimeout(() => setHighlightedExpenseId(null), 3500);
        }
      } catch (err) {
        console.error("Error navigating from notification:", err);
      }
    };
    handleUrlNotification();
  }, [location.state, token, navigate, pendingStatusForUser, search, selectedMonth, selectedYear]);

  const loadHome = useCallback(async () => {
    if (!token) return;
    setHomeLoading(true);
    try {
      const depts = await expenseApi.getDepartmentsWithPendingCount(token, pendingStatusForUser, selectedMonth, selectedYear);
      setDepartments(Array.isArray(depts) ? depts : []);
    } catch (err) {
      console.error("loadHome error:", err);
      try {
        const depts = await departmentApi.getAllDepartments(token);
        setDepartments(Array.isArray(depts?.data || depts) ? (depts?.data || depts) : []);
      } catch (e2) {
        openSnack("Failed to load departments.", "error");
      }
    } finally {
      setHomeLoading(false);
    }
  }, [token, pendingStatusForUser, selectedMonth, selectedYear]);

  useEffect(() => { loadHome(); }, [token, selectedMonth, selectedYear, pendingStatusForUser, loadHome]);

  const loadDept = useCallback(async (dept) => {
    if (!token || !dept) return;
    setDeptLoading(true);
    try {
      const grouped = await expenseApi.getExpensesGroupedByBatch(token, dept.departmentId, selectedMonth, selectedYear);
      const filtered = (Array.isArray(grouped) ? grouped : []).map(batch => ({
        ...batch,
        expenses: batch.expenses.filter(e => e.workflowStatus === pendingStatusForUser)
      })).filter(batch => batch.expenses.length > 0);
      setBatches(filtered);
    } catch (err) {
      console.error("loadDept error:", err);
      openSnack("Failed to load department expenses.", "error");
      setBatches([]);
    } finally {
      setDeptLoading(false);
    }
  }, [token, selectedMonth, selectedYear, pendingStatusForUser]);

  const handleSelectDept = (dept) => {
    setSelectedDept(dept);
    setView("dept");
    setStatusFilter("All");
    setSearch("");
    loadDept(dept);
  };

  const loadHistory = useCallback(async () => {
    if (!token) return;
    setHistoryLoading(true);
    try {
      const allDepts = await expenseApi.getDepartmentsWithPendingCount(token, undefined, historyStartMonth, historyStartYear);
      const deptList = Array.isArray(allDepts) ? allDepts : [];
      let allBatches = [];
      for (const dept of deptList) {
        try {
          const grouped = await expenseApi.getExpensesGroupedByBatch(token, dept.departmentId, historyStartMonth, historyStartYear);
          if (Array.isArray(grouped)) allBatches = allBatches.concat(grouped);
        } catch (_e) { }
      }
      const allExpenses = allBatches.flatMap(b => (b.expenses || []).map(e => ({ ...e, batchReferenceId: b.batchReferenceId, departmentName: b.departmentName || dept?.departmentName })));
      setHistoryData(allExpenses);
    } catch (err) {
      console.error("loadHistory error:", err);
      openSnack("Failed to load history.", "error");
      setHistoryData([]);
    } finally {
      setHistoryLoading(false);
    }
  }, [token, historyStartMonth, historyStartYear, historyEndMonth, historyEndYear]);

  useEffect(() => {
    if (sidebarView === "history" || sidebarView === "summary") loadHistory();
  }, [sidebarView, historyStartMonth, historyStartYear, historyEndMonth, historyEndYear, loadHistory]);

  useEffect(() => {
    if (!socket) return;
    const handleFinanceRefresh = () => {
      loadHome();
      if (selectedDept) loadDept(selectedDept);
      if (sidebarView === "history" || sidebarView === "summary") loadHistory();
    };
    socket.on("finance_refresh", handleFinanceRefresh);
    socket.on("expense_status_updated", handleFinanceRefresh);
    socket.on("dashboard_refresh", handleFinanceRefresh);
    return () => {
      socket.off("finance_refresh", handleFinanceRefresh);
      socket.off("expense_status_updated", handleFinanceRefresh);
      socket.off("dashboard_refresh", handleFinanceRefresh);
    };
  }, [socket, selectedDept, sidebarView, loadHome, loadDept, loadHistory]);

  useEffect(() => {
    const iv = setInterval(() => {
      loadHome();
      if (selectedDept) loadDept(selectedDept);
    }, 2 * 60 * 1000);
    return () => clearInterval(iv);
  }, [selectedDept, loadHome, loadDept]);

  useEffect(() => {
    loadHome();
    if (selectedDept) loadDept(selectedDept);
  }, [globalRefreshTrigger, loadHome, loadDept]);

  const filteredBatches = useMemo(() => {
    let list = [...batches];
    if (statusFilter === "Pending") {
      list = list.map(b => ({ ...b, expenses: b.expenses.filter(e => e.workflowStatus === pendingStatusForUser) })).filter(b => b.expenses.length > 0);
    } else if (statusFilter === "Approved") {
      list = list.map(b => ({ ...b, expenses: b.expenses.filter(e => e.workflowStatus === 4) })).filter(b => b.expenses.length > 0);
    } else if (statusFilter === "Rejected") {
      list = list.map(b => ({ ...b, expenses: b.expenses.filter(e => e.workflowStatus === 5) })).filter(b => b.expenses.length > 0);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(b =>
        (b.userName || "").toLowerCase().includes(q) ||
        b.expenses.some(e => (e.particulars || "").toLowerCase().includes(q) || (e.categoryName || "").toLowerCase().includes(q))
      );
    }
    return list;
  }, [batches, statusFilter, search, pendingStatusForUser]);

  const openActionModal = (expenseId, type) => {
    setActionExpenseId(expenseId);
    setActionType(type);
    setActionRemarks("");
    setActionModalOpen(true);
  };

  const doAction = async () => {
    if (!actionExpenseId || !actionType) return;
    if ((actionType === "reject" || actionType === "correction") && !actionRemarks.trim()) {
      openSnack("Comment / reason is required.", "error");
      return;
    }
    try {
      if (actionType === "approve") {
        let nextStatus = 8;
        if (pendingStatusForUser === 3) nextStatus = 8;
        else if (pendingStatusForUser === 8) nextStatus = 9;
        else if (pendingStatusForUser === 9) nextStatus = 4;
        await expenseApi.updateExpenseWorkflow(actionExpenseId, nextStatus, token, actionRemarks);
        openSnack("Expense approved and forwarded successfully!", "success");
      } else if (actionType === "reject") {
        await expenseApi.updateExpenseWorkflow(actionExpenseId, 5, token, actionRemarks);
        openSnack("Expense rejected successfully.", "info");
      } else if (actionType === "correction") {
        await expenseApi.updateExpenseWorkflow(actionExpenseId, 10, token, actionRemarks);
        openSnack("Sent back to user for correction.", "warning");
      }
      setActionModalOpen(false);
      triggerGlobalRefresh();
      loadHome();
      if (selectedDept) loadDept(selectedDept);
    } catch (err) {
      console.error("Action error:", err);
      openSnack("Action failed. Please try again.", "error");
    }
  };

  const openBatchModal = (batchId) => {
    setBatchApproveId(batchId);
    setBatchRemarks("");
    setBatchModalOpen(true);
  };

  const doApproveBatch = async () => {
    if (!batchApproveId) return;
    try {
      const targetBatch = batches.find(b => b.batchReferenceId === batchApproveId);
      if (targetBatch) {
        let nextStatus = 8;
        if (pendingStatusForUser === 3) nextStatus = 8;
        else if (pendingStatusForUser === 8) nextStatus = 9;
        else if (pendingStatusForUser === 9) nextStatus = 4;
        const pendingIds = targetBatch.expenses.filter(e => e.workflowStatus === pendingStatusForUser).map(e => e.expenseId);
        for (const id of pendingIds) await expenseApi.updateExpenseWorkflow(id, nextStatus, token, batchRemarks);
        openSnack("Entire batch approved successfully!", "success");
      }
      setBatchModalOpen(false);
      triggerGlobalRefresh();
      loadHome();
      if (selectedDept) loadDept(selectedDept);
    } catch (err) {
      console.error("Batch approve error:", err);
      openSnack("Batch approval failed.", "error");
    }
  };

  const handleViewAttachment = async (att, expenseId) => {
    setAttachLoading(true);
    setAttachModal(true);
    setAttachments([]);
    try {
      if (att) {
        const url = att.filePath?.startsWith("http") ? att.filePath : `http://localhost:4000/${att.filePath}`;
        setAttachments([{ fileName: att.fileName || "File", url }]);
      } else if (expenseId) {
        const exp = await expenseApi.getExpenseWithAttachments(expenseId, token).catch(() => null);
        if (exp?.attachments) {
          const mapped = exp.attachments.map(a => ({
            fileName: a.fileName || a.file_name || "File",
            url: `http://localhost:4000/${a.filePath || a.file_path}`
          }));
          setAttachments(mapped);
        }
      }
    } catch (err) {
      console.error("Attachment error:", err);
      openSnack("Could not load attachments.", "error");
    } finally {
      setAttachLoading(false);
    }
  };

  const handleTrackExpense = (expenseId) => {
    setTrackExpenseId(expenseId);
    setTrackOpen(true);
  };

  const totalPending = useMemo(() => departments.reduce((s, d) => s + (parseInt(d.pendingCount) || 0), 0), [departments]);

  const sidebarNavItems = [
    { key: "dashboard", label: "Dashboard", icon: "📊" },
    { key: "summary", label: "Imprest List Summary", icon: "📋" },
    { key: "analytics", label: "Analytics / Statistics", icon: "📈" },
  ];

  const handleSidebarNav = (key) => {
    setSidebarView(key);
    if (["dashboard", "pending", "summary", "analytics"].includes(key)) {
      setView("home");
      setSelectedDept(null);
    }
  };

  const SIDEBAR_WIDTH = 220;
  const FinanceAppBar = (
    <AppBar position="fixed" sx={{ background: "linear-gradient(to right, #2563eb, #1e40af)", zIndex: 1300 }}>
      <Toolbar sx={{ justifyContent: "space-between" }}>
        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          <IconButton color="inherit" onClick={() => setSidebarOpen(o => !o)}>
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" fontWeight="bold">
            Finance {financeLevel === 3 ? "Final Approval" : `L${financeLevel}`} Dashboard
            {view === "dept" && selectedDept ? ` — ${selectedDept.departmentName}` : ""}
          </Typography>
        </Box>
        <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
          {view === "dept" && (
            <Button color="inherit" startIcon={<ArrowBackIcon />} onClick={() => { setView("home"); setSelectedDept(null); }}>
              Back
            </Button>
          )}
          <NotificationBell />
          <Button color="inherit" onClick={logoutUser} startIcon={<LogoutIcon />}>Logout</Button>
        </Box>
      </Toolbar>
    </AppBar>
  );

  const SidebarNav = (
    <Box sx={{ width: sidebarOpen ? SIDEBAR_WIDTH : 0, minHeight: "100vh", background: "linear-gradient(180deg, #1e3a8a 0%, #1e40af 100%)", position: "fixed", top: 0, left: 0, zIndex: 1200, pt: "64px", transition: "width 0.25s ease", overflow: "hidden", boxShadow: sidebarOpen ? "4px 0 20px rgba(0,0,0,0.15)" : "none" }}>
      <Box sx={{ p: 1.5, pt: 2 }}>
        <Typography variant="caption" sx={{ color: "rgba(255,255,255,0.45)", pl: 1, textTransform: "uppercase", letterSpacing: 1 }}>Navigation</Typography>
        {sidebarNavItems.map((item, idx) => {
          const isActive = sidebarView === item.key;
          const addDivider = item.key === "analytics";
          return (
            <Box key={item.key}>
              {addDivider && <Box sx={{ my: 1.5, mx: 1, borderBottom: "1px solid rgba(255,255,255,0.12)" }} />}
              <Box onClick={() => handleSidebarNav(item.key)} sx={{ display: "flex", alignItems: "center", gap: 1.5, p: 1.5, mt: 0.5, borderRadius: 2, cursor: "pointer", bgcolor: isActive ? "rgba(255,255,255,0.2)" : "transparent", color: isActive ? "#fff" : "rgba(255,255,255,0.75)", fontWeight: isActive ? "bold" : "normal", borderLeft: isActive ? "3px solid #93c5fd" : "3px solid transparent", transition: "all 0.2s", "&:hover": { bgcolor: "rgba(255,255,255,0.12)", color: "#fff" }, whiteSpace: "nowrap" }}>
                <Typography sx={{ fontSize: 17 }}>{item.icon}</Typography>
                <Typography variant="body2" sx={{ fontWeight: "inherit", color: "inherit" }}>{item.label}</Typography>
              </Box>
            </Box>
          );
        })}
      </Box>
    </Box>
  );

  const filteredHistory = useMemo(() => {
    let list = historyData;
    const startDate = new Date(historyStartYear, historyStartMonth - 1, 1);
    const endDate = new Date(historyEndYear, historyEndMonth, 0); 
    list = list.filter(e => {
      const expDate = new Date(e.createdAt);
      return expDate >= startDate && expDate <= endDate;
    });

    // Change 3
    if (historyFinanceLevel === 'l1') list = list.filter(e => e.workflowStatus === 3);
    else if (historyFinanceLevel === 'l2') list = list.filter(e => e.workflowStatus === 8);
    else if (historyFinanceLevel === 'l3') list = list.filter(e => e.workflowStatus === 9);

    if (historyFilter === "Approved") list = list.filter(e => e.workflowStatus === 4);
    else if (historyFilter === "Rejected") list = list.filter(e => e.workflowStatus === 5);
    else if (historyFilter === "Correction Required") list = list.filter(e => e.workflowStatus === 10);
    else if (historyFilter === "Pending") list = list.filter(e => [3, 8, 9, 11].includes(e.workflowStatus));
    if (historySearch.trim()) {
      const q = historySearch.toLowerCase();
      list = list.filter(e => (e.userName || "").toLowerCase().includes(q) || (e.particulars || "").toLowerCase().includes(q) || (e.batchReferenceId || "").toString().includes(q) || (e.departmentName || "").toLowerCase().includes(q));
    }
    return list;
  // Change 4
  }, [historyData, historyFilter, historySearch, historyStartMonth, historyStartYear, historyEndMonth, historyEndYear, historyFinanceLevel]);

  const mainContentSx = { ml: sidebarOpen ? `${SIDEBAR_WIDTH}px` : 0, transition: "margin-left 0.25s ease", minHeight: "100vh", flexGrow: 1, width: 0, background: "linear-gradient(135deg, #eff6ff 0%, #e0e7ff 100%)" };

  if (sidebarView === "analytics") {
    return (
      <Box sx={{ display: "flex" }}>
        <CssBaseline />
        {FinanceAppBar}
        {SidebarNav}
        <Box sx={mainContentSx}>
          <Toolbar />
          <Box sx={{ p: 3, flex: "none" }}><FinanceAnalytics token={token} socket={socket} financeLevel={financeLevel} /></Box>
          <Snackbar open={snack.open} autoHideDuration={5000} onClose={closeSnack} anchorOrigin={{ vertical: "top", horizontal: "center" }}><Alert onClose={closeSnack} severity={snack.sev} sx={{ minWidth: 320 }}>{snack.msg}</Alert></Snackbar>
        </Box>
      </Box>
    );
  }

  if (view === "home" && sidebarView !== "history" && sidebarView !== "summary") {
    return (
      <Box sx={{ display: "flex", minHeight: "100vh", background: "linear-gradient(135deg, #eff6ff 0%, #e0e7ff 100%)" }}>
        <CssBaseline />
        {FinanceAppBar}
        {SidebarNav}
        <Box sx={mainContentSx}>
          <Toolbar />
          <Box sx={{ p: 3, flex: "none" }}>
            <Stack direction={{ xs: "column", sm: "row" }} justifyContent="space-between" alignItems={{ sm: "center" }} mb={3}>
              <Box>
                <Typography variant="h5" fontWeight="bold" color="#1e3a8a">{sidebarView === "pending" ? "⏳ Pending Requests" : `Welcome, ${user?.userName || "Finance User"}`}</Typography>
                <Typography variant="body2" color="text.secondary">{totalPending} total pending request{totalPending !== 1 ? "s" : ""} across all departments at your level</Typography>
              </Box>
              <Stack direction="row" gap={1} mt={{ xs: 2, sm: 0 }} alignItems="center">
                
                <FormControl size="small" sx={{ minWidth: 130 }}><InputLabel>Month</InputLabel><Select value={selectedMonth} label="Month" onChange={e => setSelectedMonth(e.target.value)}>{months.map(m => <MenuItem key={m.value} value={m.value}>{m.label}</MenuItem>)}</Select></FormControl>
                <FormControl size="small" sx={{ minWidth: 100 }}><InputLabel>Year</InputLabel><Select value={selectedYear} label="Year" onChange={e => setSelectedYear(e.target.value)}>{years.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}</Select></FormControl>
                <Button startIcon={<RefreshIcon />} onClick={loadHome} variant="outlined">Refresh</Button>
              </Stack>
            </Stack>
            {homeLoading ? <Box display="flex" justifyContent="center" py={6}><CircularProgress /></Box> : (
              <Grid container spacing={2}>
                {departments.map(dept => (<Grid item xs={12} sm={6} md={4} lg={3} key={dept.departmentId}><DepartmentCard dept={dept} onClick={() => handleSelectDept(dept)} /></Grid>))}
                {departments.length === 0 && (<Grid item xs={12}><Box textAlign="center" py={6}><AssignmentIcon sx={{ fontSize: 60, color: "text.secondary", mb: 1 }} /><Typography color="text.secondary">No departments found with pending claims.</Typography></Box></Grid>)}
              </Grid>
            )}
          </Box>
          <Snackbar open={snack.open} autoHideDuration={5000} onClose={closeSnack} anchorOrigin={{ vertical: "top", horizontal: "center" }}><Alert onClose={closeSnack} severity={snack.sev} sx={{ minWidth: 320 }}>{snack.msg}</Alert></Snackbar>
        </Box>
      </Box>
    );
  }

  if (sidebarView === "history" || sidebarView === "summary") {
    const isHistory = sidebarView === "history";
    return (
      <Box sx={{ display: "flex" }}>
        <CssBaseline />
        {FinanceAppBar}
        {SidebarNav}
        <Box sx={mainContentSx}>
          <Toolbar />
          <Box sx={{ p: 3, flex: "none" }}>
            <Typography variant="h5" fontWeight="bold" color="#1e3a8a" mb={2}>{isHistory ? "🗂️ Old Requests / History" : "📋 Imprest List Summary"}</Typography>
            <Paper sx={{ p: 2, mb: 3, borderRadius: 2 }}>
              <Stack direction={{ xs: "column", sm: "row" }} gap={2} alignItems="center" flexWrap="wrap">
                
                <FormControl size="small" sx={{ minWidth: 130 }}><InputLabel>From Month</InputLabel><Select value={historyStartMonth} label="From Month" onChange={e => setHistoryStartMonth(e.target.value)}>{months.map(m => <MenuItem key={m.value} value={m.value}>{m.label}</MenuItem>)}</Select></FormControl>
                <FormControl size="small" sx={{ minWidth: 100 }}><InputLabel>From Year</InputLabel><Select value={historyStartYear} label="From Year" onChange={e => setHistoryStartYear(e.target.value)}>{years.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}</Select></FormControl>
                <FormControl size="small" sx={{ minWidth: 130 }}><InputLabel>To Month</InputLabel><Select value={historyEndMonth} label="To Month" onChange={e => setHistoryEndMonth(e.target.value)}>{months.map(m => <MenuItem key={m.value} value={m.value}>{m.label}</MenuItem>)}</Select></FormControl>
                <FormControl size="small" sx={{ minWidth: 100 }}><InputLabel>To Year</InputLabel><Select value={historyEndYear} label="To Year" onChange={e => setHistoryEndYear(e.target.value)}>{years.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}</Select></FormControl>
                <FormControl size="small" sx={{ minWidth: 180 }}><InputLabel>Status Filter</InputLabel><Select value={historyFilter} label="Status Filter" onChange={e => setHistoryFilter(e.target.value)}>{["All", "Approved", "Rejected", "Correction Required", "Pending"].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}</Select></FormControl>
                
                {/* Change 2 */}
                <FormControl size="small" sx={{ minWidth: 160 }}>
                  <InputLabel>Finance Level</InputLabel>
                  <Select value={historyFinanceLevel} label="Finance Level" onChange={e => setHistoryFinanceLevel(e.target.value)}>
                    <MenuItem value="">All Levels</MenuItem>
                    <MenuItem value="l1">Finance L1</MenuItem>
                    <MenuItem value="l2">Finance L2</MenuItem>
                    <MenuItem value="l3">Finance L3</MenuItem>
                  </Select>
                </FormControl>

                <TextField size="small" placeholder="Search..." value={historySearch} onChange={e => setHistorySearch(e.target.value)} sx={{ minWidth: 260, flexGrow: 1 }} />
                <Button startIcon={<RefreshIcon />} onClick={loadHistory} variant="outlined">Refresh</Button>
              </Stack>
            </Paper>
            {historyLoading ? <Box display="flex" justifyContent="center" py={6}><CircularProgress /></Box> : (
              <TableContainer component={Paper} sx={{ borderRadius: 2 }}>
                <Table size="small">
                  <TableHead><TableRow sx={{ bgcolor: "#1e3a8a" }}>{["Batch ID", "User", "Department", "Description", "Amount", "Bill No", "Status", "Date"].map(h => <TableCell key={h} sx={{ color: "#fff", fontWeight: "bold" }}>{h}</TableCell>)}</TableRow></TableHead>
                  <TableBody>{filteredHistory.length === 0 ? <TableRow><TableCell colSpan={8} align="center" sx={{ py: 4, color: "text.secondary" }}>No records found for the selected filters.</TableCell></TableRow> : filteredHistory.map((exp, idx) => { const wl = workflowLabel(exp.workflowStatus); return (<TableRow key={exp.expenseId || idx} hover sx={{ "&:nth-of-type(odd)": { bgcolor: "#f8faff" } }}><TableCell sx={{ fontSize: "0.75rem", color: "text.secondary" }}>{exp.batchReferenceId || "—"}</TableCell><TableCell>{exp.userName || "—"}</TableCell><TableCell>{exp.departmentName || "—"}</TableCell><TableCell sx={{ maxWidth: 200 }}><Typography variant="body2" noWrap title={exp.particulars}>{exp.particulars || "—"}</Typography></TableCell><TableCell>₹{Number(exp.amount || 0).toFixed(2)}</TableCell><TableCell>{exp.billNo || exp.bill_no || "—"}</TableCell><TableCell><Chip label={wl.label} color={wl.color} size="small" /></TableCell><TableCell sx={{ fontSize: "0.75rem" }}>{exp.createdAt ? new Date(exp.createdAt).toLocaleDateString("en-IN") : "—"}</TableCell></TableRow>); })}</TableBody>
                </Table>
              </TableContainer>
            )}
            <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: "block" }}>Showing {filteredHistory.length} record{filteredHistory.length !== 1 ? "s" : ""}{historyFilter !== "All" ? ` (filtered: ${historyFilter})` : ""}</Typography>
          </Box>
          <Snackbar open={snack.open} autoHideDuration={5000} onClose={closeSnack} anchorOrigin={{ vertical: "top", horizontal: "center" }}><Alert onClose={closeSnack} severity={snack.sev} sx={{ minWidth: 320 }}>{snack.msg}</Alert></Snackbar>
        </Box>
      </Box>
    );
  }
  // ... (rest of code for DEPT DETAIL VIEW)
  return (
    <Box sx={{ display: "flex" }}>
      <CssBaseline />
      <style>{`@keyframes pulseHighlight { 0% { background-color: rgba(254, 240, 138, 0.3); } 100% { background-color: rgba(254, 240, 138, 0.95); } }`}</style>
      {FinanceAppBar}
      {SidebarNav}
      <Box sx={mainContentSx}>
        <Toolbar />
        <Box sx={{ p: { xs: 2, sm: 3 } }}>
          <Stack direction={{ xs: "column", md: "row" }} gap={2} alignItems="center" mb={2}>
            <Typography variant="h5" fontWeight="bold" sx={{ flexGrow: 1 }}>{selectedDept?.departmentName} — Requests</Typography>
            <FormControl size="small" sx={{ minWidth: 130 }}><InputLabel>Month</InputLabel><Select value={selectedMonth} label="Month" onChange={e => setSelectedMonth(e.target.value)}>{months.map(m => <MenuItem key={m.value} value={m.value}>{m.label}</MenuItem>)}</Select></FormControl>
            <FormControl size="small" sx={{ minWidth: 100 }}><InputLabel>Year</InputLabel><Select value={selectedYear} label="Year" onChange={e => setSelectedYear(e.target.value)}>{years.map(y => <MenuItem key={y} value={y}>{y}</MenuItem>)}</Select></FormControl>
            <FormControl size="small" sx={{ minWidth: 130 }}><InputLabel>Status</InputLabel><Select value={statusFilter} label="Status" onChange={e => setStatusFilter(e.target.value)}>{["All", "Pending", "Approved", "Rejected"].map(s => <MenuItem key={s} value={s}>{s}</MenuItem>)}</Select></FormControl>
            <TextField size="small" placeholder="Search user or expense..." value={search} onChange={e => setSearch(e.target.value)} sx={{ minWidth: 200 }} />
            <Button startIcon={<RefreshIcon />} onClick={() => loadDept(selectedDept)}>Refresh</Button>
          </Stack>
          {deptLoading ? <Box display="flex" justifyContent="center" py={6}><CircularProgress /></Box> : filteredBatches.length === 0 ? <Box textAlign="center" py={6}><AssignmentIcon sx={{ fontSize: 60, color: "text.secondary", mb: 1 }} /><Typography color="text.secondary">No expenses found for this period.</Typography></Box> : filteredBatches.map(batch => (<BatchGroup key={batch.batchReferenceId} batch={batch} token={token} onApprove={(id) => openActionModal(id, "approve")} onReject={(id) => openActionModal(id, "reject")} onCorrection={(id) => openActionModal(id, "correction")} onApproveBatch={openBatchModal} onViewAttachment={handleViewAttachment} onTrack={handleTrackExpense} financeLevel={financeLevel} pendingStatusForUser={pendingStatusForUser} highlightedExpenseId={highlightedExpenseId} />))}
        </Box>
      </Box>
      <Modal open={actionModalOpen} onClose={() => setActionModalOpen(false)}>
        <Box sx={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: { xs: "90%", sm: 440 }, bgcolor: "background.paper", borderRadius: 3, boxShadow: 24, p: 4 }}>
          <Typography variant="h6" gutterBottom fontWeight="bold">{actionType === "approve" && "✅ Approve Expense (Enterprise)"}{actionType === "reject" && "❌ Reject Expense (Enterprise)"}{actionType === "correction" && "⚠️ Request Correction"}</Typography>
          <TextField fullWidth multiline rows={3} label={actionType === "approve" ? "Remarks (optional)" : actionType === "reject" ? "Rejection Reason (required)" : "Correction Comments (required)"} value={actionRemarks} onChange={e => setActionRemarks(e.target.value)} sx={{ mb: 2 }} error={(actionType === "reject" || actionType === "correction") && !actionRemarks.trim()} helperText={(actionType === "reject" || actionType === "correction") && !actionRemarks.trim() ? "Required" : ""} />
          <Stack direction="row" justifyContent="flex-end" gap={1}><Button onClick={() => setActionModalOpen(false)}>Cancel</Button><Button variant="contained" color={actionType === "approve" ? "success" : actionType === "reject" ? "error" : "info"} onClick={doAction}>{actionType === "approve" && "Approve"}{actionType === "reject" && "Reject"}{actionType === "correction" && "Send Back"}</Button></Stack>
        </Box>
      </Modal>
      <Modal open={batchModalOpen} onClose={() => setBatchModalOpen(false)}>
        <Box sx={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: { xs: "90%", sm: 440 }, bgcolor: "background.paper", borderRadius: 3, boxShadow: 24, p: 4 }}>
          <Typography variant="h6" gutterBottom fontWeight="bold">✅ Approve Entire Batch (Enterprise)</Typography>
          <Typography variant="body2" color="text.secondary" mb={2}>This will approve and route all pending requests in this batch to the next workflow stage.</Typography>
          <TextField fullWidth multiline rows={2} label="Remarks (optional)" value={batchRemarks} onChange={e => setBatchRemarks(e.target.value)} sx={{ mb: 2 }} />
          <Stack direction="row" justifyContent="flex-end" gap={1}><Button onClick={() => setBatchModalOpen(false)}>Cancel</Button><Button variant="contained" color="success" onClick={doApproveBatch}>Approve Batch</Button></Stack>
        </Box>
      </Modal>
      <Modal open={attachModal} onClose={() => setAttachModal(false)}>
        <Box sx={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%,-50%)", width: { xs: "95%", sm: 600 }, bgcolor: "background.paper", borderRadius: 3, boxShadow: 24, p: 4, maxHeight: "85vh", overflowY: "auto" }}>
          <Typography variant="h6" gutterBottom fontWeight="bold">📎 Attachments</Typography>
          <Divider sx={{ mb: 2 }} />
          {attachLoading ? <Box display="flex" justifyContent="center" py={3}><CircularProgress /></Box> : attachments.length === 0 ? <Typography color="text.secondary">No attachments found.</Typography> : <List dense>{attachments.map((att, i) => { const isPdf = (att.fileName || "").toLowerCase().endsWith(".pdf"); const isImg = /\.(png|jpg|jpeg|gif|webp)$/i.test(att.fileName || ""); return (<ListItem key={i} sx={{ flexDirection: "column", alignItems: "flex-start", mb: 1, p: 1, border: "1px dashed #e2e8f0", borderRadius: 2 }}><Stack direction="row" spacing={2} alignItems="center" width="100%" justifyContent="space-between" sx={{ mb: 1 }}><Link href={att.url} target="_blank" rel="noopener" underline="hover" sx={{ fontWeight: 'bold', maxWidth: '70%', wordBreak: 'break-all' }}>{cleanFileName(att.fileName)}</Link><Button variant="contained" size="small" startIcon={<DownloadIcon />} href={att.url} download={att.fileName} target="_blank" rel="noopener" sx={{ py: 0.5, px: 1.5, textTransform: 'none', fontSize: '0.75rem', fontWeight: 'bold' }}>Download</Button></Stack>{isImg && (<Box component="img" src={att.url} alt={att.fileName} sx={{ mt: 1, maxWidth: "100%", maxHeight: 300, borderRadius: 1, boxShadow: 2 }} />)}{isPdf && (<Box component="iframe" src={att.url} title={att.fileName} sx={{ mt: 1, width: "100%", height: 400, border: "1px solid #eee", borderRadius: 1 }} />)}</ListItem>); })}</List>}
          <Box textAlign="right" mt={2}><Button variant="contained" onClick={() => setAttachModal(false)}>Close</Button></Box>
        </Box>
      </Modal>
      <WorkflowTracker open={trackOpen} onClose={() => { setTrackOpen(false); setTrackExpenseId(null); }} expenseId={trackExpenseId} />
      <Snackbar open={snack.open} autoHideDuration={5000} onClose={closeSnack} anchorOrigin={{ vertical: "top", horizontal: "center" }}><Alert onClose={closeSnack} severity={snack.sev} sx={{ minWidth: 320 }}>{snack.msg}</Alert></Snackbar>
    </Box>
  );
}