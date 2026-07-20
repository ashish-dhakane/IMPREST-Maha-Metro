import React, { useEffect, useState } from "react";
import {
  IconButton,
  Badge,
  Menu,
  MenuItem,
  Typography,
  Box,
  Button,
  Divider,
} from "@mui/material";
import NotificationsIcon from "@mui/icons-material/Notifications";
import socket from "../socket/socket";
import { useNavigate } from "react-router-dom";
import axios from "axios";

// onInboxClick: optional callback, passed by UserHomePage for managers to open the inbox view
export default function NotificationBell({ onInboxClick }) {
  const [anchorEl, setAnchorEl] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [animate, setAnimate] = useState(false);
  const navigate = useNavigate();
  const open = Boolean(anchorEl);

  const user = JSON.parse(localStorage.getItem("user"));
  const token = localStorage.getItem("token");

  // Fetch notifications from backend
  const fetchNotifications = async () => {
    try {
      const res = await axios.get("http://localhost:4000/api/notifications", {
        headers: { Authorization: `Bearer ${token}` },
      });
      setNotifications(res.data.data);
      const unread = res.data.data.filter(n => !n.is_read).length;
      setUnreadCount(unread);
    } catch (err) {
      console.error("Error fetching notifications", err);
    }
  };

  useEffect(() => {
    fetchNotifications();

    // Join socket room
    if (user?.userId) {
      socket.emit("join", user.userId);
    }

    // Listen for real-time notifications
    socket.on("new_notification", (data) => {
      setNotifications(prev => [data, ...prev]);
      setUnreadCount(prev => prev + 1);
      setAnimate(true);
      setTimeout(() => setAnimate(false), 1000);
    });

    // Also refresh on expense status changes (for managers/finance)
    socket.on("expense_status_updated", () => {
      fetchNotifications();
    });

    socket.on("finance_refresh", () => {
      fetchNotifications();
    });

    return () => {
      socket.off("new_notification");
      socket.off("expense_status_updated");
      socket.off("finance_refresh");
    };
  }, []);

  const handleOpen = (event) => setAnchorEl(event.currentTarget);
  const handleClose = () => setAnchorEl(null);

  // Mark a single notification as read
  const markAsRead = async (id) => {
    try {
      const target = notifications.find(n => n.notification_id === id);
      if (!target || target.is_read) return;

      await axios.put(
        `http://localhost:4000/api/notifications/${id}/read`,
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setNotifications((prev) =>
        prev.map((n) => n.notification_id === id ? { ...n, is_read: true } : n)
      );
      setUnreadCount((prev) => Math.max(prev - 1, 0));
    } catch (err) {
      console.error("Mark read failed", err);
    }
  };

  // Mark all notifications as read
  const markAllAsRead = async () => {
    try {
      await axios.put(
        "http://localhost:4000/api/notifications/read-all",
        {},
        { headers: { Authorization: `Bearer ${token}` } }
      );

      setNotifications((prev) =>
        prev.map((n) => ({ ...n, is_read: true }))
      );
      setUnreadCount(0);
    } catch (err) {
      console.error("Mark all read failed", err);
    }
  };

  // Handle clicking a notification item
  const handleClickNotification = (notification) => {
    markAsRead(notification.notification_id);

    const type = notification.type || '';
    const userRole = (user?.role || '').toLowerCase();

    let targetPath = "/user-dashboard";
    if (userRole === "manager") {
      targetPath = "/ManagerHome";
    } else if (userRole.startsWith("finance") || userRole.includes("finance") || userRole === "final approval") {
      targetPath = "/finance";
    }

    if (type === "EXPENSE_SUBMITTED" || type === "FINANCE_PENDING") {
      if (onInboxClick) {
        onInboxClick();
      } else {
        navigate(targetPath, {
          state: {
            openExpenseId: notification.reference_id,
            notificationType: notification.type,
          },
        });
      }
    } else {
      navigate(targetPath, {
        state: {
          openExpenseId: notification.reference_id,
          notificationType: notification.type,
        },
      });
    }

    handleClose();
  };

  const role = localStorage.getItem('role') || user?.role || '';
  const isManager = (role).toLowerCase() === 'manager';

  return (
    <>
      <IconButton color="inherit" onClick={handleOpen}>
        {isManager ? (
          <NotificationsIcon 
            sx={{
              animation: animate ? 'ring 1s ease-in-out' : 'none',
              '@keyframes ring': {
                '0%': { transform: 'rotate(0)' },
                '10%': { transform: 'rotate(15deg)' },
                '20%': { transform: 'rotate(-10deg)' },
                '30%': { transform: 'rotate(10deg)' },
                '40%': { transform: 'rotate(-5deg)' },
                '50%': { transform: 'rotate(5deg)' },
                '60%': { transform: 'rotate(-2deg)' },
                '70%': { transform: 'rotate(2deg)' },
                '80%': { transform: 'rotate(-1deg)' },
                '90%': { transform: 'rotate(1deg)' },
                '100%': { transform: 'rotate(0)' }
              }
            }}
          />
        ) : (
          <Badge 
            badgeContent={unreadCount} 
            color="error" 
            invisible={unreadCount === 0}
          >
            <NotificationsIcon 
              sx={{
                animation: animate ? 'ring 1s ease-in-out' : 'none',
                '@keyframes ring': {
                  '0%': { transform: 'rotate(0)' },
                  '10%': { transform: 'rotate(15deg)' },
                  '20%': { transform: 'rotate(-10deg)' },
                  '30%': { transform: 'rotate(10deg)' },
                  '40%': { transform: 'rotate(-5deg)' },
                  '50%': { transform: 'rotate(5deg)' },
                  '60%': { transform: 'rotate(-2deg)' },
                  '70%': { transform: 'rotate(2deg)' },
                  '80%': { transform: 'rotate(-1deg)' },
                  '90%': { transform: 'rotate(1deg)' },
                  '100%': { transform: 'rotate(0)' }
                }
              }}
            />
          </Badge>
        )}
      </IconButton>

      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        PaperProps={{
          sx: {
            maxHeight: 480,
            width: 320,
            borderRadius: 2,
            boxShadow: "0 4px 20px rgba(0,0,0,0.15)",
          }
        }}
      >
        <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", px: 2, py: 1 }}>
          <Typography variant="subtitle1" fontWeight="bold" color="text.primary">
            Notifications
          </Typography>
          {unreadCount > 0 && (
            <Button
              size="small"
              onClick={markAllAsRead}
              sx={{ textTransform: "none", fontSize: "0.75rem", fontWeight: "bold" }}
            >
              Mark all as read
            </Button>
          )}
        </Box>
        <Divider sx={{ mb: 0.5 }} />

        {notifications.length === 0 ? (
          <MenuItem sx={{ justifyContent: "center", py: 2 }}>
            <Typography variant="body2" color="text.secondary">No notifications</Typography>
          </MenuItem>
        ) : (
          <Box sx={{ maxHeight: 400, overflowY: "auto" }}>
            {notifications.map((n) => (
              <MenuItem
                key={n.notification_id}
                onClick={() => handleClickNotification(n)}
                sx={{
                  backgroundColor: n.is_read ? "#fff" : "#e3f2fd",
                  whiteSpace: "normal",
                  py: 1.5,
                  borderBottom: "1px solid #f1f5f9",
                  "&:hover": {
                    backgroundColor: n.is_read ? "#f8fafc" : "#d0e8ff",
                  }
                }}
              >
                <Box>
                  <Typography fontWeight={n.is_read ? "medium" : "bold"} variant="body2" color="text.primary">
                    {n.title}
                  </Typography>
                  <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: "block" }}>
                    {n.message}
                  </Typography>
                </Box>
              </MenuItem>
            ))}
          </Box>
        )}
      </Menu>
    </>
  );
}
