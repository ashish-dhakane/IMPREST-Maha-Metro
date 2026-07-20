import React, { useState, useEffect, useRef } from "react";
import {
  Box,
  Drawer,
  IconButton,
  Badge,
  Typography,
  TextField,
  List,
  ListItem,
  ListItemAvatar,
  ListItemText,
  Avatar,
  Divider,
  Fab,
  Paper,
  InputBase,
  Button,
  Stack,
  CircularProgress,
} from "@mui/material";
import ChatIcon from "@mui/icons-material/Chat";
import CloseIcon from "@mui/icons-material/Close";
import SendIcon from "@mui/icons-material/Send";
import SearchIcon from "@mui/icons-material/Search";
import socket from "../socket/socket";
import axios from "axios";

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [users, setUsers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPartner, setSelectedPartner] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [unreadCounts, setUnreadCounts] = useState({});
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const chatEndRef = useRef(null);

  const currentUser = JSON.parse(localStorage.getItem("user"));
  const token = localStorage.getItem("token");

  // Determine user role and department
  const userRole = (currentUser?.role || "").toLowerCase();
  const userDeptId = currentUser?.departmentId || currentUser?.department_id;

  // 1. Fetch Users List and Unread Counts
  const fetchUsersAndUnread = async () => {
    if (!token) return;
    setLoadingUsers(true);
    try {
      // Get all users
      const usersRes = await axios.get("http://localhost:4000/api/approvers/forward-list", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const allUsers = usersRes.data?.data || [];

      // Get unread message counts
      const unreadRes = await axios.get("http://localhost:4000/api/chat/unread", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const unreadList = unreadRes.data?.data || [];
      const countsMap = {};
      unreadList.forEach((item) => {
        countsMap[item.senderId] = item.count;
      });
      setUnreadCounts(countsMap);

      // Filter list based on role
      // - Standard User can chat with managers of their department
      // - Managers can chat with employees (users) of their department
      // - Finance / Admin can chat with anyone
      let filtered = [];
      if (userRole === "user") {
        filtered = allUsers.filter(
          (u) =>
            Number(u.departmentId) === Number(userDeptId) &&
            (u.roleName || "").toLowerCase().includes("manager")
        );
      } else if (userRole === "manager") {
        filtered = allUsers.filter(
          (u) =>
            Number(u.departmentId) === Number(userDeptId) &&
            (u.roleName || "").toLowerCase().includes("user")
        );
      } else {
        // Finance/Admin can chat with anyone in the system
        filtered = allUsers;
      }

      setUsers(filtered);
    } catch (err) {
      console.error("Error fetching chat users/unread:", err);
    } finally {
      setLoadingUsers(false);
    }
  };

  // 2. Fetch Chat History when a partner is selected
  const fetchChatHistory = async (partnerId) => {
    if (!token || !partnerId) return;
    setLoadingHistory(true);
    try {
      const res = await axios.get(`http://localhost:4000/api/chat/history/${partnerId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setMessages(res.data?.data || []);

      // Mark as read on backend
      await axios.post(
        "http://localhost:4000/api/chat/read",
        { partnerId },
        { headers: { Authorization: `Bearer ${token}` } }
      );

      // Clear local unread count for this partner
      setUnreadCounts((prev) => {
        const next = { ...prev };
        delete next[partnerId];
        return next;
      });
    } catch (err) {
      console.error("Error loading chat history:", err);
    } finally {
      setLoadingHistory(false);
      scrollToBottom();
    }
  };

  // Scroll to bottom helper
  const scrollToBottom = () => {
    setTimeout(() => {
      chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  // 3. Socket Listeners Setup
  useEffect(() => {
    if (!currentUser?.userId) return;

    fetchUsersAndUnread();

    // Join room
    socket.emit("join", currentUser.userId);

    // Listen for new messages
    socket.on("receive_message", (message) => {
      // If we are currently chatting with the sender or we are the sender
      if (
        (selectedPartner && Number(message.senderId) === Number(selectedPartner.userId)) ||
        Number(message.senderId) === Number(currentUser.userId)
      ) {
        setMessages((prev) => [...prev, message]);
        scrollToBottom();

        // If we received a message from the partner, mark it read immediately
        if (Number(message.senderId) === Number(selectedPartner?.userId)) {
          axios.post(
            "http://localhost:4000/api/chat/read",
            { partnerId: selectedPartner.userId },
            { headers: { Authorization: `Bearer ${token}` } }
          ).catch((e) => console.error("Error marking message read:", e));
        }
      } else {
        // Increment unread count for this sender
        setUnreadCounts((prev) => ({
          ...prev,
          [message.senderId]: (prev[message.senderId] || 0) + 1,
        }));
      }
    });

    // Listen for real-time unread updates from backend
    socket.on("unread_count_update", (data) => {
      if (selectedPartner && Number(data.senderId) === Number(selectedPartner.userId)) {
        return; // Ignore if actively chatting
      }
      setUnreadCounts((prev) => ({
        ...prev,
        [data.senderId]: data.unreadCount,
      }));
    });

    return () => {
      socket.off("receive_message");
      socket.off("unread_count_update");
    };
  }, [selectedPartner, currentUser?.userId]);

  // Send Message function
  const handleSendMessage = () => {
    if (!inputText.trim() || !selectedPartner || !currentUser) return;

    const messageData = {
      senderId: currentUser.userId,
      receiverId: selectedPartner.userId,
      messageText: inputText.trim(),
    };

    // Emit to Socket
    socket.emit("send_message", messageData);
    setInputText("");
  };

  const handleKeyPress = (e) => {
    if (e.key === "Enter") {
      handleSendMessage();
    }
  };

  // Filtered list of partners based on search text
  const filteredUsers = users.filter((u) =>
    (u.userName || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Compute total unread messages count for Badge
  const totalUnread = Object.values(unreadCounts).reduce((a, b) => a + b, 0);

  return (
    <>
      {/* Floating FAB */}
      <Box sx={{ position: "fixed", bottom: 24, right: 24, zIndex: 1200 }}>
        <Badge badgeContent={totalUnread} color="error" max={99}>
          <Fab
            color="primary"
            aria-label="chat"
            onClick={() => {
              setOpen(true);
              fetchUsersAndUnread();
            }}
            sx={{
              background: "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)",
              boxShadow: "0 6px 20px rgba(29, 78, 216, 0.4)",
              transition: "all 0.3s ease",
              "&:hover": {
                transform: "scale(1.1)",
                boxShadow: "0 10px 25px rgba(29, 78, 216, 0.5)",
              },
            }}
          >
            <ChatIcon />
          </Fab>
        </Badge>
      </Box>

      {/* Chat Side Drawer */}
      <Drawer
        anchor="right"
        open={open}
        onClose={() => setOpen(false)}
        PaperProps={{
          sx: {
            width: { xs: "100%", sm: 380 },
            display: "flex",
            flexDirection: "column",
            boxShadow: "0px 8px 32px rgba(0, 0, 0, 0.15)",
            background: "#f8fafc",
          },
        }}
      >
        {/* Header */}
        <Box
          sx={{
            p: 2.5,
            background: "linear-gradient(90deg, #1e3a8a 0%, #3b82f6 100%)",
            color: "white",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          {selectedPartner ? (
            <Stack direction="row" alignItems="center" spacing={1.5}>
              <Avatar sx={{ bgcolor: "rgba(255,255,255,0.25)" }}>
                {selectedPartner.userName?.charAt(0).toUpperCase()}
              </Avatar>
              <Box>
                <Typography fontWeight="bold" sx={{ fontSize: 16 }}>
                  {selectedPartner.userName}
                </Typography>
                <Typography variant="caption" sx={{ opacity: 0.8 }}>
                  {selectedPartner.roleName || "Manager"}
                </Typography>
              </Box>
            </Stack>
          ) : (
            <Typography variant="h6" fontWeight="bold">
              Chat Support
            </Typography>
          )}

          <Stack direction="row" spacing={1}>
            {selectedPartner && (
              <Button
                size="small"
                color="inherit"
                onClick={() => setSelectedPartner(null)}
                sx={{
                  textTransform: "none",
                  border: "1px solid rgba(255,255,255,0.3)",
                  borderRadius: 1.5,
                  fontSize: 12,
                }}
              >
                Back
              </Button>
            )}
            <IconButton color="inherit" onClick={() => setOpen(false)} size="small">
              <CloseIcon />
            </IconButton>
          </Stack>
        </Box>

        {/* Dynamic Area: User List OR Chat Screen */}
        {!selectedPartner ? (
          // ================== USER LIST SCREEN ==================
          <>
            {/* Search Bar */}
            <Box sx={{ p: 2 }}>
              <Paper
                elevation={0}
                sx={{
                  p: "2px 4px",
                  display: "flex",
                  alignItems: "center",
                  borderRadius: 2,
                  bgcolor: "#e2e8f0",
                }}
              >
                <IconButton sx={{ p: "10px" }} aria-label="search">
                  <SearchIcon size="small" />
                </IconButton>
                <InputBase
                  sx={{ ml: 1, flex: 1, fontSize: 14 }}
                  placeholder="Search contact..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </Paper>
            </Box>

            <Divider />

            {/* List */}
            <Box sx={{ flexGrow: 1, overflowY: "auto" }}>
              {loadingUsers ? (
                <Box display="flex" justifyContent="center" py={8}>
                  <CircularProgress size={30} />
                </Box>
              ) : filteredUsers.length === 0 ? (
                <Box textAlign="center" py={8} px={4}>
                  <Typography variant="body2" color="text.secondary">
                    No contacts available in your department workflow at this moment.
                  </Typography>
                </Box>
              ) : (
                <List sx={{ p: 0 }}>
                  {filteredUsers.map((u) => {
                    const unreadCount = unreadCounts[u.userId] || 0;
                    return (
                      <ListItem
                        key={u.userId}
                        disablePadding
                        divider
                        sx={{
                          "&:hover": { bgcolor: "#f1f5f9" },
                          transition: "background-color 0.2s ease",
                        }}
                      >
                        <ListItemAvatar sx={{ pl: 2 }}>
                          <Badge badgeContent={unreadCount} color="error">
                            <Avatar sx={{ bgcolor: "#3b82f6" }}>
                              {u.userName?.charAt(0).toUpperCase()}
                            </Avatar>
                          </Badge>
                        </ListItemAvatar>
                        <ListItemText
                          primary={
                            <Typography fontWeight={unreadCount > 0 ? "bold" : "medium"}>
                              {u.userName}
                            </Typography>
                          }
                          secondary={
                            <Typography variant="caption" color="text.secondary">
                              {u.roleName}
                            </Typography>
                          }
                          onClick={() => {
                            setSelectedPartner(u);
                            fetchChatHistory(u.userId);
                          }}
                          sx={{ py: 1.5, cursor: "pointer", pr: 2 }}
                        />
                      </ListItem>
                    );
                  })}
                </List>
              )}
            </Box>
          </>
        ) : (
          // ================== CHAT DIALOG SCREEN ==================
          <>
            {/* History Panel */}
            <Box
              sx={{
                flexGrow: 1,
                p: 2,
                overflowY: "auto",
                display: "flex",
                flexDirection: "column",
                gap: 1.5,
              }}
            >
              {loadingHistory ? (
                <Box display="flex" justifyContent="center" alignItems="center" height="100%">
                  <CircularProgress size={28} />
                </Box>
              ) : messages.length === 0 ? (
                <Box textAlign="center" py={6}>
                  <Typography variant="body2" color="text.secondary" sx={{ fontStyle: "italic" }}>
                    Start typing to begin your conversation.
                  </Typography>
                </Box>
              ) : (
                messages.map((msg, i) => {
                  const isMe = Number(msg.senderId) === Number(currentUser?.userId);
                  return (
                    <Box
                      key={msg.messageId || i}
                      sx={{
                        alignSelf: isMe ? "flex-end" : "flex-start",
                        maxWidth: "75%",
                      }}
                    >
                      <Paper
                        elevation={0}
                        sx={{
                          p: 1.5,
                          borderRadius: isMe
                            ? "16px 16px 2px 16px"
                            : "16px 16px 16px 2px",
                          bgcolor: isMe ? "#2563eb" : "#e2e8f0",
                          color: isMe ? "white" : "#0f172a",
                        }}
                      >
                        <Typography sx={{ fontSize: 14, wordBreak: "break-word" }}>
                          {msg.messageText}
                        </Typography>
                      </Paper>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        sx={{
                          display: "block",
                          textAlign: isMe ? "right" : "left",
                          mt: 0.5,
                          px: 0.5,
                        }}
                      >
                        {msg.createdAt
                          ? new Date(msg.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })
                          : ""}
                      </Typography>
                    </Box>
                  );
                })
              )}
              <div ref={chatEndRef} />
            </Box>

            {/* Input Bar */}
            <Divider />
            <Box
              sx={{
                p: 2,
                display: "flex",
                alignItems: "center",
                gap: 1,
                bgcolor: "white",
              }}
            >
              <TextField
                fullWidth
                size="small"
                placeholder="Type your message..."
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyPress={handleKeyPress}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: 4,
                  },
                }}
              />
              <IconButton
                color="primary"
                onClick={handleSendMessage}
                disabled={!inputText.trim()}
                sx={{
                  bgcolor: "#2563eb",
                  color: "white",
                  "&:hover": {
                    bgcolor: "#1d4ed8",
                  },
                  "&.Mui-disabled": {
                    bgcolor: "#f1f5f9",
                    color: "#94a3b8",
                  },
                  p: 1.2,
                }}
              >
                <SendIcon fontSize="small" />
              </IconButton>
            </Box>
          </>
        )}
      </Drawer>
    </>
  );
}
