import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  CircularProgress,
  Divider,
  Stack,
  Chip,
} from "@mui/material";
import Timeline from "@mui/lab/Timeline";
import TimelineItem from "@mui/lab/TimelineItem";
import TimelineSeparator from "@mui/lab/TimelineSeparator";
import TimelineConnector from "@mui/lab/TimelineConnector";
import TimelineContent from "@mui/lab/TimelineContent";
import TimelineDot from "@mui/lab/TimelineDot";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import ErrorIcon from "@mui/icons-material/Error";
import HourglassEmptyIcon from "@mui/icons-material/HourglassEmpty";
import ForwardIcon from "@mui/icons-material/Forward";
import AssignmentTurnedInIcon from "@mui/icons-material/AssignmentTurnedIn";
import EditNotificationsIcon from "@mui/icons-material/EditNotifications";
import RefreshIcon from "@mui/icons-material/Refresh";
import axios from "axios";

const getActionDetails = (actionType) => {
  const t = (actionType || "").toLowerCase();
  if (t.includes("submit") || t.includes("resubmit")) {
    return {
      label: "Submitted",
      color: "info",
      icon: <AssignmentTurnedInIcon fontSize="small" />,
    };
  }
  if (t.includes("manager_approved") || t.includes("workflow_3")) {
    return {
      label: "Manager Approved",
      color: "success",
      icon: <CheckCircleIcon fontSize="small" />,
    };
  }
  if (t.includes("finance_l1_approved") || t.includes("workflow_8")) {
    return {
      label: "Finance L1 Approved",
      color: "success",
      icon: <CheckCircleIcon fontSize="small" />,
    };
  }
  if (t.includes("finance_l2_approved") || t.includes("workflow_9")) {
    return {
      label: "Finance L2 Approved",
      color: "success",
      icon: <CheckCircleIcon fontSize="small" />,
    };
  }
  if (t.includes("finance_l3_approved") || t.includes("workflow_11")) {
    return {
      label: "Finance L3 Approved",
      color: "success",
      icon: <CheckCircleIcon fontSize="small" />,
    };
  }
  if (t.includes("final_approved") || t.includes("workflow_4")) {
    return {
      label: "Fully Approved",
      color: "success",
      icon: <CheckCircleIcon fontSize="small" />,
    };
  }
  if (t.includes("correction") || t.includes("workflow_10")) {
    return {
      label: "Correction Requested",
      color: "warning",
      icon: <EditNotificationsIcon fontSize="small" />,
    };
  }
  if (t.includes("reject") || t.includes("workflow_5") || t.includes("workflow_7")) {
    return {
      label: "Rejected",
      color: "error",
      icon: <ErrorIcon fontSize="small" />,
    };
  }
  return {
    label: actionType || "Status Change",
    color: "grey",
    icon: <ForwardIcon fontSize="small" />,
  };
};

export default function WorkflowTracker({ open, onClose, expenseId }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const token = localStorage.getItem("token");

  const fetchHistory = async () => {
    if (!expenseId || !token) return;
    setLoading(true);
    try {
      const res = await axios.get(
        `http://localhost:4000/api/Workflow/check-forward-status?expenseId=${expenseId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setHistory(res.data?.data || []);
    } catch (err) {
      console.error("Error loading workflow history:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open) {
      fetchHistory();
    } else {
      setHistory([]);
    }
  }, [open, expenseId]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="sm"
      PaperProps={{
        sx: {
          borderRadius: 3,
          boxShadow: "0 10px 30px rgba(0,0,0,0.15)",
          bgcolor: "#fcfcfd",
        },
      }}
    >
      <DialogTitle
        sx={{
          background: "linear-gradient(90deg, #1e3a8a 0%, #3b82f6 100%)",
          color: "white",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          py: 2,
        }}
      >
        <Typography fontWeight="bold" variant="h6">
          🔍 Visual Workflow History
        </Typography>
        <Button
          size="small"
          color="inherit"
          onClick={fetchHistory}
          startIcon={<RefreshIcon />}
          sx={{ textTransform: "none", opacity: 0.9 }}
        >
          Refresh
        </Button>
      </DialogTitle>

      <DialogContent sx={{ mt: 2, minHeight: 180, px: 3 }}>
        {loading ? (
          <Box display="flex" justifyContent="center" alignItems="center" py={6}>
            <CircularProgress />
          </Box>
        ) : history.length === 0 ? (
          <Box textAlign="center" py={6}>
            <HourglassEmptyIcon sx={{ fontSize: 50, color: "text.secondary", mb: 1 }} />
            <Typography color="text.secondary">No workflow history records found.</Typography>
          </Box>
        ) : (
          <Timeline position="right" sx={{ p: 0, m: 0 }}>
            {history.map((item, idx) => {
              const act = getActionDetails(item.actionType);
              const isLast = idx === history.length - 1;
              return (
                <TimelineItem key={idx} sx={{ minHeight: 70 }}>
                  <TimelineSeparator>
                    <TimelineDot color={act.color} sx={{ boxShadow: 2, p: 0.8 }}>
                      {act.icon}
                    </TimelineDot>
                    {!isLast && <TimelineConnector sx={{ bgcolor: "grey.300", width: 3 }} />}
                  </TimelineSeparator>
                  <TimelineContent sx={{ py: "8px", px: 2 }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                      <Typography fontWeight="bold" color="#1e293b" sx={{ fontSize: "14px" }}>
                        {act.label}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {item.actionDate
                          ? new Date(item.actionDate).toLocaleString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : ""}
                      </Typography>
                    </Stack>

                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, fontSize: "13px" }}>
                      By: <span style={{ fontWeight: 600, color: "#334155" }}>{item.actionByName || "System"}</span>
                    </Typography>

                    {item.remarks && (
                      <Box
                        sx={{
                          mt: 0.8,
                          p: 1,
                          bgcolor: "#f1f5f9",
                          borderRadius: 1.5,
                          borderLeft: `3px solid ${
                            act.color === "success"
                              ? "#10b981"
                              : act.color === "error"
                              ? "#ef4444"
                              : act.color === "warning"
                              ? "#f59e0b"
                              : "#3b82f6"
                          }`,
                        }}
                      >
                        <Typography variant="caption" color="text.primary" sx={{ fontStyle: "italic" }}>
                          "{item.remarks}"
                        </Typography>
                      </Box>
                    )}
                  </TimelineContent>
                </TimelineItem>
              );
            })}
          </Timeline>
        )}
      </DialogContent>

      <Divider />
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} variant="contained" color="primary" sx={{ borderRadius: 2 }}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
